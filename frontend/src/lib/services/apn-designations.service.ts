import { apiService } from './api.service';
import type {
  APNDesignation,
  CreateAPNDesignationRequest,
  UpdateAPNDesignationRequest,
  APNDesignationType,
  APNDesignationStatus
} from '$lib/types/domains.types';
import type { ApiResponse, PaginatedResponse } from '$lib/types/api.types';
import { API_ENDPOINTS } from '$lib/utils/config';
import { logger } from '$lib/utils/logger';
  import { _, t } from '$lib/i18n';;
import { get } from 'svelte/store';

export class ApnDesignationsService {
  private readonly endpoint = API_ENDPOINTS.apnDesignations;

  /**
   * Récupérer toutes les désignations APN avec pagination
   */
  async getApnDesignations(params?: {
    page?: number;
    limit?: number;
    search?: string;
    statut?: APNDesignationStatus;
    type?: APNDesignationType;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<PaginatedResponse<APNDesignation>> {
    try {
      return await apiService.getPaginated<APNDesignation>(this.endpoint, params);
    } catch (error) {
      logger.error("Translation: domains.apnDesignations.general.erreurLorsDeLaRCupRation", error);
      throw error;
    }
  }

  /**
   * Récupérer une désignation APN par ID
   */
  async getApnDesignation(id: string): Promise<ApiResponse<APNDesignation>> {
    try {
      return await apiService.get<APNDesignation>(`${this.endpoint}/${id}`);
    } catch (error) {
      logger.error("Erreur récupération désignation APN ${id}:", error);
      throw error;
    }
  }

  /**
   * Créer une nouvelle désignation APN
   */
  async createApnDesignation(data: CreateAPNDesignationRequest): Promise<ApiResponse<APNDesignation>> {
    try {
      // Validation des données requises
      this.validateCreateRequest(data);

      return await apiService.post<APNDesignation>(this.endpoint, data);
    } catch (error) {
      logger.error("Translation: domains.apnDesignations.general.erreurLorsDeLaCrAtionDe_", error);
      throw error;
    }
  }

  /**
   * Mettre à jour une désignation APN
   */
  async updateApnDesignation(
    id: string,
    data: UpdateAPNDesignationRequest
  ): Promise<ApiResponse<APNDesignation>> {
    try {
      return await apiService.put<APNDesignation>(`${this.endpoint}/${id}`, data);
    } catch (error) {
      logger.error("Erreur mise à jour désignation APN ${id}:", error);
      throw error;
    }
  }

  /**
   * Supprimer une désignation APN
   */
  async deleteApnDesignation(id: string): Promise<ApiResponse<void>> {
    try {
      return await apiService.delete<void>(`${this.endpoint}/${id}`);
    } catch (error) {
      logger.error("Erreur suppression désignation APN ${id}:", error);
      throw error;
    }
  }

  /**
   * Rechercher des désignations APN
   */
  async searchApnDesignations(query: string, filters?: {
    statut?: APNDesignationStatus;
    type?: APNDesignationType;
  }): Promise<PaginatedResponse<APNDesignation>> {
    try {
      const params = {
        search: query,
        ...filters
      };

      return await apiService.getPaginated<APNDesignation>(this.endpoint, params);
    } catch (error) {
      logger.error("Translation: domains.apnDesignations.general.erreurLorsDeLaRechercheDe", error);
      throw error;
    }
  }

  /**
   * Récupérer les statistiques des désignations APN
   */
  async getApnDesignationsStats(): Promise<ApiResponse<{
    total: number;
    passees: number;
    enCours: number;
    aRenouveler: number;
    byType: Record<string, number>;
    byStatut: Record<string, number>;
  }>> {
    try {
      return await apiService.get<any>(`${this.endpoint}/stats`);
    } catch (error) {
      logger.error("Translation: domains.apnDesignations.general.erreurLorsDeLaRCupRation", error);
      throw error;
    }
  }

  /**
   * Récupérer les métadonnées (types, statuts, désignations disponibles)
   */
  async getApnDesignationsMetadata(): Promise<ApiResponse<{
    types: { value: APNDesignationType; label: string }[];
    statuses: { value: APNDesignationStatus; label: string; color: string; description: string }[];
    availableDesignations: Record<APNDesignationType, string[]>;
  }>> {
    try {
      return await apiService.get<any>(`${this.endpoint}/metadata`);
    } catch (error) {
      logger.error("Translation: domains.apnDesignations.general.erreurLorsDeLaRCupRation", error);
      throw error;
    }
  }

  /**
   * Exporter les désignations APN
   */
  async exportApnDesignations(format: 'csv' | 'xlsx' = 'csv'): Promise<Blob> {
    try {
      return await apiService.downloadFile(`${this.endpoint}/export`, { format });
    } catch (error) {
      logger.error("Erreur export désignations APN:", error);
      throw error;
    }
  }

  /**
   * Valider les données de création
   */
  private validateCreateRequest(data: CreateAPNDesignationRequest): void {
    const requiredFields = [
      'nom',
      'type',
      'designation',
      'statut'
    ];

    for (const field of requiredFields) {
      if (!data[field as keyof CreateAPNDesignationRequest]) {
        throw new Error(`Le champ ${field} est requis`);
      }
    }

    // Validation du nom
    if (data.nom.length < 2 || data.nom.length > 200) {
      throw new Error('Le nom doit contenir entre 2 et 200 caractères');
    }

    // Validation de la désignation
    if (data.designation.length < 2 || data.designation.length > 200) {
      throw new Error('La désignation doit contenir entre 2 et 200 caractères');
    }

    // Validation des dates
    if (data.dateObtention) {
      const obtainedDate = new Date(data.dateObtention);
      if (isNaN(obtainedDate.getTime())) {
        throw new Error('La date d\'obtention n\'est pas valide');
      }
    }

    if (data.dateRenouvellement) {
      const renewalDate = new Date(data.dateRenouvellement);
      if (isNaN(renewalDate.getTime())) {
        throw new Error('La date de renouvellement n\'est pas valide');
      }
    }

    // Validation logique des dates
    if (data.dateObtention && data.dateRenouvellement) {
      const obtainedDate = new Date(data.dateObtention);
      const renewalDate = new Date(data.dateRenouvellement);
      if (renewalDate <= obtainedDate) {
        throw new Error('La date de renouvellement doit être postérieure à la date d\'obtention');
      }
    }

    // Validation logique du statut
    if (data.statut === 'passée' && !data.dateObtention) {
      throw new Error('Une date d\'obtention est requise pour une désignation passée');
    }
  }

  /**
   * Changer le statut d'une désignation APN
   */
  async changeStatus(id: string, newStatus: APNDesignationStatus): Promise<ApiResponse<APNDesignation>> {
    try {
      const updateData: UpdateAPNDesignationRequest = {
        id,
        statut: newStatus
      };

      // Si on passe au statut "passée", ajouter la date d'obtention si elle n'existe pas
      if (newStatus === 'passée') {
        const designation = await this.getApnDesignation(id);
        if (designation.data && !designation.data.dateObtention) {
          updateData.dateObtention = new Date().toISOString();
        }
      }

      return await this.updateApnDesignation(id, updateData);
    } catch (error) {
      logger.error("Erreur changement statut désignation APN ${id}:", error);
      throw error;
    }
  }

  /**
   * Planifier le renouvellement d'une désignation
   */
  async scheduleRenewal(id: string, renewalDate: string): Promise<ApiResponse<APNDesignation>> {
    try {
      return await this.updateApnDesignation(id, {
        id,
        dateRenouvellement: renewalDate
      });
    } catch (error) {
      logger.error("Erreur planification renouvellement désignation APN ${id}:", error);
      throw error;
    }
  }

  /**
   * Archiver une désignation APN
   */
  async archiveApnDesignation(id: string): Promise<ApiResponse<APNDesignation>> {
    try {
      return await this.changeStatus(id, 'archivée');
    } catch (error) {
      logger.error("Erreur archivage désignation APN ${id}:", error);
      throw error;
    }
  }
}

// Instance singleton du service
export const apnDesignationsService = new ApnDesignationsService();