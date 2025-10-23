import { apiService } from './api.service';
import type { 
  PackagedOffering, 
  CreatePackagedOfferingRequest, 
  UpdatePackagedOfferingRequest 
} from '$lib/types/domains.types';
import type { ApiResponse, PaginatedResponse } from '$lib/types/api.types';
import { API_ENDPOINTS } from '$lib/utils/config';
import { logger } from '$lib/utils/logger';
  import { _, t } from '$lib/i18n';;
import { get } from 'svelte/store';

export class PackagedOfferingsService {
  private readonly endpoint = API_ENDPOINTS.packagedOfferings;

  /**
   * Récupérer toutes les offres packagées avec pagination
   */
  async getPackagedOfferings(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    category?: string;
    deliveryMethod?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<PaginatedResponse<PackagedOffering>> {
    try {
      return await apiService.getPaginated<PackagedOffering>(this.endpoint, params);
    } catch (error) {
      logger.error("Translation: domains.packagedOfferings.general.erreurLorsDeLaRCupRation", error);
      throw error;
    }
  }

  /**
   * Récupérer des offres packagées par leurs IDs
   */
  async getPackagedOfferingsByIds(ids: string[]): Promise<PaginatedResponse<PackagedOffering>> {
    try {
      // Si pas d'IDs, retourner un tableau vide
      if (ids.length === 0) {
        return {
          success: true,
          data: [],
          pagination: {
            page: 1,
            limit: 100,
            total: 0,
            totalPages: 0,
            hasNext: false,
            hasPrevious: false
          }
        } as PaginatedResponse<PackagedOffering>;
      }
      
      // Diviser les IDs en chunks de 100 maximum (limite API)
      const chunks = [];
      for (let i: number = 0; i < ids.length; i += 100) {
        chunks.push(ids.slice(i, i + 100));
      }
      
      // Récupérer chaque chunk via l'endpoint batch
      const allOfferings = [];
      for (let i: number = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        
        try {
          // Utiliser le nouvel endpoint batch avec apiService
          const batchResponse = await apiService.post<PackagedOffering[]>(`${this.endpoint}/batch`, {
            ids: chunk
          });
          
          if (batchResponse.success && batchResponse.data) {
            allOfferings.push(...batchResponse.data);
          }
        } catch (error) {
          logger.error("Error occurred", error);
          // Continue avec les autres chunks même si un échoue
        }
      }
      
      return {
        success: true,
        data: allOfferings,
        pagination: {
          page: 1,
          limit: 100,
          total: allOfferings.length,
          totalPages: Math.ceil(allOfferings.length / 100),
          hasNext: false,
          hasPrevious: false
        }
      } as PaginatedResponse<PackagedOffering>;
    } catch (error) {
      logger.error("Translation: domains.packagedOfferings.general.erreurLorsDeLaRCupRation", error);
      throw error;
    }
  }

  /**
   * Récupérer une offre packagée par ID
   */
  async getPackagedOffering(id: string): Promise<ApiResponse<PackagedOffering>> {
    try {
      return await apiService.get<PackagedOffering>(`${this.endpoint}/${id}`);
    } catch (error) {
      logger.error("Erreur récupération offre packagée ${id}:", error);
      throw error;
    }
  }

  /**
   * Créer une nouvelle offre packagée
   */
  async createPackagedOffering(data: CreatePackagedOfferingRequest): Promise<ApiResponse<PackagedOffering>> {
    try {
      // Validation des données requises
      this.validateCreateRequest(data);
      
      return await apiService.post<PackagedOffering>(this.endpoint, data);
    } catch (error) {
      logger.error("Translation: domains.packagedOfferings.general.erreurLorsDeLaCrAtionDe_", error);
      throw error;
    }
  }

  /**
   * Mettre à jour une offre packagée
   */
  async updatePackagedOffering(
    id: string, 
    data: UpdatePackagedOfferingRequest
  ): Promise<ApiResponse<PackagedOffering>> {
    try {
      return await apiService.put<PackagedOffering>(`${this.endpoint}/${id}`, data);
    } catch (error) {
      logger.error("Erreur mise à jour offre packagée ${id}:", error);
      throw error;
    }
  }

  /**
   * Supprimer une offre packagée
   */
  async deletePackagedOffering(id: string): Promise<ApiResponse<void>> {
    try {
      return await apiService.delete<void>(`${this.endpoint}/${id}`);
    } catch (error) {
      logger.error("Erreur suppression offre packagée ${id}:", error);
      throw error;
    }
  }

  /**
   * Rechercher des offres packagées
   */
  async searchPackagedOfferings(query: string, filters?: {
    status?: string;
    category?: string;
    deliveryMethod?: string;
  }): Promise<PaginatedResponse<PackagedOffering>> {
    try {
      const params = {
        search: query,
        ...filters
      };

      return await apiService.getPaginated<PackagedOffering>(this.endpoint, params);
    } catch (error) {
      logger.error("Translation: domains.packagedOfferings.general.erreurLorsDeLaRechercheDe", error);
      throw error;
    }
  }

  /**
   * Récupérer les statistiques des offres packagées
   */
  async getPackagedOfferingsStats(): Promise<ApiResponse<{
    total: number;
    active: number;
    byCategory: Record<string, number>;
    byStatus: Record<string, number>;
    byDeliveryMethod: Record<string, number>;
    recentlyAdded: number;
  }>> {
    try {
      return await apiService.get<any>(`${this.endpoint}/stats`);
    } catch (error) {
      logger.error("Translation: domains.packagedOfferings.general.erreurLorsDeLaRCupRation", error);
      throw error;
    }
  }

  /**
   * Exporter les offres packagées
   */
  async exportPackagedOfferings(format: 'csv' | 'xlsx' = 'csv'): Promise<Blob> {
    try {
      return await apiService.downloadFile(`${this.endpoint}/export`, { format });
    } catch (error) {
      logger.error("Erreur export offres packagées:", error);
      throw error;
    }
  }

  /**
   * Valider les données de création
   */
  private validateCreateRequest(data: CreatePackagedOfferingRequest): void {
    const requiredFields = [
      'name',
      'description',
      'category',
      'services',
      'features',
      'benefits',
      'targetAudience',
      'duration',
      'pricing',
      'prerequisites',
      'deliverables',
      'tags'
    ];

    for (const field of requiredFields) {
      if (!data[field as keyof CreatePackagedOfferingRequest]) {
        throw new Error(`Le champ ${field} est requis`);
      }
    }

    // Validation des services AWS
    if (!Array.isArray(data.services) || data.services.length === 0) {
      throw new Error('Au moins un service AWS doit être spécifié');
    }

    // Validation des fonctionnalités
    if (!Array.isArray(data.features) || data.features.length === 0) {
      throw new Error('Au moins une fonctionnalité doit être spécifiée');
    }

    // Validation des bénéfices
    if (!Array.isArray(data.benefits) || data.benefits.length === 0) {
      throw new Error('Au moins un bénéfice doit être spécifié');
    }

    // Validation du public cible
    if (!Array.isArray(data.targetAudience) || data.targetAudience.length === 0) {
      throw new Error('Au moins un public cible doit être spécifié');
    }

    // Validation des prérequis
    if (!Array.isArray(data.prerequisites) || data.prerequisites.length === 0) {
      throw new Error('Au moins un prérequis doit être spécifié');
    }

    // Validation des livrables
    if (!Array.isArray(data.deliverables) || data.deliverables.length === 0) {
      throw new Error('Au moins un livrable doit être spécifié');
    }

    // Validation des tags
    if (!Array.isArray(data.tags) || data.tags.length === 0) {
      throw new Error('Au moins un tag doit être spécifié');
    }

    // Validation de la tarification
    if (!data.pricing || typeof data.pricing !== 'object') {
      throw new Error('Les informations de tarification sont requises');
    }

    if (!data.pricing.model) {
      throw new Error('Le modèle de tarification est requis');
    }

    if (data.pricing.model !== 'custom' && data.pricing.amount && data.pricing.amount < 0) {
      throw new Error('Le montant de la tarification ne peut pas être négatif');
    }
  }

  /**
   * Obtenir les catégories disponibles
   */
  async getAvailableCategories(): Promise<ApiResponse<string[]>> {
    try {
      return await apiService.get<string[]>(`${this.endpoint}/categories`);
    } catch (error) {
      logger.error("Translation: domains.packagedOfferings.general.erreurLorsDeLaRCupRation", error);
      throw error;
    }
  }

  /**
   * Obtenir les méthodes de livraison disponibles
   */
  async getAvailableDeliveryMethods(): Promise<ApiResponse<string[]>> {
    try {
      return await apiService.get<string[]>(`${this.endpoint}/delivery-methods`);
    } catch (error) {
      logger.error("Translation: domains.packagedOfferings.general.erreurLorsDeLaRCupRation", error);
      throw error;
    }
  }

  /**
   * Obtenir les services AWS disponibles
   */
  async getAvailableAwsServices(): Promise<ApiResponse<string[]>> {
    try {
      return await apiService.get<string[]>(`${this.endpoint}/aws-services`);
    } catch (error) {
      logger.error("Translation: domains.packagedOfferings.general.erreurLorsDeLaRCupRation", error);
      throw error;
    }
  }

  /**
   * Dupliquer une offre packagée
   */
  async duplicatePackagedOffering(id: string, newName?: string): Promise<ApiResponse<PackagedOffering>> {
    try {
      return await apiService.post<PackagedOffering>(`${this.endpoint}/${id}/duplicate`, {
        name: newName
      });
    } catch (error) {
      logger.error("Erreur duplication offre packagée ${id}:", error);
      throw error;
    }
  }

  /**
   * Publier une offre packagée (changer le statut de draft à active)
   */
  async publishPackagedOffering(id: string): Promise<ApiResponse<PackagedOffering>> {
    try {
      return await apiService.post<PackagedOffering>(`${this.endpoint}/${id}/publish`);
    } catch (error) {
      logger.error("Erreur publication offre packagée ${id}:", error);
      throw error;
    }
  }

  /**
   * Archiver une offre packagée
   */
  async archivePackagedOffering(id: string): Promise<ApiResponse<PackagedOffering>> {
    try {
      return await apiService.post<PackagedOffering>(`${this.endpoint}/${id}/archive`);
    } catch (error) {
      logger.error("Erreur archivage offre packagée ${id}:", error);
      throw error;
    }
  }
}

// Instance singleton du service
export const packagedOfferingsService = new PackagedOfferingsService();