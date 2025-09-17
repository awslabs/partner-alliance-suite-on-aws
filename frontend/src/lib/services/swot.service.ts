import { apiService } from './api.service';
import { t } from '$lib/utils/temp-i18n';
import type {
  SwotItem,
  CreateSwotItemRequest,
  UpdateSwotItemRequest

} from '$lib/types/domains.types';

export class SwotService {
  private static readonly BASE_PATH = '/swot';

  /**
   * Obtenir tous les éléments SWOT pour un Business Plan
   */
  static async getByBusinessPlanId(businessPlanId: string): Promise<{
    businessPlanId: string;
    items: SwotItem[];
    itemsByCategory: {
      strengths: SwotItem[];
      weaknesses: SwotItem[];
      opportunities: SwotItem[];
      threats: SwotItem[];
    };
  }> {
    const response = await apiService.get(`${this.BASE_PATH}/business-plan/${businessPlanId}`);
    return response.data;
  }

  /**
   * Obtenir un élément SWOT par son ID
   */
  static async getById(id: string): Promise<SwotItem> {
    const response = await apiService.get(`${this.BASE_PATH}/${id}`);
    return response.data;
  }

  /**
   * Créer un nouvel élément SWOT
   */
  static async create(data: CreateSwotItemRequest): Promise<SwotItem> {
    const response = await apiService.post(`${this.BASE_PATH}/${data.businessPlanId}/items`, data);
    return response.data;
  }

  /**
   * Mettre à jour un élément SWOT
   */
  static async update(id: string, data: UpdateSwotItemRequest): Promise<SwotItem> {
    const response = await apiService.put(`${this.BASE_PATH}/items/${id}`, data);
    return response.data;
  }

  /**
   * Supprimer un élément SWOT
   */
  static async delete(id: string): Promise<void> {
    await apiService.delete(`${this.BASE_PATH}/items/${id}`);
  }

  /**
   * Exporter l'analyse SWOT en PowerPoint
   * @deprecated Use SwotExportService.exportToPptx instead
   */
  static async exportToPowerPoint(businessPlanId: string): Promise<Blob> {
    const response = await apiService.get(`${this.BASE_PATH}/business-plan/${businessPlanId}/export/powerpoint`, {
      responseType: 'blob'
    });
    return response.data;
  }

  /**
   * Obtenir les statistiques SWOT pour un Business Plan
   */
  static async getStatistics(businessPlanId: string): Promise<{
    strengths: number;
    weaknesses: number;
    opportunities: number;
    threats: number;
    total: number;
  }> {
    const response = await apiService.get(`${this.BASE_PATH}/business-plan/${businessPlanId}/statistics`);
    return response.data;
  }
}