import { apiService } from './api.service';
import type {
  Narrative,
  NarrativeMetadata,
  NarrativeResponse,
  NarrativeListResponse,
  GenerateNarrativeRequest,
  UpdateNarrativeRequest,
  NarrativeSource
} from '../../shared-types';
import { NarrativeExportService } from './narrative-export.service';

/**
 * Service pour la gestion des narratives avec optimisations de performance
 */
export class NarrativeService {
  private static readonly BASE_URL = '/narratives';
  
  // Cache pour éviter les rechargements inutiles
  private narrativeCache = new Map<string, { data: NarrativeListResponse; timestamp: number }>();
  private versionCache = new Map<string, { data: NarrativeResponse; timestamp: number }>();
  private promptCache = new Map<string, { data: string; timestamp: number }>();
  
  // Durée de vie du cache (5 minutes)
  private readonly CACHE_TTL = 5 * 60 * 1000;
  
  // Requêtes en cours pour éviter les doublons
  private pendingRequests = new Map<string, Promise<any>>();

  /**
   * Vérifie si une entrée de cache est encore valide
   */
  private isCacheValid(timestamp: number): boolean {
    return Date.now() - timestamp < this.CACHE_TTL;
  }
  
  /**
   * Génère une clé de cache pour les narratives par source
   */
  private getCacheKey(sourceType: string, sourceId: string): string {
    return `${sourceType}:${sourceId}`;
  }
  
  /**
   * Récupère toutes les versions de narrative pour une matrice de solutions
   */
  async getNarrativesForSolutionMatrix(solutionMatrixId: string): Promise<NarrativeListResponse> {
    const cacheKey = this.getCacheKey('solution-matrix', solutionMatrixId);
    
    // Vérifier le cache
    const cached = this.narrativeCache.get(cacheKey);
    if (cached && this.isCacheValid(cached.timestamp)) {
      console.debug('📋 Cache hit pour narratives solution-matrix:', solutionMatrixId);
      return cached.data;
    }
    
    // Vérifier si une requête est déjà en cours
    if (this.pendingRequests.has(cacheKey)) {
      console.debug('⏳ Requête en cours pour narratives solution-matrix:', solutionMatrixId);
      return this.pendingRequests.get(cacheKey)!;
    }
    
    const requestPromise = this.fetchNarrativesForSolutionMatrix(solutionMatrixId, cacheKey);
    this.pendingRequests.set(cacheKey, requestPromise);
    
    try {
      const result = await requestPromise;
      return result;
    } finally {
      this.pendingRequests.delete(cacheKey);
    }
  }
  
  private async fetchNarrativesForSolutionMatrix(solutionMatrixId: string, cacheKey: string): Promise<NarrativeListResponse> {
    console.log('🔍 DEBUG FRONTEND - fetchNarrativesForSolutionMatrix appelé');
    console.log('🔍 DEBUG FRONTEND - solutionMatrixId:', solutionMatrixId);
    
    try {
      const response = await apiService.get<NarrativeListResponse>(
        `${NarrativeService.BASE_URL}/solution-matrix/${solutionMatrixId}`
      );
      
      console.log('🔍 DEBUG FRONTEND - Réponse API reçue:', {
        status: response.status,
        hasData: !!response.data,
        sourceName: response.data?.sourceName,
        sourceType: response.data?.sourceType,
        narrativesCount: response.data?.narratives?.length || 0
      });
      
      if (response.data && response.data.narratives !== undefined) {
        console.log('🔍 DEBUG FRONTEND - Titre reçu du backend:', response.data.sourceName);
        
        // Mettre en cache le résultat
        this.narrativeCache.set(cacheKey, {
          data: response.data,
          timestamp: Date.now()
        });
        return response.data;
      }
      // Si la structure est différente, lancer une erreur explicite
      throw new Error('Structure de réponse invalide: narratives manquants');
    } catch (error: any) {
      console.log('🔍 DEBUG FRONTEND - Erreur dans fetchNarrativesForSolutionMatrix:', error);
      
      // 404 est normal - aucun narrative n'existe encore
      if (error?.response?.status === 404 || error?.statusCode === 404) {
        console.log('🔍 DEBUG FRONTEND - 404 détecté, création réponse vide avec fallback');
        const emptyResponse: NarrativeListResponse = {
          narratives: [],
          sourceType: 'solution-matrix',
          sourceName: null
        };
        console.log('🔍 DEBUG FRONTEND - Titre fallback utilisé:', emptyResponse.sourceName);
        
        // Mettre en cache la réponse vide
        this.narrativeCache.set(cacheKey, {
          data: emptyResponse,
          timestamp: Date.now()
        });
        return emptyResponse;
      }
      
      // Pour les autres erreurs, logger et relancer
      console.error('Erreur lors de la récupération des narratives pour la matrice de solutions:', error);
      throw error;
    }
  }

