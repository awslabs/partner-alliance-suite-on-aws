import type { RoadmapConfig } from '../../../shared/types/index';
import JSZip from 'jszip';

/**
 * Configuration des couleurs pour les roadmaps
 */
const ROADMAP_COLORS = {
  // Couleurs d'en-têtes
  yearHeader: { bg: 'F8F9FA', border: 'DEE2E6', text: '495057' },
  quarterHeader: { bg: 'E9ECEF', border: 'DEE2E6', text: '6C757D' },
  workstreamLabel: { bg: 'F8F9FA', border: 'DEE2E6', text: '495057' },

  // Couleurs par défaut des workstreams (mapping des couleurs hex du frontend)
  workstreamColors: {
    '#3B82F6': { bg: '3B82F6', light: 'EBF4FF', text: 'FFFFFF' }, // Bleu
    '#10B981': { bg: '10B981', light: 'D1FAE5', text: 'FFFFFF' }, // Emerald
    '#8B5CF6': { bg: '8B5CF6', light: 'EDE9FE', text: 'FFFFFF' }, // Violet
    '#F59E0B': { bg: 'F59E0B', light: 'FEF3C7', text: 'FFFFFF' }, // Amber
    '#EF4444': { bg: 'EF4444', light: 'FEE2E2', text: 'FFFFFF' }, // Rouge
    '#6B7280': { bg: '6B7280', light: 'F3F4F6', text: 'FFFFFF' }, // Gris
    '#EC4899': { bg: 'EC4899', light: 'FCE7F3', text: 'FFFFFF' }, // Pink
    '#14B8A6': { bg: '14B8A6', light: 'CCFBF1', text: 'FFFFFF' }  // Teal
  },

  // Couleurs par statut d'activité
  activityStatus: {
    'completed': { bg: '6B7280', text: 'FFFFFF', opacity: 0.7 },
    'in-progress': { bg: '', text: 'FFFFFF', opacity: 0.9, border: true },
    'planned': { bg: '', text: 'FFFFFF', opacity: 0.8 },
    'blocked': { bg: 'FFFFFF', text: 'EF4444', opacity: 1.0, border: true, dashed: true }
  },

  // Couleurs des milestones par statut
  milestoneStatus: {
    'completed': '10B981', // Vert
    'in-progress': 'F59E0B', // Amber
    'planned': 'F59E0B', // Amber
    'blocked': 'EF4444' // Rouge
  }
};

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

  // Dimensions spécifiques à la roadmap
  workstreamLabelWidth: 1828800,  // 2 pouces pour les labels des workstreams
  yearHeaderHeight: 342900,       // 0.375 pouce pour les en-têtes d'années
  quarterHeaderHeight: 285750,    // 0.3125 pouce pour les en-têtes de trimestres
  workstreamRowHeight: 571500,    // 0.625 pouce par workstream
  activityHeight: 228600,         // 0.25 pouce pour les activités
  milestoneZoneHeight: 285750,    // 0.3125 pouce pour la zone des milestones

  // Espacement
  cellSpacing: 19050,             // Espacement réduit entre cellules
  activityMargin: 9525,           // Marge autour des activités
  layerSpacing: 247650            // Espacement entre les couches d'activités
};

export interface RoadmapExportOptions {
  customTitle?: string;
}

export class RoadmapPptxService {
  constructor() {
    // Générateur PPTX pour roadmaps avec JSZip
  }

  /**
   * Génère un fichier PPTX avec la roadmap
   */
  async generatePptx(
    roadmapData: RoadmapConfig,
    businessPlanName: string,
    options: RoadmapExportOptions = {}
  ): Promise<Buffer> {
    try {
      // Validation des données d'entrée
      this.validateInputData(roadmapData);

      // Utiliser le titre personnalisé si fourni, sinon générer un titre
      const title = options.customTitle || `Roadmap - ${businessPlanName}`;

      // Créer le fichier PPTX avec JSZip
      const pptxBuffer = await this.createPptxFile(title, roadmapData);

      return pptxBuffer;

    } catch (error: any) {
      console.error('❌ Erreur lors de la génération PPTX Roadmap:', {
        error: error.message,
        stack: error.stack,
        name: error.name,
        code: error.code
      });
      throw error;
    }
  }

