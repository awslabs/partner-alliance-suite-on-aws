  import { t } from '$lib/utils/temp-i18n';
/**
 * Utilitaires de compression pour les fichiers de traduction
 * Optimise la taille des fichiers JSON de traduction
 */

/**
 * Interface pour les options de compression
 */
export interface CompressionOptions {
  /** Supprimer les commentaires (_comment, _*_context) */
  removeComments: boolean;
  /** Supprimer les métadonnées (_metadata) */
  removeMetadata: boolean;
  /** Minifier les chaînes (supprimer espaces superflus) */
  minifyStrings: boolean;
  /** Supprimer les clés vides */
  removeEmptyKeys: boolean;
  /** Compresser les clés répétitives */
  compressKeys: boolean;
}

/**
 * Options par défaut de compression
 */
const DEFAULT_COMPRESSION_OPTIONS: CompressionOptions = {
  removeComments: true,
  removeMetadata: false, // Garder les métadonnées par défaut
  minifyStrings: true,
  removeEmptyKeys: true,
  compressKeys: false // Désactivé par défaut pour préserver la lisibilité
};

/**
 * Compresse un objet de traduction
 */
export function compressTranslations(
  translations: any,
  options: Partial<CompressionOptions> = {}
): any {
  const opts = { ...DEFAULT_COMPRESSION_OPTIONS, ...options };
  
  return compressObject(translations, opts);
}

/**
 * Compresse récursivement un objet
 */
function compressObject(obj: any, options: CompressionOptions): any {
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => compressObject(item, options));
  }

  const compressed: any = {};

  for (const [key, value] of Object.entries(obj)) {
    // Supprimer les commentaires si demandé
    if (options.removeComments && (
      key.startsWith('_comment') || 
      key.includes('_context') ||
      key.startsWith('_') && key.endsWith('_context')
    )) {
      continue;
    }

    // Supprimer les métadonnées si demandé
    if (options.removeMetadata && key === '_metadata') {
      continue;
    }

    // Supprimer les clés vides si demandé
    if (options.removeEmptyKeys && (
      value === '' || 
      value === null || 
      value === undefined ||
      (typeof value === 'object' && Object.keys(value).length === 0)
    )) {
      continue;
    }

    let processedValue = value;

    // Minifier les chaînes si demandé
    if (options.minifyStrings && typeof value === 'string') {
      processedValue = minifyString(value);
    }

    // Compresser récursivement les objets
    if (typeof value === 'object') {
      processedValue = compressObject(value, options);
    }

    compressed[key] = processedValue;
  }

  return compressed;
}

/**
 * Minifie une chaîne de caractères
 */
function minifyString(str: string): string {
  return str
    // Supprimer les espaces multiples
    .replace(/\s+/g, ' ')
    // Supprimer les espaces en début et fin
    .trim()
    // Supprimer les espaces autour des caractères de ponctuation
    .replace(/\s*([,.;:!?])\s*/g, '$1 ')
    // Supprimer l'espace final après la ponctuation en fin de chaîne
    .replace(/([,.;:!?])\s+$/, '$1');
}

/**
 * Calcule le taux de compression
 */
export function calculateCompressionRatio(
  original: any,
  compressed: any
): {
  originalSize: number;
  compressedSize: number;
  ratio: number;
  savings: number;
} {
  const originalSize = new Blob([JSON.stringify(original)]).size;
  const compressedSize = new Blob([JSON.stringify(compressed)]).size;
  const ratio = compressedSize / originalSize;
  const savings = ((originalSize - compressedSize) / originalSize) * 100;

  return {
    originalSize,
    compressedSize,
    ratio,
    savings
  };
}

/**
 * Compresse tous les fichiers de traduction d'un répertoire
 */
export async function compressTranslationFiles(
  translations: Record<string, any>,
  options: Partial<CompressionOptions> = {}
): Promise<{
  compressed: Record<string, any>;
  stats: {
    totalOriginalSize: number;
    totalCompressedSize: number;
    totalSavings: number;
    fileStats: Record<string, {
      originalSize: number;
      compressedSize: number;
      savings: number;
    }>;
  };
}> {
  const compressed: Record<string, any> = {};
  const fileStats: Record<string, any> = {};
  let totalOriginalSize: number = 0;
  let totalCompressedSize: number = 0;

  for (const [filename, content] of Object.entries(translations)) {
    const compressedContent = compressTranslations(content, options);
    const stats = calculateCompressionRatio(content, compressedContent);

    compressed[filename] = compressedContent;
    fileStats[filename] = {
      originalSize: stats.originalSize,
      compressedSize: stats.compressedSize,
      savings: stats.savings
    };

    totalOriginalSize += stats.originalSize;
    totalCompressedSize += stats.compressedSize;
  }

  const totalSavings = ((totalOriginalSize - totalCompressedSize) / totalOriginalSize) * 100;

  return {
    compressed,
    stats: {
      totalOriginalSize,
      totalCompressedSize,
      totalSavings,
      fileStats
    }
  };
}

