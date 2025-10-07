import type {
  SolutionMatrix,
  MatrixCell,
  RoadmapConfig
} from '../../../shared/types/index';
import type {
  MatrixExportData,
  RoadmapExportData,
  ExportOptions
} from '../types/export.types';
import JSZip from 'jszip';

/**
 * Configuration des couleurs pour les matrices de solutions
 */
const MATRIX_COLORS = {
  header: { bg: 'E3F2FD', border: '2196F3', text: '1565C0' },
  cell: { bg: 'F5F5F5', border: '9E9E9E', text: '424242' },
  cellFilled: { bg: 'E8F5E8', border: '4CAF50', text: '2E7D32' },
  roadmapHeader: { bg: 'FFF3E0', border: 'FF9800', text: 'E65100' }
};

/**
 * Couleurs pour les workstreams de roadmap
 */
const WORKSTREAM_COLORS = [
  { bg: 'E3F2FD', border: '2196F3', text: '1565C0' }, // Bleu
  { bg: 'E8F5E8', border: '4CAF50', text: '2E7D32' }, // Vert
  { bg: 'FFF3E0', border: 'FF9800', text: 'E65100' }, // Orange
  { bg: 'F3E5F5', border: '9C27B0', text: '7B1FA2' }, // Violet
  { bg: 'FFEBEE', border: 'F44336', text: 'C62828' }, // Rouge
  { bg: 'E0F2F1', border: '009688', text: '00695C' }  // Teal
];

/**
 * Dimensions et positions pour le layout PPTX
 */
const LAYOUT_CONFIG = {
  slideWidth: 9144000,   // 10 pouces en EMU
  slideHeight: 6858000,  // 7.5 pouces en EMU
  titleHeight: 457200,   // 0.5 pouce
  marginTop: 571500,     // 0.625 pouce
  marginSide: 228600,    // 0.25 pouce
  marginBottom: 228600,  // 0.25 pouce
  cellSpacing: 38100     // Espacement entre cellules
};

export class MatrixPptxService {
  constructor() {
    // Générateur PPTX custom avec JSZip
  }

  /**
   * Génère un fichier PPTX avec matrice de solutions et roadmap optionnelle
   */
  async generatePptx(
    matrixData: MatrixExportData,
    roadmapData?: RoadmapExportData,
    options: ExportOptions = { includeMatrix: true, includeRoadmap: false }
  ): Promise<Buffer> {
    try {
      // Validation des données d'entrée
      this.validateInputData(matrixData, roadmapData, options);

      // Utiliser le titre personnalisé si fourni
      const title = options.customTitle || `Matrice de Solutions - ${matrixData.name}`;

      // Créer le fichier PPTX avec JSZip
      const pptxBuffer = await this.createPptxFile(title, matrixData, roadmapData, options);

      return pptxBuffer;

    } catch (error: any) {
      // Handle cases where error might be undefined, null, or not an Error object
      let errorMessage = 'Unknown error';
      
      if (error === null) {
        errorMessage = 'Null error';
      } else if (error === undefined) {
        errorMessage = 'Undefined error';
      } else if (typeof error === 'string') {
        errorMessage = error;
      } else if (error instanceof Error) {
        errorMessage = error.message;
      } else if (error && typeof error === 'object') {
        errorMessage = error.message || error.toString() || 'Object error without message';
      } else {
        errorMessage = String(error);
      }
      
      const errorDetails = {
        error: errorMessage,
        stack: error?.stack || 'No stack trace available',
        name: error?.name || 'Unknown',
        code: error?.code || 'No code'
      };
      
      console.error('❌ Erreur lors de la génération PPTX Matrix:', errorDetails);
      throw new Error(`Erreur de génération PPTX Matrix: ${errorMessage}`);
    }
  }

