import type {
  SwotItem,
  BusinessPlan,
  SwotCategory
} from '../../../shared/types/index';
import JSZip from 'jszip';

/**
 * Configuration des couleurs pour les quadrants SWOT
 */
const SWOT_COLORS = {
  strengths: { bg: 'E8F5E8', border: '4CAF50', text: '2E7D32' },    // Vert
  weaknesses: { bg: 'FFEBEE', border: 'F44336', text: 'C62828' },   // Rouge
  opportunities: { bg: 'E3F2FD', border: '2196F3', text: '1565C0' }, // Bleu
  threats: { bg: 'FFF3E0', border: 'FF9800', text: 'E65100' }       // Orange
};

/**
 * Labels français pour les catégories SWOT
 */
const SWOT_LABELS = {
  strengths: 'FORCES',
  weaknesses: 'FAIBLESSES',
  opportunities: 'OPPORTUNITÉS',
  threats: 'RISQUES'
};

/**
 * Dimensions et positions pour le layout PPTX
 */
const LAYOUT_CONFIG = {
  slideWidth: 9144000,  // 10 pouces en EMU (English Metric Units)
  slideHeight: 6858000, // 7.5 pouces en EMU
  titleHeight: 457200,  // 0.5 pouce
  marginTop: 571500,    // 0.625 pouce
  marginSide: 228600,   // 0.25 pouce
  marginBottom: 228600, // 0.25 pouce
  quadrantSpacing: 114300 // 0.125 pouce entre quadrants
};

export interface SwotExportOptions {
  customTitle?: string;
  includeActionPlans?: boolean;
}

export class SwotPptxService {
  constructor() {
    // Générateur PPTX custom avec JSZip
  }

  /**
   * Génère un fichier PPTX avec grille SWOT
   */
  async generatePptx(
    businessPlan: BusinessPlan,
    swotItems: SwotItem[],
    options: SwotExportOptions = {}
  ): Promise<Buffer> {

    // Organiser les éléments SWOT par catégorie
    const swotByCategory = this.organizeSwotByCategory(swotItems);

    try {
      // Validation des données d'entrée
      this.validateInputData(businessPlan, swotItems);

      // Utiliser le titre personnalisé si fourni
      const title = options.customTitle || `Analyse SWOT - ${businessPlan.title}`;

      // Créer le fichier PPTX avec JSZip
      const pptxBuffer = await this.createPptxFile(title, businessPlan, swotByCategory, options);

      return pptxBuffer;

    } catch (error: any) {
      console.error('❌ Erreur lors de la génération PPTX SWOT:', {
        error: error.message,
        stack: error.stack,
        name: error.name,
        code: error.code
      });
      throw new Error(`Erreur de génération PPTX SWOT: ${error.message || 'Unknown error'}`);
    }
  }

  /**
   * Organise les éléments SWOT par catégorie
   */
  private organizeSwotByCategory(swotItems: SwotItem[]): Record<SwotCategory, SwotItem[]> {
    return {
      strengths: swotItems.filter(item => item.category === 'strengths'),
      weaknesses: swotItems.filter(item => item.category === 'weaknesses'),
      opportunities: swotItems.filter(item => item.category === 'opportunities'),
      threats: swotItems.filter(item => item.category === 'threats')
    };
  }

