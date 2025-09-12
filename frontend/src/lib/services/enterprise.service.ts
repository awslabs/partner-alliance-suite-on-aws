// ============================================================================
// ENTERPRISE SERVICE - SERVICE FRONTEND POUR LA GESTION DE L'ENTREPRISE
// ============================================================================

import { apiService } from './api.service';
import type { 
  Enterprise, 
  CreateEnterpriseRequest, 
  UpdateEnterpriseRequest,
  EnterpriseServiceResponse,
  EnterpriseServiceOptions,
  EnterpriseCacheEntry
} from '$lib/types/enterprise.types';
import type { ApiResponse } from '$lib/types/api.types';
import { API_ENDPOINTS } from '$lib/utils/config';
import { logger } from '$lib/utils/logger';
import { ENTERPRISE_FORM_CONSTANTS, ENTERPRISE_STORAGE_KEYS } from '$lib/types/enterprise.types';

/**
 * Service frontend pour la gestion de l'entreprise
 * Gère les appels API, la validation, le cache et la persistance locale
 */
export class EnterpriseService {
  private readonly endpoint = API_ENDPOINTS.enterprise;
  private cache: EnterpriseCacheEntry | null = null;

  // ============================================================================
  // MÉTHODES PRINCIPALES
  // ============================================================================

  /**
   * Récupérer l'entreprise de l'utilisateur connecté
   */
  async getEnterprise(options: EnterpriseServiceOptions = {}): Promise<Enterprise | null> {
    try {
      // Vérifier le cache si activé
      if (options.cache !== false && this.isCacheValid()) {
        logger.debug('Utilisation du cache pour getEnterprise');
        return this.cache!.enterprise;
      }

      logger.debug('Récupération de l\'entreprise depuis l\'API');
      const response = await this.executeWithRetry(
        () => apiService.get<Enterprise>(this.endpoint),
        options
      );

      if (response.success && response.data) {
        // Mettre en cache
        this.updateCache(response.data);
        
        // Sauvegarder en local storage
        this.saveToLocalStorage(response.data);
        
        return response.data;
      }

      // Pas d'entreprise configurée
      return null;
    } catch (error: any) {
      // Si erreur 404, c'est normal (pas d'entreprise configurée)
      if (error.statusCode === 404) {
        logger.debug('Aucune entreprise configurée pour cet utilisateur');
        return null;
      }

      logger.error('Erreur récupération entreprise:', error);
      
      // Essayer de récupérer depuis le cache ou localStorage en cas d'erreur réseau
      if (this.cache?.enterprise) {
        logger.warn('Utilisation du cache en cas d\'erreur réseau');
        return this.cache.enterprise;
      }

      const cachedEnterprise = this.loadFromLocalStorage();
      if (cachedEnterprise) {
        logger.warn('Utilisation du localStorage en cas d\'erreur réseau');
        return cachedEnterprise;
      }

      throw error;
    }
  }

  /**
   * Sauvegarder l'entreprise (création ou mise à jour)
   */
  async saveEnterprise(
    data: CreateEnterpriseRequest | UpdateEnterpriseRequest,
    options: EnterpriseServiceOptions = {}
  ): Promise<Enterprise> {
    try {
      // Validation des données
      this.validateEnterpriseData(data);

      logger.debug('Sauvegarde de l\'entreprise:', { name: data.name });

      const response = await this.executeWithRetry(
        () => apiService.put<Enterprise>(this.endpoint, data),
        options
      );

      if (response.success && response.data) {
        // Mettre à jour le cache
        this.updateCache(response.data);
        
        // Sauvegarder en local storage
        this.saveToLocalStorage(response.data);
        
        // Nettoyer le brouillon
        this.clearFormDraft();

        logger.info('Entreprise sauvegardée avec succès');
        return response.data;
      }

      throw new Error('Réponse API invalide');
    } catch (error) {
      logger.error('Erreur sauvegarde entreprise:', error);
      throw error;
    }
  }

