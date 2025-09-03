/**
 * Script pour corriger le service SWOT PPTX en utilisant la structure XML qui fonctionne
 * 
 * Ce script remplace la méthode createPptxFile dans SwotPptxService
 * pour utiliser la même structure XML que working-backwards-pptx.service.ts
 */

import * as fs from 'fs';
import * as path from 'path';

const SWOT_SERVICE_PATH = 'src/domains/business-plan/services/swot-pptx.service.ts';

function fixSwotPptxService() {
  console.log('🔧 Correction du service SWOT PPTX...');
  
  // Vérifier que le fichier existe
  if (!fs.existsSync(SWOT_SERVICE_PATH)) {
    console.error(`❌ Fichier non trouvé: ${SWOT_SERVICE_PATH}`);
    process.exit(1);
  }
  
  // Lire le contenu actuel
  const currentContent = fs.readFileSync(SWOT_SERVICE_PATH, 'utf8');
  
  // Nouvelle implémentation de createPptxFile basée sur la structure qui fonctionne
  const newCreatePptxFileMethod = `  /**
   * Crée le fichier PPTX avec JSZip - Version corrigée basée sur working-backwards-pptx.service.ts
   */
  private async createPptxFile(
    title: string,
    businessPlan: BusinessPlan,
    swotByCategory: Record<SwotCategory, SwotItem[]>,
    options: SwotExportOptions
  ): Promise<Buffer> {
    const zip = new JSZip();

    // Structure de base PPTX (identique à celle qui fonctionne dans working-backwards)
    zip.file('[Content_Types].xml', this.getContentTypesXml());
    zip.file('_rels/.rels', this.getRelsXml());
    zip.file('ppt/_rels/presentation.xml.rels', this.getPresentationRelsXml());
    zip.file('ppt/presentation.xml', this.getPresentationXml());
    zip.file('ppt/slides/slide1.xml', this.getSwotSlideXml(title, swotByCategory));
    zip.file('ppt/slides/_rels/slide1.xml.rels', this.getSlideRelsXml());
    zip.file('ppt/slideLayouts/slideLayout1.xml', this.getSlideLayoutXml());
    zip.file('ppt/slideLayouts/_rels/slideLayout1.xml.rels', this.getSlideLayoutRelsXml());
    zip.file('ppt/slideMasters/slideMaster1.xml', this.getSlideMasterXml());
    zip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels', this.getSlideMasterRelsXml());
    zip.file('ppt/theme/theme1.xml', this.getThemeXml());

    // Générer le buffer
    return await zip.generateAsync({ type: 'nodebuffer' });
  }`;

  // Nouvelles méthodes à ajouter (basées sur working-backwards-pptx.service.ts)
  const newMethods = `
  /**
   * Génère le fichier [Content_Types].xml
   */
  private getContentTypesXml(): string {
    return \`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
</Types>\`;
  }

  /**
   * Génère le fichier _rels/.rels
   */
  private getRelsXml(): string {
    return \`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>\`;
  }

  /**
   * Génère le fichier ppt/_rels/presentation.xml.rels
   */
  private getPresentationRelsXml(): string {
    return \`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
</Relationships>\`;
  }

  /**
   * Génère le fichier ppt/presentation.xml
   */
  private getPresentationXml(): string {
    return \`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst>
    <p:sldMasterId id="2147483648" r:id="rId1"/>
  </p:sldMasterIdLst>
  <p:sldIdLst>
    <p:sldId id="256" r:id="rId2"/>
  </p:sldIdLst>
  <p:sldSz cx="9144000" cy="6858000"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>\`;
  }

  /**
   * Génère une slide SWOT avec les 4 quadrants
   */
  private getSwotSlideXml(title: string, swotByCategory: Record<SwotCategory, SwotItem[]>): string {
    const escapedTitle = this.escapeXml(title);
    
    // Calculer les dimensions des quadrants
    const availableWidth = LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide) - LAYOUT_CONFIG.quadrantSpacing;
    const availableHeight = LAYOUT_CONFIG.slideHeight - LAYOUT_CONFIG.marginTop - LAYOUT_CONFIG.titleHeight - LAYOUT_CONFIG.marginBottom - LAYOUT_CONFIG.quadrantSpacing;
    
    const quadrantWidth = Math.floor(availableWidth / 2);
    const quadrantHeight = Math.floor(availableHeight / 2);
    
    // Positions des quadrants
    const positions = {
      strengths: { 
        x: LAYOUT_CONFIG.marginSide, 
        y: LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight 
      },
      weaknesses: { 
        x: LAYOUT_CONFIG.marginSide + quadrantWidth + LAYOUT_CONFIG.quadrantSpacing, 
        y: LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight 
      },
      opportunities: { 
        x: LAYOUT_CONFIG.marginSide, 
        y: LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight + quadrantHeight + LAYOUT_CONFIG.quadrantSpacing 
      },
      threats: { 
        x: LAYOUT_CONFIG.marginSide + quadrantWidth + LAYOUT_CONFIG.quadrantSpacing, 
        y: LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight + quadrantHeight + LAYOUT_CONFIG.quadrantSpacing 
      }
    };

    return \`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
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
      
      <!-- Titre -->
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Title"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="ctrTitle"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="\${LAYOUT_CONFIG.marginSide}" y="\${LAYOUT_CONFIG.marginTop}"/>
            <a:ext cx="\${LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide)}" cy="\${LAYOUT_CONFIG.titleHeight}"/>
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
              <a:t>\${escapedTitle}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>
      
      \${this.createQuadrantXml('strengths', positions.strengths, quadrantWidth, quadrantHeight, swotByCategory.strengths)}
      \${this.createQuadrantXml('weaknesses', positions.weaknesses, quadrantWidth, quadrantHeight, swotByCategory.weaknesses)}
      \${this.createQuadrantXml('opportunities', positions.opportunities, quadrantWidth, quadrantHeight, swotByCategory.opportunities)}
      \${this.createQuadrantXml('threats', positions.threats, quadrantWidth, quadrantHeight, swotByCategory.threats)}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>\`;
  }

  /**
   * Génère le fichier ppt/slides/_rels/slide1.xml.rels
   */
  private getSlideRelsXml(): string {
    return \`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>\`;
  }

  /**
   * Génère le fichier ppt/slideLayouts/slideLayout1.xml
   */
  private getSlideLayoutXml(): string {
    return \`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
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
</p:sldLayout>\`;
  }

  /**
   * Génère le fichier ppt/slideLayouts/_rels/slideLayout1.xml.rels
   */
  private getSlideLayoutRelsXml(): string {
    return \`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>\`;
  }

  /**
   * Génère le fichier ppt/slideMasters/slideMaster1.xml
   */
  private getSlideMasterXml(): string {
    return \`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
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
      <a:defPPr>
        <a:defRPr lang="fr-FR"/>
      </a:defPPr>
    </p:otherStyle>
  </p:txStyles>
</p:sldMaster>\`;
  }

  /**
   * Génère le fichier ppt/slideMasters/_rels/slideMaster1.xml.rels
   */
  private getSlideMasterRelsXml(): string {
    return \`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>\`;
  }

  /**
   * Génère le fichier ppt/theme/theme1.xml
   */
  private getThemeXml(): string {
    return \`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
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
        <a:solidFill>
          <a:schemeClr val="phClr"/>
        </a:solidFill>
        <a:gradFill rotWithShape="1">
          <a:gsLst>
            <a:gs pos="0">
              <a:schemeClr val="phClr">
                <a:lumMod val="110000"/>
                <a:satMod val="105000"/>
                <a:tint val="67000"/>
              </a:schemeClr>
            </a:gs>
            <a:gs pos="50000">
              <a:schemeClr val="phClr">
                <a:lumMod val="105000"/>
                <a:satMod val="103000"/>
                <a:tint val="73000"/>
              </a:schemeClr>
            </a:gs>
            <a:gs pos="100000">
              <a:schemeClr val="phClr">
                <a:lumMod val="105000"/>
                <a:satMod val="109000"/>
                <a:tint val="81000"/>
              </a:schemeClr>
            </a:gs>
          </a:gsLst>
          <a:lin ang="5400000" scaled="0"/>
        </a:gradFill>
        <a:gradFill rotWithShape="1">
          <a:gsLst>
            <a:gs pos="0">
              <a:schemeClr val="phClr">
                <a:satMod val="103000"/>
                <a:lumMod val="102000"/>
                <a:tint val="94000"/>
              </a:schemeClr>
            </a:gs>
            <a:gs pos="50000">
              <a:schemeClr val="phClr">
                <a:satMod val="110000"/>
                <a:lumMod val="100000"/>
                <a:shade val="100000"/>
              </a:schemeClr>
            </a:gs>
            <a:gs pos="100000">
              <a:schemeClr val="phClr">
                <a:lumMod val="99000"/>
                <a:satMod val="120000"/>
                <a:shade val="78000"/>
              </a:schemeClr>
            </a:gs>
          </a:gsLst>
          <a:lin ang="5400000" scaled="0"/>
        </a:gradFill>
      </a:fillStyleLst>
      <a:lnStyleLst>
        <a:ln w="6350" cap="flat" cmpd="sng" algn="ctr">
          <a:solidFill>
            <a:schemeClr val="phClr"/>
          </a:solidFill>
          <a:prstDash val="solid"/>
          <a:miter lim="800000"/>
        </a:ln>
        <a:ln w="12700" cap="flat" cmpd="sng" algn="ctr">
          <a:solidFill>
            <a:schemeClr val="phClr"/>
          </a:solidFill>
          <a:prstDash val="solid"/>
          <a:miter lim="800000"/>
        </a:ln>
        <a:ln w="19050" cap="flat" cmpd="sng" algn="ctr">
          <a:solidFill>
            <a:schemeClr val="phClr"/>
          </a:solidFill>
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
              <a:srgbClr val="000000">
                <a:alpha val="63000"/>
              </a:srgbClr>
            </a:outerShdw>
          </a:effectLst>
        </a:effectStyle>
      </a:effectStyleLst>
      <a:bgFillStyleLst>
        <a:solidFill>
          <a:schemeClr val="phClr"/>
        </a:solidFill>
        <a:solidFill>
          <a:schemeClr val="phClr">
            <a:tint val="95000"/>
            <a:satMod val="170000"/>
          </a:schemeClr>
        </a:solidFill>
        <a:gradFill rotWithShape="1">
          <a:gsLst>
            <a:gs pos="0">
              <a:schemeClr val="phClr">
                <a:tint val="93000"/>
                <a:satMod val="150000"/>
                <a:shade val="98000"/>
                <a:lumMod val="102000"/>
              </a:schemeClr>
            </a:gs>
            <a:gs pos="50000">
              <a:schemeClr val="phClr">
                <a:tint val="98000"/>
                <a:satMod val="130000"/>
                <a:shade val="90000"/>
                <a:lumMod val="103000"/>
              </a:schemeClr>
            </a:gs>
            <a:gs pos="100000">
              <a:schemeClr val="phClr">
                <a:shade val="63000"/>
                <a:satMod val="120000"/>
              </a:schemeClr>
            </a:gs>
          </a:gsLst>
          <a:lin ang="5400000" scaled="0"/>
        </a:gradFill>
      </a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>\`;
  }`;

  // Trouver et remplacer la méthode createPptxFile existante
  const createPptxFileRegex = /\/\*\*[\s\S]*?\*\/\s*private\s+async\s+createPptxFile\([\s\S]*?\n  \}/;
  
  if (!createPptxFileRegex.test(currentContent)) {
    console.error('❌ Impossible de trouver la méthode createPptxFile existante');
    process.exit(1);
  }

  // Remplacer la méthode createPptxFile
  let newContent = currentContent.replace(createPptxFileRegex, newCreatePptxFileMethod);

  // Supprimer les anciennes méthodes de structure PPTX si elles existent
  const methodsToRemove = [
    'createPptxStructure',
    'createEmptySlide',
    'createSwotSlide',
    'createMinimalSlideMaster',
    'createMinimalSlideLayout',
    'createMinimalTheme'
  ];

  methodsToRemove.forEach(methodName => {
    const methodRegex = new RegExp(`\\s*\\/\\*\\*[\\s\\S]*?\\*\\/\\s*private\\s+${methodName}\\([\\s\\S]*?\\n  \\}`, 'g');
    newContent = newContent.replace(methodRegex, '');
  });

  // Ajouter les nouvelles méthodes avant la dernière accolade de la classe
  const lastBraceIndex = newContent.lastIndexOf('}');
  newContent = newContent.slice(0, lastBraceIndex) + newMethods + '\n' + newContent.slice(lastBraceIndex);

  // Corriger la méthode createQuadrantXml pour utiliser la bonne structure
  const correctedCreateQuadrantXml = `  /**
   * Crée le XML pour un quadrant SWOT - Version corrigée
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
    const itemsText = items.map(item => \`• \${this.escapeXml(item.description)}\`).join('\\n');
    
    return \`
      <!-- Quadrant \${category} -->
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="\${shapeId}" name="\${category}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="\${position.x}" y="\${position.y}"/>
            <a:ext cx="\${width}" cy="\${height}"/>
          </a:xfrm>
          <a:prstGeom prst="rect">
            <a:avLst/>
          </a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="\${colors.bg}"/>
          </a:solidFill>
          <a:ln w="12700">
            <a:solidFill>
              <a:srgbClr val="\${colors.border}"/>
            </a:solidFill>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0" anchor="t" lIns="114300" tIns="114300" rIns="114300" bIns="114300">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1800" b="1">
                <a:solidFill>
                  <a:srgbClr val="\${colors.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>\${label}</a:t>
            </a:r>
          </a:p>
          \${itemsText ? \`<a:p>
            <a:pPr algn="l" marL="228600"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1200">
                <a:solidFill>
                  <a:srgbClr val="\${colors.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>\${itemsText}</a:t>
            </a:r>
          </a:p>\` : ''}
        </p:txBody>
      </p:sp>\`;
  }`;

  // Remplacer la méthode createQuadrantXml existante
  const createQuadrantXmlRegex = /\/\*\*[\s\S]*?\*\/\s*private\s+createQuadrantXml\([\s\S]*?\n  \}/;
  if (createQuadrantXmlRegex.test(newContent)) {
    newContent = newContent.replace(createQuadrantXmlRegex, correctedCreateQuadrantXml);
  }

  // Créer une sauvegarde
  const backupPath = SWOT_SERVICE_PATH + '.backup';
  fs.writeFileSync(backupPath, currentContent);
  console.log(`📋 Sauvegarde créée: ${backupPath}`);

  // Écrire le nouveau contenu
  fs.writeFileSync(SWOT_SERVICE_PATH, newContent);
  console.log(`✅ Service SWOT PPTX corrigé: ${SWOT_SERVICE_PATH}`);
  
  console.log('\n🎉 Correction terminée !');
  console.log('💡 Le service SWOT PPTX utilise maintenant la même structure XML que working-backwards-pptx.service.ts');
  console.log('🔧 Vous pouvez maintenant tester la génération PPTX SWOT');
}

// Exécuter le script
if (require.main === module) {
  fixSwotPptxService();
}