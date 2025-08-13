import { get } from 'svelte/store';
import { apiService } from './api.service';
import { workingBackwardsStore } from '$lib/stores/working-backwards';
import type { 
  WorkingBackwardsAnalysis, 
  WorkingBackwardsPostIt 
} from '$lib/types/domains.types';
import { logger } from '$lib/utils/logger';

export interface WorkingBackwardsExportOptions {
  customTitle?: string;
  includeConnections?: boolean;
  includeVotes?: boolean;
}

export interface WorkingBackwardsExportRequest {
  analysisData: WorkingBackwardsAnalysis;
  postItsData: WorkingBackwardsPostIt[];
  options: WorkingBackwardsExportOptions;
}

export class WorkingBackwardsExportService {
  /**
   * Exporte une analyse Working Backwards en format PPTX
   */
  static async exportToPptx(cvpId: string, options: WorkingBackwardsExportOptions = {}): Promise<void> {
    const store = get(workingBackwardsStore);
    const analysisData = store.currentAnalysis;
    const postItsData = store.postIts;
    
    if (!analysisData) {
      throw new Error('Aucune analyse Working Backwards chargée pour l\'export');
    }

    // Préparer les données d'export
    const exportRequest: WorkingBackwardsExportRequest = {
      analysisData,
      postItsData,
      options: {
        includeConnections: true,
        includeVotes: true,
        ...options
      }
    };

    try {
      logger.debug("Starting Working Backwards export...", {
        analysisId: analysisData.id,
        postItsCount: postItsData.length,
        cvpId
      });

      // Appel API pour générer le PPTX
      const response = await apiService.postDownloadFile(
        `/cvp/${cvpId}/working-backwards-export/pptx`,
        exportRequest
      );

      // Télécharger le fichier
      const fileName = this.generateFileName(analysisData.title, 'pptx', options);
      this.downloadFile(response, fileName);
      
      logger.debug("Working Backwards export completed successfully");
      
    } catch (error: any) {
      logger.error("Error occurred");
      throw new Error(
        error.response?.data?.message || 
        'Erreur lors de la génération du fichier Working Backwards PPTX'
      );
    }
  }

  /**
   * Génère le nom du fichier d'export
   */
  private static generateFileName(
    analysisTitle: string, 
    format: string, 
    options: WorkingBackwardsExportOptions
  ): string {
    const sanitizedName = analysisTitle.replace(/[^a-zA-Z0-9\-_]/g, '_');
    const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    let suffix = '';
    if (options.customTitle) {
      const sanitizedCustomTitle = options.customTitle.replace(/[^a-zA-Z0-9\-_]/g, '_');
      suffix = `_${sanitizedCustomTitle}`;
    }

    return `Working_Backwards_${sanitizedName}${suffix}_${timestamp}.${format}`;
  }

  /**
   * Télécharge un fichier blob
   */
  private static downloadFile(blob: Blob, fileName: string): void {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    
    // Ajouter temporairement au DOM pour déclencher le téléchargement
    document.body.appendChild(link);
    link.click();
    
    // Nettoyer
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  /**
   * Valide les options d'export
   */
  static validateExportOptions(options: WorkingBackwardsExportOptions): string[] {
    const errors: string[] = [];

    // Pour l'instant, pas de validation spécifique nécessaire
    // Toutes les options sont optionnelles

    return errors;
  }

  /**
   * Estime la taille du fichier d'export (en MB)
   */
  static estimateFileSize(analysisData?: WorkingBackwardsAnalysis, postItsData?: WorkingBackwardsPostIt[]): number {
    if (!analysisData || !postItsData) return 0;

    // Estimation basique : 
    // - Base PPTX : ~0.3 MB
    // - Par post-it : ~0.005 MB
    // - Par connexion : ~0.001 MB
    
    let estimatedSize = 0.3; // Base PPTX

    // Compter les post-its
    estimatedSize += postItsData.length * 0.005;

    // Compter les connexions
    const connectionsCount = postItsData.reduce((sum, postIt) => {
      return sum + (postIt.connectionsRight?.length || 0);
    }, 0);
    estimatedSize += connectionsCount * 0.001;

    return Math.round(estimatedSize * 100) / 100; // Arrondir à 2 décimales
  }
}