  /**
   * Réinitialiser l'entreprise (vider tous les champs)
   */
  async resetEnterprise(options: EnterpriseServiceOptions = {}): Promise<void> {
    try {
      logger.debug('Réinitialisation de l\'entreprise');

      const response = await this.executeWithRetry(
        () => apiService.delete<void>(this.endpoint),
        options
      );

      console.log('🔄 Réponse API resetEnterprise:', response);

      if (response.success) {
        // Vider le cache
        this.clearCache();
        
        // Vider le localStorage
        this.clearLocalStorage();
        
        // Nettoyer le brouillon
        this.clearFormDraft();

        logger.info('Entreprise réinitialisée avec succès');
      } else {
        console.log('🔄 API response.success = false - probablement entreprise non trouvée');
        console.log('🔄 Considéré comme réinitialisé, nettoyage du cache local');
        
        // Vider quand même le cache local (entreprise probablement inexistante)
        this.clearCache();
        this.clearLocalStorage();
        this.clearFormDraft();
        
        logger.info('Entreprise non trouvée - cache local nettoyé');
        // Ne pas lancer d'erreur, considérer comme un succès
      }
    } catch (error: any) {
      console.log('🔄 Erreur capturée dans resetEnterprise:', {
        error,
        statusCode: error.statusCode,
        status: error.status,
        response: error.response,
        responseStatus: error.response?.status
      });
      
      // Si erreur 404, c'est que l'entreprise n'existe pas - on peut considérer que c'est OK
      if (error.statusCode === 404 || error.status === 404 || 
          (error.response && error.response.status === 404)) {
        console.log('🔄 Entreprise non trouvée (404) - considéré comme réinitialisé');
        
        // Vider quand même le cache local
        this.clearCache();
        this.clearLocalStorage();
        this.clearFormDraft();
        
        logger.info('Entreprise non trouvée - cache local nettoyé');
        return; // Succès
      }
      
      logger.error('Erreur réinitialisation entreprise:', error);
      throw error;
    }
  }

  /**
   * Vérifier si l'utilisateur a configuré son entreprise
   */
  async checkEnterpriseExists(options: EnterpriseServiceOptions = {}): Promise<boolean> {
    try {
      // Utiliser l'endpoint dédié /enterprise/exists qui retourne toujours 200
      const response = await this.executeWithRetry(
        () => apiService.get<{ exists: boolean }>(`${this.endpoint}/exists`),
        options
      );
      
      return response.success && response.data?.exists === true;
    } catch (error: any) {
      logger.error('Erreur lors de la vérification d\'existence de l\'entreprise:', error);
      // En cas d'erreur, considérer que l'entreprise n'existe pas
      return false;
    }
  }

  // ============================================================================
  // GESTION DU CACHE
  // ============================================================================

  /**
   * Vérifier si le cache est valide
   */
  private isCacheValid(): boolean {
    if (!this.cache) return false;
    
    const now = Date.now();
    const isExpired = now > (this.cache.timestamp + this.cache.ttl);
    
    if (isExpired) {
      this.clearCache();
      return false;
    }
    
    return true;
  }

  /**
   * Mettre à jour le cache
   */
  private updateCache(enterprise: Enterprise): void {
    this.cache = {
      enterprise,
      timestamp: Date.now(),
      ttl: ENTERPRISE_FORM_CONSTANTS.CACHE_TTL
    };
  }

  /**
   * Vider le cache
   */
  private clearCache(): void {
    this.cache = null;
  }

  /**
   * Invalider le cache (forcer le rechargement)
   */
  invalidateCache(): void {
    this.clearCache();
  }

  // ============================================================================
  // GESTION DU STOCKAGE LOCAL
  // ============================================================================

  /**
   * Sauvegarder en localStorage
   */
  private saveToLocalStorage(enterprise: Enterprise): void {
    try {
      const cacheEntry: EnterpriseCacheEntry = {
        enterprise,
        timestamp: Date.now(),
        ttl: ENTERPRISE_FORM_CONSTANTS.CACHE_TTL
      };
      
      localStorage.setItem(
        ENTERPRISE_STORAGE_KEYS.CACHE,
        JSON.stringify(cacheEntry)
      );
    } catch (error) {
      logger.warn('Erreur sauvegarde localStorage:', { error });
    }
  }

