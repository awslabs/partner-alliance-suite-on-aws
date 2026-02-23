import { get } from 'svelte/store';
import { apiService } from './api.service';
import { currentMatrix } from '$lib/stores/solution-matrix';
import type { 
  ExportRequest, 
  ExportOptions, 
  MatrixExportData, 
  RoadmapExportData, 
  CellExportData,
  WorkstreamExportData,
  ActivityExportData,
  MilestoneExportData
} from '$lib/types/export.types';
import type { SolutionMatrix, CellContent, RoadmapConfig } from '$lib/types/solution-matrix';
import { logger } from '$lib/utils/logger';
  import { _, t } from '$lib/i18n';;

export class ExportService {
  /**
   * Exporte une matrice de solutions en format PPTX
   */
  static async exportToPptx(matrixId: string, options: ExportOptions): Promise<void> {
    const matrixData = get(currentMatrix);
    
    if (!matrixData) {
      throw new Error('Aucune matrice chargée pour l\'export');
    }

    // Préparer les données d'export
    const exportRequest: ExportRequest = {
      matrixData: this.formatMatrixData(matrixData),
      roadmapData: options?.includeRoadmap ? this.formatRoadmapData(matrixData.roadmap) : undefined,
      options
    };

    try {
      // Appel API pour générer le PPTX - utilisation directe du service API
      const response = await apiService.postDownloadFile(
        `/solution-matrix/${matrixId}/export/pptx`,
        exportRequest
      );

      // Télécharger le fichier
      const fileName = this.generateFileName(matrixData.name, 'pptx', options);
      this.downloadFile(response, fileName);
      
    } catch (error: any) {
      logger.error("Error occurred");
      throw new Error(
        error?.response?.data.message || 
        "Translation: domains.common.general.erreurLorsDeLaGNRationD"
      );
    }
  }

  /**
   * Formate les données de la matrice pour l'export
   */
  private static formatMatrixData(matrix: SolutionMatrix): MatrixExportData {
    return {
      name: matrix.name,
      description: matrix.description,
      verticals: matrix.verticals,
      horizontals: matrix.horizontals,
      cells: matrix.cells.map(row => 
        row.map(cell => this.formatCellData(cell.content))
      ),
      voting: matrix.voting,
      status: matrix.status,
      createdAt: matrix.createdAt,
      updatedAt: matrix.updatedAt
    };
  }

  /**
   * Formate les données d'une cellule pour l'export
   */
  private static formatCellData(content: CellContent): CellExportData {
    return {
      customTexts: content?.customTexts.map(item => item.text) || [],
      customNote: content.customNote,
      linkedReferences: content?.linkedReferences.map(ref => ref.displayName || ref.id) || [],
      linkedOfferings: content?.linkedOfferings.map(off => off.displayName || off.id) || [],
      isEmpty: (!content.customTexts || content.customTexts.length === 0) && 
               (!content.customNote || content.customNote.trim() === '') &&
               (!content.linkedReferences || content.linkedReferences.length === 0) &&
               (!content.linkedOfferings || content.linkedOfferings.length === 0)
    };
  }

  /**
   * Formate les données de la roadmap pour l'export
   */
  private static formatRoadmapData(roadmap?: RoadmapConfig): RoadmapExportData | undefined {
    if (!roadmap) return undefined;

    // Générer la liste des trimestres
    const quarters = this.generateQuartersList(roadmap.startQuarter, roadmap.endQuarter);

    return {
      startQuarter: roadmap.startQuarter,
      endQuarter: roadmap.endQuarter,
      quarters,
      workstreams: roadmap.workstreams.map(ws => this.formatWorkstreamData(ws))
    };
  }

  /**
   * Formate les données d'un chantier pour l'export
   */
  private static formatWorkstreamData(workstream: any): WorkstreamExportData {
    return {
      name: workstream.name,
      color: workstream.color,
      activities: workstream?.activities.map((activity: any) => this.formatActivityData(activity)) || [],
      milestones: workstream?.milestones.map((milestone: any) => this.formatMilestoneData(milestone)) || []
    };
  }

