import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios';
import type { ApiResponse, ApiError, PaginatedResponse } from '$lib/types/api.types';
import { authActions } from '$lib/stores/auth';
import { testAuthService } from './test-auth.service';
import { awsCredentialsService } from './aws-credentials.service';
import { awsConfig, validateConfig, isDevelopment } from '$lib/utils/aws-config';
import { DEBUG_CONFIG } from '$lib/utils/config';
import { logger } from '$lib/utils/logger';

export class ApiService {
  private client: AxiosInstance;
  private downloadClient: AxiosInstance; // Instance séparée pour les téléchargements
  private maxRetries = 3;
  private retryDelay = 1000;

  constructor() {
    // Validation de la configuration au démarrage
    if (!validateConfig()) {
      logger.error("Error occurred");
      if (isDevelopment()) {
        logger.info("Info");
      }
    }

    this.client = axios.create({
      baseURL: awsConfig.aws.apiUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Instance séparée pour les téléchargements - SANS intercepteurs
    this.downloadClient = axios.create({
      baseURL: awsConfig.aws.apiUrl,
      timeout: 60000, // Timeout plus long pour les téléchargements
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  /**
   * Configuration des intercepteurs Axios
   */
  private setupInterceptors(): void {
    // Intercepteur de requête - Ajouter l'authentification (JWT ou AWS Signature)
    this.client.interceptors.request.use(
      async (config) => {
        try {
          let authMethod = '';
          let success = false;

          // Méthode 1: Essayer d'abord le service de test (JWT)
          if (testAuthService.hasValidToken()) {
            try {
              const token = await testAuthService.getAccessToken();
              config.headers.Authorization = `Bearer ${token}`;
              authMethod = 'test-jwt';
              success = true;
            } catch (error) {
              logger.warn("Warning", { error });
            }
          }

          // Méthode 2: Essayer l'authentification OIDC avec AWS Credentials
          if (!success) {
            try {
              const idToken = await authActions.getIdToken();
              if (idToken) {
                // Essayer d'obtenir des credentials AWS
                const credentialsResult = await awsCredentialsService.getAWSCredentials(idToken);

                if (credentialsResult.success && credentialsResult.credentials) {
                  // TODO: Implémenter AWS Signature V4 ici
                  // Pour l'instant, utiliser le JWT comme fallback
                  config.headers.Authorization = `Bearer ${idToken}`;
                  authMethod = 'oidc-jwt-with-aws-credentials';
                  success = true;
                  if (DEBUG_CONFIG.isEnabled('apiService')) {
                    logger.debug("Authentication info");
                  }
                } else {
                  // Fallback vers JWT simple
                  config.headers.Authorization = `Bearer ${idToken}`;
                  authMethod = 'oidc-jwt-fallback';
                  success = true;
                  logger.warn("Warning", { error: credentialsResult.error });
                }
              }
            } catch (error) {
              logger.warn("Warning", { error });
            }
          }

          // Méthode 3: Fallback vers access token OIDC
          if (!success) {
            try {
              const accessToken = await authActions.getAccessToken();
              if (accessToken) {
                config.headers.Authorization = `Bearer ${accessToken}`;
                authMethod = 'oidc-access-token';
                success = true;
              }
            } catch (error) {
              logger.warn("Warning", { error });
            }
          }

          if (success) {
            if (DEBUG_CONFIG.isEnabled('apiService')) {
              logger.debug("Authentification réussie via: ${authMethod}");
            }
          } else {
            logger.warn("Warning");
            logger.info("Info");
            logger.debug("Debug info");
            logger.debug("2. Exécuter le script: .\\test-api.ps1");
            logger.debug("3. Utiliser testAuthService.testDirectAuth() dans la console");
          }
        } catch (error) {
          logger.error("Error occurred", error);
          logger.info("Info");
          logger.debug("Debug info");
          logger.debug("Debug info");
        }

        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Intercepteur de réponse - Gestion des erreurs et retry
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        // Gestion de l'expiration du token (401)
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;
          logger.warn("Erreur 401 - Token invalide ou expiré");

          try {
            // Essayer d'abord de rafraîchir le token de test
            if (testAuthService.hasValidToken()) {
              logger.debug("Operation in progress");
              const testResult = await testAuthService.testDirectAuth();
              if (testResult.success && testResult.token) {
                const newToken = await testAuthService.getAccessToken();
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
                logger.info("Operation successful");
                return this.client(originalRequest);
              }
            }

            // Fallback vers le rafraîchissement OIDC
            logger.debug("Operation in progress");
            await authActions.refreshTokens();

            const newToken = await authActions.getAccessToken();
            if (newToken) {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              logger.info("Operation successful");
              return this.client(originalRequest);
            }
          } catch (refreshError) {
            logger.error("Error occurred", refreshError);
            logger.info("Info");
            logger.debug("Debug info");
            logger.debug("2. Exécuter: testAuthService.testDirectAuth()");
            logger.debug("3. Utiliser le script: .\\test-api.ps1");

            // Ne pas déconnecter automatiquement en mode test
            if (!testAuthService.hasValidToken()) {
              await authActions.signOut();
            }
            return Promise.reject(error);
          }
        }

        // Retry automatique pour les erreurs réseau ou serveur (5xx)
        if (this.shouldRetry(error) && !originalRequest._retryCount) {
          return this.retryRequest(originalRequest);
        }

        return Promise.reject(this.handleError(error));
      }
    );
  }

  /**
   * Détermine si une requête doit être retentée
   */
  private shouldRetry(error: any): boolean {
    return (
      !error.response || // Erreur réseau
      error.response.status >= 500 || // Erreur serveur
      error.code === 'ECONNABORTED' // Timeout
    );
  }

  /**
   * Retry d'une requête avec délai exponentiel
   */
  private async retryRequest(config: AxiosRequestConfig): Promise<AxiosResponse> {
    config._retryCount = config._retryCount || 0;

    if (config._retryCount >= this.maxRetries) {
      throw new Error('Nombre maximum de tentatives atteint');
    }

    config._retryCount++;
    const delay = this.retryDelay * Math.pow(2, config._retryCount - 1);

    await new Promise(resolve => setTimeout(resolve, delay));

    return this.client(config);
  }

  /**
   * Gestion des erreurs API
   */
  private handleError(error: any): ApiError {
    const apiError: ApiError = {
      code: 'API_ERROR',
      message: 'Une erreur est survenue',
      statusCode: 500,
      details: null
    };

    if (error.response) {
      // Erreur de réponse du serveur
      apiError.statusCode = error.response.status;
      apiError.message = error.response.data?.message || error.message;
      apiError.code = error.response.data?.code || `HTTP_${error.response.status}`;
      apiError.details = error.response.data;
    } else if (error.request) {
      // Erreur réseau
      apiError.code = 'NETWORK_ERROR';
      apiError.message = 'Erreur de connexion réseau';
      apiError.statusCode = 0;
    } else {
      // Autre erreur
      apiError.message = error.message;
    }

    return apiError;
  }

  /**
   * Requête GET générique
   */
  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    try {
      const response = await this.client.get<ApiResponse<T>>(url, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Requête POST générique
   */
  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    try {
      const response = await this.client.post<ApiResponse<T>>(url, data, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Requête PUT générique
   */
  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    try {
      const response = await this.client.put<ApiResponse<T>>(url, data, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Requête PATCH générique
   */
  async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    try {
      const response = await this.client.patch<ApiResponse<T>>(url, data, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Requête DELETE générique
   */
  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    try {
      const response = await this.client.delete<ApiResponse<T>>(url, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Requête GET avec pagination
   */
  async getPaginated<T = any>(
    url: string,
    params?: { page?: number; limit?: number;[key: string]: any }
  ): Promise<PaginatedResponse<T>> {
    try {
      const response = await this.client.get<PaginatedResponse<T>>(url, { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Upload de fichier
   */
  async uploadFile<T = any>(
    url: string,
    file: File,
    onProgress?: (progress: number) => void
  ): Promise<ApiResponse<T>> {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await this.client.post<ApiResponse<T>>(url, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            onProgress(progress);
          }
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Télécharger un fichier (blob)
   */
  async downloadFile(url: string, params?: any): Promise<Blob> {
    try {
      const response = await this.client.get(url, {
        params,
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Télécharger un fichier via POST (pour les exports)
   */
  async postDownloadFile(url: string, data?: any): Promise<Blob> {
    try {
      // ⚠️ SOLUTION: Utiliser XMLHttpRequest avec décodage Base64 automatique
      // Le serveur AWS Lambda retourne les données PPTX encodées en Base64

      return new Promise<Blob>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        // Construire l'URL correctement (éviter les doubles slashes)
        const baseURL = this.client.defaults.baseURL?.replace(/\/$/, '') || '';
        const cleanUrl = url.startsWith('/') ? url : `/${url}`;
        const fullUrl = `${baseURL}${cleanUrl}`;



        xhr.open('POST', fullUrl, true);
        xhr.responseType = 'arraybuffer'; // Récupérer comme arraybuffer pour éviter toute transformation

        // Headers essentiels
        xhr.setRequestHeader('Content-Type', 'application/json');

        // Obtenir le token d'authentification de manière asynchrone
        this.getAuthToken().then(token => {
          if (token) {
            xhr.setRequestHeader('Authorization', `Bearer ${token}`);

          } else {

          }

          // Copier d'autres headers importants depuis Axios
          const commonHeaders = this.client.defaults.headers.common;
          Object.keys(commonHeaders).forEach(key => {
            if (key !== 'Authorization' && key !== 'Content-Type' && commonHeaders[key]) {
              xhr.setRequestHeader(key, commonHeaders[key]);
            }
          });

          xhr.onload = () => {


            if (xhr.status >= 200 && xhr.status < 300) {
              // Essayer d'abord comme ArrayBuffer
              const arrayBuffer = xhr.response as ArrayBuffer;
              const bytes = new Uint8Array(arrayBuffer);



              // Vérifier si c'est du Base64 (commence par des caractères ASCII)
              const firstChars = String.fromCharCode(...bytes.slice(0, 10));
              const isBase64 = /^[A-Za-z0-9+/]/.test(firstChars);

              console.log('🔍 DEBUG: Détection format', {
                firstChars,
                isBase64,
                firstBytes: Array.from(bytes.slice(0, 10))
              });

              let finalArrayBuffer: ArrayBuffer;

              if (isBase64) {
                console.log('🔍 DEBUG: Données détectées comme Base64, décodage...');

                // Convertir ArrayBuffer en string
                const base64String = String.fromCharCode(...bytes);
                console.log('🔍 DEBUG: Base64 string length:', base64String.length);

                try {
                  // Décoder le Base64
                  const binaryString = atob(base64String);
                  const decodedBytes = new Uint8Array(binaryString.length);

                  for (let i = 0; i < binaryString.length; i++) {
                    decodedBytes[i] = binaryString.charCodeAt(i);
                  }

                  finalArrayBuffer = decodedBytes.buffer;

                  console.log('🔍 DEBUG: Base64 décodé', {
                    originalSize: arrayBuffer.byteLength,
                    decodedSize: finalArrayBuffer.byteLength,
                    first10DecodedBytes: Array.from(new Uint8Array(finalArrayBuffer).slice(0, 10))
                  });

                } catch (error) {
                  console.error('🔍 DEBUG: Erreur décodage Base64:', error);
                  finalArrayBuffer = arrayBuffer;
                }
              } else {
                console.log('🔍 DEBUG: Données détectées comme binaires brutes');
                finalArrayBuffer = arrayBuffer;
              }

              // Vérifier la signature sur les données finales
              const finalBytes = new Uint8Array(finalArrayBuffer);
              const signature = Array.from(finalBytes.slice(0, 4))
                .map(b => b.toString(16).padStart(2, '0'))
                .join('');

              console.log('🔍 DEBUG: Signature finale', {
                signature,
                isValidZip: signature === '504b0304',
                first20Bytes: Array.from(finalBytes.slice(0, 20))
              });

              // Créer le blob à partir des données finales
              const finalBlob = new Blob([finalArrayBuffer], {
                type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
              });

              console.log('🔍 DEBUG: Blob final créé', {
                size: finalBlob.size,
                type: finalBlob.type
              });

              resolve(finalBlob);
            } else {
              reject(new Error(`HTTP ${xhr.status}: ${xhr.statusText}`));
            }
          };

          xhr.onerror = () => {
            console.error('🔍 DEBUG: Erreur XMLHttpRequest');
            reject(new Error('Erreur réseau XMLHttpRequest'));
          };

          xhr.ontimeout = () => {
            console.error('🔍 DEBUG: Timeout XMLHttpRequest');
            reject(new Error('Timeout XMLHttpRequest'));
          };

          // Envoyer la requête
          xhr.send(JSON.stringify(data));
        }).catch(reject);
      });

    } catch (error) {
      console.error('🔍 DEBUG: Erreur dans postDownloadFile', error);
      throw error;
    }
  }

  /**
   * Obtenir le token d'authentification
   */
  private async getAuthToken(): Promise<string | null> {
    try {
      // Essayer le service de test d'abord
      if (testAuthService.hasValidToken()) {
        return await testAuthService.getAccessToken();
      }

      // Fallback vers OIDC
      try {
        return await authActions.getIdToken();
      } catch (error) {
        return await authActions.getAccessToken();
      }
    } catch (error) {
      console.warn('Erreur lors de la récupération du token:', error);
      return null;
    }
  }

  /**
   * Annuler toutes les requêtes en cours
   */
  cancelAllRequests(): void {
    // Créer un nouveau client pour annuler toutes les requêtes
    this.client = axios.create({
      baseURL: awsConfig.aws.apiUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
    this.setupInterceptors();
  }

  /**
   * Vérifier la santé de l'API
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.client.get('/health');
      return true;
    } catch {
      return false;
    }
  }
}

// Instance singleton du service API
export const apiService = new ApiService();

// Types pour les extensions TypeScript
declare module 'axios' {
  interface AxiosRequestConfig {
    _retry?: boolean;
    _retryCount?: number;
  }
}