  /**
   * Valide les données d'entrée
   */
  private validateInputData(
    matrixData: MatrixExportData,
    roadmapData?: RoadmapExportData,
    options: ExportOptions = { includeMatrix: true, includeRoadmap: false }
  ): void {
    if (!matrixData) {
      throw new Error('Matrix data is required');
    }

    if (!matrixData.name || typeof matrixData.name !== 'string') {
      throw new Error('Matrix name is required and must be a string');
    }

    if (!Array.isArray(matrixData.verticals) || matrixData.verticals.length === 0) {
      throw new Error('Matrix verticals are required and must be a non-empty array');
    }

    if (!Array.isArray(matrixData.horizontals) || matrixData.horizontals.length === 0) {
      throw new Error('Matrix horizontals are required and must be a non-empty array');
    }

    if (!Array.isArray(matrixData.cells)) {
      throw new Error('Matrix cells must be an array');
    }

    // Valider les dimensions de la matrice
    if (matrixData.cells.length !== matrixData.horizontals.length) {
      throw new Error('Matrix cells rows count must match horizontals count');
    }

    matrixData.cells.forEach((row, rowIndex) => {
      if (!Array.isArray(row) || row.length !== matrixData.verticals.length) {
        throw new Error(`Matrix cells row ${rowIndex} must have ${matrixData.verticals.length} columns`);
      }
    });

    // Validation roadmap temporairement désactivée - sera implémentée dans un export dédié
    // if (options.includeRoadmap && roadmapData) {
    //   if (!roadmapData.startQuarter || !roadmapData.endQuarter) {
    //     throw new Error('Roadmap startQuarter and endQuarter are required');
    //   }

    //   if (!Array.isArray(roadmapData.workstreams)) {
    //     throw new Error('Roadmap workstreams must be an array');
    //   }

    //   if (!Array.isArray(roadmapData.quarters) || roadmapData.quarters.length === 0) {
    //     throw new Error('Roadmap quarters are required and must be a non-empty array');
    //   }
    // }
  }

  /**
   * Crée le fichier PPTX avec JSZip
   */
  private async createPptxFile(
    title: string,
    matrixData: MatrixExportData,
    roadmapData?: RoadmapExportData,
    options: ExportOptions = { includeMatrix: true, includeRoadmap: false }
  ): Promise<Buffer> {
    const zip = new JSZip();

    // Déterminer le nombre de slides nécessaires
    const slides: string[] = [];
    let slideCount = 0;

    // Slide 1: Matrice (si incluse)
    if (options.includeMatrix !== false) {
      slideCount++;
      slides.push(this.getMatrixSlideXml(title, matrixData, slideCount));
    }

    // Slide 2: Roadmap (temporairement désactivé - sera implémenté dans un export dédié)
    // if (options.includeRoadmap && roadmapData) {
    //   slideCount++;
    //   slides.push(this.getRoadmapSlideXml(`Roadmap - ${matrixData.name}`, roadmapData, slideCount));
    // }

    // Si aucune slide n'est générée, créer une slide par défaut
    if (slides.length === 0) {
      slideCount = 1;
      slides.push(this.getEmptySlideXml(title, 1));
    }

    // Structure complète PPTX
    zip.file('[Content_Types].xml', this.getContentTypesXml(slideCount));
    zip.file('_rels/.rels', this.getRelsXml());
    zip.file('ppt/_rels/presentation.xml.rels', this.getPresentationRelsXml(slideCount));
    zip.file('ppt/presentation.xml', this.getPresentationXml(slideCount));

    // Ajouter toutes les slides
    slides.forEach((slideXml, index) => {
      const slideNumber = index + 1;
      zip.file(`ppt/slides/slide${slideNumber}.xml`, slideXml);
      zip.file(`ppt/slides/_rels/slide${slideNumber}.xml.rels`, this.getSlideRelsXml());
    });

    zip.file('ppt/slideLayouts/slideLayout1.xml', this.getSlideLayoutXml());
    zip.file('ppt/slideLayouts/_rels/slideLayout1.xml.rels', this.getSlideLayoutRelsXml());
    zip.file('ppt/slideMasters/slideMaster1.xml', this.getSlideMasterXml());
    zip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels', this.getSlideMasterRelsXml());
    zip.file('ppt/theme/theme1.xml', this.getThemeXml());

    // Générer le buffer
    return await zip.generateAsync({ type: 'nodebuffer' });
  }

  /**
   * Génère le slide de la matrice de solutions
   */
  private getMatrixSlideXml(
    title: string,
    matrixData: MatrixExportData,
    slideNumber: number
  ): string {
    const escapedTitle = this.escapeXml(title);

    // Calculer les dimensions de la matrice
    const numCols = matrixData.verticals.length;
    const numRows = matrixData.horizontals.length;
    
    const availableWidth = LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide);
    const availableHeight = LAYOUT_CONFIG.slideHeight - LAYOUT_CONFIG.marginTop - LAYOUT_CONFIG.titleHeight - LAYOUT_CONFIG.marginBottom;
    
