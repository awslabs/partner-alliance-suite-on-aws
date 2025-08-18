import { apiService } from './api.service';
import type {
  Narrative,
  NarrativeMetadata,
  NarrativeResponse,
  NarrativeListResponse,
  GenerateNarrativeRequest,
  UpdateNarrativeRequest,
  NarrativeSource
} from '../../shared-types';
import { NarrativeExportService } from './narrative-export.service';

/**
 * Service pour la gestion des narratives
 */
export class NarrativeService {
  private static readonly BASE_URL = '/narratives';

  /**
   * Récupère toutes les versions de narrative pour une matrice de solutions
   */
  async getNarrativesForSolutionMatrix(solutionMatrixId: string): Promise<NarrativeListResponse> {
    try {
      const response = await apiService.get<NarrativeListResponse>(
        `${NarrativeService.BASE_URL}/solution-matrix/${solutionMatrixId}`
      );
      
      if (response.data && response.data.narratives !== undefined) {
        return response.data;
      }
      // Si la structure est différente, lancer une erreur explicite
      throw new Error('Structure de réponse invalide: narratives manquants');
    } catch (error) {
      console.error('Erreur lors de la récupération des narratives pour la matrice de solutions:', error);
      throw error;
    }
  }

  /**
   * Récupère toutes les versions de narrative pour un CVP
   */
  async getNarrativesForCVP(cvpId: string): Promise<NarrativeListResponse> {
    try {
      const response = await apiService.get<NarrativeListResponse>(
        `${NarrativeService.BASE_URL}/cvp/${cvpId}`
      );
      
      if (response.data && response.data.narratives !== undefined) {
        return response.data;
      }
      // Si la structure est différente, lancer une erreur explicite
      throw new Error('Structure de réponse invalide: narratives manquants');
    } catch (error) {
      console.error('Erreur lors de la récupération des narratives pour le CVP:', error);
      throw error;
    }
  }

  /**
   * Récupère toutes les versions de narrative pour un Business Plan
   */
  async getNarrativesForBusinessPlan(businessPlanId: string): Promise<NarrativeListResponse> {
    const url = `${NarrativeService.BASE_URL}/business-plan/${businessPlanId}`;
    console.log('🔍 DEBUG - Appel API pour récupérer les narratives:', url);
    
    try {
      const response = await apiService.get<NarrativeListResponse>(url);
      console.log('🔍 DEBUG - Réponse API narratives:', response.data);
      
      if (response.data && response.data.narratives !== undefined) {
        console.log('🔍 DEBUG - Narratives trouvés:', response.data.narratives.length);
        return response.data;
      }
      // Si la structure est différente, lancer une erreur explicite
      throw new Error('Structure de réponse invalide: narratives manquants');
    } catch (error) {
      console.error('❌ ERREUR - Récupération des narratives pour le Business Plan:', error);
      throw error;
    }
  }

  /**
   * Récupère une version spécifique d'un narrative
   */
  async getNarrativeVersion(id: string, version: number): Promise<NarrativeResponse> {
    try {
      const response = await apiService.get<NarrativeResponse>(
        `${NarrativeService.BASE_URL}/${id}/${version}`
      );
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération de la version du narrative:', error);
      throw error;
    }
  }

  /**
   * Génère un nouveau narrative pour une matrice de solutions, un CVP ou un Business Plan
   */
  async generateNarrative(request: GenerateNarrativeRequest): Promise<NarrativeResponse> {
    try {
      const response = await apiService.post<NarrativeResponse>(
        `${NarrativeService.BASE_URL}/generate`,
        request
      );
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la génération du narrative:', error);
      throw error;
    }
  }

  /**
   * Met à jour un narrative existant
   */
  async updateNarrative(request: UpdateNarrativeRequest): Promise<NarrativeResponse> {
    try {
      const response = await apiService.put<NarrativeResponse>(
        `${NarrativeService.BASE_URL}/${request.id}`,
        request
      );
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la mise à jour du narrative:', error);
      throw error;
    }
  }

  /**
   * Supprime toutes les versions d'un narrative
   */
  async deleteNarrative(id: string): Promise<void> {
    try {
      await apiService.delete(`${NarrativeService.BASE_URL}/${id}`);
    } catch (error) {
      console.error('Erreur lors de la suppression du narrative:', error);
      throw error;
    }
  }

  /**
   * Récupère les narratives en fonction du type de source
   */
  async getNarrativesBySourceType(sourceType: string, sourceId: string): Promise<NarrativeListResponse> {
    if (sourceType === 'solution-matrix') {
      return this.getNarrativesForSolutionMatrix(sourceId);
    } else if (sourceType === 'cvp') {
      return this.getNarrativesForCVP(sourceId);
    } else if (sourceType === 'business-plan') {
      return this.getNarrativesForBusinessPlan(sourceId);
    } else {
      throw new Error(`Type de source non supporté: ${sourceType}`);
    }
  }

  /**
   * Exporte un narrative au format DOCX
   */
  async exportToDocx(narrative: Narrative, sourceName: string): Promise<Blob> {
    try {
      return await NarrativeExportService.exportToDocx(narrative, sourceName);
    } catch (error) {
      console.error('Erreur lors de l\'export DOCX:', error);
      throw new Error('Erreur lors de la génération du document DOCX');
    }
  }

  /**
   * Télécharge un narrative au format DOCX
   */
  async downloadDocx(narrative: Narrative, sourceName: string): Promise<void> {
    try {
      await NarrativeExportService.downloadDocx(narrative, sourceName);
    } catch (error) {
      console.error('Erreur lors du téléchargement du DOCX:', error);
      throw error;
    }
  }

  /**
   * Estime la taille du fichier DOCX en fonction du contenu
   */
  estimateFileSize(narrative: Narrative): number {
    return NarrativeExportService.estimateFileSize(narrative.content);
  }

  /**
   * Récupère le dernier prompt utilisé pour la génération d'un narrative
   */
  async getLastPrompt(narrativeId: string): Promise<string> {
    try {
      const response = await apiService.get<{ prompt: string }>(
        `${NarrativeService.BASE_URL}/${narrativeId}/prompt`
      );
      return response.data.prompt;
    } catch (error) {
      console.error('Erreur lors de la récupération du prompt:', error);
      throw error;
    }
  }
}

// Export d'instance pour compatibilité
export const narrativeService = new NarrativeService();