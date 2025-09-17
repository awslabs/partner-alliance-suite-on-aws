import { writable } from 'svelte/store';
import type {
  WorkingBackwardsAnalysis,
  WorkingBackwardsPostIt,
  PostItConnection,
  CreateWorkingBackwardsPostItRequest,
  UpdateWorkingBackwardsPostItRequest,
  CreateConnectionRequest
} from '$lib/types/domains.types';
import { workingBackwardsV2Service } from '$lib/services/working-backwards-v2.service';
import { logger } from '$lib/utils/logger';

// ============================================================================
// ÉTAT DU STORE
// ============================================================================

interface WorkingBackwardsV2State {
  // Analyse courante
  currentAnalysis: WorkingBackwardsAnalysis | null;
  
  // Données
  postIts: WorkingBackwardsPostIt[];
  connections: PostItConnection[];
  
  // États de chargement
  isLoading: boolean;
  isLoadingPostIts: boolean;
  isLoadingConnections: boolean;
  
  // Erreurs
  error: string | null;
  
  // Métadonnées
  lastUpdated: string | null;
}

const initialState: WorkingBackwardsV2State = {
  currentAnalysis: null,
  postIts: [],
  connections: [],
  isLoading: false,
  isLoadingPostIts: false,
  isLoadingConnections: false,
  error: null,
  lastUpdated: null
};

// ============================================================================
// STORE PRINCIPAL
// ============================================================================

export const workingBackwardsV2Store = writable<WorkingBackwardsV2State>(initialState);

// ============================================================================
// ACTIONS
// ============================================================================