    // Réserver de l'espace pour les en-têtes
    const headerHeight = 571500; // 0.625 pouce pour les en-têtes de colonnes
    const headerWidth = 1143000;  // 1.25 pouce pour les en-têtes de lignes
    
    const matrixWidth = availableWidth - headerWidth;
    const matrixHeight = availableHeight - headerHeight;
    
    const cellWidth = Math.floor((matrixWidth - ((numCols - 1) * LAYOUT_CONFIG.cellSpacing)) / numCols);
    const cellHeight = Math.floor((matrixHeight - ((numRows - 1) * LAYOUT_CONFIG.cellSpacing)) / numRows);

    // Position de départ de la matrice
    const matrixStartX = LAYOUT_CONFIG.marginSide + headerWidth;
    const matrixStartY = LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight + headerHeight;

    // Générer les en-têtes de colonnes (verticals)
    const columnHeaders = matrixData.verticals.map((vertical, colIndex) => {
      const x = matrixStartX + (colIndex * (cellWidth + LAYOUT_CONFIG.cellSpacing));
      const y = LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight;
      
      return this.createHeaderShape(
        vertical,
        x,
        y,
        cellWidth,
        headerHeight,
        100 + colIndex,
        MATRIX_COLORS.header
      );
    }).join('');

    // Générer les en-têtes de lignes (horizontals)
    const rowHeaders = matrixData.horizontals.map((horizontal, rowIndex) => {
      const x = LAYOUT_CONFIG.marginSide;
      const y = matrixStartY + (rowIndex * (cellHeight + LAYOUT_CONFIG.cellSpacing));
      
      return this.createHeaderShape(
        horizontal,
        x,
        y,
        headerWidth,
        cellHeight,
        200 + rowIndex,
        MATRIX_COLORS.header
      );
    }).join('');

    // Générer les cellules de la matrice
    const matrixCells = matrixData.cells.map((row, rowIndex) => {
      return row.map((cell, colIndex) => {
        const x = matrixStartX + (colIndex * (cellWidth + LAYOUT_CONFIG.cellSpacing));
        const y = matrixStartY + (rowIndex * (cellHeight + LAYOUT_CONFIG.cellSpacing));
        
        const cellContent = this.formatCellContent(cell);
        const isEmpty = cell.isEmpty || cellContent.trim() === '';
        const colors = isEmpty ? MATRIX_COLORS.cell : MATRIX_COLORS.cellFilled;
        
        return this.createCellShape(
          cellContent,
          x,
          y,
          cellWidth,
          cellHeight,
          1000 + (rowIndex * numCols) + colIndex,
          colors
        );
      }).join('');
    }).join('');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="${LAYOUT_CONFIG.slideWidth}" cy="${LAYOUT_CONFIG.slideHeight}"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="${LAYOUT_CONFIG.slideWidth}" cy="${LAYOUT_CONFIG.slideHeight}"/>
        </a:xfrm>
      </p:grpSpPr>
      
      <!-- Titre -->
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Title"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="ctrTitle"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${LAYOUT_CONFIG.marginSide}" y="${LAYOUT_CONFIG.marginTop}"/>
            <a:ext cx="${availableWidth}" cy="${LAYOUT_CONFIG.titleHeight}"/>
          </a:xfrm>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="2400" b="1">
                <a:solidFill><a:srgbClr val="2C3E50"/></a:solidFill>
              </a:rPr>
              <a:t>${escapedTitle}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>
      
