import type {
  WorkingBackwardsExportOptions,
  WorkingBackwardsExportData,
  WorkingBackwardsQuestionData,
  WorkingBackwardsPostItData
} from '../types/working-backwards-export.types';
import type {
  WorkingBackwardsAnalysis,
  WorkingBackwardsPostIt
} from '../../../shared/types/index';
import { WORKING_BACKWARDS_QUESTIONS } from '../../../shared/types/index';

export class WorkingBackwardsPptxService {
  private pptx: any;

  constructor() {
    this.pptx = null;
  }

  /**
   * Initialise PptxGenJS de manière asynchrone
   */
  private async initializePptxGenJS(): Promise<void> {
    if (this.pptx) return;

    try {
      console.log('Initializing PptxGenJS for Working Backwards...');
      const PptxGenJS = require('pptxgenjs');
      this.pptx = new PptxGenJS();
      console.log('PptxGenJS initialized successfully for Working Backwards');
    } catch (error: any) {
      console.error('Failed to load pptxgenjs:', {
        error: error.message,
        stack: error.stack
      });
      throw new Error(`PPTX generation library not available: ${error.message}`);
    }
  }

  /**
   * Génère un fichier PPTX avec colonnes Working Backwards
   */
  async generatePptx(
    analysisData: WorkingBackwardsAnalysis,
    postItsData: WorkingBackwardsPostIt[],
    options: WorkingBackwardsExportOptions = {}
  ): Promise<Buffer> {
    try {
      console.log('Starting Working Backwards PPTX generation...');

      // Initialiser PptxGenJS
      await this.initializePptxGenJS();

      // Formater les données pour l'export
      const exportData = this.formatDataForExport(analysisData, postItsData);

      // Créer le slide principal
      const slide = this.pptx.addSlide();

      // Ajouter le titre
      slide.addText(exportData.title || 'Working Backwards Analysis', {
        x: 0.5,
        y: 0.2,
        w: 9,
        h: 0.6,
        fontSize: 18,
        bold: true,
        color: '363636',
        align: 'center'
      });

      // Ajouter les colonnes Working Backwards
      this.addWorkingBackwardsColumns(slide, exportData);

      // Générer le buffer
      console.log('Generating PPTX buffer...');
      const pptxBuffer = await this.pptx.write({ outputType: 'nodebuffer' });
      console.log('PPTX buffer generated successfully, size:', pptxBuffer.length);

      return pptxBuffer;

    } catch (error: any) {
      console.error('Erreur lors de la génération PPTX:', {
        error: error.message,
        stack: error.stack
      });
      throw new Error(`Erreur de génération PPTX: ${error.message || 'Unknown error'}`);
    }
  }

  /**
   * Formate les données pour l'export
   */
  private formatDataForExport(
    analysisData: WorkingBackwardsAnalysis,
    postItsData: WorkingBackwardsPostIt[]
  ): WorkingBackwardsExportData {
    // Utiliser toutes les 5 questions Working Backwards
    const allQuestions = WORKING_BACKWARDS_QUESTIONS;

    // Grouper les post-its par question
    const questionData: WorkingBackwardsQuestionData[] = allQuestions.map(question => {
      const questionPostIts = postItsData
        .filter(postIt => postIt.question === question.value && !postIt.stackParentId)
        .map(postIt => ({
          id: postIt.id,
          content: postIt.content,
          votes: postIt.votes,
          position: postIt.position,
          stackChildren: postIt.stackChildren,
          stackOrder: postIt.stackOrder,
          connectionsRight: postIt.connectionsRight || [],
          connectionsLeft: postIt.connectionsLeft || []
        }));

      return {
        id: question.value,
        label: question.label,
        description: question.description,
        postIts: questionPostIts
      };
    });

    return {
      title: analysisData.title,
      description: analysisData.description,
      questions: questionData,
      connections: [],
      createdAt: analysisData.createdAt,
      updatedAt: analysisData.updatedAt
    };
  }

  /**
   * Ajoute les colonnes Working Backwards au slide
   */
  private addWorkingBackwardsColumns(slide: any, exportData: WorkingBackwardsExportData): void {
    // Map pour stocker les références des shapes de post-its
    const postItShapes = new Map<string, string>();

    // Dimensions pour 5 colonnes sur slide standard (10x7.5 pouces)
    const startY = 1.0;
    const availableHeight = 4.5; // Hauteur réduite pour tenir dans le slide (7.5 - 1.0 - 2.0 marge)
    const availableWidth = 9.0;
    const columnCount = 5;
    const columnWidth = availableWidth / columnCount;
    const actualColumnWidth = columnWidth - 0.05;

    // Couleurs pour chaque colonne Working Backwards
    const columnColors = ['bfdbfe', 'f3e8ff', 'd1fae5', 'fef3c7', 'fce7f3'];

    exportData.questions.forEach((question, index) => {
      const x = 0.5 + (index * columnWidth);
      const color = columnColors[index % columnColors.length];

      // Fond de la colonne
      slide.addShape('rect', {
        x: x,
        y: startY,
        w: actualColumnWidth,
        h: availableHeight,
        fill: { color: color },
        line: { color: 'd1d5db', width: 1 }
      });

      // En-tête de la colonne
      slide.addText(question.label, {
        x: x + 0.02,
        y: startY + 0.05,
        w: actualColumnWidth - 0.04,
        h: 0.3,
        fontSize: 10,
        bold: true,
        color: '1f2937',
        align: 'center'
      });

      // Description de la question
      slide.addText(question.description, {
        x: x + 0.02,
        y: startY + 0.35,
        w: actualColumnWidth - 0.04,
        h: 0.3,
        fontSize: 8,
        color: '6b7280',
        align: 'center'
      });

      // Post-its de la colonne
      this.addPostItsToColumn(
        slide,
        question.postIts,
        x + 0.05,
        startY + 0.7,
        actualColumnWidth - 0.1,
        availableHeight - 0.8,
        postItShapes
      );
    });

    // Ajouter les connecteurs entre post-its
    this.addConnectors(slide, exportData, postItShapes);
  }

