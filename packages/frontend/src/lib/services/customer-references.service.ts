import { apiService } from './api.service';
import type { 
  CustomerReference, 
  CreateCustomerReferenceRequest, 
  UpdateCustomerReferenceRequest 
} from '$lib/types/domains.types';
import type { ApiResponse, PaginatedResponse } from '$lib/types/api.types';
import { API_ENDPOINTS } from '$lib/utils/config';
import { logger } from '$lib/utils/logger';
  import { _, t } from '$lib/i18n';;
import { get } from 'svelte/store';

export class CustomerReferencesService {
  private readonly endpoint = API_ENDPOINTS.customerReferences;

  /**
   * Récupérer toutes les références clients avec pagination
   */
  async getCustomerReferences(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    industry?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<any> {
    try {
      const response = await apiService.getPaginated<CustomerReference>(this.endpoint, params);
      
      // L'API retourne { success: true, data: [...], pagination: {...} }
      // Le store gère maintenant cette structure directement
      return response;
    } catch (error) {
      logger.error("Translation: domains.customerReferences.general.erreurLorsDeLaRCupRation", error);
      throw error;
    }
  }

  /**
   * Récupérer des références clients par leurs IDs
   */
  async getCustomerReferencesByIds(ids: string[]): Promise<any> {
    try {
      // Si pas d'IDs, retourner un tableau vide
      if (ids.length === 0) {
        return { success: true, data: [], pagination: { total: 0 } };
      }
      
      // Diviser les IDs en chunks de 100 maximum (limite API)
      const chunks = [];
      for (let i: number = 0; i < ids.length; i += 100) {
        chunks.push(ids.slice(i, i + 100));
      }
      
      // Récupérer chaque chunk via l'endpoint batch
      const allReferences = [];
      for (let i: number = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        
        try {
          // Utiliser le nouvel endpoint batch avec apiService
          const batchResponse = await apiService.post<CustomerReference[]>(`${this.endpoint}/batch`, {
            ids: chunk
          });
          
          if (batchResponse.success && batchResponse.data) {
            allReferences.push(...batchResponse.data);
          }
        } catch (error) {
          logger.error("Error occurred", error);
          // Continue avec les autres chunks même si un échoue
        }
      }
      
      return {
        success: true,
        data: allReferences,
        pagination: { total: allReferences.length }
      };
    } catch (error) {
      logger.error("Translation: domains.customerReferences.general.erreurLorsDeLaRCupRation", error);
      throw error;
    }
  }

  /**
   * Récupérer une référence client par ID
   */
  async getCustomerReference(id: string): Promise<ApiResponse<CustomerReference>> {
    try {
      return await apiService.get<CustomerReference>(`${this.endpoint}/${id}`);
    } catch (error) {
      logger.error("Erreur récupération référence client ${id}:", error);
      throw error;
    }
  }

  /**
   * Créer une nouvelle référence client
   */
  async createCustomerReference(data: CreateCustomerReferenceRequest): Promise<ApiResponse<CustomerReference>> {
    try {
      // Validation des données requises
      this.validateCreateRequest(data);
      
      return await apiService.post<CustomerReference>(this.endpoint, data);
    } catch (error) {
      logger.error("Translation: domains.customerReferences.general.erreurLorsDeLaCrAtionDe_", error);
      throw error;
    }
  }

  /**
   * Mettre à jour une référence client
   */
  async updateCustomerReference(
    id: string, 
    data: UpdateCustomerReferenceRequest
  ): Promise<ApiResponse<CustomerReference>> {
    try {
      return await apiService.put<CustomerReference>(`${this.endpoint}/${id}`, data);
    } catch (error) {
      logger.error("Erreur mise à jour référence client ${id}:", error);
      throw error;
    }
  }

  /**
   * Supprimer une référence client
   */
  async deleteCustomerReference(id: string): Promise<ApiResponse<void>> {
    try {
      return await apiService.delete<void>(`${this.endpoint}/${id}`);
    } catch (error) {
      logger.error("Erreur suppression référence client ${id}:", error);
      throw error;
    }
  }

  /**
   * Rechercher des références clients
   */
  async searchCustomerReferences(query: string, filters?: {
    industry?: string;
    services?: string[];
  }): Promise<any> {
    try {
      const params = {
        search: query,
        ...filters,
        services: filters?.services?.join(',')
      };

      const response = await apiService.getPaginated<CustomerReference>(this.endpoint, params);
      
      // L'API retourne { success: true, data: [...], pagination: {...} }
      // Le store gère maintenant cette structure directement
      return response;
    } catch (error) {
      logger.error("Translation: domains.customerReferences.general.erreurLorsDeLaRechercheDe", error);
      throw error;
    }
  }

  /**
   * Récupérer les statistiques des références clients
   */
  async getCustomerReferencesStats(): Promise<ApiResponse<{
    total: number;
    byIndustry: Record<string, number>;
    recentlyAdded: number;
  }>> {
    try {
      return await apiService.get<any>(`${this.endpoint}/stats`);
    } catch (error) {
      logger.error("Translation: domains.customerReferences.general.erreurLorsDeLaRCupRation", error);
      throw error;
    }
  }

  /**
   * Exporter les références clients
   */
  async exportCustomerReferences(format: 'csv' | 'xlsx' = 'csv'): Promise<Blob> {
    try {
      return await apiService.downloadFile(`${this.endpoint}/export`, { format });
    } catch (error) {
      logger.error("Erreur export références clients:", error);
      throw error;
    }
  }

  /**
   * Valider les données de création
   */
  private validateCreateRequest(data: CreateCustomerReferenceRequest): void {
    const requiredFields = [
      'clientName',
      'projectName',
      'description',
      'industry',
      'region',
      'services',
      'outcomes',
      'isPublic',
      'tags'
    ];

    for (const field of requiredFields) {
      if (!data[field as keyof CreateCustomerReferenceRequest]) {
        throw new Error(`Le champ ${field} est requis`);
      }
    }

    // Validation du contact person (optionnel)
    if (data.contactPerson) {
      if (!data.contactPerson.name || !data.contactPerson.title || !data.contactPerson.email) {
        throw new Error('Le nom, titre et email du contact sont requis');
      }

      // Validation de l'email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(data.contactPerson.email)) {
        throw new Error('Format d\'email invalide');
      }
    }

    // Validation des services
    if (!Array.isArray(data.services) || data.services.length === 0) {
      throw new Error('Au moins un service doit être spécifié');
    }

    // Validation des outcomes
    if (!Array.isArray(data.outcomes) || data.outcomes.length === 0) {
      throw new Error('Au moins un résultat doit être spécifié');
    }

    // Validation des tags
    if (!Array.isArray(data.tags)) {
      throw new Error('Les tags doivent être un tableau');
    }

    // Validation du type boolean pour isPublic
    if (typeof data.isPublic !== 'boolean') {
      throw new Error('Le champ isPublic doit être un booléen');
    }
  }

}

// Instance singleton du service
export const customerReferencesService = new CustomerReferencesService();