      ${columnHeaders}
      ${rowHeaders}
      ${matrixCells}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
  }

  /**
   * Génère le slide de la roadmap
   */
  private getRoadmapSlideXml(
    title: string,
    roadmapData: RoadmapExportData,
    slideNumber: number
  ): string {
    const escapedTitle = this.escapeXml(title);

    // Calculer les dimensions de la roadmap
    const availableWidth = LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide);
    const availableHeight = LAYOUT_CONFIG.slideHeight - LAYOUT_CONFIG.marginTop - LAYOUT_CONFIG.titleHeight - LAYOUT_CONFIG.marginBottom;
    
    const numQuarters = roadmapData.quarters.length;
    const numWorkstreams = roadmapData.workstreams.length;
    
    // Dimensions des éléments
    const quarterHeaderHeight = 457200; // 0.5 pouce
    const workstreamLabelWidth = 1143000; // 1.25 pouce
    const quarterWidth = Math.floor((availableWidth - workstreamLabelWidth) / numQuarters);
    const workstreamHeight = Math.floor((availableHeight - quarterHeaderHeight) / Math.max(numWorkstreams, 1));

    // Position de départ
    const roadmapStartX = LAYOUT_CONFIG.marginSide + workstreamLabelWidth;
    const roadmapStartY = LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight + quarterHeaderHeight;

    // Générer les en-têtes de trimestres
    const quarterHeaders = roadmapData.quarters.map((quarter, index) => {
      const x = roadmapStartX + (index * quarterWidth);
      const y = LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight;
      
      return this.createHeaderShape(
        quarter,
        x,
        y,
        quarterWidth,
        quarterHeaderHeight,
        300 + index,
        MATRIX_COLORS.roadmapHeader
      );
    }).join('');

    // Générer les workstreams
    const workstreamShapes = roadmapData.workstreams.map((workstream, wsIndex) => {
      const y = roadmapStartY + (wsIndex * workstreamHeight);
      const colors = WORKSTREAM_COLORS[wsIndex % WORKSTREAM_COLORS.length];
      
      // Label du workstream
      const labelShape = this.createHeaderShape(
        workstream.name,
        LAYOUT_CONFIG.marginSide,
        y,
        workstreamLabelWidth,
        workstreamHeight,
        400 + wsIndex,
        colors
      );

      // Activités du workstream
      const activities = workstream.activities.map((activity, actIndex) => {
        const startIndex = roadmapData.quarters.indexOf(activity.startQuarter);
        const endIndex = roadmapData.quarters.indexOf(activity.endQuarter);
        
        if (startIndex === -1 || endIndex === -1) return '';
        
        const activityX = roadmapStartX + (startIndex * quarterWidth);
        const activityWidth = ((endIndex - startIndex + 1) * quarterWidth) - LAYOUT_CONFIG.cellSpacing;
        const activityY = y + (workstreamHeight * 0.1); // Petit décalage vertical
        const activityHeight = workstreamHeight * 0.8; // 80% de la hauteur du workstream
        
        return this.createActivityShape(
          activity.name,
          activityX,
          activityY,
          activityWidth,
          activityHeight,
          500 + (wsIndex * 100) + actIndex,
          colors
        );
      }).join('');

      return labelShape + activities;
    }).join('');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="${LAYOUT_CONFIG.slideWidth}" cy="${LAYOUT_CONFIG.slideHeight}"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="${LAYOUT_CONFIG.slideWidth}" cy="${LAYOUT_CONFIG.slideHeight}"/>
        </a:xfrm>
      </p:grpSpPr>
      
      <!-- Titre -->
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Title"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="ctrTitle"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${LAYOUT_CONFIG.marginSide}" y="${LAYOUT_CONFIG.marginTop}"/>
            <a:ext cx="${availableWidth}" cy="${LAYOUT_CONFIG.titleHeight}"/>
          </a:xfrm>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="2400" b="1">
                <a:solidFill><a:srgbClr val="2C3E50"/></a:solidFill>
              </a:rPr>
              <a:t>${escapedTitle}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>
      
      ${quarterHeaders}
      ${workstreamShapes}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
  }

  /**
   * Formate le contenu d'une cellule de matrice
   */
  private formatCellContent(cell: any): string {
    const parts: string[] = [];
    
    // Ajouter les textes personnalisés
    if (cell.customTexts && Array.isArray(cell.customTexts)) {
      parts.push(...cell.customTexts.filter((text: string) => text && text.trim()));
    }
    
    // Ajouter la note personnalisée
    if (cell.customNote && cell.customNote.trim()) {
      parts.push(cell.customNote.trim());
    }
    
    // Ajouter les références liées
    if (cell.linkedReferences && Array.isArray(cell.linkedReferences)) {
      const refs = cell.linkedReferences.filter((ref: string) => ref && ref.trim());
      if (refs.length > 0) {
        parts.push(`Références: ${refs.join(', ')}`);
      }
    }
    
    // Ajouter les offres liées
    if (cell.linkedOfferings && Array.isArray(cell.linkedOfferings)) {
      const offerings = cell.linkedOfferings.filter((off: string) => off && off.trim());
      if (offerings.length > 0) {
        parts.push(`Offres: ${offerings.join(', ')}`);
      }
    }
    
    return parts.join('\n');
  }

  /**
   * Crée une forme d'en-tête (colonne ou ligne)
   */
  private createHeaderShape(
    text: string,
    x: number,
    y: number,
    width: number,
    height: number,
    id: number,
    colors: { bg: string; border: string; text: string }
  ): string {
    return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${id}" name="Header_${id}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${x}" y="${y}"/>
            <a:ext cx="${width}" cy="${height}"/>
          </a:xfrm>
          <a:prstGeom prst="rect">
            <a:avLst/>
          </a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="${colors.bg}"/>
          </a:solidFill>
          <a:ln w="12700">
            <a:solidFill><a:srgbClr val="${colors.border}"/></a:solidFill>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0" anchor="ctr" lIns="114300" tIns="114300" rIns="114300" bIns="114300">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1400" b="1">
                <a:solidFill>
                  <a:srgbClr val="${colors.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>${this.escapeXml(text)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
  }

  /**
   * Crée une forme de cellule de matrice
   */
  private createCellShape(
    text: string,
    x: number,
    y: number,
    width: number,
    height: number,
    id: number,
    colors: { bg: string; border: string; text: string }
  ): string {
    return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${id}" name="Cell_${id}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${x}" y="${y}"/>
            <a:ext cx="${width}" cy="${height}"/>
          </a:xfrm>
          <a:prstGeom prst="rect">
            <a:avLst/>
          </a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="${colors.bg}"/>
          </a:solidFill>
          <a:ln w="9525">
            <a:solidFill><a:srgbClr val="${colors.border}"/></a:solidFill>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0" anchor="t" lIns="76200" tIns="76200" rIns="76200" bIns="76200">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="l"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1000">
                <a:solidFill>
                  <a:srgbClr val="${colors.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>${this.escapeXml(text)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
  }

  /**
   * Crée une forme d'activité de roadmap
   */
  private createActivityShape(
    text: string,
    x: number,
    y: number,
    width: number,
    height: number,
    id: number,
    colors: { bg: string; border: string; text: string }
  ): string {
    return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${id}" name="Activity_${id}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${x}" y="${y}"/>
            <a:ext cx="${width}" cy="${height}"/>
          </a:xfrm>
          <a:prstGeom prst="roundRect">
            <a:avLst>
              <a:gd name="adj" fmla="val 16667"/>
            </a:avLst>
          </a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="${colors.bg}"/>
          </a:solidFill>
          <a:ln w="9525">
            <a:solidFill><a:srgbClr val="${colors.border}"/></a:solidFill>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0" anchor="ctr" lIns="76200" tIns="38100" rIns="76200" bIns="38100">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="900" b="1">
                <a:solidFill>
                  <a:srgbClr val="${colors.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>${this.escapeXml(text)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
  }

  /**
   * Génère un slide vide par défaut
   */
  private getEmptySlideXml(title: string, slideNumber: number): string {
    const escapedTitle = this.escapeXml(title);
    
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="${LAYOUT_CONFIG.slideWidth}" cy="${LAYOUT_CONFIG.slideHeight}"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="${LAYOUT_CONFIG.slideWidth}" cy="${LAYOUT_CONFIG.slideHeight}"/>
        </a:xfrm>
      </p:grpSpPr>
      
      <!-- Titre -->
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Title"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="ctrTitle"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${LAYOUT_CONFIG.marginSide}" y="${LAYOUT_CONFIG.marginTop}"/>
            <a:ext cx="${LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide)}" cy="${LAYOUT_CONFIG.titleHeight}"/>
          </a:xfrm>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="2400" b="1">
                <a:solidFill><a:srgbClr val="2C3E50"/></a:solidFill>
              </a:rPr>
              <a:t>${escapedTitle}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>
      
      <!-- Message d'information -->
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="3" name="Info"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${LAYOUT_CONFIG.marginSide}" y="${LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight + 571500}"/>
            <a:ext cx="${LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide)}" cy="1143000"/>
          </a:xfrm>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1600">
                <a:solidFill><a:srgbClr val="666666"/></a:solidFill>
              </a:rPr>
              <a:t>Aucune donnée à afficher. Veuillez vérifier les options d'export.</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
  }

  /**
   * Échappe les caractères XML spéciaux
   */
  private escapeXml(text: string): string {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
      .trim();
  }

  // Méthodes pour générer les fichiers XML de structure PPTX
  // (Identiques aux autres services, copiées depuis SwotPptxService)

  private getContentTypesXml(slideCount: number): string {
    const slideOverrides = Array.from({ length: slideCount }, (_, i) => 
      `  <Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    ).join('\n');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
${slideOverrides}
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
</Types>`;
  }

  private getRelsXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`;
  }

  private getPresentationRelsXml(slideCount: number): string {
    const slideRels = Array.from({ length: slideCount }, (_, i) => 
      `  <Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
    ).join('\n');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
