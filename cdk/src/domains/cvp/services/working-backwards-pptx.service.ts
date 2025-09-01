import type {
  WorkingBackwardsExportOptions
} from '../types/working-backwards-export.types';
import type {
  WorkingBackwardsAnalysis,
  WorkingBackwardsPostIt
} from '../../../shared/types/index';
import { WORKING_BACKWARDS_QUESTIONS } from '../../../shared/types/index';
import { WorkingBackwardsPostItSortingService } from './working-backwards-postit-sorting.service';
import { WorkingBackwardsConnectionValidationService } from './working-backwards-connection-validation.service';
import JSZip from 'jszip';

/**
 * Configuration des couleurs pastel douces pour les colonnes Working Backwards
 */
const COLUMN_COLORS = [
  { bg: 'F0F8FF', border: '87CEEB', text: '4682B4' }, // Bleu pastel
  { bg: 'F0FFF0', border: '98FB98', text: '228B22' }, // Vert pastel
  { bg: 'FFF8DC', border: 'F0E68C', text: 'DAA520' }, // Jaune pastel
  { bg: 'FFE4E1', border: 'FFA07A', text: 'CD5C5C' }, // Rose pastel
  { bg: 'F8F0FF', border: 'DDA0DD', text: '9370DB' }  // Violet pastel
];

/**
 * Dimensions et positions pour le layout PPTX
 */
const LAYOUT_CONFIG = {
  slideWidth: 9144000,  // 10 pouces en EMU (English Metric Units)
  slideHeight: 6858000, // 7.5 pouces en EMU
  titleHeight: 285750,  // 0.3 pouce (encore plus réduit)
  columnSpacing: 38100, // Espacement entre colonnes réduit
  marginTop: 342900,    // Marge du haut très réduite (0.375 pouce)
  marginSide: 228600,   // Marge latérale réduite (0.25 pouce)
  marginBottom: 114300  // Marge du bas (0.125 pouce)
};

export class WorkingBackwardsPptxService {
  constructor() {
    // Générateur PPTX custom avec JSZip
  }

  /**
   * Génère un fichier PPTX avec colonnes Working Backwards
   */
  async generatePptx(
    analysisData: WorkingBackwardsAnalysis,
    postItsData: WorkingBackwardsPostIt[],
    options: WorkingBackwardsExportOptions = {}
  ): Promise<Buffer> {
    console.log('\n=== DEBUG DONNÉES REÇUES POUR PPTX ===');
    console.log(`Analyse: ${analysisData.title}`);
    console.log(`Analyse ID: ${analysisData.id}`);
    console.log(`Nombre de post-its: ${postItsData.length}`);

    // Debug des post-its par question
    const byQuestion: Record<string, WorkingBackwardsPostIt[]> = {};
    postItsData.forEach(postIt => {
      if (!byQuestion[postIt.question]) {
        byQuestion[postIt.question] = [];
      }
      byQuestion[postIt.question].push(postIt);
    });

    ['customer', 'problem', 'big_idea'].forEach(question => {
      if (byQuestion[question]) {
        console.log(`\n--- ${question.toUpperCase()} (${byQuestion[question].length} post-its) ---`);
        byQuestion[question].forEach((postIt, index) => {
          console.log(`${index + 1}. "${postIt.content}"`);
          console.log(`   ID: ${postIt.id}`);
          if (postIt.connectionsRight && postIt.connectionsRight.length > 0) {
            console.log(`   Connexions: ${postIt.connectionsRight.join(', ')}`);
          }
        });
      }
    });

    // Activer les connexions par défaut
    if (options.includeConnections === undefined) {
      options.includeConnections = true;
    }

    // IMPORTANT: Utiliser le MÊME tri que le frontend pour garantir un ordre identique
    // Les données viennent déjà du frontend, on doit préserver leur ordre
    const sortedPostIts = WorkingBackwardsPostItSortingService.getNormalizedSortedPostIts(postItsData);

    console.log('🔍 DEBUG: Tri des post-its pour PPTX (MÊME TRI QUE FRONTEND)');
    console.log('🔍 DEBUG: Post-its avant tri:', postItsData.length);
    console.log('🔍 DEBUG: Post-its après tri:', sortedPostIts.length);

    // DEBUG: Afficher l'ordre des post-its pour la colonne "customer"
    const customerPostIts = sortedPostIts.filter(p => p.question === 'customer');
    if (customerPostIts.length > 0) {
      console.log('🔍 Post-its colonne "customer" (ordre IDENTIQUE au frontend):');
      customerPostIts.forEach((postIt, index) => {
        console.log(`  ${index + 1}. "${postIt.content}" - créé: ${postIt.createdAt}`);
      });
    }

    try {
      // Validation des données d'entrée
      this.validateInputData(analysisData, sortedPostIts);


      // Utiliser le titre personnalisé si fourni
      const title = options.customTitle || `Working Backwards Analysis: ${analysisData.title}`;


      // Créer le fichier PPTX avec JSZip
      const pptxBuffer = await this.createPptxFile(title, analysisData, sortedPostIts, options);


      return pptxBuffer;

    } catch (error: any) {
      console.error('Erreur lors de la génération PPTX:', {
        error: error.message,
        stack: error.stack,
        name: error.name,
        code: error.code
      });
      throw new Error(`Erreur de génération PPTX: ${error.message || 'Unknown error'}`);
    }
  }

