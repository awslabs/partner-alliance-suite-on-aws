import { apiService } from './api.service';
import type {
  SolutionMatrix,
  CreateSolutionMatrixRequest,
  UpdateSolutionMatrixRequest,
  UpdateCellContentRequest,
  LinkedDataResponse,
  ValidateLinksRequest,
  ValidateLinksResponse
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
}