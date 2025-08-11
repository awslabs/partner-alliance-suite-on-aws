import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios';
import type { ApiResponse, ApiError, PaginatedResponse } from '$lib/types/api.types';
import { authActions } from '$lib/stores/auth';
import { testAuthService } from './test-auth.service';
import { awsCredentialsService } from './aws-credentials.service';
import { awsConfig, validateConfig, isDevelopment } from '$lib/utils/aws-config';
import { DEBUG_CONFIG } from '$lib/utils/config';

export class ApiService {
  private client: AxiosInstance;
  private maxRetries = 3;
  private retryDelay = 1000;

  constructor() {
    // Validation de la configuration au démarrage
    if (!validateConfig()) {
      console.error('❌ Configuration AWS invalide pour le service API');
      if (isDevelopment()) {
        console.warn('💡 Exécutez: cd cdk && .\\scripts\\generate-frontend-config.ps1');
      }
    }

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
              console.warn('⚠️ Erreur avec token de test, essai avec OIDC...', error);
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
                    console.log('🔑 Credentials AWS obtenus, utilisation JWT en attendant signature V4');
                  }
                } else {
                  // Fallback vers JWT simple
                  config.headers.Authorization = `Bearer ${idToken}`;
                  authMethod = 'oidc-jwt-fallback';
                  success = true;
                  console.warn('⚠️ Échec credentials AWS, utilisation JWT:', credentialsResult.error);
                }
              }
            } catch (error) {
              console.warn('⚠️ Erreur avec authentification OIDC...', error);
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
              console.warn('⚠️ Erreur avec access token OIDC...', error);
            }
          }

          if (success) {
            if (DEBUG_CONFIG.isEnabled('apiService')) {
              console.log(`🔑 Authentification réussie via: ${authMethod}`);
            }
          } else {
            console.warn('⚠️ Aucune méthode d\'authentification disponible');
            console.log('💡 Solutions disponibles:');
            console.log('1. Aller sur /test-token et utiliser l\'authentification automatique');
            console.log('2. Exécuter le script: .\\test-api.ps1');
            console.log('3. Utiliser testAuthService.testDirectAuth() dans la console');
          }
        } catch (error) {
          console.error('❌ Erreur récupération authentification pour API:', error);
          console.log('💡 Solutions disponibles:');
          console.log('1. Aller sur /test-token pour configurer l\'authentification');
          console.log('2. Vérifier que l\'utilisateur de test existe avec: .\\debug-auth.ps1');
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
          console.warn('🔒 Erreur 401 - Token invalide ou expiré');

          try {
            // Essayer d'abord de rafraîchir le token de test
            if (testAuthService.hasValidToken()) {
              console.log('🔄 Tentative de renouvellement du token de test...');
              const testResult = await testAuthService.testDirectAuth();
              if (testResult.success && testResult.token) {
                const newToken = await testAuthService.getAccessToken();
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
                console.log('✅ Token de test renouvelé');
                return this.client(originalRequest);
              }
            }

            // Fallback vers le rafraîchissement OIDC
            console.log('🔄 Tentative de rafraîchissement du token OIDC...');
            await authActions.refreshTokens();
            
            const newToken = await authActions.getAccessToken();
            if (newToken) {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              console.log('✅ Token OIDC rafraîchi');
              return this.client(originalRequest);
            }
          } catch (refreshError) {
            console.error('❌ Échec du rafraîchissement du token:', refreshError);
            console.log('💡 Solutions:');
            console.log('1. Aller sur /test-token pour reconfigurer l\'authentification');
            console.log('2. Exécuter: testAuthService.testDirectAuth()');
            console.log('3. Utiliser le script: .\\test-api.ps1');
            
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
    params?: { page?: number; limit?: number; [key: string]: any }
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
      // Pour les exports Lambda qui retournent du Base64, on doit récupérer le texte d'abord
      const response = await this.client.post(url, data, {
        responseType: 'text' // Récupérer comme texte pour gérer le Base64
      });
      
      // Vérifier si la réponse est du Base64 (Lambda avec isBase64Encoded: true)
      if (typeof response.data === 'string') {
        try {
          // Essayer de décoder le Base64
          const binaryString = atob(response.data);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          
          // Déterminer le type MIME depuis les headers ou par défaut
          const contentType = response.headers['content-type'] ||
                             'application/vnd.openxmlformats-officedocument.presentationml.presentation';
          
          return new Blob([bytes], { type: contentType });
        } catch (base64Error) {
          console.error('❌ Erreur décodage Base64:', base64Error);
          // Fallback: traiter comme blob direct
          const fallbackResponse = await this.client.post(url, data, {
            responseType: 'blob'
          });
          return fallbackResponse.data;
        }
      }
      
      // Si ce n'est pas une string, traiter comme blob normal
      return response.data;
    } catch (error) {
      throw error;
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