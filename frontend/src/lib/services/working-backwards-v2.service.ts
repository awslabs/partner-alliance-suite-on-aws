import type {
  WorkingBackwardsAnalysis,
  WorkingBackwardsPostIt,
  CreateWorkingBackwardsAnalysisRequest,
  UpdateWorkingBackwardsAnalysisRequest,
  CreateWorkingBackwardsPostItRequest,
  UpdateWorkingBackwardsPostItRequest,
  CreateConnectionRequest,
  PostItConnection
} from '$lib/types/domains.types';

interface DeleteConnectionRequest {
  connectionId: string;
}

// Utilitaires temporaires pour les connexions
class ConnectionUtils {
  static calculateMidpoint(from: any, to: any) {
    return {
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2
    };
  }

  static isValidConnection(sourceQuestion: string, targetQuestion: string): boolean {
    // Logique de validation des connexions entre questions
    // Pour l'instant, on autorise toutes les connexions
    return true;
  }
}
import { apiService } from './api.service';
import { logger } from '$lib/utils/logger';

// Flag pour utiliser le service mock en développement
const USE_MOCK_SERVICE = true; // Changer à false quand le backend sera prêt

// Mock data simple pour le développement
let mockAnalyses: WorkingBackwardsAnalysis[] = [];
let mockPostIts: WorkingBackwardsPostIt[] = [];
let mockConnections: PostItConnection[] = [];

// Utilitaires mock
function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

function getMockAnalysisByCvpId(cvpId: string): WorkingBackwardsAnalysis | null {
  return mockAnalyses.find(a => a.cvpId === cvpId) || null;
}

function createMockAnalysis(request: { cvpId: string; title: string; description?: string }): WorkingBackwardsAnalysis {
  const analysis: WorkingBackwardsAnalysis = {
    id: generateId(),
    cvpId: request.cvpId,
    title: request.title,
    description: request.description || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    postIts: [],
    connections: [],
    currentStep: 'customer',
    isCompleted: false
  };
  mockAnalyses.push(analysis);
  return analysis;
}

/**
 * Service pour l'API Working Backwards V2
 */
export class WorkingBackwardsV2Service {
  private readonly baseUrl = '/working-backwards-v2';

  // ============================================================================
  // ANALYSES
  // ============================================================================

