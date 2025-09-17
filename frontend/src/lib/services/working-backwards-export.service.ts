import { get } from 'svelte/store';
import { BaseExportService, type BaseExportOptions } from './export-base.service';
import { workingBackwardsStore } from '$lib/stores/working-backwards';
import { t } from '$lib/utils/temp-i18n';
import type {
  WorkingBackwardsAnalysis, 
  WorkingBackwardsPostIt,
  WorkingBackwardsQuestion

} from '$lib/types/domains.types';

export interface WorkingBackwardsExportOptions extends BaseExportOptions {
  includeConnections?: boolean;
  includeVotes?: boolean;
}

// Interface pour l'export (alignée avec le backend)
export interface WorkingBackwardsAnalysisForExport {
  id: string;
  cvpId: string;
  title: string;
  description?: string;
  currentStep: WorkingBackwardsQuestion;
  status: 'draft' | 'completed' | 'archived';
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface WorkingBackwardsExportRequest {
  analysisData: WorkingBackwardsAnalysisForExport;
  postItsData: WorkingBackwardsPostIt[];
  options: WorkingBackwardsExportOptions;
}

export class WorkingBackwardsExportService extends BaseExportService {
  /**
   * Exporte une analyse Working Backwards en format PPTX
   */
  static async exportToPptx(cvpId: string, options: WorkingBackwardsExportOptions = {}): Promise<void> {
    const store = get(workingBackwardsStore);
    const analysisData = store.currentAnalysis;
    const postItsData = store.postIts;
    
    // Validation spécifique Working Backwards
    this.validateWorkingBackwardsData(analysisData, postItsData);

    const filename = this.generateFilename('Working_Backwards_Analysis', analysisData!.title);

    // Préparer les données d'export
    const exportRequest: WorkingBackwardsExportRequest = {
      analysisData: {
        id: analysisData!.id,
        cvpId: analysisData!.cvpId || cvpId,
        title: analysisData!.title,
        description: analysisData!.description || '',
        currentStep: analysisData!.currentStep || 'customer',
        status: (analysisData as any).status || (analysisData!?.isCompleted ? 'completed' : 'draft'),
        createdAt: analysisData!.createdAt || new Date().toISOString(),
        updatedAt: analysisData!.updatedAt || new Date().toISOString(),
        createdBy: analysisData!.createdBy,
        updatedBy: analysisData!.updatedBy
      },
      postItsData,
      options: {
        includeConnections: true,
        includeVotes: true,
        ...options
      }
    };

    // Utiliser la méthode de base pour l'export
    await this.performExport(
      `/cvp/${cvpId}/working-backwards-export/pptx`,
      exportRequest,
      filename
    );
  }

  /**
   * Validation spécifique pour les données Working Backwards
   */
  private static validateWorkingBackwardsData(
    analysisData: WorkingBackwardsAnalysis | null, 
    postItsData: WorkingBackwardsPostIt[]
  ): void {
    if (!analysisData) {
      throw new Error('Aucune analyse Working Backwards chargée pour l\'export');
    }

    if (!analysisData.id || !analysisData.title) {
      throw new Error('Données d\'analyse incomplètes (id ou title manquant)');
    }

    if (!Array.isArray(postItsData)) {
      throw new Error('Les données de post-its doivent être un tableau');
    }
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
      return sum + (postIt?.connectionsRight.length || 0);
    }, 0);
    estimatedSize += connectionsCount * 0.001;

    return Math.round(estimatedSize * 100) / 100; // Arrondir à 2 décimales
  }
}