import { writable, get } from 'svelte/store';
import type { 
  WorkingBackwardsAnalysis, 
  WorkingBackwardsPostIt,
  WorkingBackwardsQuestion,
  CreateWorkingBackwardsAnalysisRequest,
  UpdateWorkingBackwardsAnalysisRequest,
  CreateWorkingBackwardsPostItRequest,
  UpdateWorkingBackwardsPostItRequest
} from '$lib/types/domains.types';
import { workingBackwardsService } from '$lib/services/working-backwards.service';
import { WorkingBackwardsPostItSortingService } from '$lib/services/working-backwards-postit-sorting.service';
import { log } from '$lib/utils/logger';
  import { _, t } from '$lib/i18n';

// ============================================================================
// TYPES DU STORE
// ============================================================================

interface WorkingBackwardsState {
  currentAnalysis: WorkingBackwardsAnalysis | null;
  postIts: WorkingBackwardsPostIt[];
  loading: boolean;
  error: string | null;
  editMode: boolean;
  currentStep: WorkingBackwardsQuestion;
  selectedPostIt: WorkingBackwardsPostIt | null;
  loadedCvpId: string | null;
}

// ============================================================================
// ÉTAT INITIAL
// ============================================================================

const initialState: WorkingBackwardsState = {
  currentAnalysis: null,
  postIts: [],
  loading: false,
  error: null,
  editMode: false,
  currentStep: 'customer',
  selectedPostIt: null,
  loadedCvpId: null
};

// ============================================================================
// STORE PRINCIPAL
// ============================================================================

export const workingBackwardsStore = writable<WorkingBackwardsState>(initialState);

// ============================================================================
// ACTIONS
// ============================================================================

