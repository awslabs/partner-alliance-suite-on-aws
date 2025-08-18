import { apiService } from './api.service';
import type {
  SolutionMatrix,
  CreateSolutionMatrixRequest,
  UpdateSolutionMatrixRequest,
  UpdateCellContentRequest,
  LinkedDataResponse,
  ValidateLinksRequest,
  ValidateLinksResponse,
  RoadmapConfig,
  CreateRoadmapRequest,
  UpdateRoadmapRequest,
  CreateWorkstreamRequest,
  UpdateWorkstreamRequest,
  CreateActivityRequest,
  UpdateActivityRequest,
  CreateMilestoneRequest,
  UpdateMilestoneRequest
} from '$lib/types/solution-matrix';

export class SolutionMatrixService {
  private static readonly BASE_PATH = '/solution-matrix';

  /**
   * Lister toutes les matrices avec pagination et filtres
   */
  static async list(params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<{
    data: SolutionMatrix[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrevious: boolean;
    };
  }> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.status) searchParams.set('status', params.status);
    if (params?.search) searchParams.set('search', params.search);

    const response = await apiService.getPaginated(this.BASE_PATH, params);
    
    return {
      data: response.data,
      pagination: response.pagination
    };
  }

  /**
   * Obtenir une matrice par son ID
   */
  static async getById(id: string): Promise<SolutionMatrix> {
    const response = await apiService.get(`${this.BASE_PATH}/${id}`);
    return response.data;
  }

  /**
   * Créer une nouvelle matrice
   */
  static async create(data: CreateSolutionMatrixRequest): Promise<SolutionMatrix> {
    const response = await apiService.post(this.BASE_PATH, data);
    return response.data;
  }

  /**
   * Mettre à jour une matrice
   */
  static async update(id: string, data: UpdateSolutionMatrixRequest): Promise<SolutionMatrix> {
    const response = await apiService.put(`${this.BASE_PATH}/${id}`, data);
    return response.data;
  }

  /**
   * Supprimer une matrice
   */
  static async delete(id: string): Promise<void> {
    await apiService.delete(`${this.BASE_PATH}/${id}`);
  }

  /**
   * Mettre à jour le contenu d'une cellule spécifique
   */
  static async updateCell(
    matrixId: string,
    verticalIndex: number,
    horizontalIndex: number,
    content: UpdateCellContentRequest
  ): Promise<any> {
    const response = await apiService.put(
      `${this.BASE_PATH}/${matrixId}/cell/${verticalIndex}/${horizontalIndex}`,
      content
    );
    return response.data;
  }

  /**
   * Récupérer les données liées (références clients et offres packagées)
   */
  static async getLinkedData(matrixId: string): Promise<LinkedDataResponse> {
    const response = await apiService.get(`${this.BASE_PATH}/${matrixId}/linked-data`);
    return response.data;
  }

  /**
   * Valider des liens avant de les ajouter
   */
  static async validateLinks(matrixId: string, request: ValidateLinksRequest): Promise<ValidateLinksResponse> {
    const response = await apiService.post(`${this.BASE_PATH}/${matrixId}/validate-links`, request);
    return response.data;
  }

  // Méthodes pour la roadmap

  /**
   * Créer une roadmap pour une matrice
   */
  static async createRoadmap(matrixId: string, data: CreateRoadmapRequest): Promise<RoadmapConfig> {
    const response = await apiService.post(`${this.BASE_PATH}/${matrixId}/roadmap`, data);
    return response.data;
  }

  /**
   * Obtenir la roadmap d'une matrice
   */
  static async getRoadmap(matrixId: string): Promise<RoadmapConfig> {
    const response = await apiService.get(`${this.BASE_PATH}/${matrixId}/roadmap`);
    return response.data;
  }

  /**
   * Mettre à jour la roadmap d'une matrice
   */
  static async updateRoadmap(matrixId: string, data: UpdateRoadmapRequest): Promise<RoadmapConfig> {
    const response = await apiService.put(`${this.BASE_PATH}/${matrixId}/roadmap`, data);
    return response.data;
  }

  /**
   * Supprimer la roadmap d'une matrice
   */
  static async deleteRoadmap(matrixId: string): Promise<void> {
    await apiService.delete(`${this.BASE_PATH}/${matrixId}/roadmap`);
  }

  /**
   * Créer un chantier (workstream)
   */
  static async createWorkstream(matrixId: string, data: CreateWorkstreamRequest): Promise<any> {
    const response = await apiService.post(`${this.BASE_PATH}/${matrixId}/roadmap/workstreams`, data);
    return response.data;
  }

  /**
   * Mettre à jour un chantier
   */
  static async updateWorkstream(matrixId: string, workstreamId: string, data: UpdateWorkstreamRequest): Promise<any> {
    const response = await apiService.put(`${this.BASE_PATH}/${matrixId}/roadmap/workstreams/${workstreamId}`, data);
    return response.data;
  }

  /**
   * Supprimer un chantier
   */
  static async deleteWorkstream(matrixId: string, workstreamId: string): Promise<void> {
    await apiService.delete(`${this.BASE_PATH}/${matrixId}/roadmap/workstreams/${workstreamId}`);
  }

  /**
   * Créer une activité dans un chantier
   */
  static async createActivity(matrixId: string, workstreamId: string, data: CreateActivityRequest): Promise<any> {
    const response = await apiService.post(`${this.BASE_PATH}/${matrixId}/roadmap/workstreams/${workstreamId}/activities`, data);
    return response.data;
  }

  /**
   * Mettre à jour une activité
   */
  static async updateActivity(matrixId: string, workstreamId: string, activityId: string, data: UpdateActivityRequest): Promise<any> {
    const response = await apiService.put(`${this.BASE_PATH}/${matrixId}/roadmap/workstreams/${workstreamId}/activities/${activityId}`, data);
    return response.data;
  }

  /**
   * Supprimer une activité
   */
  static async deleteActivity(matrixId: string, workstreamId: string, activityId: string): Promise<void> {
    await apiService.delete(`${this.BASE_PATH}/${matrixId}/roadmap/workstreams/${workstreamId}/activities/${activityId}`);
  }

  /**
   * Créer un milestone dans un chantier
   */
  static async createMilestone(matrixId: string, workstreamId: string, data: CreateMilestoneRequest): Promise<any> {
    const response = await apiService.post(`${this.BASE_PATH}/${matrixId}/roadmap/workstreams/${workstreamId}/milestones`, data);
    return response.data;
  }

  /**
   * Mettre à jour un milestone
   */
  static async updateMilestone(matrixId: string, workstreamId: string, milestoneId: string, data: UpdateMilestoneRequest): Promise<any> {
    const response = await apiService.put(`${this.BASE_PATH}/${matrixId}/roadmap/workstreams/${workstreamId}/milestones/${milestoneId}`, data);
    return response.data;
  }

  /**
   * Supprimer un milestone
   */
  static async deleteMilestone(matrixId: string, workstreamId: string, milestoneId: string): Promise<void> {
    await apiService.delete(`${this.BASE_PATH}/${matrixId}/roadmap/workstreams/${workstreamId}/milestones/${milestoneId}`);
  }

  // Méthodes pour l'intégration Business Plan

  /**
   * Obtenir la matrice associée à un Business Plan
   */
  static async getByBusinessPlanId(businessPlanId: string): Promise<SolutionMatrix | null> {
    try {
      const response = await apiService.get(`${this.BASE_PATH}`, { 
        params: { businessPlanId } 
      });
      // L'API retourne un objet paginé, on prend le premier élément s'il existe
      return response.data && response.data.length > 0 ? response.data[0] : null;
    } catch (error) {
      // Si aucune matrice n'est trouvée, retourner null au lieu de lever une erreur
      if (error && typeof error === 'object' && 'status' in error && error.status === 404) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Créer une matrice associée à un Business Plan
   */
  static async createForBusinessPlan(businessPlanId: string, data: CreateSolutionMatrixRequest): Promise<SolutionMatrix> {
    const matrixData = { ...data, businessPlanId };
    const response = await apiService.post(this.BASE_PATH, matrixData);
    return response.data;
  }

  /**
   * Associer une matrice existante à un Business Plan
   */
  static async updateBusinessPlanAssociation(matrixId: string, businessPlanId: string): Promise<void> {
    await apiService.patch(`${this.BASE_PATH}/${matrixId}`, {
      businessPlanId
    });
    
    // Invalider le cache de completion pour le Business Plan
    // Note: Le backend s'occupe déjà de l'invalidation, mais on peut ajouter
    // une invalidation côté frontend si nécessaire
  }

  // Méthodes pour les votes

  /**
   * Voter pour une colonne (vertical/industrie)
   */
  static async voteForVertical(matrixId: string, verticalIndex: number): Promise<SolutionMatrix> {
    const response = await apiService.post(`${this.BASE_PATH}/${matrixId}/vote/vertical/${verticalIndex}`);
    return response.data;
  }

  /**
   * Voter pour une ligne (horizontal/gamme de services)
   */
  static async voteForHorizontal(matrixId: string, horizontalIndex: number): Promise<SolutionMatrix> {
    const response = await apiService.post(`${this.BASE_PATH}/${matrixId}/vote/horizontal/${horizontalIndex}`);
    return response.data;
  }

  /**
   * Réinitialiser tous les votes
   */
  static async resetVotes(matrixId: string): Promise<SolutionMatrix> {
    const response = await apiService.delete(`${this.BASE_PATH}/${matrixId}/votes`);
    return response.data;
  }

  /**
   * Réinitialiser les votes d'une colonne spécifique
   */
  static async resetVerticalVotes(matrixId: string, verticalIndex: number): Promise<SolutionMatrix> {
    const response = await apiService.delete(`${this.BASE_PATH}/${matrixId}/vote/vertical/${verticalIndex}`);
    return response.data;
  }

  /**
   * Réinitialiser les votes d'une ligne spécifique
   */
  static async resetHorizontalVotes(matrixId: string, horizontalIndex: number): Promise<SolutionMatrix> {
    const response = await apiService.delete(`${this.BASE_PATH}/${matrixId}/vote/horizontal/${horizontalIndex}`);
    return response.data;
  }
}