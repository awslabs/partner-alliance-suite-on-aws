import type {
  PptxSlideConfig,
  MatrixExportData,
  RoadmapExportData,
  ExportOptions,
  ExportError
} from '../types/export.types';
import { ExportErrorCodes } from '../types/export.types';

export class PptxGeneratorService {
  private pptx: any;

  constructor() {
    // L'initialisation sera faite de manière asynchrone
    this.pptx = null;
  }

  /**
   * Initialise PptxGenJS de manière asynchrone
   */
  private async initializePptxGenJS(): Promise<void> {
    if (this.pptx) return;

    try {
      // Import dynamique avec require pour éviter les erreurs TypeScript
      const PptxGenJS = require('pptxgenjs');
      this.pptx = new PptxGenJS();
      this.initializePresentation();
    } catch (error: any) {
      console.error('Failed to load pptxgenjs:', {
        error: error.message,
        stack: error.stack,
        moduleAvailable: typeof require !== 'undefined'
      });
      throw new Error(`PPTX generation library not available: ${error.message}`);
    }
  }

  /**
   * Initialise la présentation avec les paramètres de base
   */
  private initializePresentation(): void {
    // Configuration de base de la présentation
    this.pptx.defineLayout({
      name: 'MATRIX_LAYOUT',
      width: 10,
      height: 7.5
    });

    this.pptx.layout = 'MATRIX_LAYOUT';

    // Métadonnées de la présentation
    this.pptx.author = 'AWS Partner Alliance Suite';
    this.pptx.company = 'AWS Solutions';
    this.pptx.subject = 'Matrice de Solutions - Export';
  }

  /**
   * Génère un fichier PPTX complet
   */
  async generatePptx(
    matrixData: MatrixExportData,
    roadmapData?: RoadmapExportData,
    options: ExportOptions = { includeMatrix: true, includeRoadmap: false }
  ): Promise<Buffer> {
    try {
      
      // Initialiser PptxGenJS si nécessaire
      await this.initializePptxGenJS();

      // Générer directement les slides de matrice (pas de slide de titre séparé)
      if (options.includeMatrix) {
        await this.addMatrixSlides(matrixData);
      }

      // Générer le slide de roadmap si demandé
      if (options.includeRoadmap && roadmapData) {
        await this.addRoadmapSlide(roadmapData);
      }

      // Générer le buffer
      const pptxBuffer = await this.pptx.write({ outputType: 'nodebuffer' });
      
      return pptxBuffer;

    } catch (error: any) {
      console.error('Erreur lors de la génération PPTX:', {
        error: error.message,
        stack: error.stack,
        matrixName: matrixData?.name,
        hasRoadmap: !!roadmapData,
        options
      });
      throw new Error(`Erreur de génération PPTX: ${error.message || 'Unknown error'}`);
    }
  }

  /**
   * Ajoute les slides de matrice (avec division automatique si nécessaire)
   */
  private async addMatrixSlides(matrixData: MatrixExportData): Promise<void> {
    const maxCols = 6; // Maximum 6 colonnes par slide (5 + header)
    const maxRows = 8; // Maximum 8 lignes par slide (7 + header)
    
    const totalCols = matrixData.verticals.length;
    const totalRows = matrixData.horizontals.length;
    
    
    // Si la matrice est petite, un seul slide suffit
    if (totalCols <= maxCols - 1 && totalRows <= maxRows - 1) {
      await this.addMatrixSlide(matrixData);
      return;
    }
    
    // Diviser la matrice en plusieurs slides
    
    const colChunks = Math.ceil(totalCols / (maxCols - 1));
    const rowChunks = Math.ceil(totalRows / (maxRows - 1));
    
    let slideNumber = 1;
    
    for (let rowChunk = 0; rowChunk < rowChunks; rowChunk++) {
      for (let colChunk = 0; colChunk < colChunks; colChunk++) {
        const startRow = rowChunk * (maxRows - 1);
        const endRow = Math.min(startRow + (maxRows - 1), totalRows);
        const startCol = colChunk * (maxCols - 1);
        const endCol = Math.min(startCol + (maxCols - 1), totalCols);
        
        // Créer une sous-matrice
        const subMatrix: MatrixExportData = {
          ...matrixData,
          verticals: matrixData.verticals.slice(startCol, endCol),
          horizontals: matrixData.horizontals.slice(startRow, endRow),
          cells: matrixData.cells.slice(startRow, endRow).map(row =>
            row.slice(startCol, endCol)
          )
        };
        
        const slideTitle = colChunks > 1 || rowChunks > 1
          ? `${matrixData.name} - Partie ${slideNumber}/${colChunks * rowChunks}`
          : matrixData.name;
        
        await this.addMatrixSlide(subMatrix, slideTitle);
        slideNumber++;
      }
    }
  }

