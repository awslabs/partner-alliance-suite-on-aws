import { apiService } from './api.service';
import type {
  BusinessPlan,
  CreateBusinessPlanRequest,
  UpdateBusinessPlanRequest,
  BusinessPlanWithRelations
} from '$lib/types/business-plan';
import type { BusinessPlanWithCompletion } from '../types';

export class BusinessPlanService {
  private static readonly BASE_PATH = '/business-plans';

  /**
   * Lister tous les Business Plans avec pagination et filtres
   */
  static async list(params?: {
    page?: number;
    limit?: number;
    search?: string;
    includeCompletion?: boolean;
  }): Promise<{
    data: BusinessPlanWithRelations[] | BusinessPlanWithCompletion[];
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
    if (params?.search) searchParams.set('search', params.search);
    if (params?.includeCompletion) searchParams.set('includeCompletion', 'true');

    const response = await apiService.getPaginated(this.BASE_PATH, params);
    
    return {
      data: response.data,
      pagination: response.pagination
    };
  }

  /**
   * Obtenir un Business Plan par son ID
   */
  static async getById(id: string): Promise<BusinessPlanWithRelations> {
    const response = await apiService.get(`${this.BASE_PATH}/${id}`);
    return response.data;
  }

  /**
   * Créer un nouveau Business Plan
   */
  static async create(data: CreateBusinessPlanRequest): Promise<BusinessPlan> {
    const response = await apiService.post(this.BASE_PATH, data);
    return response.data;
  }

  /**
   * Mettre à jour un Business Plan
   */
  static async update(id: string, data: UpdateBusinessPlanRequest): Promise<BusinessPlan> {
    const response = await apiService.put(`${this.BASE_PATH}/${id}`, data);
    return response.data;
  }

  /**
   * Supprimer un Business Plan
   */
  static async delete(id: string): Promise<void> {
    await apiService.delete(`${this.BASE_PATH}/${id}`);
  }

  /**
   * Obtenir le contexte pour un onglet spécifique
   */
  static async getContext(id: string, tab: string): Promise<any> {
    const response = await apiService.get(`${this.BASE_PATH}/${id}/context/${tab}`);
    return response.data;
  }

  /**
   * Exporter la roadmap d'un Business Plan en PPTX
   */
  static async exportRoadmapToPptx(
    id: string,
    roadmapData: any,
    businessPlanName: string,
    options?: { customTitle?: string }
  ): Promise<Blob> {
    const exportData = {
      roadmapData,
      businessPlanName,
      options: options || {}
    };

    console.log('📤 Export roadmap PPTX demandé:', {
      businessPlanId: id,
      businessPlanName,
      workstreamsCount: roadmapData?.workstreams?.length || 0,
      startQuarter: roadmapData?.startQuarter,
      endQuarter: roadmapData?.endQuarter,
      options
    });

    try {
      const blob = await apiService.postDownloadFile(
        `${this.BASE_PATH}/${id}/roadmap/export/pptx`,
        exportData
      );

      console.log('✅ Export roadmap PPTX réussi:', {
        businessPlanId: id,
        fileSize: blob.size,
        type: blob.type
      });

      return blob;
    } catch (error) {
      console.error('❌ Erreur export roadmap PPTX:', error);
      throw error;
    }
  }
}