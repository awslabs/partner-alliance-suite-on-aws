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
      const response = await apiService.get<any>(
        `${NarrativeService.BASE_URL}/solution-matrix/${solutionMatrixId}`
      );
      // L'API retourne { success: true, data: { narratives, sourceType, sourceName } }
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
      const response = await apiService.get<any>(
        `${NarrativeService.BASE_URL}/cvp/${cvpId}`
      );
      // L'API retourne { success: true, data: { narratives, sourceType, sourceName } }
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
   * Récupère une version spécifique d'un narrative
   */
  async getNarrativeVersion(id: string, version: number): Promise<NarrativeResponse> {
    try {
      const response = await apiService.get<any>(
        `${NarrativeService.BASE_URL}/${id}/${version}`
      );
      // L'API retourne { success: true, data: { narrative, sourceType, versions } }
      if (response.data && response.data.narrative !== undefined) {
        return response.data;
      }
      throw new Error('Structure de réponse invalide');
    } catch (error) {
      console.error('Erreur lors de la récupération de la version du narrative:', error);
      throw error;
    }
  }

  /**
   * Récupère la dernière version d'un narrative
   */
  async getLatestNarrativeVersion(id: string): Promise<NarrativeResponse> {
    try {
      const response = await apiService.get<any>(
        `${NarrativeService.BASE_URL}/${id}/latest`
      );
      // L'API retourne { success: true, data: { narrative, sourceType, versions } }
      if (response.data && response.data.narrative !== undefined) {
        return response.data;
      }
      throw new Error('Structure de réponse invalide');
    } catch (error) {
      console.error('Erreur lors de la récupération de la dernière version du narrative:', error);
      throw error;
    }
  }

  /**
   * Génère un nouveau narrative pour une matrice de solutions ou un CVP
   */
  async generateNarrative(request: GenerateNarrativeRequest & { modelId?: string }): Promise<NarrativeResponse> {
    try {
      const response = await apiService.post<any>(
        `${NarrativeService.BASE_URL}/generate`,
        request
      );
      // L'API retourne { success: true, data: { narrative, sourceType, versions } }
      if (response.data && response.data.narrative !== undefined) {
        return response.data;
      }
      console.error('❌ Structure de réponse invalide pour génération:', response);
      throw new Error('Structure de réponse invalide');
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
      const response = await apiService.put<any>(
        `${NarrativeService.BASE_URL}/${request.id}`,
        request
      );
      // L'API retourne { success: true, data: { narrative, sourceType, versions } }
      if (response.data && response.data.narrative !== undefined) {
        return response.data;
      }
      throw new Error('Structure de réponse invalide');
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
  async getNarrativesBySourceType(sourceType: NarrativeSource, sourceId: string): Promise<NarrativeListResponse> {
    if (sourceType === 'solution-matrix') {
      return this.getNarrativesForSolutionMatrix(sourceId);
    } else {
      return this.getNarrativesForCVP(sourceId);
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
   * Récupère le prompt utilisé pour la génération d'un narrative spécifique
   * @param narrativeId ID du narrative (optionnel, si non fourni, retourne le dernier prompt utilisé)
   */
  async getLastPrompt(narrativeId?: string): Promise<string> {
    try {
      const url = narrativeId
        ? `${NarrativeService.BASE_URL}/prompt?narrativeId=${narrativeId}`
        : `${NarrativeService.BASE_URL}/prompt`;
        
      const response = await apiService.get<any>(url);
      
      // L'API retourne { success: true, data: { prompt } }
      if (response.data && response.data.prompt !== undefined) {
        return response.data.prompt;
      }
      return "Le prompt n'est pas disponible.";
    } catch (error) {
      console.error('Erreur lors de la récupération du prompt:', error);
      throw error;
    }
  }
}

// Instance singleton du service
export const narrativeService = new NarrativeService();