  /**
   * Ajoute un slide avec la matrice de solutions
   */
  private async addMatrixSlide(matrixData: MatrixExportData, customTitle?: string): Promise<void> {
    const slide = this.pptx.addSlide();

    // Titre compact avec toutes les informations sur une ligne
    const title = customTitle || matrixData.name;
    const status = this.getStatusLabel(matrixData.status);
    const lastModified = new Date(matrixData.updatedAt).toLocaleDateString('fr-FR');
    const dimensions = `${matrixData.verticals.length} groupes clients × ${matrixData.horizontals.length} gammes de services`;
    
    const compactTitle = `${title} | ${dimensions} | ${status} | Modifié: ${lastModified}`;
    
    slide.addText(compactTitle, {
      x: 0.3,
      y: 0.1,
      w: 9.4,
      h: 0.4,
      fontSize: 12,
      bold: true,
      color: '363636',
      align: 'center'
    });

    // Créer le tableau de la matrice avec plus d'espace
    await this.addMatrixTable(slide, matrixData);
  }

  /**
   * Ajoute le tableau de la matrice au slide
   */
  private async addMatrixTable(slide: any, matrixData: MatrixExportData): Promise<void> {
    const rows = matrixData.horizontals.length + 1; // +1 pour l'en-tête
    const cols = matrixData.verticals.length + 1; // +1 pour l'en-tête

    // Calculer les couleurs de vote
    const votingColors = this.calculateVotingColors(matrixData.voting);

    // Préparer les données du tableau
    const tableData: any[][] = [];

    // Ligne d'en-tête avec votes
    const headerRow = [''];
    for (let v = 0; v < matrixData.verticals.length; v++) {
      const voteCount = matrixData.voting?.verticalVotes[v] || 0;
      const headerText = voteCount > 0 
        ? `${this.truncateText(matrixData.verticals[v], 18)}\n👍 ${voteCount}`
        : this.truncateText(matrixData.verticals[v], 20);
      headerRow.push(headerText);
    }
    tableData.push(headerRow);

    // Lignes de données avec votes
    for (let h = 0; h < matrixData.horizontals.length; h++) {
      const voteCount = matrixData.voting?.horizontalVotes[h] || 0;
      const rowHeader = voteCount > 0 
        ? `${this.truncateText(matrixData.horizontals[h], 23)}\n👍 ${voteCount}`
        : this.truncateText(matrixData.horizontals[h], 25);
      
      const row = [rowHeader];
      
      for (let v = 0; v < matrixData.verticals.length; v++) {
        const cellData = matrixData.cells[h]?.[v];
        const cellText = this.formatCellContent(cellData);
        row.push(cellText);
      }
      
      tableData.push(row);
    }

    // Calculer la taille de police adaptée
    const fontSize = this.calculateFontSize(cols, rows);
    
    // Préparer les options de style pour les lignes et colonnes
    const rowOptions: any[] = [];
    const colOptions: any[] = [];
    
    // Style pour l'en-tête (première ligne)
    rowOptions.push({ 
      fill: { color: 'E8F4FD' }, 
      fontFace: 'Arial', 
      fontSize: fontSize + 1, 
      bold: true 
    });
    
    // Style pour les lignes de données avec couleurs de vote
    for (let h = 0; h < matrixData.horizontals.length; h++) {
      const isPopular = votingColors.isHorizontalPopular[h];
      rowOptions.push({
        fill: { color: isPopular ? 'FFF3CD' : 'FFFFFF' }, // Jaune clair pour populaire
        fontFace: 'Arial',
        fontSize: fontSize
      });
    }
    
    // Style pour la première colonne (en-têtes de lignes)
    colOptions.push({ 
      fill: { color: 'F8F9FA' }, 
      fontFace: 'Arial', 
      fontSize: fontSize, 
      bold: true 
    });
    
    // Style pour les colonnes avec couleurs de vote
    for (let v = 0; v < matrixData.verticals.length; v++) {
      const isPopular = votingColors.isVerticalPopular[v];
      colOptions.push({
        fill: { color: isPopular ? 'FFF3CD' : 'FFFFFF' }, // Jaune clair pour populaire
        fontFace: 'Arial',
        fontSize: fontSize
      });
    }
    
    // Maximiser l'utilisation de l'espace disponible
    slide.addTable(tableData, {
      x: 0.2,        // Commencer plus près du bord
      y: 0.6,        // Commencer juste après le titre compact
      w: 9.6,        // Utiliser presque toute la largeur
      h: 6.8,        // Utiliser presque toute la hauteur disponible
      fontSize: fontSize,
      border: { pt: 1, color: 'CCCCCC' },
      fill: { color: 'FFFFFF' },
      colW: this.calculateColumnWidths(cols),
      rowH: this.calculateRowHeights(rows),
      rowOptions: rowOptions,
      colOptions: colOptions
    });

    // Ajouter des cellules avec couleur hot spot si nécessaire
    this.addHotSpotCells(slide, matrixData, votingColors, fontSize);
  }