  /**
   * Charger depuis localStorage
   */
  private loadFromLocalStorage(): Enterprise | null {
    try {
      const cached = localStorage.getItem(ENTERPRISE_STORAGE_KEYS.CACHE);
      if (!cached) return null;

      const cacheEntry: EnterpriseCacheEntry = JSON.parse(cached);
      
      // Vérifier l'expiration
      const now = Date.now();
      if (now > (cacheEntry.timestamp + cacheEntry.ttl)) {
        this.clearLocalStorage();
        return null;
      }

      return cacheEntry.enterprise;
    } catch (error) {
      logger.warn('Erreur chargement localStorage:', { error });
      this.clearLocalStorage();
      return null;
    }
  }

  /**
   * Vider le localStorage
   */
  private clearLocalStorage(): void {
    try {
      localStorage.removeItem(ENTERPRISE_STORAGE_KEYS.CACHE);
    } catch (error) {
      logger.warn('Erreur nettoyage localStorage:', { error });
    }
  }

  // ============================================================================
  // GESTION DES BROUILLONS
  // ============================================================================

  /**
   * Sauvegarder un brouillon de formulaire
   */
  saveFormDraft(formData: Partial<CreateEnterpriseRequest>): void {
    try {
      const draft = {
        data: formData,
        timestamp: Date.now()
      };
      
      localStorage.setItem(
        ENTERPRISE_STORAGE_KEYS.FORM_DRAFT,
        JSON.stringify(draft)
      );
    } catch (error) {
      logger.warn('Erreur sauvegarde brouillon:', { error });
    }
  }

  /**
   * Charger un brouillon de formulaire
   */
  loadFormDraft(): Partial<CreateEnterpriseRequest> | null {
    try {
      const draft = localStorage.getItem(ENTERPRISE_STORAGE_KEYS.FORM_DRAFT);
      if (!draft) return null;

      const parsed = JSON.parse(draft);
      
      // Vérifier que le brouillon n'est pas trop ancien (24h)
      const maxAge = 24 * 60 * 60 * 1000; // 24 heures
      if (Date.now() - parsed.timestamp > maxAge) {
        this.clearFormDraft();
        return null;
      }

      return parsed.data;
    } catch (error) {
      logger.warn('Erreur chargement brouillon:', { error });
      this.clearFormDraft();
      return null;
    }
  }

  /**
   * Nettoyer le brouillon
   */
  clearFormDraft(): void {
    try {
      localStorage.removeItem(ENTERPRISE_STORAGE_KEYS.FORM_DRAFT);
    } catch (error) {
      logger.warn('Erreur nettoyage brouillon:', { error });
    }
  }

  // ============================================================================
  // VALIDATION
  // ============================================================================

