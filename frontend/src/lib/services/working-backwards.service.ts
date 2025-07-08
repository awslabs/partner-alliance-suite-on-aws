import type { 
  WorkingBackwardsAnalysis, 
  WorkingBackwardsPostIt,
  CreateWorkingBackwardsAnalysisRequest,
  UpdateWorkingBackwardsAnalysisRequest,
  CreateWorkingBackwardsPostItRequest,
  UpdateWorkingBackwardsPostItRequest
} from '$lib/types/domains.types';
import { apiService } from './api.service';

export class WorkingBackwardsService {
  private baseUrl = '/working-backwards-analysis';
  private postItUrl = '/working-backwards-postit';

  // ============================================================================
  // WORKING BACKWARDS ANALYSIS OPERATIONS
  // ============================================================================

  /**
   * Créer une nouvelle analyse Working Backwards
   */
  async createAnalysis(request: CreateWorkingBackwardsAnalysisRequest) {
    return apiService.post<WorkingBackwardsAnalysis>(this.baseUrl, request);
  }

  /**
   * Récupérer une analyse Working Backwards par ID
   */
  async getAnalysisById(id: string) {
    return apiService.get<WorkingBackwardsAnalysis>(`${this.baseUrl}/${id}`);
  }

  /**
   * Récupérer l'analyse Working Backwards d'une CVP
   */
  async getAnalysisByCvpId(cvpId: string) {
    return apiService.get<WorkingBackwardsAnalysis | null>(`${this.baseUrl}?cvpId=${cvpId}`);
  }

  /**
   * Mettre à jour une analyse Working Backwards
   */
  async updateAnalysis(request: UpdateWorkingBackwardsAnalysisRequest) {
    return apiService.put<WorkingBackwardsAnalysis>(`${this.baseUrl}/${request.id}`, request);
  }

  /**
   * Supprimer une analyse Working Backwards
   */
  async deleteAnalysis(id: string) {
    return apiService.delete(`${this.baseUrl}/${id}`);
  }

  // ============================================================================
  // WORKING BACKWARDS POST-IT OPERATIONS
  // ============================================================================

  /**
   * Créer un nouveau post-it
   */
  async createPostIt(request: CreateWorkingBackwardsPostItRequest) {
    return apiService.post<WorkingBackwardsPostIt>(this.postItUrl, request);
  }

  /**
   * Récupérer un post-it par ID
   */
  async getPostItById(id: string) {
    return apiService.get<WorkingBackwardsPostIt>(`${this.postItUrl}/${id}`);
  }

  /**
   * Récupérer tous les post-its d'une analyse
   */
  async getPostItsByAnalysisId(analysisId: string) {
    return apiService.get<WorkingBackwardsPostIt[]>(`${this.postItUrl}?analysisId=${analysisId}`);
  }

  /**
   * Mettre à jour un post-it
   */
  async updatePostIt(request: UpdateWorkingBackwardsPostItRequest) {
    return apiService.put<WorkingBackwardsPostIt>(`${this.postItUrl}/${request.id}`, request);
  }

  /**
   * Supprimer un post-it
   */
  async deletePostIt(id: string) {
    return apiService.delete(`${this.postItUrl}/${id}`);
  }

  /**
   * Voter pour un post-it
   */
  async voteForPostIt(id: string) {
    return apiService.post<WorkingBackwardsPostIt>(`${this.postItUrl}/${id}/vote`, {});
  }

  /**
   * Retirer un vote d'un post-it
   */
  async unvoteForPostIt(id: string) {
    return apiService.post<WorkingBackwardsPostIt>(`${this.postItUrl}/${id}/unvote`, {});
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  /**
   * Obtenir la couleur d'un post-it basée sur le nombre de votes
   */
  getPostItColor(votes: number): string {
    if (votes === 0) return 'bg-gray-100 border-gray-300';
    if (votes <= 2) return 'bg-blue-100 border-blue-300';
    if (votes <= 5) return 'bg-yellow-100 border-yellow-300';
    if (votes <= 10) return 'bg-orange-100 border-orange-300';
    return 'bg-red-100 border-red-300';
  }

  /**
   * Obtenir la couleur du texte d'un post-it basée sur le nombre de votes
   */
  getPostItTextColor(votes: number): string {
    if (votes === 0) return 'text-gray-700';
    if (votes <= 2) return 'text-blue-700';
    if (votes <= 5) return 'text-yellow-700';
    if (votes <= 10) return 'text-orange-700';
    return 'text-red-700';
  }

  /**
   * Vérifier si une connexion entre post-its est valide
   * (seulement vers les questions suivantes)
   */
  isValidConnection(fromQuestion: string, toQuestion: string): boolean {
    const questionOrder = ['customer', 'problem', 'big_idea', 'validation', 'experience'];
    const fromIndex = questionOrder.indexOf(fromQuestion);
    const toIndex = questionOrder.indexOf(toQuestion);
    
    return fromIndex !== -1 && toIndex !== -1 && fromIndex < toIndex;
  }

  /**
   * Obtenir le libellé d'une question
   */
  getQuestionLabel(question: string): string {
    const questionLabels: Record<string, string> = {
      'customer': 'Qui est le client?',
      'problem': 'Quel est le problème / l\'opportunité ?',
      'big_idea': 'Quelle est la grande idée ?',
      'validation': 'Comment est-ce que l\'on sait ce que veut le client ?',
      'experience': 'A quoi ressemble l\'expérience client ?'
    };
    
    return questionLabels[question] || question;
  }

  /**
   * Obtenir l'ordre d'une question
   */
  getQuestionOrder(question: string): number {
    const questionOrder = ['customer', 'problem', 'big_idea', 'validation', 'experience'];
    return questionOrder.indexOf(question) + 1;
  }
}

// Instance singleton
export const workingBackwardsService = new WorkingBackwardsService();