export const workingBackwardsV2Actions = {
  // --------------------------------------------------------------------------
  // GESTION DES ERREURS
  // --------------------------------------------------------------------------

  setError(error: string | null) {
    workingBackwardsV2Store.update(state => ({
      ...state,
      error,
      isLoading: false,
      isLoadingPostIts: false,
      isLoadingConnections: false
    }));
  },

  clearError() {
    workingBackwardsV2Store.update(state => ({
      ...state,
      error: null
    }));
  },

  // --------------------------------------------------------------------------
  // ANALYSES
  // --------------------------------------------------------------------------

  async loadAnalysisByCvpId(cvpId: string): Promise<WorkingBackwardsAnalysis | null> {
    try {
      workingBackwardsV2Store.update(state => ({
        ...state,
        isLoading: true,
        error: null
      }));

      const analysis = await workingBackwardsV2Service.getAnalysisByCvpId(cvpId);
      
      workingBackwardsV2Store.update(state => ({
        ...state,
        currentAnalysis: analysis,
        isLoading: false,
        lastUpdated: new Date().toISOString()
      }));

      // Si une analyse existe, charger ses données
      if (analysis) {
        await Promise.all([
          this.loadPostItsByAnalysisId(analysis.id),
          this.loadConnectionsByAnalysisId(analysis.id)
        ]);
      }

      return analysis;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDuChargementDeL') + analyse', error);
      this.setError(error.message || 'Erreur lors du chargement de l\'analyse');
      return null;
    }
  },

  async createAnalysis(request: {
    cvpId: string;
    title: string;
    description?: string;
  }): Promise<WorkingBackwardsAnalysis | null> {
    try {
      workingBackwardsV2Store.update(state => ({
        ...state,
        isLoading: true,
        error: null
      }));

      const analysis = await workingBackwardsV2Service.createAnalysis(request);
      
      workingBackwardsV2Store.update(state => ({
        ...state,
        currentAnalysis: analysis,
        postIts: [],
        connections: [],
        isLoading: false,
        lastUpdated: new Date().toISOString()
      }));

      return analysis;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDeLaCreationDeL') + analyse', error);
      this.setError(error.message || 'Erreur lors de la création de l\'analyse');
      return null;
    }
  },

  async updateAnalysis(updates: Partial<WorkingBackwardsAnalysis>): Promise<WorkingBackwardsAnalysis | null> {
    try {
      let currentAnalysis: WorkingBackwardsAnalysis | null = null;
      
      workingBackwardsV2Store.update(state => {
        currentAnalysis = state.currentAnalysis;
        return state;
      });

      if (!currentAnalysis) {
        throw new Error('Aucune analyse courante');
      }

      const updatedAnalysis = await workingBackwardsV2Service.updateAnalysis((currentAnalysis as WorkingBackwardsAnalysis).id, updates);
      
      workingBackwardsV2Store.update(state => ({
        ...state,
        currentAnalysis: updatedAnalysis,
        lastUpdated: new Date().toISOString()
      }));

      return updatedAnalysis;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDeLaMiseAJourDeL') + analyse', error);
      this.setError(error.message || 'Erreur lors de la mise à jour de l\'analyse');
      return null;
    }
  },

  async deleteAnalysis(): Promise<boolean> {
    try {
      let currentAnalysis: WorkingBackwardsAnalysis | null = null;
      
      workingBackwardsV2Store.update(state => {
        currentAnalysis = state.currentAnalysis;
        return state;
      });

      if (!currentAnalysis) {
        throw new Error('Aucune analyse courante');
      }

      await workingBackwardsV2Service.deleteAnalysis((currentAnalysis as WorkingBackwardsAnalysis).id);
      
      // Reset du store
      workingBackwardsV2Store.set(initialState);

      return true;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDeLaSuppressionDeL') + analyse', error);
      this.setError(error.message || 'Erreur lors de la suppression de l\'analyse');
      return false;
    }
  },

  // --------------------------------------------------------------------------
  // POST-ITS
  // --------------------------------------------------------------------------

  async loadPostItsByAnalysisId(analysisId: string): Promise<WorkingBackwardsPostIt[]> {
    try {
      workingBackwardsV2Store.update(state => ({
        ...state,
        isLoadingPostIts: true,
        error: null
      }));

      const postIts = await workingBackwardsV2Service.getPostItsByAnalysisId(analysisId);
      
      workingBackwardsV2Store.update(state => ({
        ...state,
        postIts,
        isLoadingPostIts: false,
        lastUpdated: new Date().toISOString()
      }));

      return postIts;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDuChargementDesPostIts'), error);
      this.setError(error.message || 'Erreur lors du chargement des post-its');
      return [];
    }
  },

  async createPostIt(request: CreateWorkingBackwardsPostItRequest): Promise<WorkingBackwardsPostIt | null> {
    try {
      const postIt = await workingBackwardsV2Service.createPostIt(request);
      
      workingBackwardsV2Store.update(state => ({
        ...state,
        postIts: [...state.postIts, postIt],
        lastUpdated: new Date().toISOString()
      }));

      return postIt;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDeLaCreationDuPostIt'), error);
      this.setError(error.message || 'Erreur lors de la création du post-it');
      return null;
    }
  },

  async updatePostIt(request: UpdateWorkingBackwardsPostItRequest): Promise<WorkingBackwardsPostIt | null> {
    try {
      const updatedPostIt = await workingBackwardsV2Service.updatePostIt(request);
      
      workingBackwardsV2Store.update(state => ({
        ...state,
        postIts: state.postIts.map(p => p.id === updatedPostIt.id ? updatedPostIt : p),
        lastUpdated: new Date().toISOString()
      }));

      return updatedPostIt;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDeLaMiseAJourDuPostIt'), error);
      this.setError(error.message || 'Erreur lors de la mise à jour du post-it');
      return null;
    }
  },

  async deletePostIt(postItId: string): Promise<boolean> {
    try {
      await workingBackwardsV2Service.deletePostIt(postItId);
      
      workingBackwardsV2Store.update(state => ({
        ...state,
        postIts: state.postIts.filter(p => p.id !== postItId),
        // Supprimer aussi les connexions liées
        connections: state.connections.filter(c => 
          c.sourceId !== postItId && c.targetId !== postItId
        ),
        lastUpdated: new Date().toISOString()
      }));

      return true;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDeLaSuppressionDuPostIt'), error);
      this.setError(error.message || 'Erreur lors de la suppression du post-it');
      return false;
    }
  },

  async voteForPostIt(postItId: string): Promise<WorkingBackwardsPostIt | null> {
    try {
      const updatedPostIt = await workingBackwardsV2Service.voteForPostIt(postItId);
      
      workingBackwardsV2Store.update(state => ({
        ...state,
        postIts: state.postIts.map(p => p.id === updatedPostIt.id ? updatedPostIt : p),
        lastUpdated: new Date().toISOString()
      }));

      return updatedPostIt;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDuVote'), error);
      this.setError(error.message || 'Erreur lors du vote');
      return null;
    }
  },

  async unvoteForPostIt(postItId: string): Promise<WorkingBackwardsPostIt | null> {
    try {
      const updatedPostIt = await workingBackwardsV2Service.unvoteForPostIt(postItId);
      
      workingBackwardsV2Store.update(state => ({
        ...state,
        postIts: state.postIts.map(p => p.id === updatedPostIt.id ? updatedPostIt : p),
        lastUpdated: new Date().toISOString()
      }));

      return updatedPostIt;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDuRetraitDeVote'), error);
      this.setError(error.message || 'Erreur lors du retrait de vote');
      return null;
    }
  },

  // --------------------------------------------------------------------------
  // CONNEXIONS
  // --------------------------------------------------------------------------

  async loadConnectionsByAnalysisId(analysisId: string): Promise<PostItConnection[]> {
    try {
      workingBackwardsV2Store.update(state => ({
        ...state,
        isLoadingConnections: true,
        error: null
      }));

      const connections = await workingBackwardsV2Service.getConnectionsByAnalysisId(analysisId);
      
      workingBackwardsV2Store.update(state => ({
        ...state,
        connections,
        isLoadingConnections: false,
        lastUpdated: new Date().toISOString()
      }));

      return connections;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDuChargementDesConnexions'), error);
      this.setError(error.message || 'Erreur lors du chargement des connexions');
      return [];
    }
  },

  async createConnection(request: CreateConnectionRequest): Promise<PostItConnection | null> {
    try {
      // Validation côté client avant envoi
      let postIts: WorkingBackwardsPostIt[] = [];
      let connections: PostItConnection[] = [];
      
      workingBackwardsV2Store.update(state => {
        postIts = state.postIts;
        connections = state.connections;
        return state;
      });

      const sourcePostIt = postIts.find(p => p.id === request.sourceId);
      const targetPostIt = postIts.find(p => p.id === request.targetId);

      if (!sourcePostIt || !targetPostIt) {
        throw new Error('Post-its source ou cible introuvables');
      }

      const validation = workingBackwardsV2Service.validateConnection(
        sourcePostIt,
        targetPostIt,
        connections
      );

      if (!validation.valid) {
        throw new Error(validation.reason || 'Connexion invalide');
      }

      const connection = await workingBackwardsV2Service.createConnection(request);
      
      workingBackwardsV2Store.update(state => ({
        ...state,
        connections: [...state.connections, connection],
        lastUpdated: new Date().toISOString()
      }));

      return connection;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDeLaCreationDeLaConnexion'), error);
      this.setError(error.message || 'Erreur lors de la création de la connexion');
      return null;
    }
  },

  async deleteConnection(connectionId: string): Promise<boolean> {
    try {
      await workingBackwardsV2Service.deleteConnection(connectionId);
      
      workingBackwardsV2Store.update(state => ({
        ...state,
        connections: state.connections.filter(c => c.id !== connectionId),
        lastUpdated: new Date().toISOString()
      }));

      return true;
    } catch (error: any) {
      logger.error($t('states.erreurLorsDeLaSuppressionDeLaConnexion'), error);
      this.setError(error.message || 'Erreur lors de la suppression de la connexion');
      return false;
    }
  },

  // --------------------------------------------------------------------------
  // UTILITAIRES
  // --------------------------------------------------------------------------

  resetForNewCvp() {
    workingBackwardsV2Store.set(initialState);
  },

  // Obtenir l'état actuel du store (utile pour les composants)
  getCurrentState(): WorkingBackwardsV2State {
    let currentState: WorkingBackwardsV2State = initialState;
    workingBackwardsV2Store.update(state => {
      currentState = state;
      return state;
    });
    return currentState;
  }
};

// ============================================================================
// EXPORTS
// ============================================================================

export { workingBackwardsV2Store as default };