  /**
   * Ajoute un slide avec la roadmap
   */
  private async addRoadmapSlide(roadmapData: RoadmapExportData): Promise<void> {
    const slide = this.pptx.addSlide();

    // Titre compact avec toutes les informations sur une ligne
    const period = `${roadmapData.startQuarter} - ${roadmapData.endQuarter}`;
    const workstreamCount = roadmapData.workstreams.length;
    const totalActivities = roadmapData.workstreams.reduce((sum, ws) => sum + ws.activities.length, 0);
    const totalMilestones = roadmapData.workstreams.reduce((sum, ws) => sum + ws.milestones.length, 0);
    
    const compactTitle = `Roadmap | ${period} | ${workstreamCount} chantiers | ${totalActivities} activités | ${totalMilestones} jalons`;
    
    slide.addText(compactTitle, {
      x: 0.3,
      y: 0.1,
      w: 9.4,
      h: 0.4,
      fontSize: 12,
      bold: true,
      color: '363636',
      align: 'center'
    });

    // Ajouter la timeline
    await this.addRoadmapTimeline(slide, roadmapData);
  }

  /**
   * Ajoute la timeline de la roadmap - Version simplifiée et lisible
   */
  private async addRoadmapTimeline(slide: any, roadmapData: RoadmapExportData): Promise<void> {
    const startY = 0.8;
    const timelineHeight = 6.0;
    const workstreamHeight = Math.min(timelineHeight / roadmapData.workstreams.length, 1.0);
    
    // Configuration de la timeline
    const timelineStartX = 2.0;
    const timelineWidth = 7.5;
    const quarterWidth = timelineWidth / roadmapData.quarters.length;

    // En-tête des trimestres - simplifié
    roadmapData.quarters.forEach((quarter, index) => {
      slide.addText(quarter, {
        x: timelineStartX + (index * quarterWidth),
        y: startY - 0.4,
        w: quarterWidth,
        h: 0.3,
        fontSize: 9,
        align: 'center',
        color: '333333',
        bold: true
      });
    });

    // Ligne d'en-tête
    slide.addShape('line', {
      x: timelineStartX,
      y: startY - 0.1,
      w: timelineWidth,
      h: 0,
      line: { color: '333333', width: 2 }
    });

    // Chantiers - un par ligne, simplifié
    roadmapData.workstreams.forEach((workstream, wsIndex) => {
      const y = startY + (wsIndex * workstreamHeight);

      // Nom du chantier - simple rectangle avec texte
      slide.addShape('rect', {
        x: 0.3,
        y: y + 0.1,
        w: 1.6,
        h: 0.4,
        fill: { color: workstream.color?.replace('#', '') || '4A90E2' },
        line: { color: '333333', width: 1 }
      });

      slide.addText(this.truncateText(workstream.name, 12), {
        x: 0.3,
        y: y + 0.1,
        w: 1.6,
        h: 0.4,
        fontSize: 10,
        bold: true,
        align: 'center',
        valign: 'middle',
        color: 'FFFFFF'
      });

      // Activités - une seule ligne par chantier
      if (workstream.activities.length > 0) {
        // Prendre seulement les 3 premières activités pour éviter l'encombrement
        const displayActivities = workstream.activities.slice(0, 3);
        
        displayActivities.forEach((activity, actIndex) => {
          const startPos = this.getQuarterPosition(activity.startQuarter, roadmapData.quarters);
          const endPos = this.getQuarterPosition(activity.endQuarter, roadmapData.quarters);
          
          if (startPos >= 0 && endPos >= 0) {
            const x = timelineStartX + (startPos * quarterWidth);
            const width = Math.max((endPos - startPos + 1) * quarterWidth - 0.1, quarterWidth * 0.5);
            const activityY = y + 0.15 + (actIndex * 0.12);

            // Barre d'activité simple
            slide.addShape('rect', {
              x,
              y: activityY,
              w: width,
              h: 0.1,
              fill: { color: this.getActivityColor(activity.status, workstream.color) },
              line: { color: '333333', width: 0.5 }
            });

            // Texte de l'activité seulement si assez de place
            if (width > 1.0) {
              slide.addText(this.truncateText(activity.name, Math.floor(width * 10)), {
                x,
                y: activityY,
                w: width,
                h: 0.1,
                fontSize: 7,
                color: 'FFFFFF',
                align: 'center',
                valign: 'middle',
                bold: true
              });
            }
          }
        });

        // Indicateur s'il y a plus d'activités
        if (workstream.activities.length > 3) {
          slide.addText(`+${workstream.activities.length - 3} autres`, {
            x: timelineStartX + timelineWidth - 1,
            y: y + 0.5,
            w: 1,
            h: 0.15,
            fontSize: 6,
            color: '666666',
            align: 'right'
          });
        }
      }

      // Jalons - simples losanges
      workstream.milestones.forEach((milestone) => {
        const milestonePos = this.getQuarterPosition(milestone.quarter, roadmapData.quarters);
        if (milestonePos >= 0) {
          const x = timelineStartX + (milestonePos * quarterWidth) + (quarterWidth / 2);
          const milestoneY = y + workstreamHeight - 0.2;

          // Losange simple pour le jalon
          slide.addShape('diamond', {
            x: x - 0.06,
            y: milestoneY - 0.06,
            w: 0.12,
            h: 0.12,
            fill: { color: this.getMilestoneColor(milestone.status) },
            line: { color: '333333', width: 1 }
          });
        }
      });

      // Ligne de séparation
      if (wsIndex < roadmapData.workstreams.length - 1) {
        slide.addShape('line', {
          x: 0.3,
          y: y + workstreamHeight - 0.05,
          w: timelineStartX + timelineWidth - 0.3,
          h: 0,
          line: { color: 'DDDDDD', width: 1 }
        });
      }
    });

    // Légende simplifiée
    this.addRoadmapLegend(slide, startY + timelineHeight + 0.2);
  }

