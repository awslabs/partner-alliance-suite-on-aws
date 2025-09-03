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
      throw new Error('Business plan requis pour la génération PPTX');
    }
    if (!businessPlan.title) {
      throw new Error('Titre du business plan requis');
    }
    if (!Array.isArray(swotItems)) {
      throw new Error('Liste des éléments SWOT requise');
    }
  }

  /**
   * Échappe les caractères XML et supprime les emojis
   */
  private escapeXml(text: string): string {
    if (!text) return '';
    
    return text
      // Supprimer les emojis et caractères Unicode problématiques
      .replace(/[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '')
      // Supprimer d'autres caractères Unicode problématiques
      .replace(/[\u{1F900}-\u{1F9FF}]|[\u{1FA70}-\u{1FAFF}]/gu, '')
      // Échapper les caractères XML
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
   * Crée le fichier PPTX avec JSZip
   */
  private async createPptxFile(
    title: string,
    businessPlan: BusinessPlan,
    swotByCategory: Record<SwotCategory, SwotItem[]>,
    options: SwotExportOptions
  ): Promise<Buffer> {
    const zip = new JSZip();

    // PHASE 1D: Test avec slide complètement vide
    console.log('🔍 DICHOTOMIE - Phase 1D: Slide complètement vide (sans namespace drawingml)');
    
    // Structure de base PPTX
    this.createPptxStructure(zip);
    
    // Créer une slide vide ultra-minimale
    this.createEmptySlide(zip, title);
    
    // Générer le buffer avec compression minimale
    return await zip.generateAsync({ 
      type: 'nodebuffer',
      compression: 'STORE', // Pas de compression pour débugger
      compressionOptions: { level: 0 }
    });
  }  
/**
   * Crée la structure de base du PPTX - Version ultra-simplifiée
   */
  private createPptxStructure(zip: JSZip): void {
    // [Content_Types].xml - Seulement les éléments essentiels
    zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>
</Types>`);

    // _rels/.rels
    zip.folder('_rels')!.file('.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`);

    // ppt/_rels/presentation.xml.rels - Seulement la slide
    zip.folder('ppt')!.folder('_rels')!.file('presentation.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
</Relationships>`);

    // ppt/presentation.xml - Version minimale sans slideMaster
    zip.folder('ppt')!.file('presentation.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:sldIdLst>
    <p:sldId id="256" r:id="rId1"/>
  </p:sldIdLst>
  <p:sldSz cx="9144000" cy="6858000"/>
</p:presentation>`);

    // Créer seulement le dossier slides
    zip.folder('ppt')!.folder('slides');
  }

  /**
   * Crée une slide complètement vide - Phase 1D
   */
  private createEmptySlide(zip: JSZip, title: string): void {
    // Version complètement vide - juste la structure minimale requise
    const slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr/>
    </p:spTree>
  </p:cSld>
</p:sld>`;

    zip.folder('ppt')!.folder('slides')!.file('slide1.xml', slideXml);
  }

  /**
   * Crée la slide SWOT avec les 4 quadrants
   */
  private createSwotSlide(
    zip: JSZip,
    title: string,
    swotByCategory: Record<SwotCategory, SwotItem[]>
  ): void {
    const escapedTitle = this.escapeXml(title);
    
    // Calculer les dimensions des quadrants
    const availableWidth = LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide) - LAYOUT_CONFIG.quadrantSpacing;
    const availableHeight = LAYOUT_CONFIG.slideHeight - LAYOUT_CONFIG.marginTop - LAYOUT_CONFIG.titleHeight - LAYOUT_CONFIG.marginBottom - LAYOUT_CONFIG.quadrantSpacing;
    
    const quadrantWidth = Math.floor(availableWidth / 2);
    const quadrantHeight = Math.floor(availableHeight / 2);
    
    // Positions des quadrants
    const positions = {
      strengths: { x: LAYOUT_CONFIG.marginSide, y: LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight },
      weaknesses: { x: LAYOUT_CONFIG.marginSide + quadrantWidth + LAYOUT_CONFIG.quadrantSpacing, y: LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight },
      opportunities: { x: LAYOUT_CONFIG.marginSide, y: LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight + quadrantHeight + LAYOUT_CONFIG.quadrantSpacing },
      threats: { x: LAYOUT_CONFIG.marginSide + quadrantWidth + LAYOUT_CONFIG.quadrantSpacing, y: LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight + quadrantHeight + LAYOUT_CONFIG.quadrantSpacing }
    };

    const slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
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
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${LAYOUT_CONFIG.marginSide}" y="${LAYOUT_CONFIG.marginTop}"/>
            <a:ext cx="${LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide)}" cy="${LAYOUT_CONFIG.titleHeight}"/>
          </a:xfrm>
          <a:prstGeom prst="rect"/>
          <a:solidFill>
            <a:srgbClr val="FFFFFF"/>
          </a:solidFill>
          <a:ln>
            <a:noFill/>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr sz="2400" b="1">
                <a:solidFill>
                  <a:srgbClr val="000000"/>
                </a:solidFill>
              </a:rPr>
              <a:t>${escapedTitle}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>
      
      ${this.createQuadrantXml('strengths', positions.strengths, quadrantWidth, quadrantHeight, swotByCategory.strengths)}
      ${this.createQuadrantXml('weaknesses', positions.weaknesses, quadrantWidth, quadrantHeight, swotByCategory.weaknesses)}
      ${this.createQuadrantXml('opportunities', positions.opportunities, quadrantWidth, quadrantHeight, swotByCategory.opportunities)}
      ${this.createQuadrantXml('threats', positions.threats, quadrantWidth, quadrantHeight, swotByCategory.threats)}
    </p:spTree>
  </p:cSld>
</p:sld>`;

    zip.folder('ppt')!.folder('slides')!.file('slide1.xml', slideXml);
  }  /**

   * Crée le XML pour un quadrant SWOT
   */
  private createQuadrantXml(
    category: SwotCategory,
    position: { x: number; y: number },
    width: number,
    height: number,
    items: SwotItem[]
  ): string {
    const colors = SWOT_COLORS[category];
    const label = SWOT_LABELS[category];
    const shapeId = this.getShapeId(category);
    
    // Créer le contenu des items
    const itemsText = items.map(item => `• ${this.escapeXml(item.description)}`).join('\n');
    
    return `
      <!-- Quadrant ${category} -->
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${shapeId}" name="${category}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${position.x}" y="${position.y}"/>
            <a:ext cx="${width}" cy="${height}"/>
          </a:xfrm>
          <a:prstGeom prst="rect"/>
          <a:solidFill>
            <a:srgbClr val="${colors.bg}"/>
          </a:solidFill>
          <a:ln w="12700">
            <a:solidFill>
              <a:srgbClr val="${colors.border}"/>
            </a:solidFill>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0" anchor="t">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr sz="1800" b="1">
                <a:solidFill>
                  <a:srgbClr val="${colors.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>${label}</a:t>
            </a:r>
          </a:p>
          ${itemsText ? `<a:p>
            <a:pPr algn="l" marL="228600"/>
            <a:r>
              <a:rPr sz="1200">
                <a:solidFill>
                  <a:srgbClr val="${colors.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>${itemsText}</a:t>
            </a:r>
          </a:p>` : ''}
        </p:txBody>
      </p:sp>`;
  }

  /**
   * Retourne l'ID de forme pour une catégorie
   */
  private getShapeId(category: SwotCategory): number {
    const ids = {
      strengths: 3,
      weaknesses: 4,
      opportunities: 5,
      threats: 6
    };
    return ids[category];
  }

  /**
   * Crée un slide master minimal
   */
  private createMinimalSlideMaster(zip: JSZip): void {
    const slideMasterXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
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
    </p:spTree>
  </p:cSld>
  <p:sldLayoutIdLst>
    <p:sldLayoutId id="2147483649" r:id="rId1"/>
  </p:sldLayoutIdLst>
</p:sldMaster>`;

    zip.folder('ppt')!.folder('slideMasters')!.file('slideMaster1.xml', slideMasterXml);
    
    // Relations du slide master
    zip.folder('ppt')!.folder('slideMasters')!.folder('_rels')!.file('slideMaster1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`);
  }

  /**
   * Crée un slide layout minimal
   */
  private createMinimalSlideLayout(zip: JSZip): void {
    const slideLayoutXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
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
          <a:ext cx="${LAYOUT_CONFIG.slideWidth}" cy="${LAYOUT_CONFIG.slideHeight}"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="${LAYOUT_CONFIG.slideWidth}" cy="${LAYOUT_CONFIG.slideHeight}"/>
        </a:xfrm>
      </p:grpSpPr>
    </p:spTree>
  </p:cSld>
</p:sldLayout>`;

    zip.folder('ppt')!.folder('slideLayouts')!.file('slideLayout1.xml', slideLayoutXml);
  }

  /**
   * Crée un thème minimal
   */
  private createMinimalTheme(zip: JSZip): void {
    const themeXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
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
        <a:latin typeface="Calibri Light"/>
      </a:majorFont>
      <a:minorFont>
        <a:latin typeface="Calibri"/>
      </a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="Office">
      <a:fillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
      </a:fillStyleLst>
      <a:lnStyleLst>
        <a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
      </a:lnStyleLst>
      <a:effectStyleLst>
        <a:effectStyle><a:effectLst/></a:effectStyle>
      </a:effectStyleLst>
      <a:bgFillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
      </a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`;

    zip.folder('ppt')!.folder('theme')!.file('theme1.xml', themeXml);
  }
}