  /**
   * Valide les données d'entrée
   */
  private validateInputData(businessPlan: BusinessPlan, swotItems: SwotItem[]): void {
    if (!businessPlan) {
      throw new Error('Business Plan data is required');
    }

    if (!businessPlan.title || typeof businessPlan.title !== 'string') {
      throw new Error('Business Plan title is required and must be a string');
    }

    if (!businessPlan.id || typeof businessPlan.id !== 'string') {
      throw new Error('Business Plan ID is required and must be a string');
    }

    if (!Array.isArray(swotItems)) {
      throw new Error('SWOT items data must be an array');
    }

    // Valider chaque élément SWOT
    swotItems.forEach((item, index) => {
      if (!item.id || typeof item.id !== 'string') {
        throw new Error(`SWOT item at index ${index} must have a valid ID`);
      }

      if (!item.title && !item.description) {
        throw new Error(`SWOT item at index ${index} must have either title or description`);
      }

      if (!item.category || typeof item.category !== 'string') {
        throw new Error(`SWOT item at index ${index} must have a valid category`);
      }

      if (!['strengths', 'weaknesses', 'opportunities', 'threats'].includes(item.category)) {
        throw new Error(`SWOT item at index ${index} has invalid category: ${item.category}`);
      }
    });
  }

  /**
   * Crée un vrai fichier PPTX avec JSZip
   */
  private async createPptxFile(
    title: string,
    businessPlan: BusinessPlan,
    swotByCategory: Record<SwotCategory, SwotItem[]>,
    options: SwotExportOptions
  ): Promise<Buffer> {
    const zip = new JSZip();

    // Structure de base PPTX
    zip.file('[Content_Types].xml', this.getContentTypesXml());
    zip.file('_rels/.rels', this.getRelsXml());
    zip.file('ppt/_rels/presentation.xml.rels', this.getPresentationRelsXml());
    zip.file('ppt/presentation.xml', this.getPresentationXml());
    zip.file('ppt/slides/slide1.xml', this.getSlideXml(title, businessPlan, swotByCategory, options));
    zip.file('ppt/slides/_rels/slide1.xml.rels', this.getSlideRelsXml());
    zip.file('ppt/slideLayouts/slideLayout1.xml', this.getSlideLayoutXml());
    zip.file('ppt/slideLayouts/_rels/slideLayout1.xml.rels', this.getSlideLayoutRelsXml());
    zip.file('ppt/slideMasters/slideMaster1.xml', this.getSlideMasterXml());
    zip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels', this.getSlideMasterRelsXml());
    zip.file('ppt/theme/theme1.xml', this.getThemeXml());

    // Générer le buffer
    return await zip.generateAsync({ type: 'nodebuffer' });
  }

  /**
   * Génère le fichier [Content_Types].xml
   */
  private getContentTypesXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
</Types>`;
  }

  /**
   * Génère le fichier _rels/.rels
   */
  private getRelsXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`;
  }

  /**
   * Génère le fichier ppt/_rels/presentation.xml.rels
   */
  private getPresentationRelsXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
