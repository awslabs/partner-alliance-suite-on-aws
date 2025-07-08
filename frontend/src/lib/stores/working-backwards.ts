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
      console.log('ℹ️ Analyse Working Backwards déjà chargée pour CVP:', cvpId);
      return;
    }

    if (currentState.loading) {
      console.log('⏳ Chargement déjà en cours pour CVP:', cvpId);
      return;
    }

    workingBackwardsStore.update(state => ({
      ...state,
      loading: true,
      error: null,
      loadedCvpId: cvpId
    }));

    try {
      console.log('🔄 Chargement de l\'analyse Working Backwards pour CVP:', cvpId);
      
      const response = await workingBackwardsService.getAnalysisByCvpId(cvpId);
      
      // Vérifier si la réponse est valide
      if (response && response.success && response.data) {
        console.log('✅ Analyse Working Backwards chargée:', response.data);
        
        // Charger aussi les post-its
        await workingBackwardsActions.loadPostItsByAnalysisId(response.data.id);
        
        workingBackwardsStore.update(state => ({
          ...state,
          currentAnalysis: response.data,
          currentStep: response.data?.currentStep || 'customer',
          loading: false,
          loadedCvpId: cvpId
        }));
      } else {
        console.log('ℹ️ Aucune analyse Working Backwards trouvée pour cette CVP (réponse:', response, ')');
        workingBackwardsStore.update(state => ({
          ...state,
          currentAnalysis: null,
          postIts: [],
          loading: false,
          loadedCvpId: cvpId
        }));
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement de l\'analyse Working Backwards:', error);
      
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
        console.log('ℹ️ API Working Backwards pas encore disponible, traitement comme "pas d\'analyse"');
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
      console.log('🔄 Création d\'une nouvelle analyse Working Backwards:', request);
      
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
        console.log('✅ Analyse Working Backwards créée:', analysisData);
        
        workingBackwardsStore.update(state => ({
          ...state,
          currentAnalysis: analysisData,
          currentStep: analysisData!.currentStep,
          postIts: [],
          loading: false
        }));
        
        return analysisData;
      } else {
        console.error('❌ Réponse API invalide:', response);
        throw new Error('Erreur lors de la création de l\'analyse');
      }
    } catch (error) {
      console.error('❌ Erreur lors de la création de l\'analyse Working Backwards:', error);
      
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
      console.log('🔄 Mise à jour de l\'analyse Working Backwards:', request);
      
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
        console.log('✅ Analyse Working Backwards mise à jour:', analysisData);
        
        workingBackwardsStore.update(state => ({
          ...state,
          currentAnalysis: analysisData,
          currentStep: analysisData!.currentStep,
          loading: false
        }));
      } else {
        console.error('❌ Réponse API invalide pour mise à jour analyse:', response);
        throw new Error('Erreur lors de la mise à jour de l\'analyse');
      }
    } catch (error) {
      console.error('❌ Erreur lors de la mise à jour de l\'analyse Working Backwards:', error);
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
      console.log('🔄 Suppression de l\'analyse Working Backwards:', id);
      
      const response = await workingBackwardsService.deleteAnalysis(id);
      
      if (response.success) {
        console.log('✅ Analyse Working Backwards supprimée');
        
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
      console.error('❌ Erreur lors de la suppression de l\'analyse Working Backwards:', error);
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
      console.log('🔄 Chargement des post-its pour l\'analyse:', analysisId);
      
      const response = await workingBackwardsService.getPostItsByAnalysisId(analysisId);
      
      if (response.success && response.data) {
        console.log('✅ [Store] Post-its chargés:', response.data);
        console.log('🔍 [Store] Post-its avec connectionsRight:', response.data.filter((p: any) => p.connectionsRight && p.connectionsRight.length > 0));
        console.log('🔍 [Store] Détail des connexions par post-it:');
        response.data.forEach((postIt: any) => {
          if (postIt.connectionsRight && postIt.connectionsRight.length > 0) {
            console.log(`  - Post-it ${postIt.id}: connectionsRight =`, postIt.connectionsRight);
          }
        });
        
        workingBackwardsStore.update(state => ({
          ...state,
          postIts: response.data
        }));
      } else {
        console.log('ℹ️ Aucun post-it trouvé pour cette analyse');
        workingBackwardsStore.update(state => ({
          ...state,
          postIts: []
        }));
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement des post-its:', error);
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
      console.log('🔄 Création d\'un nouveau post-it:', request);
      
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
        console.log('✅ Post-it créé:', postItData);
        
        workingBackwardsStore.update(state => ({
          ...state,
          postIts: [...state.postIts, postItData!]
        }));
        
        return postItData;
      } else {
        console.error('❌ Réponse API invalide pour post-it:', response);
        throw new Error('Erreur lors de la création du post-it');
      }
    } catch (error) {
      console.error('❌ Erreur lors de la création du post-it:', error);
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
      console.log('🔄 Mise à jour du post-it:', request);
      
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
        console.log('✅ Post-it mis à jour:', postItData);
        
        workingBackwardsStore.update(state => ({
          ...state,
          postIts: state.postIts.map(postIt =>
            postIt.id === postItData!.id ? postItData! : postIt
          )
        }));
      } else {
        console.error('❌ Réponse API invalide pour mise à jour post-it:', response);
        throw new Error('Erreur lors de la mise à jour du post-it');
      }
    } catch (error) {
      console.error('❌ Erreur lors de la mise à jour du post-it:', error);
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
      console.log('🔄 Suppression du post-it:', id);
      
      const response = await workingBackwardsService.deletePostIt(id);
      
      console.log('🔍 Réponse API deletePostIt:', response, 'Type:', typeof response);
      
      // Pour les suppressions, l'API retourne généralement un 204 No Content
      // Ce qui se traduit par une réponse vide (null/undefined) côté client
      // C'est un succès normal pour une suppression
      console.log('✅ Post-it supprimé (204 No Content)');
      
      workingBackwardsStore.update(state => ({
        ...state,
        postIts: state.postIts.filter(postIt => postIt.id !== id)
      }));
    } catch (error) {
      console.error('❌ Erreur lors de la suppression du post-it:', error);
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
      console.log('🔄 Vote pour le post-it:', id);
      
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
        console.log('✅ Vote ajouté:', postItData);
        
        workingBackwardsStore.update(state => ({
          ...state,
          postIts: state.postIts.map(postIt =>
            postIt.id === postItData!.id ? postItData! : postIt
          )
        }));
      } else {
        console.error('❌ Réponse API invalide pour vote:', response);
        throw new Error('Erreur lors du vote');
      }
    } catch (error) {
      console.error('❌ Erreur lors du vote:', error);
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
      console.log('🔄 Retrait du vote pour le post-it:', id);
      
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
        console.log('✅ Vote retiré:', postItData);
        
        workingBackwardsStore.update(state => ({
          ...state,
          postIts: state.postIts.map(postIt =>
            postIt.id === postItData!.id ? postItData! : postIt
          )
        }));
      } else {
        console.error('❌ Réponse API invalide pour retrait vote:', response);
        throw new Error('Erreur lors du retrait du vote');
      }
    } catch (error) {
      console.error('❌ Erreur lors du retrait du vote:', error);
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