${slideRels}
  <Relationship Id="rId${slideCount + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
</Relationships>`;
  }

  private getPresentationXml(slideCount: number): string {
    const slideIds = Array.from({ length: slideCount }, (_, i) => 
      `    <p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`
    ).join('\n');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst>
    <p:sldMasterId id="2147483648" r:id="rId1"/>
  </p:sldMasterIdLst>
  <p:sldIdLst>
${slideIds}
  </p:sldIdLst>
  <p:sldSz cx="9144000" cy="6858000"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;
  }

  private getSlideRelsXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`;
  }

  private getSlideLayoutXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">
  <p:cSld name="Blank">
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>`;
  }

  private getSlideLayoutRelsXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`;
  }

  private getSlideMasterXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg>
      <p:bgRef idx="1001">
        <a:schemeClr val="bg1"/>
      </p:bgRef>
    </p:bg>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst>
    <p:sldLayoutId id="2147483649" r:id="rId1"/>
  </p:sldLayoutIdLst>
  <p:txStyles>
    <p:titleStyle>
      <a:lvl1pPr algn="ctr" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1">
        <a:spcBef>
          <a:spcPct val="0"/>
        </a:spcBef>
        <a:buNone/>
        <a:defRPr sz="4400" kern="1200">
          <a:solidFill>
            <a:schemeClr val="tx1"/>
          </a:solidFill>
          <a:latin typeface="+mj-lt"/>
          <a:ea typeface="+mj-ea"/>
          <a:cs typeface="+mj-cs"/>
        </a:defRPr>
      </a:lvl1pPr>
    </p:titleStyle>
    <p:bodyStyle>
      <a:lvl1pPr marL="342900" indent="-342900" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1">
        <a:spcBef>
          <a:spcPct val="20000"/>
        </a:spcBef>
        <a:buFont typeface="Arial" pitchFamily="34" charset="0"/>
        <a:buChar char="•"/>
        <a:defRPr sz="1800" kern="1200">
          <a:solidFill>
            <a:schemeClr val="tx1"/>
          </a:solidFill>
          <a:latin typeface="+mn-lt"/>
          <a:ea typeface="+mn-ea"/>
          <a:cs typeface="+mn-cs"/>
        </a:defRPr>
      </a:lvl1pPr>
    </p:bodyStyle>
    <p:otherStyle>
      <a:defPPr>
        <a:defRPr lang="fr-FR"/>
      </a:defPPr>
    </p:otherStyle>
  </p:txStyles>