/**
 * Optimise la structure des traductions pour réduire la redondance
 */
export function optimizeTranslationStructure(translations: any): any {
  // Identifier les valeurs communes
  const commonValues = findCommonValues(translations);
  
  // Créer une section de constantes pour les valeurs répétées
  if (commonValues.size > 0) {
    const optimized = {
      _constants: Object.fromEntries(commonValues),
      ...translations
    };

    // Remplacer les valeurs répétées par des références
    return replaceWithReferences(optimized, commonValues);
  }

  return translations;
}

/**
 * Trouve les valeurs communes dans un objet de traductions
 */
function findCommonValues(obj: any, values = new Map<string, number>()): Map<string, number> {
  if (typeof obj !== 'object' || obj === null) {
    return values;
  }

  if (Array.isArray(obj)) {
    obj.forEach(item => findCommonValues(item, values));
    return values;
  }

  for (const value of Object.values(obj)) {
    if (typeof value === 'string' && value.length > 10) {
      values.set(value, (values.get(value) || 0) + 1);
    } else if (typeof value === 'object') {
      findCommonValues(value, values);
    }
  }

  // Garder seulement les valeurs qui apparaissent plus d'une fois
  for (const [key, count] of values.entries()) {
    if (count <= 1) {
      values.delete(key);
    }
  }

  return values;
}

/**
 * Remplace les valeurs répétées par des références
 */
function replaceWithReferences(obj: any, commonValues: Map<string, number>): any {
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => replaceWithReferences(item, commonValues));
  }

  const result: any = {};

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string' && commonValues.has(value)) {
      // Créer une référence vers la constante
      const constantKey = `CONST_${Array.from(commonValues.keys()).indexOf(value)}`;
      result[key] = `@${constantKey}`;
    } else if (typeof value === 'object') {
      result[key] = replaceWithReferences(value, commonValues);
    } else {
      result[key] = value;
    }
  }

  return result;
}

/**
 * Génère un rapport de compression détaillé
 */
export function generateCompressionReport(
  originalTranslations: Record<string, any>,
  options: Partial<CompressionOptions> = {}
): {
  summary: {
    totalFiles: number;
    totalOriginalSize: number;
    totalCompressedSize: number;
    averageSavings: number;
    bestCompression: { file: string; savings: number };
    worstCompression: { file: string; savings: number };
  };
  details: Array<{
    file: string;
    originalSize: number;
    compressedSize: number;
    savings: number;
    techniques: string[];
  }>;
  recommendations: string[];
} {
  const details: any[] = [];
  let totalOriginalSize: number = 0;
  let totalCompressedSize: number = 0;
  let bestSavings: number = 0;
  let worstSavings = 100;
  let bestFile: string = '';
  let worstFile: string = '';

  for (const [filename, content] of Object.entries(originalTranslations)) {
    const compressed = compressTranslations(content, options);
    const stats = calculateCompressionRatio(content, compressed);

    const techniques: string[] = [];
    if (options.removeComments) techniques.push('Comments removed');
    if (options.removeMetadata) techniques.push('Metadata removed');
    if (options.minifyStrings) techniques.push('Strings minified');
    if (options.removeEmptyKeys) techniques.push('Empty keys removed');

    details.push({
      file: filename,
      originalSize: stats.originalSize,
      compressedSize: stats.compressedSize,
      savings: stats.savings,
      techniques
    });

    totalOriginalSize += stats.originalSize;
    totalCompressedSize += stats.compressedSize;

    if (stats.savings > bestSavings) {
      bestSavings = stats.savings;
      bestFile = filename;
    }

    if (stats.savings < worstSavings) {
      worstSavings = stats.savings;
      worstFile = filename;
    }
  }

  const averageSavings = ((totalOriginalSize - totalCompressedSize) / totalOriginalSize) * 100;

  const recommendations: string[] = [];
  if (averageSavings < 10) {
    recommendations.push('Consider enabling more aggressive compression options');
  }
  if (bestSavings - worstSavings > 20) {
    recommendations.push('Some files compress much better than others - review file structure');
  }
  if (totalOriginalSize > 1024 * 1024) {
    recommendations.push('Large translation files detected - consider domain splitting');
  }

  return {
    summary: {
      totalFiles: Object.keys(originalTranslations).length,
      totalOriginalSize,
      totalCompressedSize,
      averageSavings,
      bestCompression: { file: bestFile, savings: bestSavings },
      worstCompression: { file: worstFile, savings: worstSavings }
    },
    details,
    recommendations
  };
}