  /**
   * Obtenir une analyse par ID de CVP
   */
  async getAnalysisByCvpId(cvpId: string): Promise<WorkingBackwardsAnalysis | null> {
    if (USE_MOCK_SERVICE) {
      return getMockAnalysisByCvpId(cvpId);
    }

    try {
      const response = await apiService.get(`${this.baseUrl}/analysis/cvp/${cvpId}`);
      return response.data || null;
    } catch (error: any) {
      if (error.status === 404) {
        return null;
      }
      logger.error($t('states.erreurLorsDeLaRecuperationDeL') + analyse', error);
      throw error;
    }
  }

  /**
   * Créer une nouvelle analyse
   */
  async createAnalysis(request: {
    cvpId: string;
    title: string;
    description?: string;
  }): Promise<WorkingBackwardsAnalysis> {
    if (USE_MOCK_SERVICE) {
      return createMockAnalysis(request);
    }

    try {
      const response = await apiService.post(`${this.baseUrl}/analysis`, request);
      return response.data;
    } catch (error) {
      logger.error($t('states.erreurLorsDeLaCreationDeL') + analyse', error);
      throw error;
    }
  }

  /**
   * Mettre à jour une analyse
   */
  async updateAnalysis(
    analysisId: string,
    updates: Partial<WorkingBackwardsAnalysis>
  ): Promise<WorkingBackwardsAnalysis> {
    if (USE_MOCK_SERVICE) {
      const analysisIndex = mockAnalyses.findIndex(a => a.id === analysisId);
      if (analysisIndex === -1) {
        throw new Error('Analyse introuvable');
      }

      mockAnalyses[analysisIndex] = {
        ...mockAnalyses[analysisIndex],
        ...updates,
        updatedAt: new Date().toISOString()
      };

      return mockAnalyses[analysisIndex];
    }

    try {
      const response = await apiService.put(`${this.baseUrl}/analysis/${analysisId}`, updates);
      return response.data;
    } catch (error) {
      logger.error($t('states.erreurLorsDeLaMiseAJourDeL') + analyse', error);
      throw error;
    }
  }

  /**
   * Supprimer une analyse
   */
  async deleteAnalysis(analysisId: string): Promise<{ success: boolean }> {
    if (USE_MOCK_SERVICE) {
      const analysisIndex = mockAnalyses.findIndex(a => a.id === analysisId);
      if (analysisIndex === -1) {
        throw new Error('Analyse introuvable');
      }

      mockAnalyses.splice(analysisIndex, 1);
      mockPostIts = mockPostIts.filter(p => p.analysisId !== analysisId);
      mockConnections = mockConnections.filter(c => c.analysisId !== analysisId);

      return { success: true };
    }

    try {
      await apiService.delete(`${this.baseUrl}/analysis/${analysisId}`);
      return { success: true };
    } catch (error) {
      logger.error($t('states.erreurLorsDeLaSuppressionDeL') + analyse', error);
      throw error;
    }
  }

  // ============================================================================
  // POST-ITS
  // ============================================================================

  /**
   * Obtenir tous les post-its d'une analyse
   */
  async getPostItsByAnalysisId(analysisId: string): Promise<WorkingBackwardsPostIt[]> {
    if (USE_MOCK_SERVICE) {
      return mockPostIts.filter(p => p.analysisId === analysisId);
    }

    try {
      const response = await apiService.get(`${this.baseUrl}/analysis/${analysisId}/postits`);
      return response.data || [];
    } catch (error) {
      logger.error($t('states.erreurLorsDeLaRecuperationDesPostIts'), error);
      throw error;
    }
  }

  /**
   * Créer un nouveau post-it
   */
  async createPostIt(request: CreateWorkingBackwardsPostItRequest): Promise<WorkingBackwardsPostIt> {
    if (USE_MOCK_SERVICE) {
      const postIt: WorkingBackwardsPostIt = {
        id: generateId(),
        analysisId: request.analysisId,
        content: request.content,
        question: request.question,
        position: request.position,
        votes: 0,
        connections: [],
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: [],
        connectionsLeft: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      mockPostIts.push(postIt);
      return postIt;
    }

    try {
      const response = await apiService.post(`${this.baseUrl}/postit`, request);
      return response.data;
    } catch (error) {
      logger.error($t('states.erreurLorsDeLaCreationDuPostIt'), error);
      throw error;
    }
  }

  /**
   * Mettre à jour un post-it
   */
  async updatePostIt(request: UpdateWorkingBackwardsPostItRequest): Promise<WorkingBackwardsPostIt> {
    if (USE_MOCK_SERVICE) {
      const postItIndex = mockPostIts.findIndex(p => p.id === request.id);
      if (postItIndex === -1) {
        throw new Error('Post-it introuvable');
      }

      mockPostIts[postItIndex] = {
        ...mockPostIts[postItIndex],
        ...request,
        updatedAt: new Date().toISOString()
      };

      return mockPostIts[postItIndex];
    }

    try {
      const response = await apiService.put(`${this.baseUrl}/postit/${request.id}`, request);
      return response.data;
    } catch (error) {
      logger.error($t('states.erreurLorsDeLaMiseAJourDuPostIt'), error);
      throw error;
    }
  }

  /**
   * Supprimer un post-it
   */
  async deletePostIt(postItId: string): Promise<{ success: boolean }> {
    if (USE_MOCK_SERVICE) {
      const postItIndex = mockPostIts.findIndex(p => p.id === postItId);
      if (postItIndex === -1) {
        throw new Error('Post-it introuvable');
      }

      mockPostIts.splice(postItIndex, 1);
      mockConnections = mockConnections.filter(c =>
        c.sourceId !== postItId && c.targetId !== postItId
      );

      return { success: true };
    }

    try {
      await apiService.delete(`${this.baseUrl}/postit/${postItId}`);
      return { success: true };
    } catch (error) {
      logger.error($t('states.erreurLorsDeLaSuppressionDuPostIt'), error);
      throw error;
    }
  }

  /**
   * Voter pour un post-it
   */
  async voteForPostIt(postItId: string): Promise<WorkingBackwardsPostIt> {
    if (USE_MOCK_SERVICE) {
      const postItIndex = mockPostIts.findIndex(p => p.id === postItId);
      if (postItIndex === -1) {
        throw new Error('Post-it introuvable');
      }

      mockPostIts[postItIndex] = {
        ...mockPostIts[postItIndex],
        votes: mockPostIts[postItIndex].votes + 1,
        updatedAt: new Date().toISOString()
      };

      return mockPostIts[postItIndex];
    }

    try {
      const response = await apiService.post(`${this.baseUrl}/postit/${postItId}/vote`);
      return response.data;
    } catch (error) {
      logger.error($t('states.erreurLorsDuVote'), error);
      throw error;
    }
  }

  /**
   * Retirer un vote d'un post-it
   */
  async unvoteForPostIt(postItId: string): Promise<WorkingBackwardsPostIt> {
    if (USE_MOCK_SERVICE) {
      const postItIndex = mockPostIts.findIndex(p => p.id === postItId);
      if (postItIndex === -1) {
        throw new Error('Post-it introuvable');
      }

      mockPostIts[postItIndex] = {
        ...mockPostIts[postItIndex],
        votes: Math.max(0, mockPostIts[postItIndex].votes - 1),
        updatedAt: new Date().toISOString()
      };

      return mockPostIts[postItIndex];
    }

    try {
      const response = await apiService.delete(`${this.baseUrl}/postit/${postItId}/vote`);
      return response.data;
    } catch (error) {
      logger.error($t('states.erreurLorsDuRetraitDeVote'), error);
      throw error;
    }
  }

  // ============================================================================
  // CONNEXIONS
  // ============================================================================

  /**
   * Obtenir toutes les connexions d'une analyse
   */
  async getConnectionsByAnalysisId(analysisId: string): Promise<PostItConnection[]> {
    if (USE_MOCK_SERVICE) {
      return mockConnections.filter(c => c.analysisId === analysisId);
    }

    try {
      const response = await apiService.get(`${this.baseUrl}/analysis/${analysisId}/connections`);
      return response.data || [];
    } catch (error) {
      logger.error($t('states.erreurLorsDeLaRecuperationDesConnexions'), error);
      throw error;
    }
  }

  /**
   * Créer une nouvelle connexion
   */
  async createConnection(request: CreateConnectionRequest): Promise<PostItConnection> {
    if (USE_MOCK_SERVICE) {
      const connection: PostItConnection = {
        id: generateId(),
        analysisId: request.analysisId,
        sourceId: request.sourceId,
        targetId: request.targetId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      mockConnections.push(connection);
      return connection;
    }

    try {
      const response = await apiService.post(`${this.baseUrl}/connection`, request);
      return response.data;
    } catch (error) {
      logger.error($t('states.erreurLorsDeLaCreationDeLaConnexion'), error);
      throw error;
    }
  }

  /**
   * Supprimer une connexion
   */
  async deleteConnection(connectionId: string): Promise<{ success: boolean }> {
    if (USE_MOCK_SERVICE) {
      const connectionIndex = mockConnections.findIndex(c => c.id === connectionId);
      if (connectionIndex === -1) {
        throw new Error('Connexion introuvable');
      }

      mockConnections.splice(connectionIndex, 1);
      return { success: true };
    }

    try {
      await apiService.delete(`${this.baseUrl}/connection/${connectionId}`);
      return { success: true };
    } catch (error) {
      logger.error($t('states.erreurLorsDeLaSuppressionDeLaConnexion'), error);
      throw error;
    }
  }

  // ============================================================================
  // UTILITAIRES
  // ============================================================================

  /**
   * Valider une connexion avant création
   */
  validateConnection(
    sourcePostIt: WorkingBackwardsPostIt,
    targetPostIt: WorkingBackwardsPostIt,
    existingConnections: PostItConnection[]
  ): { valid: boolean; reason?: string } {
    // Vérifier que les post-its sont différents
    if (sourcePostIt.id === targetPostIt.id) {
      return { valid: false, reason: $t('common.unPostItNePeutPasSeConnecterALuiMeme') };
    }

    // Vérifier que la connexion n'existe pas déjà
    const existingConnection = existingConnections.find(c =>
      c.sourceId === sourcePostIt.id && c.targetId === targetPostIt.id
    );
    if (existingConnection) {
      return { valid: false, reason: $t('common.cetteConnexionExisteDeja') };
    }

    // Vérifier les règles métier avec ConnectionUtils
    if (!ConnectionUtils.isValidConnection(sourcePostIt.question, targetPostIt.question)) {
      return {
        valid: false,
        reason: `Connexion non autorisée entre ${sourcePostIt.question} et ${targetPostIt.question}`
      };
    }

    return { valid: true };
  }
}

// Instance singleton
export const workingBackwardsV2Service = new WorkingBackwardsV2Service();