  /**
   * Ajoute une légende pour les statuts de la roadmap - Version simplifiée
   */
  private addRoadmapLegend(slide: any, y: number): void {
    const legendItems = [
      { label: 'Planifié', color: '6C757D' },
      { label: 'En cours', color: '007BFF' },
      { label: 'Terminé', color: '28A745' },
      { label: 'Bloqué', color: 'DC3545' }
    ];

    // Titre de la légende
    slide.addText('Statuts :', {
      x: 0.5,
      y: y,
      w: 1.2,
      h: 0.25,
      fontSize: 9,
      bold: true,
      color: '333333'
    });

    // Items de légende sur une seule ligne
    legendItems.forEach((item, index) => {
      const x = 1.8 + (index * 2.0);
      
      // Carré coloré plus grand
      slide.addShape('rect', {
        x: x,
        y: y + 0.05,
        w: 0.2,
        h: 0.15,
        fill: { color: item.color },
        line: { color: '333333', width: 1 }
      });

      // Label plus lisible
      slide.addText(item.label, {
        x: x + 0.25,
        y: y,
        w: 1.5,
        h: 0.25,
        fontSize: 8,
        color: '333333',
        valign: 'middle'
      });
    });
  }

  /**
   * Formate le contenu d'une cellule pour l'affichage
   */
  private formatCellContent(cellData?: any): string {
    if (!cellData || cellData.isEmpty) {
      return '';
    }

    const parts: string[] = [];
    const maxLength = 150; // Limite de caractères par cellule
    const maxItems = 3; // Maximum 3 éléments par type

    // Textes personnalisés (limités)
    if (cellData.customTexts && cellData.customTexts.length > 0) {
      const limitedTexts = cellData.customTexts.slice(0, maxItems);
      parts.push(...limitedTexts);
      if (cellData.customTexts.length > maxItems) {
        parts.push(`... (+${cellData.customTexts.length - maxItems} autres)`);
      }
    }

    // Note personnalisée (tronquée si trop longue)
    if (cellData.customNote) {
      const note = cellData.customNote.length > 50
        ? cellData.customNote.substring(0, 47) + '...'
        : cellData.customNote;
      parts.push(note);
    }

    // Références liées (limitées)
    if (cellData.linkedReferences && cellData.linkedReferences.length > 0) {
      const limitedRefs = cellData.linkedReferences.slice(0, maxItems);
      let refText = `Réf: ${limitedRefs.join(', ')}`;
      if (cellData.linkedReferences.length > maxItems) {
        refText += ` (+${cellData.linkedReferences.length - maxItems})`;
      }
      parts.push(refText);
    }

    // Offres liées (limitées)
    if (cellData.linkedOfferings && cellData.linkedOfferings.length > 0) {
      const limitedOfferings = cellData.linkedOfferings.slice(0, maxItems);
      let offerText = `Offres: ${limitedOfferings.join(', ')}`;
      if (cellData.linkedOfferings.length > maxItems) {
        offerText += ` (+${cellData.linkedOfferings.length - maxItems})`;
      }
      parts.push(offerText);
    }

    // Joindre et tronquer si nécessaire
    let result = parts.join('\n');
    if (result.length > maxLength) {
      result = result.substring(0, maxLength - 3) + '...';
    }

    return result;
  }

