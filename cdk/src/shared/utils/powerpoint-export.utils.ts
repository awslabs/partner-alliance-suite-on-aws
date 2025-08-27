import { SwotItem, BusinessPlan, SwotCategory, SWOT_CATEGORIES } from '../types';

/**
 * Configuration pour l'export PowerPoint SWOT
 */
interface SwotExportConfig {
  businessPlan: BusinessPlan;
  swotItems: SwotItem[];
}

/**
 * Interface pour les slides PptxGenJS
 */
interface PptxSlide {
  addText(text: string, options: Record<string, unknown>): void;
  addShape(shape: string, options: Record<string, unknown>): void;
}

/**
 * Interface pour PptxGenJS
 */
interface PptxGenJSInstance {
  author: string;
  company: string;
  title: string;
  subject: string;
  addSlide(): PptxSlide;
  write(options: { outputType: string }): Promise<Buffer>;
}

/**
 * Couleurs pour les quadrants SWOT
 */
const SWOT_COLORS = {
  strengths: '#10B981',    // Vert
  weaknesses: '#EF4444',   // Rouge
  opportunities: '#3B82F6', // Bleu
  threats: '#F59E0B'       // Orange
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
 * Génère une présentation PowerPoint avec l'analyse SWOT
 */
export async function generateSwotPowerPoint(config: SwotExportConfig): Promise<Buffer> {
  const { businessPlan, swotItems } = config;
  
  // Charger PptxGenJS dynamiquement
  const PptxGenJS = require('pptxgenjs');
  
  // Créer une nouvelle présentation
  const pptx = new PptxGenJS();
  
  // Configuration de la présentation
  pptx.author = 'AWS Partner Alliance Suite';
  pptx.company = 'AWS Partner';
  pptx.title = `Analyse SWOT - ${businessPlan.title}`;
  pptx.subject = 'Analyse SWOT';
  
  // Organiser les éléments SWOT par catégorie
  const swotByCategory = organizeSwotByCategory(swotItems);
  
  // Créer la slide principale avec la grille SWOT
  await createSwotGridSlide(pptx, businessPlan, swotByCategory);
  
  // Générer le buffer de la présentation
  const buffer = await pptx.write({ outputType: 'nodebuffer' }) as Buffer;
  
  return buffer;
}

/**
 * Organise les éléments SWOT par catégorie
 */
function organizeSwotByCategory(swotItems: SwotItem[]): Record<SwotCategory, SwotItem[]> {
  return {
    strengths: swotItems.filter(item => item.category === 'strengths'),
    weaknesses: swotItems.filter(item => item.category === 'weaknesses'),
    opportunities: swotItems.filter(item => item.category === 'opportunities'),
    threats: swotItems.filter(item => item.category === 'threats')
  };
}

/**
 * Crée la slide principale avec la grille SWOT
 */
async function createSwotGridSlide(
  pptx: PptxGenJSInstance, 
  businessPlan: BusinessPlan, 
  swotByCategory: Record<SwotCategory, SwotItem[]>
): Promise<void> {
  const slide = pptx.addSlide();
  
  // Titre de la slide
  slide.addText(`Analyse SWOT - ${businessPlan.title}`, {
    x: 0.5,
    y: 0.3,
    w: 9,
    h: 0.8,
    fontSize: 24,
    bold: true,
    align: 'center',
    color: '363636'
  });
  
  // Date du Business Plan
  const formattedDate = formatBusinessPlanDate(businessPlan.date);
  slide.addText(formattedDate, {
    x: 0.5,
    y: 1.0,
    w: 9,
    h: 0.4,
    fontSize: 14,
    align: 'center',
    color: '666666'
  });
  
  // Dimensions de la grille SWOT (2x2)
  const gridStartX = 0.5;
  const gridStartY = 1.8;
  const quadrantWidth = 4.25;
  const quadrantHeight = 3.5;
  const spacing = 0.25;
  
  // Quadrant Forces (haut gauche)
  await createSwotQuadrant(slide, {
    category: 'strengths',
    items: swotByCategory.strengths,
    x: gridStartX,
    y: gridStartY,
    width: quadrantWidth,
    height: quadrantHeight
  });
  
  // Quadrant Faiblesses (haut droite)
  await createSwotQuadrant(slide, {
    category: 'weaknesses',
    items: swotByCategory.weaknesses,
    x: gridStartX + quadrantWidth + spacing,
    y: gridStartY,
    width: quadrantWidth,
    height: quadrantHeight
  });
  
  // Quadrant Opportunités (bas gauche)
  await createSwotQuadrant(slide, {
    category: 'opportunities',
    items: swotByCategory.opportunities,
    x: gridStartX,
    y: gridStartY + quadrantHeight + spacing,
    width: quadrantWidth,
    height: quadrantHeight
  });
  
  // Quadrant Risques (bas droite)
  await createSwotQuadrant(slide, {
    category: 'threats',
    items: swotByCategory.threats,
    x: gridStartX + quadrantWidth + spacing,
    y: gridStartY + quadrantHeight + spacing,
    width: quadrantWidth,
    height: quadrantHeight
  });
}

/**
 * Configuration pour un quadrant SWOT
 */
interface SwotQuadrantConfig {
  category: SwotCategory;
  items: SwotItem[];
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Crée un quadrant SWOT avec ses post-its
 */
async function createSwotQuadrant(slide: PptxSlide, config: SwotQuadrantConfig): Promise<void> {
  const { category, items, x, y, width, height } = config;
  
  // Couleur et label du quadrant
  const color = SWOT_COLORS[category];
  const label = SWOT_LABELS[category];
  
  // Fond du quadrant avec bordure
  slide.addShape('rect', {
    x,
    y,
    w: width,
    h: height,
    fill: { color: 'F8F9FA' },
    line: { color: color, width: 2 }
  });
  
  // Titre du quadrant
  slide.addText(label, {
    x: x + 0.1,
    y: y + 0.1,
    w: width - 0.2,
    h: 0.4,
    fontSize: 16,
    bold: true,
    align: 'center',
    color: color
  });
  
  // Ajouter les post-its dans le quadrant
  await addPostItsToQuadrant(slide, {
    items,
    quadrantX: x,
    quadrantY: y + 0.6, // Décaler pour laisser place au titre
    quadrantWidth: width,
    quadrantHeight: height - 0.6,
    color
  });
}

/**
 * Configuration pour les post-its dans un quadrant
 */
interface PostItConfig {
  items: SwotItem[];
  quadrantX: number;
  quadrantY: number;
  quadrantWidth: number;
  quadrantHeight: number;
  color: string;
}

/**
 * Ajoute les post-its dans un quadrant
 */
async function addPostItsToQuadrant(slide: PptxSlide, config: PostItConfig): Promise<void> {
  const { items, quadrantX, quadrantY, quadrantWidth, quadrantHeight, color } = config;
  
  if (items.length === 0) {
    // Afficher un message si aucun élément
    slide.addText('Aucun élément', {
      x: quadrantX + 0.2,
      y: quadrantY + quadrantHeight / 2 - 0.2,
      w: quadrantWidth - 0.4,
      h: 0.4,
      fontSize: 12,
      align: 'center',
      color: '999999',
      italic: true
    });
    return;
  }
  
  // Calculer la disposition des post-its
  const postItLayout = calculatePostItLayout(items.length, quadrantWidth - 0.4, quadrantHeight - 0.2);
  
  // Créer chaque post-it
  items.forEach((item, index) => {
    const position = postItLayout[index];
    if (position) {
      createPostIt(slide, {
        item,
        x: quadrantX + 0.2 + position.x,
        y: quadrantY + 0.1 + position.y,
        width: position.width,
        height: position.height,
        color
      });
    }
  });
}

/**
 * Configuration pour un post-it individuel
 */
interface PostItItemConfig {
  item: SwotItem;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

/**
 * Crée un post-it individuel
 */
function createPostIt(slide: PptxSlide, config: PostItItemConfig): void {
  const { item, x, y, width, height, color } = config;
  
  // Fond du post-it avec ombre
  slide.addShape('rect', {
    x,
    y,
    w: width,
    h: height,
    fill: { color: 'FFFFFF' },
    line: { color: color, width: 1 },
    shadow: {
      type: 'outer',
      blur: 3,
      offset: 2,
      angle: 45,
      color: '00000020'
    }
  });
  
  // Titre du post-it
  slide.addText(item.title, {
    x: x + 0.05,
    y: y + 0.05,
    w: width - 0.1,
    h: 0.3,
    fontSize: 10,
    bold: true,
    color: '333333',
    valign: 'top'
  });
  
  // Description (tronquée si nécessaire)
  const truncatedDescription = truncateText(item.description, 80);
  slide.addText(truncatedDescription, {
    x: x + 0.05,
    y: y + 0.35,
    w: width - 0.1,
    h: height - 0.4,
    fontSize: 8,
    color: '666666',
    valign: 'top'
  });
}

/**
 * Position d'un post-it
 */
interface PostItPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Calcule la disposition optimale des post-its dans un quadrant
 */
function calculatePostItLayout(itemCount: number, availableWidth: number, availableHeight: number): PostItPosition[] {
  if (itemCount === 0) return [];
  
  // Dimensions minimales d'un post-it
  const minPostItWidth = 1.2;
  const minPostItHeight = 0.8;
  const spacing = 0.1;
  
  // Calculer le nombre de colonnes et lignes optimal
  const cols = Math.min(Math.ceil(Math.sqrt(itemCount)), Math.floor(availableWidth / (minPostItWidth + spacing)));
  const rows = Math.ceil(itemCount / cols);
  
  // Calculer les dimensions réelles des post-its
  const postItWidth = Math.min((availableWidth - (cols - 1) * spacing) / cols, minPostItWidth * 1.5);
  const postItHeight = Math.min((availableHeight - (rows - 1) * spacing) / rows, minPostItHeight * 1.5);
  
  const positions: PostItPosition[] = [];
  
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
 * Tronque un texte à une longueur donnée
 */
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}

/**
 * Formate la date du Business Plan pour l'affichage
 */
function formatBusinessPlanDate(dateString: string): string {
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
 * Génère un nom de fichier pour l'export PowerPoint
 */
export function generatePowerPointFileName(businessPlan: BusinessPlan): string {
  // Nettoyer le titre pour le nom de fichier
  const cleanTitle = businessPlan.title
    .normalize('NFD') // Normaliser les caractères accentués
    .replace(/[\u0300-\u036f]/g, '') // Supprimer les diacritiques
    .replace(/[^a-zA-Z0-9\s]/g, '') // Supprimer les caractères spéciaux sauf espaces
    .replace(/\s+/g, '_') // Remplacer les espaces par des underscores
    .toLowerCase();
  
  // Formater la date avec gestion d'erreur
  let dateStr: string;
  try {
    const date = new Date(businessPlan.date);
    if (isNaN(date.getTime())) {
      // Date invalide, utiliser la date actuelle
      dateStr = new Date().toISOString().split('T')[0];
    } else {
      dateStr = date.toISOString().split('T')[0]; // Format YYYY-MM-DD
    }
  } catch (error) {
    // En cas d'erreur, utiliser la date actuelle
    dateStr = new Date().toISOString().split('T')[0];
  }
  
  return `swot_${cleanTitle}_${dateStr}.pptx`;
}