  /**
   * Récupère toutes les versions de narrative pour un CVP
   */
  async getNarrativesForCVP(cvpId: string): Promise<NarrativeListResponse> {
    const cacheKey = this.getCacheKey('cvp', cvpId);
    
    // Vérifier le cache
    const cached = this.narrativeCache.get(cacheKey);
    if (cached && this.isCacheValid(cached.timestamp)) {
      console.debug('📋 Cache hit pour narratives CVP:', cvpId);
      return cached.data;
    }
    
    // Vérifier si une requête est déjà en cours
    if (this.pendingRequests.has(cacheKey)) {
      console.debug('⏳ Requête en cours pour narratives CVP:', cvpId);
      return this.pendingRequests.get(cacheKey)!;
    }
    
    const requestPromise = this.fetchNarrativesForCVP(cvpId, cacheKey);
    this.pendingRequests.set(cacheKey, requestPromise);
    
    try {
      const result = await requestPromise;
      return result;
    } finally {
      this.pendingRequests.delete(cacheKey);
    }
  }
  
  private async fetchNarrativesForCVP(cvpId: string, cacheKey: string): Promise<NarrativeListResponse> {
    console.log('🔍 DEBUG FRONTEND - fetchNarrativesForCVP appelé');
    console.log('🔍 DEBUG FRONTEND - cvpId:', cvpId);
    
    try {
      const response = await apiService.get<NarrativeListResponse>(
        `${NarrativeService.BASE_URL}/cvp/${cvpId}`
      );
      
      console.log('🔍 DEBUG FRONTEND - Réponse API CVP reçue:', {
        status: response.status,
        hasData: !!response.data,
        sourceName: response.data?.sourceName,
        sourceType: response.data?.sourceType,
        narrativesCount: response.data?.narratives?.length || 0
      });
      
      if (response.data && response.data.narratives !== undefined) {
        console.log('🔍 DEBUG FRONTEND - Titre CVP reçu du backend:', response.data.sourceName);
        
        // Mettre en cache le résultat
        this.narrativeCache.set(cacheKey, {
          data: response.data,
          timestamp: Date.now()
        });
        return response.data;
      }
      // Si la structure est différente, lancer une erreur explicite
      throw new Error('Structure de réponse invalide: narratives manquants');
    } catch (error: any) {
      console.log('🔍 DEBUG FRONTEND - Erreur dans fetchNarrativesForCVP:', error);
      
      // 404 est normal - aucun narrative n'existe encore
      if (error?.response?.status === 404 || error?.statusCode === 404) {
        console.log('🔍 DEBUG FRONTEND - 404 CVP détecté, création réponse vide avec fallback');
        const emptyResponse: NarrativeListResponse = {
          narratives: [],
          sourceType: 'cvp',
          sourceName: null
        };
        console.log('🔍 DEBUG FRONTEND - Titre CVP fallback utilisé:', emptyResponse.sourceName);
        
        // Mettre en cache la réponse vide
        this.narrativeCache.set(cacheKey, {
          data: emptyResponse,
          timestamp: Date.now()
        });
        return emptyResponse;
      }
      
      // Pour les autres erreurs, logger et relancer
      console.error('Erreur lors de la récupération des narratives pour le CVP:', error);
      throw error;
    }
  }