  /**
   * Valide les données d'entrée
   */
  private validateInputData(analysisData: WorkingBackwardsAnalysis, postItsData: WorkingBackwardsPostIt[]): void {
    if (!analysisData) {
      throw new Error('Analysis data is required');
    }

    if (!analysisData.title || typeof analysisData.title !== 'string') {
      throw new Error('Analysis title is required and must be a string');
    }

    if (!analysisData.id || typeof analysisData.id !== 'string') {
      throw new Error('Analysis ID is required and must be a string');
    }

    if (!Array.isArray(postItsData)) {
      throw new Error('Post-its data must be an array');
    }

    // Valider chaque post-it
    postItsData.forEach((postIt, index) => {
      if (!postIt.id || typeof postIt.id !== 'string') {
        throw new Error(`Post-it at index ${index} must have a valid ID`);
      }

      if (!postIt.content || typeof postIt.content !== 'string') {
        throw new Error(`Post-it at index ${index} must have valid content`);
      }

      if (!postIt.question || typeof postIt.question !== 'string') {
        throw new Error(`Post-it at index ${index} must have a valid question`);
      }

      if (typeof postIt.votes !== 'number' || postIt.votes < 0) {
        throw new Error(`Post-it at index ${index} must have valid votes (non-negative number)`);
      }

      if (!postIt.position || typeof postIt.position.x !== 'number' || typeof postIt.position.y !== 'number') {
        throw new Error(`Post-it at index ${index} must have a valid position`);
      }
    });
  }