</Relationships>`;
  }

  /**
   * Génère le fichier ppt/presentation.xml
   */
  private getPresentationXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst>
    <p:sldMasterId id="2147483648" r:id="rId1"/>
  </p:sldMasterIdLst>
  <p:sldIdLst>
    <p:sldId id="256" r:id="rId2"/>
  </p:sldIdLst>
  <p:sldSz cx="9144000" cy="6858000"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;
  }

  /**
   * Génère le slide principal avec la grille SWOT 2x2
   */
  private getSlideXml(
    title: string,
    businessPlan: BusinessPlan,
    swotByCategory: Record<SwotCategory, SwotItem[]>,
    options: SwotExportOptions
  ): string {
    // Calculer les dimensions des quadrants
    const availableWidth = LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide);
    const availableHeight = LAYOUT_CONFIG.slideHeight - LAYOUT_CONFIG.marginTop - LAYOUT_CONFIG.marginBottom - LAYOUT_CONFIG.titleHeight;
    
    const quadrantWidth = Math.floor((availableWidth - LAYOUT_CONFIG.quadrantSpacing) / 2);
    const quadrantHeight = Math.floor((availableHeight - LAYOUT_CONFIG.quadrantSpacing) / 2);

    // Positions des quadrants (2x2)
    const quadrantPositions = {
      strengths: { // Haut gauche
        x: LAYOUT_CONFIG.marginSide,
        y: LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight
      },
      weaknesses: { // Haut droite
        x: LAYOUT_CONFIG.marginSide + quadrantWidth + LAYOUT_CONFIG.quadrantSpacing,
        y: LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight
      },
      opportunities: { // Bas gauche
        x: LAYOUT_CONFIG.marginSide,
        y: LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight + quadrantHeight + LAYOUT_CONFIG.quadrantSpacing
      },
      threats: { // Bas droite
        x: LAYOUT_CONFIG.marginSide + quadrantWidth + LAYOUT_CONFIG.quadrantSpacing,
        y: LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight + quadrantHeight + LAYOUT_CONFIG.quadrantSpacing
      }
    };

    // Générer les quadrants SWOT
    const quadrants = (['strengths', 'weaknesses', 'opportunities', 'threats'] as SwotCategory[]).map((category, index) => {
      const position = quadrantPositions[category];
      const colorConfig = SWOT_COLORS[category];
      const items = swotByCategory[category] || [];

      return this.createSwotQuadrant(
        category,
        items,
        position.x,
        position.y,
        quadrantWidth,
        quadrantHeight,
        index + 3,
        colorConfig,
        options
      );
    }).join('');

    // Formater la date du Business Plan
    const formattedDate = this.formatBusinessPlanDate(businessPlan.date);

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
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
      
      <!-- Titre principal -->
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
              <a:rPr lang="fr-FR" sz="1800" b="1">
                <a:solidFill><a:srgbClr val="2C3E50"/></a:solidFill>
              </a:rPr>
              <a:t>${this.escapeXml(title)}</a:t>
            </a:r>
          </a:p>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1200">
                <a:solidFill><a:srgbClr val="7F8C8D"/></a:solidFill>
              </a:rPr>
              <a:t>${this.escapeXml(formattedDate)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>

      ${quadrants}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
  }

  /**
   * Crée un quadrant SWOT avec ses post-its
   */
  private createSwotQuadrant(
    category: SwotCategory,
    items: SwotItem[],
    x: number,
    y: number,
    width: number,
    height: number,
    id: number,
    colorConfig: any,
    options: SwotExportOptions
  ): string {
    const label = SWOT_LABELS[category];
    const headerHeight = 342900; // 0.375 pouce pour le header

    // Fond du quadrant avec bordure
    const backgroundShape = `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${id}" name="${this.escapeXml(label)}_Background"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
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
            <a:srgbClr val="${colorConfig.bg}"/>
          </a:solidFill>
          <a:ln w="19050">
            <a:solidFill><a:srgbClr val="${colorConfig.border}"/></a:solidFill>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0" lIns="38100" tIns="38100" rIns="38100" bIns="38100">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1400" b="1">
                <a:solidFill><a:srgbClr val="${colorConfig.text}"/></a:solidFill>
              </a:rPr>
              <a:t>${this.escapeXml(label)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;

    // Créer les post-its dans le quadrant
    const postItShapes = this.createPostItsInQuadrant(
      items,
      x,
      y + headerHeight,
      width,
      height - headerHeight,
      id + 100,
      colorConfig,
      options
    );

    return backgroundShape + postItShapes;
  }

  /**
   * Crée les post-its dans un quadrant
   */
  private createPostItsInQuadrant(
    items: SwotItem[],
    quadrantX: number,
    quadrantY: number,
    quadrantWidth: number,
    quadrantHeight: number,
    startId: number,
    colorConfig: any,
    options: SwotExportOptions
  ): string {
    if (items.length === 0) {
      // Afficher un message si aucun élément
      return `
        <p:sp>
          <p:nvSpPr>
            <p:cNvPr id="${startId}" name="EmptyMessage"/>
            <p:cNvSpPr/>
            <p:nvPr/>
          </p:nvSpPr>
          <p:spPr>
            <a:xfrm>
              <a:off x="${quadrantX + quadrantWidth * 0.1}" y="${quadrantY + quadrantHeight / 2 - 114300}"/>
              <a:ext cx="${quadrantWidth * 0.8}" cy="228600"/>
            </a:xfrm>
          </p:spPr>
          <p:txBody>
            <a:bodyPr/>
            <a:lstStyle/>
            <a:p>
              <a:pPr algn="ctr"/>
              <a:r>
                <a:rPr lang="fr-FR" sz="1000" i="1">
                  <a:solidFill><a:srgbClr val="95A5A6"/></a:solidFill>
                </a:rPr>
                <a:t>Aucun élément</a:t>
              </a:r>
            </a:p>
          </p:txBody>
        </p:sp>`;
    }

    // Calculer la disposition des post-its
    const postItLayout = this.calculatePostItLayout(items.length, quadrantWidth * 0.9, quadrantHeight * 0.9);
    
    return items.map((item, index) => {
      const position = postItLayout[index];
      if (!position) return '';

      return this.createPostItShape(
        item,
        quadrantX + quadrantWidth * 0.05 + position.x,
        quadrantY + quadrantHeight * 0.05 + position.y,
        position.width,
        position.height,
        startId + index,
        options
      );
    }).join('');
  }

  /**
   * Calcule la disposition optimale des post-its dans un quadrant
   */
  private calculatePostItLayout(
    itemCount: number, 
    availableWidth: number, 
    availableHeight: number
  ): Array<{ x: number; y: number; width: number; height: number }> {
    if (itemCount === 0) return [];
    
    // Dimensions minimales d'un post-it
    const minPostItWidth = 571500;  // ~1.5cm
    const minPostItHeight = 342900; // ~0.9cm
    const spacing = 57150; // ~1.5mm
    
    // Calculer le nombre de colonnes et lignes optimal
    const cols = Math.min(Math.ceil(Math.sqrt(itemCount)), Math.floor(availableWidth / (minPostItWidth + spacing)));
    const rows = Math.ceil(itemCount / cols);
    
    // Calculer les dimensions réelles des post-its
    const postItWidth = Math.min((availableWidth - (cols - 1) * spacing) / cols, minPostItWidth * 1.5);
    const postItHeight = Math.min((availableHeight - (rows - 1) * spacing) / rows, minPostItHeight * 1.5);
    
    const positions: Array<{ x: number; y: number; width: number; height: number }> = [];
    
    for (let i = 0; i < itemCount; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      
      positions.push({
        x: col * (postItWidth + spacing),
        y: row * (postItHeight + spacing),
        width: postItWidth,
        height: postItHeight
      });
    }
    
    return positions;
  }

  /**
   * Crée un post-it individuel
   */
  private createPostItShape(
    item: SwotItem,
    x: number,
    y: number,
    width: number,
    height: number,
    id: number,
    options: SwotExportOptions
  ): string {
    // Texte du post-it (titre ou description)
    const postItText = item.title || item.description || '';
    
    // Plan d'action si inclus et présent (sans emoji pour éviter les problèmes XML)
    const actionPlanText = options.includeActionPlans !== false && item.actionPlan && item.actionPlan.trim()
      ? `\n\nPlan d'action: ${item.actionPlan}`
      : '';
    
    const fullText = postItText + actionPlanText;

    return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${id}" name="PostIt_${item.category}_${item.id}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${x}" y="${y}"/>
            <a:ext cx="${width}" cy="${height}"/>
          </a:xfrm>
          <a:prstGeom prst="rect"/>
          <a:solidFill>
            <a:srgbClr val="FFFFFF"/>
          </a:solidFill>
          <a:ln w="9525">
            <a:solidFill><a:srgbClr val="E0E0E0"/></a:solidFill>
          </a:ln>
          <a:effectLst>
            <a:outerShdw blurRad="38100" dist="19050" dir="5400000" algn="tl" rotWithShape="0">
              <a:srgbClr val="000000">
                <a:alpha val="20000"/>
              </a:srgbClr>
            </a:outerShdw>
          </a:effectLst>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" lIns="38100" tIns="38100" rIns="38100" bIns="38100"/>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="l"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="900">
                <a:solidFill><a:srgbClr val="2C3E50"/></a:solidFill>
              </a:rPr>
              <a:t>${this.escapeXml(fullText)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
  }

  /**
   * Formate la date du Business Plan pour l'affichage
   */
  private formatBusinessPlanDate(dateString: string): string {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      return dateString; // Retourner la chaîne originale si le parsing échoue
    }
  }

  /**
   * Échappe les caractères XML spéciaux et supprime les caractères problématiques
   */
  private escapeXml(text: string): string {
    if (!text) return '';
    return text
      // Supprimer les emojis et caractères Unicode problématiques
      .replace(/[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '')
      // Échapper les caractères XML spéciaux
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
      // Nettoyer les espaces multiples
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Génère le fichier ppt/slides/_rels/slide1.xml.rels
   */
  private getSlideRelsXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`;
  }

  /**
   * Génère le fichier ppt/slideLayouts/slideLayout1.xml
   */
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

  /**
   * Génère le fichier ppt/slideLayouts/_rels/slideLayout1.xml.rels
   */
  private getSlideLayoutRelsXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`;
  }

  /**
   * Génère le fichier ppt/slideMasters/slideMaster1.xml
   */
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
          <a:latin typeface="+mj-lt"/>
          <a:ea typeface="+mj-ea"/>
          <a:cs typeface="+mj-cs"/>
        </a:defRPr>
      </a:lvl1pPr>
    </p:bodyStyle>
    <p:otherStyle>
      <a:lvl1pPr algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1">
        <a:spcBef>
          <a:spcPct val="0"/>
        </a:spcBef>
        <a:buNone/>
        <a:defRPr sz="1800" kern="1200">
          <a:solidFill>
            <a:schemeClr val="tx1"/>
          </a:solidFill>
          <a:latin typeface="+mj-lt"/>
          <a:ea typeface="+mj-ea"/>
          <a:cs typeface="+mj-cs"/>
        </a:defRPr>
      </a:lvl1pPr>
    </p:otherStyle>
  </p:txStyles>
</p:sldMaster>`;
  }

  /**
   * Génère le fichier ppt/slideMasters/_rels/slideMaster1.xml.rels
   */
  private getSlideMasterRelsXml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`;
  }

  /**
   * Génère le fichier ppt/theme/theme1.xml
   */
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
      <a:accent2><a:srgbClr val="E7E6E6"/></a:accent2>
      <a:accent3><a:srgbClr val="A5A5A5"/></a:accent3>
      <a:accent4><a:srgbClr val="FFC000"/></a:accent4>
      <a:accent5><a:srgbClr val="5B9BD5"/></a:accent5>
      <a:accent6><a:srgbClr val="70AD47"/></a:accent6>
      <a:hlink><a:srgbClr val="0563C1"/></a:hlink>
      <a:folHlink><a:srgbClr val="954F72"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Office">
      <a:majorFont>
        <a:latin typeface="Calibri Light" panose="020F0302020204030204"/>
        <a:ea typeface=""/>
        <a:cs typeface=""/>
      </a:majorFont>
      <a:minorFont>
        <a:latin typeface="Calibri" panose="020F0502020204030204"/>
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
  <a:objectDefaults/>
  <a:extraClrSchemeLst/>
  <a:extLst>
    <a:ext uri="{05A4C25C-085E-4340-85A3-A5531E510DB2}">
      <thm15:themeFamily xmlns:thm15="http://schemas.microsoft.com/office/thememl/2012/main" name="Office Theme" id="{62F939B6-93AF-4DB8-9C6B-D6C7DFDC589F}" vid="{4A3C46E8-61CC-4603-A589-7422A47A8E4A}"/>
    </a:ext>
  </a:extLst>
</a:theme>`;
  }
}