  /**
   * Récupère toutes les versions de narrative pour un Business Plan
   */
  async getNarrativesForBusinessPlan(businessPlanId: string): Promise<NarrativeListResponse> {
    console.log('🔍 DEBUG FRONTEND - getNarrativesForBusinessPlan appelé');
    console.log('🔍 DEBUG FRONTEND - businessPlanId:', businessPlanId);
    
    const url = `${NarrativeService.BASE_URL}/business-plan/${businessPlanId}`;
    
    try {
      const response = await apiService.get<NarrativeListResponse>(url);
      
      console.log('🔍 DEBUG FRONTEND - Réponse API Business Plan reçue:', {
        status: response.status,
        hasData: !!response.data,
        sourceName: response.data?.sourceName,
        sourceType: response.data?.sourceType,
        narrativesCount: response.data?.narratives?.length || 0
      });
      
      if (response.data && response.data.narratives !== undefined) {
        console.log('🔍 DEBUG FRONTEND - Titre Business Plan reçu du backend:', response.data.sourceName);
        return response.data;
      }
      // Si la structure est différente, lancer une erreur explicite
      throw new Error('Structure de réponse invalide: narratives manquants');
    } catch (error: any) {
      console.log('🔍 DEBUG FRONTEND - Erreur dans getNarrativesForBusinessPlan:', error);
      
      // 404 est normal - aucun narrative n'existe encore
      if (error?.response?.status === 404 || error?.statusCode === 404) {
        console.log('🔍 DEBUG FRONTEND - 404 Business Plan détecté, création réponse vide avec fallback générique');
        const emptyResponse: NarrativeListResponse = {
          narratives: [],
          sourceType: 'business-plan',
          sourceName: null
        };
        console.log('🔍 DEBUG FRONTEND - Titre Business Plan fallback générique utilisé:', emptyResponse.sourceName);
        return emptyResponse;
      }
      
      // Pour les autres erreurs, logger et relancer
      console.error('❌ ERREUR - Récupération des narratives pour le Business Plan:', error);
      throw error;
    }
  }

  /**
   * Récupère une version spécifique d'un narrative
   */
  async getNarrativeVersion(id: string, version: number): Promise<NarrativeResponse> {
    const cacheKey = `${id}:${version}`;
    
    // Vérifier le cache
    const cached = this.versionCache.get(cacheKey);
    if (cached && this.isCacheValid(cached.timestamp)) {
      console.debug('📄 Cache hit pour version narrative:', cacheKey);
      return cached.data;
    }
    
    // Vérifier si une requête est déjà en cours
    if (this.pendingRequests.has(cacheKey)) {
      console.debug('⏳ Requête en cours pour version narrative:', cacheKey);
      return this.pendingRequests.get(cacheKey)!;
    }
    
    const requestPromise = this.fetchNarrativeVersion(id, version, cacheKey);
    this.pendingRequests.set(cacheKey, requestPromise);
    
    try {
      const result = await requestPromise;
      return result;
    } finally {
      this.pendingRequests.delete(cacheKey);
    }
  }
  
  private async fetchNarrativeVersion(id: string, version: number, cacheKey: string): Promise<NarrativeResponse> {
    console.log('🔍 DEBUG FRONTEND - fetchNarrativeVersion appelé');
    console.log('🔍 DEBUG FRONTEND - id:', id, 'version:', version);
    
    try {
      const response = await apiService.get<NarrativeResponse>(
        `${NarrativeService.BASE_URL}/${id}/${version}`
      );
      
      console.log('🔍 DEBUG FRONTEND - Réponse version narrative reçue:', {
        status: response.status,
        hasData: !!response.data,
        sourceName: response.data?.sourceName,
        sourceType: response.data?.sourceType,
        narrativeId: response.data?.narrative?.id,
        narrativeTitle: response.data?.narrative?.title
      });
      
      if (response.data?.sourceName) {
        console.log('🔍 DEBUG FRONTEND - Titre version narrative reçu du backend:', response.data.sourceName);
      }
      
      // Mettre en cache le résultat
      this.versionCache.set(cacheKey, {
        data: response.data,
        timestamp: Date.now()
      });
      
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération de la version du narrative:', error);
      throw error;
    }
  }

