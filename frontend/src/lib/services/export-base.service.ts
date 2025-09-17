import { apiService } from './api.service';
import { logger } from '$lib/utils/logger';
  import { t } from '$lib/utils/temp-i18n';

export interface BaseExportOptions {
  customTitle?: string;
  [key: string]: any; // Permet d'étendre avec des options spécifiques
}

export interface BaseExportRequest {
  options: BaseExportOptions;
  [key: string]: any; // Permet d'ajouter des données spécifiques
}

/**
 * Service de base pour tous les exports PPTX
 * Fournit une interface commune et des méthodes utilitaires
 */
export abstract class BaseExportService {
  /**
   * Exporte des données en format PPTX
   * @param endpoint - L'endpoint API à appeler
   * @param data - Les données à exporter
   * @param filename - Le nom du fichier à télécharger
   */
  protected static async performExport(
    endpoint: string,
    data: BaseExportRequest,
    filename: string
  ): Promise<void> {
    try {
      logger.info(`Début de l'export PPTX vers ${endpoint}`);
      
      // Validation de base
      this.validateExportData(data);
      
      // Appel API pour générer le PPTX
      const blob = await apiService.postDownloadFile(endpoint, data);
      
      // Téléchargement du fichier
      this.downloadBlob(blob, filename);
      
      logger.info('Export PPTX terminé avec succès');
    } catch (error: any) {
      logger.error('Erreur lors de l\'export PPTX:', error);
      throw new Error(`Erreur lors de l'export: ${error.message}`);
    }
  }

  /**
   * Valide les données d'export de base
   */
  protected static validateExportData(data: BaseExportRequest): void {
    if (!data) {
      throw new Error('Données d\'export requises');
    }
    
    if (!data.options) {
      throw new Error('Options d\'export requises');
    }
  }

  /**
   * Télécharge un blob en tant que fichier
   */
  protected static downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * Génère un nom de fichier avec timestamp
   */
  protected static generateFilename(prefix: string, title?: string): string {
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const cleanTitle = title ? title.replace(/[^a-zA-Z0-9\s-]/g, '').replace(/\s+/g, '_') : '';
    return `${prefix}${cleanTitle ? `_${cleanTitle}` : ''}_${timestamp}.pptx`;
  }
}