  /**
   * Ajoute les post-its à une colonne
   */
  private addPostItsToColumn(
    slide: any,
    postIts: WorkingBackwardsPostItData[],
    x: number,
    y: number,
    width: number,
    height: number,
    postItShapes: Map<string, string>
  ): void {
    if (postIts.length === 0) {
      slide.addText('Aucune idée', {
        x: x,
        y: y + height / 2 - 0.15,
        w: width,
        h: 0.3,
        fontSize: 10,
        color: '999999',
        align: 'center',
        italic: true
      });
      return;
    }

    // Calculer l'espacement des post-its
    const postItSpacing = 0.05;
    const minPostItHeight = 0.4;
    const maxPostItHeight = 0.8;

    const idealPostItHeight = height / Math.max(postIts.length, 1) - postItSpacing;
    const postItHeight = Math.max(minPostItHeight, Math.min(maxPostItHeight, idealPostItHeight));

    const maxPostIts = Math.floor(height / (postItHeight + postItSpacing));
    const displayPostIts = postIts.slice(0, maxPostIts);

    displayPostIts.forEach((postIt, index) => {
      const postItY = y + (index * (postItHeight + postItSpacing));
      const shapeName = `postit_${postIt.id.replace(/-/g, '_')}`;

      // Fond du post-it
      slide.addShape('rect', {
        x: x,
        y: postItY,
        w: width,
        h: postItHeight,
        fill: { color: 'FFFACD' },
        line: { color: 'DDDDDD', width: 1 },
        shapeName: shapeName
      });

      // Stocker la référence et les coordonnées réelles
      postItShapes.set(postIt.id, shapeName);
      (postIt as any).realPosition = {
        x: x,
        y: postItY,
        width: width,
        height: postItHeight
      };

      // Contenu du post-it
      const content = this.truncateText(postIt.content, 50);
      slide.addText(content, {
        x: x + 0.05,
        y: postItY + 0.05,
        w: width - 0.1,
        h: postItHeight - 0.1,
        fontSize: 9,
        color: '333333',
        align: 'left',
        valign: 'top'
      });
    });

    // Indicateur s'il y a plus de post-its
    if (postIts.length > maxPostIts) {
      slide.addText(`+${postIts.length - maxPostIts} autres`, {
        x: x,
        y: y + height - 0.3,
        w: width,
        h: 0.25,
        fontSize: 8,
        color: '666666',
        align: 'center',
        italic: true
      });
    }
  }

  /**
   * Ajoute les connecteurs entre les post-its
   */
  private addConnectors(
    slide: any,
    exportData: WorkingBackwardsExportData,
    postItShapes: Map<string, string>
  ): void {
    const processedConnections = new Set<string>();

    exportData.questions.forEach(question => {
      question.postIts.forEach(postIt => {
        if (postIt.connectionsRight && postIt.connectionsRight.length > 0) {
          postIt.connectionsRight.forEach(targetId => {
            const connectionKey = `${postIt.id}->${targetId}`;

            if (!processedConnections.has(connectionKey)) {
              processedConnections.add(connectionKey);

              const sourceShapeName = postItShapes.get(postIt.id);
              const targetShapeName = postItShapes.get(targetId);

              if (sourceShapeName && targetShapeName) {
                this.addConnectorLine(slide, postIt, targetId, exportData);
              }
            }
          });
        }
      });
    });
  }

  /**
   * Ajoute une ligne de connecteur entre deux post-its
   */
  private addConnectorLine(
    slide: any,
    sourcePostIt: WorkingBackwardsPostItData,
    targetId: string,
    exportData: WorkingBackwardsExportData
  ): void {
    // Trouver le post-it cible
    let targetPostIt: WorkingBackwardsPostItData | undefined;
    exportData.questions.forEach(question => {
      question.postIts.forEach(postIt => {
        if (postIt.id === targetId) {
          targetPostIt = postIt;
        }
      });
    });

    if (!targetPostIt) return;

    const sourcePosition = (sourcePostIt as any).realPosition;
    const targetPosition = (targetPostIt as any).realPosition;

    if (!sourcePosition || !targetPosition) return;

    // Points de connexion : milieu du bord droit vers milieu du bord gauche
    const connectionStartX = sourcePosition.x + sourcePosition.width;
    const connectionStartY = sourcePosition.y + (sourcePosition.height / 2);
    const connectionEndX = targetPosition.x;
    const connectionEndY = targetPosition.y + (targetPosition.height / 2);

    // Calculer les dimensions
    const lineWidth = connectionEndX - connectionStartX;
    const lineHeight = connectionEndY - connectionStartY;

    // Créer la ligne avec flipV pour les flèches qui montent
    slide.addShape('line', {
      x: connectionStartX,
      y: lineHeight < 0 ? connectionEndY : connectionStartY,
      w: lineWidth,
      h: Math.abs(lineHeight),
      flipV: lineHeight < 0,
      line: {
        color: '4F46E5',
        width: 2,
        endArrowType: 'triangle'
      }
    });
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
}