  /**
   * Génère un nouveau narrative pour une matrice de solutions, un CVP ou un Business Plan
   */
  async generateNarrative(request: GenerateNarrativeRequest): Promise<NarrativeResponse> {
    console.log('🔍 DEBUG FRONTEND - generateNarrative appelé');
    console.log('🔍 DEBUG FRONTEND - request:', {
      cvpId: request.cvpId,
      businessPlanId: request.businessPlanId,
      solutionMatrixId: request.solutionMatrixId,
      userId: request.userId
    });
    
    try {
      const response = await apiService.post<NarrativeResponse>(
        `${NarrativeService.BASE_URL}/generate`,
        request
      );
      
      console.log('🔍 DEBUG FRONTEND - Réponse génération narrative reçue:', {
        status: response.status,
        hasData: !!response.data,
        sourceName: response.data?.sourceName,
        sourceType: response.data?.sourceType,
        narrativeId: response.data?.narrative?.id,
        narrativeTitle: response.data?.narrative?.title
      });
      
      if (response.data?.sourceName) {
        console.log('🔍 DEBUG FRONTEND - Titre génération narrative reçu du backend:', response.data.sourceName);
      }
      
      // Invalider le cache après génération
      this.invalidateCacheForSource(request);
      
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la génération du narrative:', error);
      throw error;
    }
  }

  /**
   * Met à jour un narrative existant
   */
  async updateNarrative(request: UpdateNarrativeRequest): Promise<NarrativeResponse> {
    try {
      const response = await apiService.put<NarrativeResponse>(
        `${NarrativeService.BASE_URL}/${request.id}`,
        request
      );
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la mise à jour du narrative:', error);
      throw error;
    }
  }

  /**
   * Supprime toutes les versions d'un narrative
   */
  async deleteNarrative(id: string): Promise<void> {
    try {
      await apiService.delete(`${NarrativeService.BASE_URL}/${id}`);
      
      // Invalider tous les caches après suppression
      this.clearAllCaches();
      
    } catch (error) {
      console.error('Erreur lors de la suppression du narrative:', error);
      throw error;
    }
  }

  /**
   * Récupère les narratives en fonction du type de source
   */
  async getNarrativesBySourceType(sourceType: string, sourceId: string): Promise<NarrativeListResponse> {
    console.log('🔍 DEBUG FRONTEND SERVICE - getNarrativesBySourceType appelé');
    console.log('🔍 DEBUG FRONTEND SERVICE - sourceType:', sourceType);
    console.log('🔍 DEBUG FRONTEND SERVICE - sourceId:', sourceId);
    
    let result: NarrativeListResponse;
    
    if (sourceType === 'solution-matrix') {
      result = await this.getNarrativesForSolutionMatrix(sourceId);
    } else if (sourceType === 'cvp') {
      result = await this.getNarrativesForCVP(sourceId);
    } else if (sourceType === 'business-plan') {
      result = await this.getNarrativesForBusinessPlan(sourceId);
    } else {
      throw new Error(`Type de source non supporté: ${sourceType}`);
    }
    
    console.log('🔍 DEBUG FRONTEND SERVICE - Résultat final:');
    console.log('🔍 DEBUG FRONTEND SERVICE - result.sourceName:', result.sourceName);
    console.log('🔍 DEBUG FRONTEND SERVICE - result.sourceType:', result.sourceType);
    console.log('🔍 DEBUG FRONTEND SERVICE - result.narratives.length:', result.narratives.length);
    
    return result;
  }