export const workingBackwardsActions = {
  // ============================================================================
  // GESTION DES ANALYSES
  // ============================================================================

  /**
   * Charger une analyse Working Backwards par CVP ID
   */
  async loadAnalysisByCvpId(cvpId: string): Promise<void> {
    // Vérifier si on a déjà chargé cette CVP
    const currentState = get(workingBackwardsStore);

    if (currentState.loadedCvpId === cvpId && !currentState.loading) {
      return;
    }

    if (currentState.loading) {
      return;
    }

    workingBackwardsStore.update(state => ({
      ...state,
      loading: true,
      error: null,
      loadedCvpId: cvpId
    }));

    try {
      const response = await workingBackwardsService.getAnalysisByCvpId(cvpId);
      
      // Vérifier si la réponse est valide
      if (response && response.success && response.data) {
        
        // Charger aussi les post-its
        await workingBackwardsActions.loadPostItsByAnalysisId(response.data.id);
        
        workingBackwardsStore.update(state => ({
          ...state,
          currentAnalysis: response.data,
          currentStep: response?.data?.currentStep || 'customer',
          loading: false,
          loadedCvpId: cvpId
        }));
      } else {
        workingBackwardsStore.update(state => ({
          ...state,
          currentAnalysis: null,
          postIts: [],
          loading: false,
          loadedCvpId: cvpId
        }));
      }
    } catch (error) {
      // Si l'API n'existe pas encore (404, CORS, erreur réseau), ne pas considérer comme une erreur
      const isApiNotAvailable = error instanceof Error && (
        error.message.includes('404') ||
        error.message.includes('Not Found') ||
        error.message.includes('fetch') ||
        error.message.includes('NETWORK_ERROR') ||
        error.message.includes('CORS') ||
        (typeof error === 'object' && error !== null && 'code' in error && error.code === 'NETWORK_ERROR')
      );
      
      if (isApiNotAvailable) {
        workingBackwardsStore.update(state => ({
          ...state,
          currentAnalysis: null,
          postIts: [],
          loading: false,
          error: null, // Pas d'erreur pour les 404
          loadedCvpId: cvpId
        }));
      } else {
        workingBackwardsStore.update(state => ({
          ...state,
          loading: false,
          error: error instanceof Error ? error.message : 'Erreur inconnue',
          loadedCvpId: cvpId
        }));
      }
    }
  },

  /**
   * Créer une nouvelle analyse Working Backwards
   */
  async createAnalysis(request: CreateWorkingBackwardsAnalysisRequest): Promise<WorkingBackwardsAnalysis | null> {
    workingBackwardsStore.update(state => ({ ...state, loading: true, error: null }));

    try {
      const response = await workingBackwardsService.createAnalysis(request);
      
      // Vérifier si c'est une réponse avec structure ApiResponse ou directement l'objet
      let analysisData: WorkingBackwardsAnalysis | null = null;
      if (response && response.success && response.data) {
        // Structure ApiResponse
        analysisData = response.data;
      } else if (response && (response as any).id && (response as any).cvpId) {
        // Réponse directe de l'analyse
        analysisData = response as unknown as WorkingBackwardsAnalysis;
      }
      
      if (analysisData) {
        workingBackwardsStore.update(state => ({
          ...state,
          currentAnalysis: analysisData,
          currentStep: analysisData!.currentStep,
          postIts: [],
          loading: false
        }));
        
        return analysisData;
      } else {
        log.error("Translation: domains.workingBackwards.general.rPonseApiInvalideLorsDeL", null, { response });
        throw new Error('Erreur lors de la création de l\'analyse');
      }
    } catch (error) {
      log.error("Translation: domains.workingBackwards.general.erreurLorsDeLaCrAtionDe_", error, { request });
      
      // Si l'API n'est pas disponible, traiter comme une erreur temporaire
      const isApiNotAvailable = error instanceof Error && (
        error.message.includes('404') ||
        error.message.includes('Not Found') ||
        error.message.includes('fetch') ||
        error.message.includes('NETWORK_ERROR') ||
        error.message.includes('CORS') ||
        (typeof error === 'object' && error !== null && 'code' in error && error.code === 'NETWORK_ERROR')
      );
      
      workingBackwardsStore.update(state => ({
        ...state,
        loading: false,
        error: isApiNotAvailable ? 'API Working Backwards temporairement indisponible' : (error instanceof Error ? error.message : 'Erreur inconnue')
      }));
      return null;
    }
  },

  /**
   * Mettre à jour une analyse Working Backwards
   */
  async updateAnalysis(request: UpdateWorkingBackwardsAnalysisRequest): Promise<void> {
    workingBackwardsStore.update(state => ({ ...state, loading: true, error: null }));

    try {
      log.debug("Translation: domains.workingBackwards.general.miseJourDeLAnalyseWorking", { request });
      
      const response = await workingBackwardsService.updateAnalysis(request);
      
      // Vérifier si c'est une réponse avec structure ApiResponse ou directement l'objet
      let analysisData: WorkingBackwardsAnalysis | null = null;
      if (response && response.success && response.data) {
        // Structure ApiResponse
        analysisData = response.data;
      } else if (response && (response as any).id && (response as any).cvpId) {
        // Réponse directe de l'analyse
        analysisData = response as unknown as WorkingBackwardsAnalysis;
      }
      
      if (analysisData) {
        log.info('Analyse Working Backwards mise à jour', { analysisId: analysisData.id });
        
        workingBackwardsStore.update(state => ({
          ...state,
          currentAnalysis: analysisData,
          currentStep: analysisData!.currentStep,
          loading: false
        }));
      } else {
        log.error("Translation: domains.workingBackwards.general.rPonseApiInvalidePourMise", null, { response });
        throw new Error('Erreur lors de la mise à jour de l\'analyse');
      }
    } catch (error) {
      log.error("Translation: domains.workingBackwards.general.erreurLorsDeLaMiseJourDe", error, { request });
      workingBackwardsStore.update(state => ({
        ...state,
        loading: false,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      }));
    }
  },

  /**
   * Supprimer une analyse Working Backwards
   */
  async deleteAnalysis(id: string): Promise<void> {
    workingBackwardsStore.update(state => ({ ...state, loading: true, error: null }));

    try {
      log.debug("Translation: domains.workingBackwards.general.suppressionDeLAnalyseWorki", { analysisId: id });
      
      const response = await workingBackwardsService.deleteAnalysis(id);
      
      if (response.success) {
        log.info('Analyse Working Backwards supprimée', { analysisId: id });
        
        workingBackwardsStore.update(state => ({
          ...state,
          currentAnalysis: null,
          postIts: [],
          loading: false
        }));
      } else {
        throw new Error(response.message || 'Erreur lors de la suppression de l\'analyse');
      }
    } catch (error) {
      log.error("Translation: domains.workingBackwards.general.erreurLorsDeLaSuppression_", error, { analysisId: id });
      workingBackwardsStore.update(state => ({
        ...state,
        loading: false,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      }));
    }
  },

  // ============================================================================
  // GESTION DES POST-ITS
  // ============================================================================

  /**
   * Charger les post-its d'une analyse
   */
  async loadPostItsByAnalysisId(analysisId: string): Promise<void> {
    try {
      const response = await workingBackwardsService.getPostItsByAnalysisId(analysisId);
      
      if (response.success && response.data) {
        // IMPORTANT: Les données sont déjà triées par le backend
        // Pas besoin de re-trier pour éviter les incohérences
        
        workingBackwardsStore.update(state => ({
          ...state,
          postIts: response.data // Utiliser directement les données du backend
        }));
      } else {
        log.debug("Translation: domains.workingBackwards.general.aucunPostItTrouvPourCette", { analysisId });
        workingBackwardsStore.update(state => ({
          ...state,
          postIts: []
        }));
      }
    } catch (error) {
      log.error("Translation: domains.workingBackwards.general.erreurLorsDuChargementDes_", error, { analysisId });
      workingBackwardsStore.update(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      }));
    }
  },

  /**
   * Créer un nouveau post-it
   */
  async createPostIt(request: CreateWorkingBackwardsPostItRequest): Promise<WorkingBackwardsPostIt | null> {
    try {
      const response = await workingBackwardsService.createPostIt(request);
      
      // Vérifier si c'est une réponse avec structure ApiResponse ou directement l'objet
      let postItData: WorkingBackwardsPostIt | null = null;
      if (response && response.success && response.data) {
        // Structure ApiResponse
        postItData = response.data;
      } else if (response && (response as any).id && (response as any).content && (response as any).question) {
        // Réponse directe du post-it (vérifier les propriétés qui existent vraiment)
        postItData = response as unknown as WorkingBackwardsPostIt;
      }
      
      if (postItData) {
        log.info('Post-it créé', { postItId: postItData.id, analysisId: request.analysisId });
        
        workingBackwardsStore.update(state => {
          // Ajouter le nouveau post-it à la fin (il sera le plus récent)
          // Le backend maintient l'ordre chronologique
          return {
            ...state,
            postIts: [...state.postIts, postItData!]
          };
        });
        
        return postItData;
      } else {
        log.error("Translation: domains.workingBackwards.general.rPonseApiInvalidePourPost", null, { response });
        throw new Error("Translation: domains.workingBackwards.general.erreurLorsDeLaCrAtionDu_");
      }
    } catch (error) {
      log.error("Translation: domains.workingBackwards.general.erreurLorsDeLaCrAtionDu_", error, { request });
      workingBackwardsStore.update(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      }));
      return null;
    }
  },

  /**
   * Mettre à jour un post-it
   */
  async updatePostIt(request: UpdateWorkingBackwardsPostItRequest): Promise<void> {
    try {
      const response = await workingBackwardsService.updatePostIt(request);
      
      // Vérifier si c'est une réponse avec structure ApiResponse ou directement l'objet
      let postItData: WorkingBackwardsPostIt | null = null;
      if (response && response.success && response.data) {
        // Structure ApiResponse
        postItData = response.data;
      } else if (response && (response as any).id && (response as any).content && (response as any).question) {
        // Réponse directe du post-it (vérifier les propriétés qui existent vraiment)
        postItData = response as unknown as WorkingBackwardsPostIt;
      }
      
      if (postItData) {
        log.info('Post-it mis à jour', { postItId: postItData.id });
        
        workingBackwardsStore.update(state => ({
          ...state,
          postIts: state.postIts.map(postIt =>
            postIt.id === postItData!?.id ? postItData! : postIt
          )
        }));
      } else {
        log.error("Translation: domains.workingBackwards.general.rPonseApiInvalidePourMise", null, { response });
        throw new Error("Translation: domains.workingBackwards.general.erreurLorsDeLaMiseJourDu");
      }
    } catch (error) {
      log.error("Translation: domains.workingBackwards.general.erreurLorsDeLaMiseJourDu", error);
      workingBackwardsStore.update(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      }));
    }
  },

  /**
   * Supprimer un post-it
   */
  async deletePostIt(id: string): Promise<void> {
    try {
      const response = await workingBackwardsService.deletePostIt(id);
      
      log.debug('Réponse API delete post-it', { response, responseType: typeof response });
      
      // Pour les suppressions, l'API retourne généralement un 204 No Content
      // Ce qui se traduit par une réponse vide (null/undefined) côté client
      // C'est un succès normal pour une suppression
      log.info('Post-it supprimé (204 No Content)', { postItId: id });
      
      workingBackwardsStore.update(state => ({
        ...state,
        postIts: state.postIts.filter(postIt => postIt.id !== id)
      }));
    } catch (error) {
      log.error("Translation: domains.workingBackwards.general.erreurLorsDeLaSuppression_", error, { postItId: id });
      workingBackwardsStore.update(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      }));
    }
  },

  /**
   * Voter pour un post-it
   */
  async voteForPostIt(id: string): Promise<void> {
    try {
      const response = await workingBackwardsService.voteForPostIt(id);
      
      // Vérifier si c'est une réponse avec structure ApiResponse ou directement l'objet
      let postItData: WorkingBackwardsPostIt | null = null;
      if (response && response.success && response.data) {
        // Structure ApiResponse
        postItData = response.data;
      } else if (response && (response as any).id && (response as any).content && (response as any).question) {
        // Réponse directe du post-it (vérifier les propriétés qui existent vraiment)
        postItData = response as unknown as WorkingBackwardsPostIt;
      }
      
      if (postItData) {
        
        workingBackwardsStore.update(state => ({
          ...state,
          postIts: state.postIts.map(postIt =>
            postIt.id === postItData!?.id ? postItData! : postIt
          )
        }));
      } else {
        log.error("Translation: domains.workingBackwards.general.rPonseApiInvalidePourVote", null, { response });
        throw new Error("Translation: domains.workingBackwards.general.erreurLorsDuVote");
      }
    } catch (error) {
      log.error("Translation: domains.workingBackwards.general.erreurLorsDuVote", { error, postItId: id });
      workingBackwardsStore.update(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      }));
    }
  },

  /**
   * Retirer un vote d'un post-it
   */
  async unvoteForPostIt(id: string): Promise<void> {
    try {
      const response = await workingBackwardsService.unvoteForPostIt(id);
      
      // Vérifier si c'est une réponse avec structure ApiResponse ou directement l'objet
      let postItData: WorkingBackwardsPostIt | null = null;
      if (response && response.success && response.data) {
        // Structure ApiResponse
        postItData = response.data;
      } else if (response && (response as any).id && (response as any).content && (response as any).question) {
        // Réponse directe du post-it (vérifier les propriétés qui existent vraiment)
        postItData = response as unknown as WorkingBackwardsPostIt;
      }
      
      if (postItData) {
        
        workingBackwardsStore.update(state => ({
          ...state,
          postIts: state.postIts.map(postIt =>
            postIt.id === postItData!?.id ? postItData! : postIt
          )
        }));
      } else {
        log.error("Translation: domains.workingBackwards.general.rPonseApiInvalidePourRetr", null, { response });
        throw new Error("Translation: domains.workingBackwards.general.erreurLorsDuRetraitDuVote");
      }
    } catch (error) {
      log.error("Translation: domains.workingBackwards.general.erreurLorsDuRetraitDuVote", { error, postItId: id });
      workingBackwardsStore.update(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      }));
    }
  },

  // ============================================================================
  // ACTIONS LOCALES
  // ============================================================================

  /**
   * Changer l'étape courante
   */
  setCurrentStep(step: WorkingBackwardsQuestion): void {
    workingBackwardsStore.update(state => ({
      ...state,
      currentStep: step
    }));
  },

  /**
   * Basculer le mode édition
   */
  toggleEditMode(): void {
    workingBackwardsStore.update(state => ({
      ...state,
      editMode: !state.editMode
    }));
  },

  /**
   * Sélectionner un post-it
   */
  selectPostIt(postIt: WorkingBackwardsPostIt | null): void {
    workingBackwardsStore.update(state => ({
      ...state,
      selectedPostIt: postIt
    }));
  },

  /**
   * Effacer les erreurs
   */
  clearError(): void {
    workingBackwardsStore.update(state => ({
      ...state,
      error: null
    }));
  },

  /**
   * Réinitialiser le store
   */
  reset(): void {
    workingBackwardsStore.set(initialState);
  },

  /**
   * Réinitialiser pour une nouvelle CVP
   */
  resetForNewCvp(): void {
    workingBackwardsStore.update(state => ({
      ...state,
      currentAnalysis: null,
      postIts: [],
      loadedCvpId: null,
      error: null
    }));
  }
};