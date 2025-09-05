import { get } from 'svelte/store';
import { apiService } from './api.service';
import { workingBackwardsStore } from '$lib/stores/working-backwards';
import type { 
  WorkingBackwardsAnalysis, 
  WorkingBackwardsPostIt,
  WorkingBackwardsQuestion
} from '$lib/types/domains.types';
import { logger } from '$lib/utils/logger';

export interface WorkingBackwardsExportOptions {
  customTitle?: string;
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

    // Validation des champs requis
    if (!analysisData.id || !analysisData.title) {
      throw new Error('Données d\'analyse incomplètes (id ou title manquant)');
    }

    // Nettoyer les données d'analyse pour correspondre au backend
    const cleanAnalysisData: WorkingBackwardsAnalysisForExport = {
      id: analysisData.id,
      cvpId: analysisData.cvpId || cvpId,
      title: analysisData.title,
      description: analysisData.description || '',
      currentStep: analysisData.currentStep || 'customer',
      status: (analysisData as any).status || (analysisData.isCompleted ? 'completed' : 'draft'),
      createdAt: analysisData.createdAt || new Date().toISOString(),
      updatedAt: analysisData.updatedAt || new Date().toISOString(),
      createdBy: analysisData.createdBy,
      updatedBy: analysisData.updatedBy
    };

    // Préparer les données d'export
    const exportRequest: WorkingBackwardsExportRequest = {
      analysisData: cleanAnalysisData,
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
        cvpId,
        exportRequest: JSON.stringify(exportRequest, null, 2)
      });

      // Appel API pour générer le PPTX (endpoint backend)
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
    console.log('🔍 DEBUG WB: downloadFile appelé', {
        size: blob.size,
        type: blob.type,
        fileName
    });
    
    // Vérifier la signature avant téléchargement
    blob.arrayBuffer().then(arrayBuffer => {
        const bytes = new Uint8Array(arrayBuffer);
        const signature = Array.from(bytes.slice(0, 4))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
        
        console.log('🔍 DEBUG WB: Signature avant téléchargement', {
            signature,
            isValidZip: signature === '504b0304',
            first10Bytes: Array.from(bytes.slice(0, 10))
        });
        
        if (signature !== '504b0304') {
            console.error('❌ WB: Blob corrompu détecté avant téléchargement !');
        }
    });
    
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