  /**
   * Formate les données d'une activité pour l'export
   */
  private static formatActivityData(activity: any): ActivityExportData {
    return {
      name: activity.name,
      description: activity.description,
      startQuarter: activity.startQuarter,
      endQuarter: activity.endQuarter,
      status: activity.status
    };
  }

  /**
   * Formate les données d'un jalon pour l'export
   */
  private static formatMilestoneData(milestone: any): MilestoneExportData {
    return {
      name: milestone.name,
      description: milestone.description,
      quarter: milestone.quarter,
      status: milestone.status
    };
  }

  /**
   * Génère la liste des trimestres entre deux trimestres
   */
  private static generateQuartersList(startQuarter: string, endQuarter: string): string[] {
    const quarters: string[] = [];
    
    // Parser les trimestres (format "Q1 2024")
    const parseQuarter = (quarter: string) => {
      const [q, year] = quarter.split(' ');
      return { quarter: parseInt(q.replace('Q', '')), year: parseInt(year) };
    };

    const start = parseQuarter(startQuarter);
    const end = parseQuarter(endQuarter);

    let currentYear = start.year;
    let currentQuarter = start.quarter;

    while (currentYear < end.year || (currentYear === end.year && currentQuarter <= end.quarter)) {
      quarters.push(`Q${currentQuarter} ${currentYear}`);
      
      currentQuarter++;
      if (currentQuarter > 4) {
        currentQuarter = 1;
        currentYear++;
      }
    }

    return quarters;
  }

  /**
   * Génère le nom du fichier d'export
   */
  private static generateFileName(matrixName: string, format: string, options: ExportOptions): string {
    const sanitizedName = matrixName.replace(/[^a-zA-Z0-9\-_]/g, '_');
    const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    let suffix: string = '';
    if (options.includeMatrix && options.includeRoadmap) {
      suffix = '_complet';
    } else if (options.includeMatrix) {
      suffix = '_matrice';
    } else if (options.includeRoadmap) {
      suffix = '_roadmap';
    }

    return `${sanitizedName}${suffix}_${timestamp}.${format}`;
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
  static validateExportOptions(options: ExportOptions): string[] {
    const errors: string[] = [];

    if (!options.includeMatrix && !options.includeRoadmap) {
      errors.push("Translation: domains.common.general.auMoinsUnLMentDoitTreS_");
    }

    return errors;
  }

  /**
   * Estime la taille du fichier d'export (en MB)
   */
  static estimateFileSize(matrixData?: SolutionMatrix, includeRoadmap: boolean = false): number {
    if (!matrixData) return 0;

    // Estimation basique : 
    // - Matrice de base : ~0.5 MB
    // - Par cellule non vide : ~0.01 MB
    // - Roadmap : ~0.2 MB
    
    let estimatedSize = 0.5; // Base PPTX

    // Compter les cellules non vides
    const nonEmptyCells = matrixData.cells.flat().filter(cell => {
      const content = cell.content;
      return (content.customTexts && content.customTexts.length > 0) ||
             (content.customNote && content.customNote.trim() !== '') ||
             (content.linkedReferences && content.linkedReferences.length > 0) ||
             (content.linkedOfferings && content.linkedOfferings.length > 0);
    }).length;

    estimatedSize += nonEmptyCells * 0.01;

    if (includeRoadmap && matrixData.roadmap) {
      estimatedSize += 0.2;
      // Ajouter pour les activités et jalons
      const totalItems = matrixData.roadmap.workstreams.reduce((sum, ws) => 
        sum + (ws?.activities.length || 0) + (ws?.milestones.length || 0), 0
      );
      estimatedSize += totalItems * 0.005;
    }

    return Math.round(estimatedSize * 100) / 100; // Arrondir à 2 décimales
  }
}