</p:sldMaster>`;
  }

  private getSlideMasterRelsXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`;
  }

  private getThemeXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Office Theme">
  <a:themeElements>
    <a:clrScheme name="Office">
      <a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1>
      <a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="44546A"/></a:dk2>
      <a:lt2><a:srgbClr val="E7E6E6"/></a:lt2>
      <a:accent1><a:srgbClr val="4472C4"/></a:accent1>
      <a:accent2><a:srgbClr val="E15759"/></a:accent2>
      <a:accent3><a:srgbClr val="70AD47"/></a:accent3>
      <a:accent4><a:srgbClr val="FFC000"/></a:accent4>
      <a:accent5><a:srgbClr val="5B9BD5"/></a:accent5>
      <a:accent6><a:srgbClr val="FF6600"/></a:accent6>
      <a:hlink><a:srgbClr val="0563C1"/></a:hlink>
      <a:folHlink><a:srgbClr val="954F72"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Office">
      <a:majorFont>
        <a:latin typeface="Calibri Light" pitchFamily="34" charset="0"/>
        <a:ea typeface=""/>
        <a:cs typeface=""/>
      </a:majorFont>
      <a:minorFont>
        <a:latin typeface="Calibri" pitchFamily="34" charset="0"/>
        <a:ea typeface=""/>
        <a:cs typeface=""/>
      </a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="Office">
      <a:fillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:gradFill rotWithShape="1">
          <a:gsLst>
            <a:gs pos="0"><a:schemeClr val="phClr"><a:lumMod val="110000"/><a:satMod val="105000"/><a:tint val="67000"/></a:schemeClr></a:gs>
            <a:gs pos="50000"><a:schemeClr val="phClr"><a:lumMod val="105000"/><a:satMod val="103000"/><a:tint val="73000"/></a:schemeClr></a:gs>
            <a:gs pos="100000"><a:schemeClr val="phClr"><a:lumMod val="105000"/><a:satMod val="109000"/><a:tint val="81000"/></a:schemeClr></a:gs>
          </a:gsLst>
          <a:lin ang="5400000" scaled="0"/>
        </a:gradFill>
        <a:gradFill rotWithShape="1">
          <a:gsLst>
            <a:gs pos="0"><a:schemeClr val="phClr"><a:satMod val="103000"/><a:lumMod val="102000"/><a:tint val="94000"/></a:schemeClr></a:gs>
            <a:gs pos="50000"><a:schemeClr val="phClr"><a:satMod val="110000"/><a:lumMod val="100000"/><a:shade val="100000"/></a:schemeClr></a:gs>
            <a:gs pos="100000"><a:schemeClr val="phClr"><a:lumMod val="99000"/><a:satMod val="120000"/><a:shade val="78000"/></a:schemeClr></a:gs>
          </a:gsLst>
          <a:lin ang="5400000" scaled="0"/>
        </a:gradFill>
      </a:fillStyleLst>
      <a:lnStyleLst>
        <a:ln w="6350" cap="flat" cmpd="sng" algn="ctr">
          <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
          <a:prstDash val="solid"/>
          <a:miter lim="800000"/>
        </a:ln>
        <a:ln w="12700" cap="flat" cmpd="sng" algn="ctr">
          <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
          <a:prstDash val="solid"/>
          <a:miter lim="800000"/>
        </a:ln>
        <a:ln w="19050" cap="flat" cmpd="sng" algn="ctr">
          <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
          <a:prstDash val="solid"/>
          <a:miter lim="800000"/>
        </a:ln>
      </a:lnStyleLst>
      <a:effectStyleLst>
        <a:effectStyle>
          <a:effectLst/>
        </a:effectStyle>
        <a:effectStyle>
          <a:effectLst/>
        </a:effectStyle>
        <a:effectStyle>
          <a:effectLst>
            <a:outerShdw blurRad="57150" dist="19050" dir="5400000" algn="ctr" rotWithShape="0">
              <a:srgbClr val="000000"><a:alpha val="63000"/></a:srgbClr>
            </a:outerShdw>
          </a:effectLst>
        </a:effectStyle>
      </a:effectStyleLst>
      <a:bgFillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"><a:tint val="95000"/><a:satMod val="170000"/></a:schemeClr></a:solidFill>
        <a:gradFill rotWithShape="1">
          <a:gsLst>
            <a:gs pos="0"><a:schemeClr val="phClr"><a:tint val="93000"/><a:satMod val="150000"/><a:shade val="98000"/><a:lumMod val="102000"/></a:schemeClr></a:gs>
            <a:gs pos="50000"><a:schemeClr val="phClr"><a:tint val="98000"/><a:satMod val="130000"/><a:shade val="90000"/><a:lumMod val="103000"/></a:schemeClr></a:gs>
            <a:gs pos="100000"><a:schemeClr val="phClr"><a:shade val="63000"/><a:satMod val="120000"/></a:schemeClr></a:gs>
          </a:gsLst>
          <a:lin ang="5400000" scaled="0"/>
        </a:gradFill>
      </a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`;
  }
}