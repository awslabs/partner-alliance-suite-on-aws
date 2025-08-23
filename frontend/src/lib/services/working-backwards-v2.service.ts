import type {
  WorkingBackwardsAnalysis as WorkingBackwardsAnalysisV2,
  WorkingBackwardsPostIt as WorkingBackwardsPostItV2,
  CreateWorkingBackwardsAnalysisRequest as CreatePostItV2Request,
  UpdateWorkingBackwardsAnalysisRequest as UpdatePostItV2Request
} from '$lib/types/domains.types';

// Types temporaires pour les connexions (à définir plus tard)
interface PostItConnection {
  id: string;
  fromPostItId: string;
  toPostItId: string;
  analysisId: string;
}

interface CreateConnectionRequest {
  fromPostItId: string;
  toPostItId: string;
  analysisId: string;
}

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
}
import { apiService } from './api.service';
import { logger } from '$lib/utils/logger';

// Flag pour utiliser le service mock en développement
const USE_MOCK_SERVICE = true; // Changer à false quand le backend sera prêt

// Mock data simple pour le développement
let mockAnalyses: WorkingBackwardsAnalysisV2[] = [];
let mockPostIts: WorkingBackwardsPostItV2[] = [];
let mockConnections: PostItConnection[] = [];

// Utilitaires mock
function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

function getMockAnalysisByCvpId(cvpId: string): WorkingBackwardsAnalysisV2 | null {
  return mockAnalyses.find(a => a.cvpId === cvpId) || null;
}

function createMockAnalysis(request: { cvpId: string; title: string; description?: string }): WorkingBackwardsAnalysisV2 {
  const analysis: WorkingBackwardsAnalysisV2 = {
    id: generateId(),
    cvpId: request.cvpId,
    title: request.title,
    description: request.description || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    postIts: [],
    connections: []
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
  async getAnalysisByCvpId(cvpId: string): Promise<WorkingBackwardsAnalysisV2 | null> {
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
      logger.error('Erreur lors de la récupération de l\'analyse', error);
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
  }): Promise<WorkingBackwardsAnalysisV2> {
    if (USE_MOCK_SERVICE) {
      return createMockAnalysis(request);
    }

    try {
      const response = await apiService.post(`${this.baseUrl}/analysis`, request);
      return response.data;
    } catch (error) {
      logger.error('Erreur lors de la création de l\'analyse', error);
      throw error;
    }
  }

  /**
   * Mettre à jour une analyse
   */
  async updateAnalysis(
    analysisId: string,
    updates: Partial<WorkingBackwardsAnalysisV2>
  ): Promise<WorkingBackwardsAnalysisV2> {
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
      logger.error('Erreur lors de la mise à jour de l\'analyse', error);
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
      logger.error('Erreur lors de la suppression de l\'analyse', error);
      throw error;
    }
  }

  // ============================================================================
  // POST-ITS
  // ============================================================================

  /**
   * Obtenir tous les post-its d'une analyse
   */
  async getPostItsByAnalysisId(analysisId: string): Promise<WorkingBackwardsPostItV2[]> {
    if (USE_MOCK_SERVICE) {
      return mockPostIts.filter(p => p.analysisId === analysisId);
    }

    try {
      const response = await apiService.get(`${this.baseUrl}/analysis/${analysisId}/postits`);
      return response.data || [];
    } catch (error) {
      logger.error('Erreur lors de la récupération des post-its', error);
      throw error;
    }
  }

  /**
   * Créer un nouveau post-it
   */
  async createPostIt(request: CreatePostItV2Request): Promise<WorkingBackwardsPostItV2> {
    if (USE_MOCK_SERVICE) {
      const postIt: WorkingBackwardsPostItV2 = {
        id: generateId(),
        analysisId: request.analysisId,
        content: request.content,
        question: request.question,
        position: request.position,
        votes: 0,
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
      logger.error('Erreur lors de la création du post-it', error);
      throw error;
    }
  }

  /**
   * Mettre à jour un post-it
   */
  async updatePostIt(request: UpdatePostItV2Request): Promise<WorkingBackwardsPostItV2> {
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
      logger.error('Erreur lors de la mise à jour du post-it', error);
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
      logger.error('Erreur lors de la suppression du post-it', error);
      throw error;
    }
  }

  /**
   * Voter pour un post-it
   */
  async voteForPostIt(postItId: string): Promise<WorkingBackwardsPostItV2> {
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
      logger.error('Erreur lors du vote', error);
      throw error;
    }
  }

  /**
   * Retirer un vote d'un post-it
   */
  async unvoteForPostIt(postItId: string): Promise<WorkingBackwardsPostItV2> {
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
      logger.error('Erreur lors du retrait de vote', error);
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
      logger.error('Erreur lors de la récupération des connexions', error);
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
        createdAt: new Date().toISOString()
      };

      mockConnections.push(connection);
      return connection;
    }

    try {
      const response = await apiService.post(`${this.baseUrl}/connection`, request);
      return response.data;
    } catch (error) {
      logger.error('Erreur lors de la création de la connexion', error);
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
      logger.error('Erreur lors de la suppression de la connexion', error);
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
    sourcePostIt: WorkingBackwardsPostItV2,
    targetPostIt: WorkingBackwardsPostItV2,
    existingConnections: PostItConnection[]
  ): { valid: boolean; reason?: string } {
    // Vérifier que les post-its sont différents
    if (sourcePostIt.id === targetPostIt.id) {
      return { valid: false, reason: 'Un post-it ne peut pas se connecter à lui-même' };
    }

    // Vérifier que la connexion n'existe pas déjà
    const existingConnection = existingConnections.find(c =>
      c.sourceId === sourcePostIt.id && c.targetId === targetPostIt.id
    );
    if (existingConnection) {
      return { valid: false, reason: 'Cette connexion existe déjà' };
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