  /**
   * Exporte un narrative au format DOCX
   */
  async exportToDocx(narrative: Narrative, sourceName: string): Promise<Blob> {
    try {
      return await NarrativeExportService.exportToDocx(narrative, sourceName);
    } catch (error) {
      console.error('Erreur lors de l\'export DOCX:', error);
      throw new Error('Erreur lors de la génération du document DOCX');
    }
  }

  /**
   * Télécharge un narrative au format DOCX
   */
  async downloadDocx(narrative: Narrative, sourceName: string): Promise<void> {
    try {
      await NarrativeExportService.downloadDocx(narrative, sourceName);
    } catch (error) {
      console.error('Erreur lors du téléchargement du DOCX:', error);
      throw error;
    }
  }

  /**
   * Estime la taille du fichier DOCX en fonction du contenu
   */
  estimateFileSize(narrative: Narrative): number {
    return NarrativeExportService.estimateFileSize(narrative.content);
  }

  /**
   * Récupère le dernier prompt utilisé pour la génération d'un narrative
   */
  async getLastPrompt(narrativeId: string): Promise<string> {
    // Vérifier le cache
    const cached = this.promptCache.get(narrativeId);
    if (cached && this.isCacheValid(cached.timestamp)) {
      console.debug('💬 Cache hit pour prompt:', narrativeId);
      return cached.data;
    }
    
    // Vérifier si une requête est déjà en cours
    if (this.pendingRequests.has(`prompt:${narrativeId}`)) {
      console.debug('⏳ Requête en cours pour prompt:', narrativeId);
      return this.pendingRequests.get(`prompt:${narrativeId}`)!;
    }
    
    const requestPromise = this.fetchPrompt(narrativeId);
    this.pendingRequests.set(`prompt:${narrativeId}`, requestPromise);
    
    try {
      const result = await requestPromise;
      return result;
    } finally {
      this.pendingRequests.delete(`prompt:${narrativeId}`);
    }
  }
  
  private async fetchPrompt(narrativeId: string): Promise<string> {
    try {
      const response = await apiService.get<{ prompt: string }>(
        `${NarrativeService.BASE_URL}/prompt?narrativeId=${narrativeId}`
      );
      
      // Mettre en cache le résultat
      this.promptCache.set(narrativeId, {
        data: response.data.prompt,
        timestamp: Date.now()
      });
      
      return response.data.prompt;
    } catch (error) {
      console.error('Erreur lors de la récupération du prompt:', error);
      throw error;
    }
  }
  
  /**
   * Invalide le cache pour une source spécifique après modification
   */
  private invalidateCacheForSource(request: GenerateNarrativeRequest): void {
    let sourceType: string;
    let sourceId: string;
    
    if (request.solutionMatrixId) {
      sourceType = 'solution-matrix';
      sourceId = request.solutionMatrixId;
    } else if (request.cvpId) {
      sourceType = 'cvp';
      sourceId = request.cvpId;
    } else if (request.businessPlanId) {
      sourceType = 'business-plan';
      sourceId = request.businessPlanId;
    } else {
      // Si on ne peut pas déterminer la source, vider tout le cache
      this.clearAllCaches();
      return;
    }
    
    const cacheKey = this.getCacheKey(sourceType, sourceId);
    this.narrativeCache.delete(cacheKey);
    console.debug('🗑️ Cache invalidé pour:', cacheKey);
  }
  
  /**
   * Vide tous les caches
   */
  private clearAllCaches(): void {
    this.narrativeCache.clear();
    this.versionCache.clear();
    this.promptCache.clear();
    console.debug('🗑️ Tous les caches vidés');
  }
  
  /**
   * Méthode publique pour vider le cache (utile pour le debugging)
   */
  public clearCache(): void {
    this.clearAllCaches();
  }
}

// Export d'instance pour compatibilité
export const narrativeService = new NarrativeService();