  /**
   * Valider les données d'entreprise
   */
  private validateEnterpriseData(data: CreateEnterpriseRequest | UpdateEnterpriseRequest): void {
    // Validation du nom (obligatoire)
    if (!data.name || typeof data.name !== 'string') {
      throw new Error('Le nom de l\'entreprise est obligatoire');
    }

    if (data.name.length < 2) {
      throw new Error(`Le nom doit faire au moins 2 caractères`);
    }

    if (data.name.length > ENTERPRISE_FORM_CONSTANTS.MAX_NAME_LENGTH) {
      throw new Error(`Le nom ne peut pas dépasser ${ENTERPRISE_FORM_CONSTANTS.MAX_NAME_LENGTH} caractères`);
    }

    // Validation du site web (optionnel mais format requis si présent)
    if (data.website && !ENTERPRISE_FORM_CONSTANTS.URL_PATTERN.test(data.website)) {
      throw new Error('Le format de l\'URL du site web est invalide');
    }

    // Validation de la description (optionnel mais longueur limitée)
    if (data.description && data.description.length > ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH) {
      throw new Error(`La description ne peut pas dépasser ${ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH} caractères`);
    }

    // Validation du chiffre d'affaires (optionnel mais doit être positif)
    if (data.revenue !== undefined && (data.revenue < 0 || data.revenue > ENTERPRISE_FORM_CONSTANTS.MAX_REVENUE)) {
      throw new Error(`Le chiffre d'affaires doit être entre 0 et ${ENTERPRISE_FORM_CONSTANTS.MAX_REVENUE}`);
    }

    // Validation du nombre d'employés (optionnel mais doit être positif)
    if (data.employeeCount !== undefined && (data.employeeCount < 1 || data.employeeCount > ENTERPRISE_FORM_CONSTANTS.MAX_EMPLOYEES)) {
      throw new Error(`Le nombre d'employés doit être entre 1 et ${ENTERPRISE_FORM_CONSTANTS.MAX_EMPLOYEES}`);
    }

    // Validation du secteur (optionnel mais longueur limitée)
    if (data.sector && data.sector.length > ENTERPRISE_FORM_CONSTANTS.MAX_SECTOR_LENGTH) {
      throw new Error(`Le secteur ne peut pas dépasser ${ENTERPRISE_FORM_CONSTANTS.MAX_SECTOR_LENGTH} caractères`);
    }

    // Validation du siège social (optionnel mais longueur limitée)
    if (data.headquarters && data.headquarters.length > ENTERPRISE_FORM_CONSTANTS.MAX_HEADQUARTERS_LENGTH) {
      throw new Error(`Le siège social ne peut pas dépasser ${ENTERPRISE_FORM_CONSTANTS.MAX_HEADQUARTERS_LENGTH} caractères`);
    }
  }

  // ============================================================================
  // UTILITAIRES
  // ============================================================================

  /**
   * Exécuter une requête avec retry
   */
  private async executeWithRetry<T>(
    operation: () => Promise<ApiResponse<T>>,
    options: EnterpriseServiceOptions
  ): Promise<ApiResponse<T>> {
    const maxRetries = options.retries ?? 3;
    let lastError: any;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        // Appliquer le timeout si spécifié
        if (options.timeout) {
          return await Promise.race([
            operation(),
            new Promise<never>((_, reject) => 
              setTimeout(() => reject(new Error('Timeout')), options.timeout)
            )
          ]);
        }

        return await operation();
      } catch (error) {
        lastError = error;
        
        // Ne pas retry sur les erreurs 4xx (sauf 408 timeout)
        if ((error as any).statusCode >= 400 && (error as any).statusCode < 500 && (error as any).statusCode !== 408) {
          throw error;
        }

        // Dernier essai
        if (attempt === maxRetries) {
          break;
        }

        // Attendre avant le retry (délai exponentiel)
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        
        logger.debug(`Retry ${attempt + 1}/${maxRetries} après ${delay}ms`);
      }
    }

    throw lastError;
  }

  /**
   * Nettoyer toutes les données locales
   */
  clearAllLocalData(): void {
    this.clearCache();
    this.clearLocalStorage();
    this.clearFormDraft();
    
    // Nettoyer aussi les champs IA
    try {
      localStorage.removeItem(ENTERPRISE_STORAGE_KEYS.AI_FIELDS);
    } catch (error) {
      logger.warn('Erreur nettoyage champs IA:', { error });
    }
  }

  /**
   * Obtenir les statistiques du cache
   */
  getCacheStats(): {
    hasCache: boolean;
    cacheAge: number | null;
    cacheSize: number | null;
  } {
    if (!this.cache) {
      return { hasCache: false, cacheAge: null, cacheSize: null };
    }

    return {
      hasCache: true,
      cacheAge: Date.now() - this.cache.timestamp,
      cacheSize: JSON.stringify(this.cache).length
    };
  }
}

// Instance singleton du service
export const enterpriseService = new EnterpriseService();