  /**
   * Calcule les largeurs des colonnes
   */
  private calculateColumnWidths(cols: number): number[] {
    const headerWidth = 1.8; // Largeur de la première colonne (un peu plus large)
    const remainingWidth = 7.8; // Plus d'espace disponible (9.6 - 1.8)
    const colWidth = remainingWidth / (cols - 1);
    
    return [headerWidth, ...Array(cols - 1).fill(colWidth)];
  }

  /**
   * Calcule les hauteurs des lignes
   */
  private calculateRowHeights(rows: number): number[] {
    const headerHeight = 0.5; // Légèrement plus haut pour l'en-tête
    const availableHeight = 6.3; // Plus d'espace disponible (6.8 - 0.5 header)
    const rowHeight = Math.max(availableHeight / (rows - 1), 0.4); // Minimum 0.4 par ligne
    
    return [headerHeight, ...Array(rows - 1).fill(rowHeight)];
  }

  /**
   * Obtient la position d'un trimestre dans la timeline
   */
  private getQuarterPosition(quarter: string, quarters: string[]): number {
    return quarters.indexOf(quarter);
  }

  /**
   * Obtient la couleur d'une activité selon son statut
   */
  private getActivityColor(status: string, workstreamColor?: string): string {
    switch (status) {
      case 'completed':
        return '28A745'; // Vert
      case 'in-progress':
        return workstreamColor?.replace('#', '') || '007BFF'; // Bleu ou couleur du chantier
      case 'blocked':
        return 'DC3545'; // Rouge
      case 'planned':
      default:
        return '6C757D'; // Gris
    }
  }

  /**
   * Obtient la couleur d'un jalon selon son statut
   */
  private getMilestoneColor(status: string): string {
    switch (status) {
      case 'completed':
        return '28A745'; // Vert
      case 'in-progress':
        return 'FFC107'; // Jaune
      case 'blocked':
        return 'DC3545'; // Rouge
      case 'planned':
      default:
        return '6C757D'; // Gris
    }
  }