  /**
   * Valide les données d'entrée
   */
  private validateInputData(roadmapData: RoadmapConfig): void {
    if (!roadmapData) {
      throw new Error('Roadmap data is required');
    }

    if (!roadmapData.startQuarter || !roadmapData.endQuarter) {
      throw new Error('Roadmap startQuarter and endQuarter are required');
    }

    if (!Array.isArray(roadmapData.workstreams)) {
      throw new Error('Roadmap workstreams must be an array');
    }
  }

  /**
   * Génère la liste des trimestres entre startQuarter et endQuarter
   */
  private generateQuarters(startQuarter: string, endQuarter: string): string[] {
    const quarters: string[] = [];

    // Parser les trimestres (format "Q1 2026")
    const parseQuarter = (quarter: string) => {
      const match = quarter.match(/Q(\d) (\d{4})/);
      if (!match) throw new Error(`Invalid quarter format: ${quarter}`);
      return { quarter: parseInt(match[1]), year: parseInt(match[2]) };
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
   * Crée le fichier PPTX complet
   */
  private async createPptxFile(
    title: string,
    roadmapData: RoadmapConfig
  ): Promise<Buffer> {
    const zip = new JSZip();

    // Slide principal avec la roadmap
    const slides = [this.getRoadmapSlideXml(title, roadmapData, 1)];

    // Structure OpenXML complète
    this.addOpenXmlStructure(zip, slides, title);

    return await zip.generateAsync({ type: 'nodebuffer' });
  }

  /**
   * Génère le slide de la roadmap
   */
  private getRoadmapSlideXml(
    title: string,
    roadmapData: RoadmapConfig,
    _slideNumber: number
  ): string {
    const escapedTitle = this.escapeXml(title);

    // Générer la liste des trimestres
    const quarters = this.generateQuarters(roadmapData.startQuarter, roadmapData.endQuarter);

    // Calculer les dimensions de la roadmap
    const availableWidth = LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide);
    const availableHeight = LAYOUT_CONFIG.slideHeight - LAYOUT_CONFIG.marginTop - LAYOUT_CONFIG.titleHeight - LAYOUT_CONFIG.marginBottom;

    const numQuarters = quarters.length;
    const numWorkstreams = roadmapData.workstreams.length;

    // Dimensions des éléments
    const workstreamLabelWidth = Math.floor(availableWidth * 0.2); // 20% pour les labels
    const quarterWidth = Math.floor((availableWidth - workstreamLabelWidth) / numQuarters);
    const quarterHeaderHeight = Math.floor(availableHeight * 0.1); // 10% pour les en-têtes
    const workstreamHeight = Math.floor((availableHeight - quarterHeaderHeight) / Math.max(numWorkstreams, 1));

    // Position de départ
    const roadmapStartX = LAYOUT_CONFIG.marginSide + workstreamLabelWidth;
    const roadmapStartY = LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight + quarterHeaderHeight;

    // Générer les en-têtes de trimestres
    const quarterHeaders = quarters.map((quarter: string, index: number) => {
      const x = roadmapStartX + (index * quarterWidth);
      const y = LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight;

      return this.createRectangleShape(
        quarter,
        x,
        y,
        quarterWidth,
        quarterHeaderHeight,
        300 + index,
        ROADMAP_COLORS.quarterHeader
      );
    }).join('');

    // Générer les workstreams
    const workstreamShapes = roadmapData.workstreams.map((workstream, wsIndex) => {
      const y = roadmapStartY + (wsIndex * workstreamHeight);
      const workstreamColorKeys = Object.keys(ROADMAP_COLORS.workstreamColors) as (keyof typeof ROADMAP_COLORS.workstreamColors)[];
      const colorKey = workstreamColorKeys[wsIndex % workstreamColorKeys.length];
      const colors = ROADMAP_COLORS.workstreamColors[colorKey];

      // Label du workstream
      const workstreamLabel = this.createRectangleShape(
        workstream.name,
        LAYOUT_CONFIG.marginSide,
        y,
        workstreamLabelWidth,
        workstreamHeight,
        400 + wsIndex,
        { bg: colors.bg, border: colors.bg, text: colors.text }
      );

      // Activités du workstream
      const activities = workstream.activities.map((activity, actIndex) => {
        const startIndex = quarters.indexOf(activity.startQuarter);
        const endIndex = quarters.indexOf(activity.endQuarter);

        if (startIndex === -1 || endIndex === -1) return '';

        const activityX = roadmapStartX + (startIndex * quarterWidth);
        const activityWidth = ((endIndex - startIndex + 1) * quarterWidth) - LAYOUT_CONFIG.cellSpacing;
        const activityHeight = Math.floor(workstreamHeight * 0.8); // 80% de la hauteur du workstream
        const activityY = y + Math.floor(workstreamHeight * 0.1); // Centré verticalement

        return this.createRectangleShape(
          activity.name,
          activityX,
          activityY,
          activityWidth,
          activityHeight,
          500 + (wsIndex * 100) + actIndex,
          { bg: colors.bg, border: colors.bg, text: colors.text }
        );
      }).join('');

      return workstreamLabel + activities;
    }).join('');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" 
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" 
       xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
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
          <p:cNvSpPr>
            <a:spLocks noGrp="1"/>
          </p:cNvSpPr>
          <p:nvPr>
            <p:ph type="title"/>
          </p:nvPr>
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
            <a:r>
              <a:rPr lang="fr-FR" sz="2400" b="1">
                <a:solidFill>
                  <a:srgbClr val="1565C0"/>
                </a:solidFill>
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
  <p:clrMapOvr>
    <a:masterClrMapping/>
  </p:clrMapOvr>
</p:sld>`;
  }

  /**
   * Crée un rectangle avec texte
   */
  private createRectangleShape(
    text: string,
    x: number,
    y: number,
    width: number,
    height: number,
    id: number,
    colors: { bg: string; border: string; text: string }
  ): string {
    const escapedText = this.escapeXml(text);

    return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${id}" name="Rectangle ${id}"/>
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
            <a:solidFill>
              <a:srgbClr val="${colors.border}"/>
            </a:solidFill>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1400">
                <a:solidFill>
                  <a:srgbClr val="${colors.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>${escapedText}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
  }

  /**
   * Échappe les caractères XML
   */
  private escapeXml(text: string): string {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Ajoute la structure OpenXML complète
   */
  private addOpenXmlStructure(zip: JSZip, slides: string[], title: string): void {
    // [Content_Types].xml
    zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
</Types>`);

    // _rels/.rels
    zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`);

    // ppt/presentation.xml
    zip.file('ppt/presentation.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst>
    <p:sldMasterId id="2147483648" r:id="rId1"/>
  </p:sldMasterIdLst>
  <p:sldIdLst>
    <p:sldId id="256" r:id="rId2"/>
  </p:sldIdLst>
  <p:sldSz cx="${LAYOUT_CONFIG.slideWidth}" cy="${LAYOUT_CONFIG.slideHeight}" type="screen4x3"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`);