  /**
   * Crée un vrai fichier PPTX avec JSZip
   */
  private async createPptxFile(
    title: string,
    analysisData: WorkingBackwardsAnalysis,
    postItsData: WorkingBackwardsPostIt[],
    options: WorkingBackwardsExportOptions
  ): Promise<Buffer> {
    const zip = new JSZip();

    // Structure de base PPTX
    zip.file('[Content_Types].xml', this.getContentTypesXml());
    zip.file('_rels/.rels', this.getRelsXml());
    zip.file('ppt/_rels/presentation.xml.rels', this.getPresentationRelsXml());
    zip.file('ppt/presentation.xml', this.getPresentationXml());
    zip.file('ppt/slides/slide1.xml', this.getSlideXml(title, analysisData, postItsData, options));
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
   * Génère le slide principal avec les colonnes Working Backwards et les post-its individuels
   */
  private getSlideXml(
    title: string,
    analysisData: WorkingBackwardsAnalysis,
    postItsData: WorkingBackwardsPostIt[],
    options: WorkingBackwardsExportOptions
  ): string {
    // Grouper les post-its par question en utilisant le service centralisé
    const postItsByQuestion = WorkingBackwardsPostItSortingService.sortPostItsByQuestion(postItsData);

    // IMPORTANT: L'ordre est maintenant IDENTIQUE au frontend
    // Les post-its sont triés par date de création uniquement

    // Calculer les dimensions des colonnes
    const numColumns = WORKING_BACKWARDS_QUESTIONS.length;
    const availableWidth = LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide);
    const columnWidth = Math.floor((availableWidth - ((numColumns - 1) * LAYOUT_CONFIG.columnSpacing)) / numColumns);

    // Générer les colonnes de fond (sans contenu textuel des post-its)
    const columns = WORKING_BACKWARDS_QUESTIONS.map((question, index) => {
      const x = LAYOUT_CONFIG.marginSide + (index * (columnWidth + LAYOUT_CONFIG.columnSpacing));
      const colorConfig = COLUMN_COLORS[index % COLUMN_COLORS.length];

      return this.createColumnBackgroundShape(question, x, columnWidth, index + 3, colorConfig);
    }).join('');

    // Générer les post-its positionnés dans leurs colonnes
    const postItShapes = this.createPostItShapes(postItsData, options);

    // Pas de métadonnées pour maximiser l'espace
    const metadataText = '';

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
      
      <!-- Titre principal très compact -->
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Title"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="ctrTitle"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${LAYOUT_CONFIG.marginSide}" y="57150"/>
            <a:ext cx="${availableWidth}" cy="${LAYOUT_CONFIG.titleHeight}"/>
          </a:xfrm>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1400" b="1">
                <a:solidFill><a:srgbClr val="2C3E50"/></a:solidFill>
              </a:rPr>
              <a:t>${this.escapeXml(title)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>

      ${columns}
      
      ${postItShapes}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
  }

  /**
   * Crée une colonne de fond Working Backwards maximisée jusqu'en bas (sans contenu des post-its)
   */
  private createColumnBackgroundShape(
    question: any,
    x: number,
    width: number,
    id: number,
    colorConfig: any
  ): string {
    // Calculer la hauteur maximale disponible jusqu'en bas du slide
    const columnHeight = LAYOUT_CONFIG.slideHeight - LAYOUT_CONFIG.marginTop - LAYOUT_CONFIG.marginBottom;

    return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${id}" name="${this.escapeXml(question.label)}"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${x}" y="${LAYOUT_CONFIG.marginTop}"/>
            <a:ext cx="${width}" cy="${columnHeight}"/>
          </a:xfrm>
          <a:prstGeom prst="rect">
            <a:avLst/>
          </a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="${colorConfig.bg}"/>
          </a:solidFill>
          <a:ln w="12700">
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
              <a:rPr lang="fr-FR" sz="1200" b="1">
                <a:solidFill><a:srgbClr val="${colorConfig.text}"/></a:solidFill>
              </a:rPr>
              <a:t>${this.escapeXml(question.label)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
  }

  /**
   * Crée les formes des post-its individuels avec leur positionnement dans les colonnes
   */
  private createPostItShapes(
    postItsData: WorkingBackwardsPostIt[],
    options: WorkingBackwardsExportOptions
  ): string {

    let shapeId = 1000; // Commencer avec un ID élevé pour éviter les conflits

    // Grouper les post-its par question EN PRÉSERVANT L'ORDRE DE TRI
    const postItsByQuestion = new Map<string, WorkingBackwardsPostIt[]>();

    // Initialiser les groupes vides pour préserver l'ordre
    WORKING_BACKWARDS_QUESTIONS.forEach(question => {
      postItsByQuestion.set(question.value, []);
    });

    // Ajouter les post-its dans l'ordre trié (préservé depuis getNormalizedSortedPostIts)
    postItsData.forEach(postIt => {
      const questionGroup = postItsByQuestion.get(postIt.question);
      if (questionGroup) {
        questionGroup.push(postIt);
      }
    });

    // Calculer les dimensions des colonnes
    const numColumns = WORKING_BACKWARDS_QUESTIONS.length;
    const availableWidth = LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide);
    const columnWidth = Math.floor((availableWidth - ((numColumns - 1) * LAYOUT_CONFIG.columnSpacing)) / numColumns);

    const shapes: string[] = [];
    const postItPositions = new Map<string, { x: number; y: number; width: number; height: number }>();

    // Créer les post-its pour chaque colonne et stocker leurs positions
    WORKING_BACKWARDS_QUESTIONS.forEach((question, columnIndex) => {
      const postIts = postItsByQuestion.get(question.value) || [];
      const columnX = LAYOUT_CONFIG.marginSide + (columnIndex * (columnWidth + LAYOUT_CONFIG.columnSpacing));

      // DEBUG: Vérifier l'ordre des post-its dans chaque colonne
      if (postIts.length > 0) {
        console.log(`\n🔍 COLONNE ${question.value.toUpperCase()} - Ordre des post-its (positions visuelles):`);
        postIts.forEach((postIt, index) => {
          console.log(`  Position ${index + 1}: "${postIt.content}" (ID: ${postIt.id})`);
        });
      }

      // IMPORTANT: Le tri est déjà effectué par le service centralisé
      // Les post-its sont dans l'ordre IDENTIQUE au frontend (date de création)

      // Positionner les post-its dans la colonne
      postIts.forEach((postIt, postItIndex) => {
        shapeId++;

        // Calculer la position du post-it
        const postItWidth = Math.min(columnWidth * 0.9, 1905000);
        const postItHeight = 571500;
        const postItX = columnX + (columnWidth - postItWidth) / 2;
        const headerOffset = 457200;
        const postItY = LAYOUT_CONFIG.marginTop + headerOffset + (postItIndex * (postItHeight + 76200));

        // Stocker la position pour les connexions
        postItPositions.set(postIt.id, {
          x: postItX,
          y: postItY,
          width: postItWidth,
          height: postItHeight
        });



        shapes.push(this.createColumnPositionedPostItShape(
          postIt,
          shapeId,
          columnX,
          columnWidth,
          postItIndex,
          options
        ));
      });
    });

    // ÉTAPE 3: Créer les connexions en utilisant les positions mémorisées
    if (options.includeConnections !== false) {
      const connectionShapes = this.createConnectionsFromPositions(postItsData, postItPositions, shapeId);
      shapes.push(connectionShapes);
    }

    return shapes.join('');
  }

  /**
   * Crée une forme de post-it positionné dans une colonne spécifique
   */
  private createColumnPositionedPostItShape(
    postIt: WorkingBackwardsPostIt,
    id: number,
    columnX: number,
    columnWidth: number,
    postItIndex: number,
    options: WorkingBackwardsExportOptions
  ): string {
    // Dimensions du post-it (en EMU)
    const postItWidth = Math.min(columnWidth * 0.9, 1905000);  // 90% de la largeur de colonne, max 2cm
    const postItHeight = 571500; // ~1.5cm de hauteur

    // Position dans la colonne
    const postItX = columnX + (columnWidth - postItWidth) / 2; // Centré dans la colonne
    const headerOffset = 457200; // Espace réduit pour le titre de la colonne seulement
    const postItY = LAYOUT_CONFIG.marginTop + headerOffset + (postItIndex * (postItHeight + 76200)); // Espacement vertical encore plus réduit

    // Couleur du post-it selon le nombre de votes
    const postItColor = this.getPostItColor(postIt.votes || 0);

    // Texte du post-it avec votes si activé
    const voteText = options.includeVotes !== false && postIt.votes > 0
      ? ` (👍 ${postIt.votes})`
      : '';
    const postItText = `${postIt.content}${voteText}`;

    return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${id}" name="PostIt_${postIt.question}_${postIt.id}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${postItX}" y="${postItY}"/>
            <a:ext cx="${postItWidth}" cy="${postItHeight}"/>
          </a:xfrm>
          <a:prstGeom prst="rect"/>
          <a:solidFill>
            <a:srgbClr val="${postItColor.bg}"/>
          </a:solidFill>
          <a:ln w="9525">
            <a:solidFill><a:srgbClr val="${postItColor.border}"/></a:solidFill>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" lIns="45720" tIns="45720" rIns="45720" bIns="45720"/>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="l"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="900">
                <a:solidFill><a:srgbClr val="${postItColor.text}"/></a:solidFill>
              </a:rPr>
              <a:t>${this.escapeXml(postItText)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
  }

  /**
   * Détermine la couleur d'un post-it selon le nombre de votes (logique frontend)
   */
  private getPostItColor(votes: number): { bg: string; border: string; text: string } {
    if (votes >= 5) {
      // Post-it très populaire - Orange (comme dans le frontend)
      return { bg: 'FFB347', border: 'FF8C00', text: '000000' };
    } else if (votes >= 3) {
      // Post-it populaire - Jaune (comme dans le frontend)
      return { bg: 'FFEB3B', border: 'FFC107', text: '000000' };
    } else if (votes >= 1) {
      // Post-it avec quelques votes - Vert (comme dans le frontend)
      return { bg: '81C784', border: '4CAF50', text: '000000' };
    } else {
      // Post-it sans votes - Bleu clair (comme dans le frontend)
      return { bg: '64B5F6', border: '2196F3', text: '000000' };
    }
  }

  /**
   * Crée les connexions entre post-its en utilisant les positions mémorisées
   * Implémentation systématique : pour chaque post-it, vérifier s'il a des connexions
   */
  private createConnectionsFromPositions(
    postItsData: WorkingBackwardsPostIt[],
    postItPositions: Map<string, { x: number; y: number; width: number; height: number }>,
    startShapeId: number
  ): string {
    const connections: string[] = [];
    let shapeId = startShapeId + 1000;

    console.log('\n=== DEBUG CONNEXIONS PPTX ===');
    console.log(`Nombre total de post-its: ${postItsData.length}`);

    // ÉTAPE 3.1: Pour chaque post-it, vérifier s'il a des connexions
    postItsData.forEach(sourcePostIt => {
      const connectionsRight = sourcePostIt.connectionsRight || [];

      if (connectionsRight.length > 0) {
        console.log(`\nPost-it source: "${sourcePostIt.content}" (${sourcePostIt.question})`);
        console.log(`  ID: ${sourcePostIt.id}`);
        console.log(`  Connexions: ${connectionsRight.join(', ')}`);
      }

      if (connectionsRight.length === 0) {
        // Pas de connexions pour ce post-it
        return;
      }

      // ÉTAPE 3.2: Pour chaque connexion, identifier le post-it de destination
      connectionsRight.forEach(targetPostItId => {
        const targetPostIt = postItsData.find(p => p.id === targetPostItId);

        if (!targetPostIt) {
          console.warn(`Post-it cible non trouvé: ${targetPostItId}`);
          return;
        }

        console.log(`  → Cible: "${targetPostIt.content}" (${targetPostIt.question})`);
        console.log(`    ID cible: ${targetPostIt.id}`);

        // ÉTAPE 3.3: Valider que la connexion est autorisée (règles métier centralisées)
        const validation = WorkingBackwardsConnectionValidationService.validateConnection(sourcePostIt, targetPostIt);
        if (!validation.valid) {
          console.log(`    ❌ Connexion ignorée: ${validation.reason}`);
          return;
        } else {
          console.log(`    ✅ Connexion validée`);
        }

        // ÉTAPE 3.4: Récupérer les positions exactes des deux post-its
        const sourcePosition = postItPositions.get(sourcePostIt.id);
        const targetPosition = postItPositions.get(targetPostIt.id);

        // DEBUG: Vérifier les positions récupérées
        if (sourcePosition && targetPosition) {
          console.log(`    📍 Position source: Y=${sourcePosition.y} (${sourcePostIt.question})`);
          console.log(`    📍 Position cible: Y=${targetPosition.y} (${targetPostIt.question})`);
        }

        if (!sourcePosition || !targetPosition) {
          return;
        }

        // ÉTAPE 3.5: Créer la connexion du bord droit vers le bord gauche
        shapeId++;
        connections.push(this.createConnectionLine(
          sourcePosition,
          targetPosition,
          shapeId,
          sourcePostIt,
          targetPostIt
        ));
      });
    });

    return connections.join('');
  }

  /**
   * Valide qu'une connexion est autorisée selon les règles métier
   */
  private isValidConnection(sourcePostIt: WorkingBackwardsPostIt, targetPostIt: WorkingBackwardsPostIt): boolean {
    // Règles de connexion strictes : seules les connexions vers la colonne suivante
    const questionOrder = ['customer', 'problem', 'big_idea', 'experience', 'validation'];
    const sourceIndex = questionOrder.indexOf(sourcePostIt.question);
    const targetIndex = questionOrder.indexOf(targetPostIt.question);

    // Vérifications de base
    if (sourceIndex === -1 || targetIndex === -1) {
      return false;
    }

    if (sourcePostIt.id === targetPostIt.id) {
      return false; // Pas de connexion vers soi-même
    }

    // Seules les connexions customer → problem et problem → big_idea sont autorisées
    if (targetIndex !== sourceIndex + 1 || sourceIndex > 1) {
      return false;
    }

    return true;
  }

  /**
   * Crée une ligne de connexion du bord droit du post-it source vers le bord gauche du post-it cible
   */
  private createConnectionLine(
    sourcePosition: { x: number; y: number; width: number; height: number },
    targetPosition: { x: number; y: number; width: number; height: number },
    id: number,
    sourcePostIt: WorkingBackwardsPostIt,
    targetPostIt: WorkingBackwardsPostIt
  ): string {
    // ÉTAPE 4: Calculer les points de connexion précis

    // Point de départ : centre du bord droit du post-it source
    const startX = sourcePosition.x + sourcePosition.width;
    const startY = sourcePosition.y + (sourcePosition.height / 2);

    // Point d'arrivée : centre du bord gauche du post-it cible
    const endX = targetPosition.x;
    const endY = targetPosition.y + (targetPosition.height / 2);

    // DEBUG: Analyser le type de connexion
    const isUpwardConnection = endY < startY;
    const connectionType = isUpwardConnection ? 'MONTANTE' : 'DESCENDANTE';
    console.log(`    🔗 Connexion ${connectionType}: (${startX},${startY}) → (${endX},${endY})`);

    // CORRECTION: Utiliser une géométrie personnalisée avec l'ordre correct des points
    // Calculer la boîte englobante correctement
    const minX = Math.min(startX, endX);
    const minY = Math.min(startY, endY);
    const maxX = Math.max(startX, endX);
    const maxY = Math.max(startY, endY);
    
    const shapeX = minX;
    const shapeY = minY;
    const shapeWidth = maxX - minX;
    const shapeHeight = maxY - minY;
    
    // Points relatifs à la forme (coordonnées dans la boîte englobante)
    const relativeStartX = startX - shapeX;
    const relativeStartY = startY - shapeY;
    const relativeEndX = endX - shapeX;
    const relativeEndY = endY - shapeY;
    
    console.log(`    📐 Forme: (${shapeX},${shapeY}) ${shapeWidth}x${shapeHeight}`);
    console.log(`    📐 Points relatifs: (${relativeStartX},${relativeStartY}) → (${relativeEndX},${relativeEndY})`);

    // Utiliser une ligne simple avec géométrie personnalisée (sans flèches)
    return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${id}" name="Line_${sourcePostIt.question}_to_${targetPostIt.question}_${id}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${shapeX}" y="${shapeY}"/>
            <a:ext cx="${shapeWidth}" cy="${shapeHeight}"/>
          </a:xfrm>
          <a:custGeom>
            <a:avLst/>
            <a:gdLst/>
            <a:ahLst/>
            <a:cxnLst/>
            <a:rect l="0" t="0" r="0" b="0"/>
            <a:pathLst>
              <a:path w="${shapeWidth}" h="${shapeHeight}">
                <a:moveTo>
                  <a:pt x="${relativeStartX}" y="${relativeStartY}"/>
                </a:moveTo>
                <a:lnTo>
                  <a:pt x="${relativeEndX}" y="${relativeEndY}"/>
                </a:lnTo>
              </a:path>
            </a:pathLst>
          </a:custGeom>
          <a:ln w="25400">
            <a:solidFill>
              <a:srgbClr val="4472C4"/>
            </a:solidFill>
          </a:ln>
        </p:spPr>
      </p:sp>`;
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
      .replace(/'/g, '&apos;');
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
          <a:latin typeface="+mn-lt"/>
          <a:ea typeface="+mn-ea"/>
          <a:cs typeface="+mn-cs"/>
        </a:defRPr>
      </a:lvl1pPr>
    </p:bodyStyle>
    <p:otherStyle>
      <a:defPPr>
        <a:defRPr lang="en-US"/>
      </a:defPPr>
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
      <a:dk1>
        <a:sysClr val="windowText" lastClr="000000"/>
      </a:dk1>
      <a:lt1>
        <a:sysClr val="window" lastClr="FFFFFF"/>
      </a:lt1>
      <a:dk2>
        <a:srgbClr val="44546A"/>
      </a:dk2>
      <a:lt2>
        <a:srgbClr val="E7E6E6"/>
      </a:lt2>
      <a:accent1>
        <a:srgbClr val="4472C4"/>
      </a:accent1>
      <a:accent2>
        <a:srgbClr val="E15759"/>
      </a:accent2>
      <a:accent3>
        <a:srgbClr val="70AD47"/>
      </a:accent3>
      <a:accent4>
        <a:srgbClr val="FFC000"/>
      </a:accent4>
      <a:accent5>
        <a:srgbClr val="5B9BD5"/>
      </a:accent5>
      <a:accent6>
        <a:srgbClr val="70AD47"/>
      </a:accent6>
      <a:hlink>
        <a:srgbClr val="0563C1"/>
      </a:hlink>
      <a:folHlink>
        <a:srgbClr val="954F72"/>
      </a:folHlink>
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
</a:theme>`;
  }
}