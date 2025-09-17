import { apiService } from './api.service';
import type { CVP, CreateCVPRequest, UpdateCVPRequest } from '$lib/types/domains.types';
import type { ApiResponse, PaginatedResponse } from '$lib/types/api.types';
import { logger } from '$lib/utils/logger';

export interface CVPListRequest {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

/**
 * Service pour la gestion des CVP (Customer Value Propositions)
 */
export class CVPService {
  private static readonly BASE_PATH = '/cvp';

  /**
   * Récupère la liste des CVP avec pagination
   */
  static async getCVPs(params: CVPListRequest = {}): Promise<any> {
    try {
      return await apiService.getPaginated<CVP>(this.BASE_PATH, params);
    } catch (error) {
      logger.error($t('states.erreurRecuperationCvp'), error);
      throw error;
    }
  }

  /**
   * Récupère une CVP par son ID
   */
  static async getCVP(id: string): Promise<ApiResponse<CVP>> {
    try {
      return await apiService.get<CVP>(`${this.BASE_PATH}/${id}`);
    } catch (error) {
      logger.error("Erreur récupération CVP ${id}:", error);
      throw error;
    }
  }

  /**
   * Crée une nouvelle CVP
   */
  static async createCVP(data: CreateCVPRequest): Promise<ApiResponse<CVP>> {
    try {
      return await apiService.post<CVP>(this.BASE_PATH, data);
    } catch (error) {
      logger.error($t('states.erreurCreationCvp'), error);
      throw error;
    }
  }

  /**
   * Met à jour une CVP existante
   */
  static async updateCVP(id: string, data: UpdateCVPRequest): Promise<ApiResponse<CVP>> {
    try {
      return await apiService.put<CVP>(`${this.BASE_PATH}/${id}`, data);
    } catch (error) {
      logger.error("Erreur mise à jour CVP ${id}:", error);
      throw error;
    }
  }

  /**
   * Supprime une CVP
   */
  static async deleteCVP(id: string): Promise<ApiResponse<void>> {
    try {
      return await apiService.delete<void>(`${this.BASE_PATH}/${id}`);
    } catch (error) {
      logger.error("Erreur suppression CVP ${id}:", error);
      throw error;
    }
  }

  /**
   * Récupère les statistiques des CVP
   */
  static async getCVPStats(): Promise<ApiResponse<{
    total: number;
    active: number;
    draft: number;
    inactive: number;
    archived: number;
  }>> {
    try {
      return await apiService.get<any>(`${this.BASE_PATH}/stats`);
    } catch (error) {
      logger.error($t('states.erreurRecuperationStatistiquesCvp'), error);
      throw error;
    }
  }
}

export const cvpService = CVPService;