  /**
   * Obtient le label d'un statut
   */
  private getStatusLabel(status: string): string {
    switch (status) {
      case 'draft':
        return 'Brouillon';
      case 'published':
        return 'Publié';
      case 'archived':
        return 'Archivé';
      default:
        return status;
    }
  }

  /**
   * Tronque un texte à une longueur donnée
   */
  private truncateText(text: string, maxLength: number): string {
    if (!text || text.length <= maxLength) {
      return text || '';
    }
    return text.substring(0, maxLength - 3) + '...';
  }

  /**
   * Calcule la taille de police adaptée selon la taille de la matrice
   */
  private calculateFontSize(cols: number, rows: number): number {
    // Taille de base
    let fontSize = 10;
    
    // Réduire la taille si beaucoup de colonnes
    if (cols > 5) fontSize = 9;
    if (cols > 7) fontSize = 8;
    
    // Réduire encore si beaucoup de lignes
    if (rows > 6) fontSize = Math.max(fontSize - 1, 7);
    if (rows > 8) fontSize = Math.max(fontSize - 1, 6);
    
    return fontSize;
  }

  /**
   * Calcule les couleurs de vote pour la matrice
   */
  private calculateVotingColors(voting?: { verticalVotes: number[]; horizontalVotes: number[] }) {
    if (!voting) {
      return {
        isVerticalPopular: [],
        isHorizontalPopular: [],
        hotSpots: []
      };
    }

    // Trouver les seuils pour déterminer les couleurs
    const maxVerticalVotes = Math.max(...voting.verticalVotes, 0);
    const maxHorizontalVotes = Math.max(...voting.horizontalVotes, 0);
    
    // Seuil pour être considéré comme "populaire" (au moins 50% du max, minimum 2 votes)
    const verticalThreshold = Math.max(Math.ceil(maxVerticalVotes * 0.5), 2);
    const horizontalThreshold = Math.max(Math.ceil(maxHorizontalVotes * 0.5), 2);

    // Calculer les colonnes et lignes populaires
    const isVerticalPopular = voting.verticalVotes.map(votes => votes >= verticalThreshold);
    const isHorizontalPopular = voting.horizontalVotes.map(votes => votes >= horizontalThreshold);

    // Calculer les hot spots (intersection de ligne et colonne populaires)
    const hotSpots: { row: number; col: number }[] = [];
    for (let h = 0; h < isHorizontalPopular.length; h++) {
      for (let v = 0; v < isVerticalPopular.length; v++) {
        if (isHorizontalPopular[h] && isVerticalPopular[v]) {
          hotSpots.push({ row: h + 1, col: v + 1 }); // +1 car on compte les en-têtes
        }
      }
    }

    return {
      isVerticalPopular,
      isHorizontalPopular,
      hotSpots
    };
  }

  /**
   * Ajoute des cellules avec couleur hot spot
   */
  private addHotSpotCells(slide: any, matrixData: MatrixExportData, votingColors: any, fontSize: number): void {
    if (!votingColors.hotSpots.length) return;

    // Calculer les positions des cellules
    const tableX = 0.2;
    const tableY = 0.6;
    const tableW = 9.6;
    const tableH = 6.8;
    
    const cols = matrixData.verticals.length + 1;
    const rows = matrixData.horizontals.length + 1;
    
    const cellW = tableW / cols;
    const cellH = tableH / rows;

    // Ajouter une couleur orange pour les hot spots
    votingColors.hotSpots.forEach((hotSpot: { row: number; col: number }) => {
      const cellX = tableX + (hotSpot.col * cellW);
      const cellY = tableY + (hotSpot.row * cellH);
      
      // Ajouter un rectangle orange semi-transparent par-dessus la cellule
      slide.addShape('rect', {
        x: cellX,
        y: cellY,
        w: cellW,
        h: cellH,
        fill: { color: 'FD7E14', transparency: 30 }, // Orange avec transparence
        line: { color: 'FD7E14', width: 2 }
      });
    });
  }
}