    // ppt/_rels/presentation.xml.rels
    zip.file('ppt/_rels/presentation.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
</Relationships>`);

    // ppt/slides/slide1.xml
    zip.file('ppt/slides/slide1.xml', slides[0]);

    // ppt/slides/_rels/slide1.xml.rels
    zip.file('ppt/slides/_rels/slide1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`);

    // ppt/slideLayouts/slideLayout1.xml
    zip.file('ppt/slideLayouts/slideLayout1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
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
  <p:clrMapOvr>
    <a:masterClrMapping/>
  </p:clrMapOvr>
</p:sldLayout>`);

    // ppt/slideLayouts/_rels/slideLayout1.xml.rels
    zip.file('ppt/slideLayouts/_rels/slideLayout1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`);

    // ppt/slideMasters/slideMaster1.xml
    zip.file('ppt/slideMasters/slideMaster1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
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
    </p:spTree>
  </p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst>
    <p:sldLayoutId id="2147483649" r:id="rId1"/>
  </p:sldLayoutIdLst>
</p:sldMaster>`);

    // ppt/slideMasters/_rels/slideMaster1.xml.rels
    zip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`);

    // ppt/theme/theme1.xml
    zip.file('ppt/theme/theme1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Office Theme">
  <a:themeElements>
    <a:clrScheme name="Office">
      <a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1>
      <a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="44546A"/></a:dk2>
      <a:lt2><a:srgbClr val="E7E6E6"/></a:lt2>
      <a:accent1><a:srgbClr val="4472C4"/></a:accent1>
      <a:accent2><a:srgbClr val="70AD47"/></a:accent2>
      <a:accent3><a:srgbClr val="FFC000"/></a:accent3>
      <a:accent4><a:srgbClr val="ED7D31"/></a:accent4>
      <a:accent5><a:srgbClr val="A5A5A5"/></a:accent5>
      <a:accent6><a:srgbClr val="5B9BD5"/></a:accent6>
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
</a:theme>`);
  }
}