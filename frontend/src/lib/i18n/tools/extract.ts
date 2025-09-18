/**
 * Outil d'extraction de nouvelles clés de traduction
 * Extrait les clés utilisées dans le code et identifie celles qui sont manquantes
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';
import type { TranslationFile, TranslationContext } from '../types';
import { SUPPORTED_LOCALES } from '../config';
  import { t } from '$lib/utils/temp-i18n';

/**
 * Interface pour une clé extraite du code
 */
export interface ExtractedKey {
  /** Clé de traduction */
  key: string;
  /** Fichier où la clé est utilisée */
  file: string;
  /** Numéro de ligne */
  line: number;
  /** Numéro de colonne */
  column: number;
  /** Contexte d'utilisation (appel de fonction) */
  context: 'template' | 'script' | 'attribute';
  /** Ligne complète pour le contexte */
  fullLine: string;
  /** Paramètres d'interpolation détectés */
  interpolationParams?: string[];
  /** Fonction de traduction utilisée ($_(), t(), etc.) */
  translationFunction: string;
}

/**
 * Interface pour les options d'extraction
 */
export interface ExtractionOptions {
  /** Chemin racine pour l'extraction */
  rootPath?: string;
  /** Extensions de fichiers à scanner */
  extensions?: string[];
  /** Chemin vers les fichiers de traduction */
  localesPath?: string;
  /** Inclure les clés existantes dans le résultat */
  includeExisting?: boolean;
  /** Exclure certains répertoires */
  excludeDirs?: string[];
}

/**
 * Interface pour le résultat d'extraction
 */
export interface ExtractionResult {
  /** Nombre total de clés extraites */
  totalKeys: number;
  /** Clés extraites du code */
  extractedKeys: ExtractedKey[];
  /** Clés manquantes (utilisées mais non définies) */
  missingKeys: ExtractedKey[];
  /** Clés orphelines (définies mais non utilisées) */
  orphanedKeys: string[];
  /** Clés par fichier */
  keysByFile: Record<string, ExtractedKey[]>;
  /** Statistiques par fonction de traduction */
  functionStats: Record<string, number>;
  /** Métadonnées de l'extraction */
  metadata: {
    /** Date d'extraction */
    extractedAt: string;
    /** Durée de l'extraction en millisecondes */
    extractionDuration: number;
    /** Fichiers scannés */
    scannedFiles: number;
    /** Langues analysées */
    analyzedLocales: string[];
  };
}

/**
 * Classe principale pour l'extraction de clés de traduction
 */
export class TranslationExtractor {
  private static readonly TRANSLATION_FUNCTION_PATTERNS = [
    // svelte-i18n patterns
    { pattern: /\$_\s*\(\s*['"`]([^'"`]+)['"`]/g, func: '$_' },
    { pattern: /\$t\s*\(\s*['"`]([^'"`]+)['"`]/g, func: '$t' },
    
    // Script patterns
    { pattern: /_\s*\(\s*['"`]([^'"`]+)['"`]/g, func: '_' },
    { pattern: /t\s*\(\s*['"`]([^'"`]+)['"`]/g, func: 't' },
    { pattern: /translate\s*\(\s*['"`]([^'"`]+)['"`]/g, func: 'translate' },
    
    // Template patterns avec interpolation
    { pattern: /\$_\s*\(\s*['"`]([^'"`]+)['"`]\s*,\s*\{([^}]+)\}/g, func: '$_' },
    { pattern: /\$t\s*\(\s*['"`]([^'"`]+)['"`]\s*,\s*\{([^}]+)\}/g, func: '$t' },
  ];

  private static readonly DEFAULT_EXCLUDE_DIRS = [
    'node_modules',
    '.git',
    '.svelte-kit',
    'build',
    'dist',
    '.generated',
    'coverage'
  ];

  /**
   * Extrait toutes les clés de traduction utilisées dans le projet
   */
  static async extractKeys(options: ExtractionOptions = {}): Promise<ExtractionResult> {
    const startTime = Date.now();
    const {
      rootPath = 'frontend/src',
      extensions = ['.svelte', '.ts', '.js'],
      localesPath = 'frontend/src/lib/i18n/locales',
      includeExisting = false,
      excludeDirs = this.DEFAULT_EXCLUDE_DIRS
    } = options;

    console.log('🔍 Début de l\'extraction des clés de traduction...');

    const result: ExtractionResult = {
      totalKeys: 0,
      extractedKeys: [],
      missingKeys: [],
      orphanedKeys: [],
      keysByFile: {},
      functionStats: {},
      metadata: {
        extractedAt: new Date().toISOString(),
        extractionDuration: 0,
        scannedFiles: 0,
        analyzedLocales: []
      }
    };

    try {
      // 1. Scanner tous les fichiers pour extraire les clés
      const files = this.getAllFiles(rootPath, extensions, excludeDirs);
      result.metadata.scannedFiles = files.length;
      
      console.log(`📁 ${files.length} fichiers à scanner`);

      for (const file of files) {
        try {
          const extractedKeys = await this.extractKeysFromFile(file);
          
          if (extractedKeys.length > 0) {
            result.extractedKeys.push(...extractedKeys);
            result.keysByFile[file] = extractedKeys;
            
            // Compter les statistiques par fonction
            for (const key of extractedKeys) {
              result.functionStats[key.translationFunction] = 
                (result.functionStats[key.translationFunction] || 0) + 1;
            }
            
            console.log(`📄 ${file}: ${extractedKeys.length} clé(s) extraite(s)`);
          }
        } catch (error) {
          console.warn(`⚠️ Erreur lors de l'extraction de ${file}:`, error);
        }
      }

      result.totalKeys = result.extractedKeys.length;

      // 2. Charger les fichiers de traduction existants
      const translationFiles: Record<string, TranslationFile> = {};
      const supportedLocales = SUPPORTED_LOCALES.filter(l => l.enabled).map(l => l.code);
      
      for (const locale of supportedLocales) {
        try {
          const filePath = join(localesPath, `${locale}.json`);
          const content = readFileSync(filePath, 'utf-8');
          translationFiles[locale] = JSON.parse(content);
          result.metadata.analyzedLocales.push(locale);
          console.log(`📁 Fichier ${locale}.json chargé`);
        } catch (error) {
          console.warn(`⚠️ Impossible de charger ${locale}.json:`, error);
        }
      }

      // 3. Identifier les clés manquantes
      if (Object.keys(translationFiles).length > 0) {
        const referenceLocale = Object.keys(translationFiles)[0];
        const existingKeys = this.getAllKeysFromTranslationFile(translationFiles[referenceLocale]);
        
        for (const extractedKey of result.extractedKeys) {
          if (!existingKeys.has(extractedKey.key)) {
            result.missingKeys.push(extractedKey);
          }
        }

        console.log(`❌ ${result.missingKeys.length} clé(s) manquante(s) détectée(s)`);

        // 4. Identifier les clés orphelines (si demandé)
        if (includeExisting) {
          const usedKeys = new Set(result.extractedKeys.map(k => k.key));
          
          for (const existingKey of existingKeys) {
            if (!usedKeys.has(existingKey)) {
              result.orphanedKeys.push(existingKey);
            }
          }

          console.log(`🗑️ ${result.orphanedKeys.length} clé(s) orpheline(s) détectée(s)`);
        }
      }

      result.metadata.extractionDuration = Date.now() - startTime;
      
      console.log(`✅ Extraction terminée: ${result.totalKeys} clés extraites, ${result.missingKeys.length} manquantes`);
      
      return result;

    } catch (error) {
      console.error('❌ Erreur lors de l\'extraction:', error);
      throw error;
    }
  }

  /**
   * Extrait les clés de traduction d'un fichier spécifique
   */
  static async extractKeysFromFile(filePath: string): Promise<ExtractedKey[]> {
    try {
      const content = readFileSync(filePath, 'utf-8');
      const lines = content.split('\n');
      const extractedKeys: ExtractedKey[] = [];

      for (let lineIndex: number = 0; lineIndex < lines.length; lineIndex++) {
        const line = lines[lineIndex];
        const lineNumber = lineIndex + 1;

        // Extraire selon le type de fichier
        if (filePath.endsWith('.svelte')) {
          extractedKeys.push(...this.extractFromSvelteFile(line, lineNumber, filePath));
        } else if (filePath.endsWith('.ts') || filePath.endsWith('.js')) {
          extractedKeys.push(...this.extractFromScriptFile(line, lineNumber, filePath));
        }
      }

      return extractedKeys;
    } catch (error) {
      console.error(`Erreur lors de l'extraction de ${filePath}:`, error);
      return [];
    }
  }

  /**
   * Extrait les clés d'un fichier Svelte
   */
  private static extractFromSvelteFile(line: string, lineNumber: number, filePath: string): ExtractedKey[] {
    const keys: ExtractedKey[] = [];

    // Déterminer le contexte (template, script, ou attribut)
    let context: ExtractedKey['context'] = 'template';
    
    if (line.includes('<script') || line.includes('</script>')) {
      context = 'script';
    } else if (line.includes('=') && (line.includes('"') || line.includes("'"))) {
      context = 'attribute';
    }

    // Extraire les clés avec tous les patterns
    for (const { pattern, func } of this.TRANSLATION_FUNCTION_PATTERNS) {
      let match;
      // Réinitialiser le regex
      pattern.lastIndex = 0;
      
      while ((match = pattern.exec(line)) !== null) {
        const key = match[1];
        const interpolationParams = match[2] ? this.parseInterpolationParams(match[2]) : undefined;
        
        keys.push({
          key,
          file: filePath,
          line: lineNumber,
          column: match.index,
          context,
          fullLine: line.trim(),
          interpolationParams,
          translationFunction: func
        });
      }
    }

    return keys;
  }

  /**
   * Extrait les clés d'un fichier TypeScript/JavaScript
   */
  private static extractFromScriptFile(line: string, lineNumber: number, filePath: string): ExtractedKey[] {
    const keys: ExtractedKey[] = [];

    // Ignorer les commentaires
    if (line.trim().startsWith('//') || line.trim().startsWith('/*') || line.trim().startsWith('*')) {
      return keys;
    }

    // Extraire les clés avec tous les patterns
    for (const { pattern, func } of this.TRANSLATION_FUNCTION_PATTERNS) {
      let match;
      // Réinitialiser le regex
      pattern.lastIndex = 0;
      
      while ((match = pattern.exec(line)) !== null) {
        const key = match[1];
        const interpolationParams = match[2] ? this.parseInterpolationParams(match[2]) : undefined;
        
        keys.push({
          key,
          file: filePath,
          line: lineNumber,
          column: match.index,
          context: 'script',
          fullLine: line.trim(),
          interpolationParams,
          translationFunction: func
        });
      }
    }

    return keys;
  }

  /**
   * Parse les paramètres d'interpolation
   */
  private static parseInterpolationParams(paramsString: string): string[] {
    const params: string[] = [];
    
    // Extraire les noms de paramètres (format: key: value)
    const paramPattern = /(\w+)\s*:/g;
    let match;
    
    while ((match = paramPattern.exec(paramsString)) !== null) {
      params.push(match[1]);
    }

    return params;
  }

  /**
   * Obtient toutes les clés d'un fichier de traduction
   */
  private static getAllKeysFromTranslationFile(translationFile: TranslationFile, prefix: string = ''): Set<string> {
    const keys = new Set<string>();

    for (const [key, value] of Object.entries(translationFile)) {
      if (key === 'meta') continue; // Ignorer les métadonnées
      
      const fullKey = prefix ? `${prefix}.${key}` : key;
      
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        // Récursion pour les objets imbriqués
        const nestedKeys = this.getAllKeysFromTranslationFile(value as any, fullKey);
        nestedKeys.forEach(k => keys.add(k));
      } else {
        // Clé finale
        keys.add(fullKey);
      }
    }

    return keys;
  }

  /**
   * Obtient tous les fichiers d'un répertoire avec les extensions spécifiées
   */
  private static getAllFiles(dirPath: string, extensions: string[], excludeDirs: string[]): string[] {
    const files: string[] = [];

    try {
      const items = readdirSync(dirPath);

      for (const item of items) {
        const fullPath = join(dirPath, item);
        const stat = statSync(fullPath);

        if (stat.isDirectory()) {
          // Ignorer les répertoires exclus
          if (!excludeDirs.includes(item)) {
            files.push(...this.getAllFiles(fullPath, extensions, excludeDirs));
          }
        } else if (stat.isFile()) {
          const ext = extname(fullPath);
          if (extensions.includes(ext)) {
            files.push(fullPath);
          }
        }
      }
    } catch (error) {
      console.warn(`Impossible de lire le répertoire ${dirPath}:`, error);
    }

    return files;
  }

  /**
   * Exporte le résultat d'extraction en JSON
   */
  static exportResultAsJSON(result: ExtractionResult): string {
    return JSON.stringify(result, null, 2);
  }

  /**
   * Exporte le résultat d'extraction en CSV
   */
  static exportResultAsCSV(result: ExtractionResult): string {
    const headers = ['Key', 'File', 'Line', 'Column', 'Context', 'Function', 'InterpolationParams', 'Status'];
    const rows = [headers.join(',')];

    // Ajouter les clés extraites
    for (const key of result.extractedKeys) {
      const status = result.missingKeys.some(mk => mk.key === key.key) ? 'MISSING' : 'EXISTS';
      const params = key?.interpolationParams key.interpolationParams.join(';') : '';
      
      const row = [
        `"${key.key}"`,
        `"${key.file}"`,
        key.line.toString(),
        key.column.toString(),
        key.context,
        key.translationFunction,
        `"${params}"`,
        status
      ];
      rows.push(row.join(','));
    }

    return rows.join('\n');
  }

  /**
   * Exporte le résultat d'extraction en HTML
   */
  static exportResultAsHTML(result: ExtractionResult): string {
    const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rapport d'Extraction de Clés i18n</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background: #f5f5f5; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
        .stats { display: flex; gap: 20px; margin-bottom: 20px; flex-wrap: wrap; }
        .stat { background: #e3f2fd; padding: 15px; border-radius: 5px; text-align: center; min-width: 150px; }
        .stat h3 { margin: 0; color: #1976d2; }
        .stat p { margin: 5px 0 0 0; font-size: 24px; font-weight: bold; }
        .section { margin-bottom: 30px; }
        .section h2 { color: #333; border-bottom: 2px solid #ddd; padding-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f5f5f5; }
        .key-missing { background-color: #ffebee; }
        .key-existing { background-color: #e8f5e8; }
        .function-tag { background: #2196f3; color: white; padding: 2px 6px; border-radius: 3px; font-size: 12px; }
        .context-tag { background: #ff9800; color: white; padding: 2px 6px; border-radius: 3px; font-size: 12px; }
        .status-missing { background: #f44336; color: white; padding: 2px 6px; border-radius: 3px; font-size: 12px; }
        .status-exists { background: #4caf50; color: white; padding: 2px 6px; border-radius: 3px; font-size: 12px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>🔍 Rapport d'Extraction de Clés i18n</h1>
        <p>Généré le ${new Date(result.metadata.extractedAt).toLocaleString('fr-FR')}</p>
        <p>Durée d'extraction: ${result.metadata.extractionDuration}ms</p>
        <p>Fichiers scannés: ${result.metadata.scannedFiles}</p>
        <p>Langues analysées: ${result.metadata.analyzedLocales.join(', ')}</p>
    </div>

    <div class="stats">
        <div class="stat">
            <h3>Clés extraites</h3>
            <p>${result.totalKeys}</p>
        </div>
        <div class="stat">
            <h3>Clés manquantes</h3>
            <p style="color: #f44336;">${result.missingKeys.length}</p>
        </div>
        <div class="stat">
            <h3>Clés orphelines</h3>
            <p style="color: #ff9800;">${result.orphanedKeys.length}</p>
        </div>
        <div class="stat">
            <h3>Fichiers avec clés</h3>
            <p>${Object.keys(result.keysByFile).length}</p>
        </div>
    </div>

    <div class="section">
        <h2>📊 Statistiques par fonction de traduction</h2>
        <table>
            <thead>
                <tr>
                    <th>Fonction</th>
                    <th>Nombre d'utilisations</th>
                    <th>Pourcentage</th>
                </tr>
            </thead>
            <tbody>
                ${Object.entries(result.functionStats)
                  .sort(([,a], [,b]) => b - a)
                  .map(([func, count]) => `
                    <tr>
                        <td><span class="function-tag">${func}</span></td>
                        <td>${count}</td>
                        <td>${((count / result.totalKeys) * 100).toFixed(1)}%</td>
                    </tr>
                  `).join('')}
            </tbody>
        </table>
    </div>

    ${result.missingKeys.length > 0 ? `
    <div class="section">
        <h2>❌ Clés manquantes (${result.missingKeys.length})</h2>
        <table>
            <thead>
                <tr>
                    <th>Clé</th>
                    <th>Fichier</th>
                    <th>Ligne</th>
                    <th>Contexte</th>
                    <th>Fonction</th>
                </tr>
            </thead>
            <tbody>
                ${result.missingKeys.slice(0, 50).map(key => `
                    <tr class="key-missing">
                        <td>${key.key}</td>
                        <td title="${key.file}">${key.file.split('/').pop()}</td>
                        <td>${key.line}</td>
                        <td><span class="context-tag">${key.context}</span></td>
                        <td><span class="function-tag">${key.translationFunction}</span></td>
                    </tr>
                  `).join('')}
            </tbody>
        </table>
        ${result.missingKeys.length > 50 ? 
          `<p><em>Affichage limité aux 50 premières clés manquantes. Total: ${result.missingKeys.length}</em></p>` : 
          ''}
    </div>
    ` : ''}

    ${result.orphanedKeys.length > 0 ? `
    <div class="section">
        <h2>🗑️ Clés orphelines (${result.orphanedKeys.length})</h2>
        <p>Ces clés sont définies dans les fichiers de traduction mais ne sont pas utilisées dans le code.</p>
        <ul>
            ${result.orphanedKeys.slice(0, 30).map(key => `<li>${key}</li>`).join('')}
            ${result.orphanedKeys.length > 30 ? 
              `<li><em>... et ${result.orphanedKeys.length - 30} autres</em></li>` : 
              ''}
        </ul>
    </div>
    ` : ''}

    <div class="section">
        <h2>📁 Répartition par fichier</h2>
        <table>
            <thead>
                <tr>
                    <th>Fichier</th>
                    <th>Nombre de clés</th>
                    <th>Clés manquantes</th>
                </tr>
            </thead>
            <tbody>
                ${Object.entries(result.keysByFile)
                  .sort(([,a], [,b]) => b.length - a.length)
                  .slice(0, 20)
                  .map(([file, keys]) => {
                    const missingCount = keys.filter(k => 
                      result.missingKeys.some(mk => mk.key === k.key)
                    ).length;
                    return `
                      <tr>
                          <td title="${file}">${file.split('/').pop()}</td>
                          <td>${keys.length}</td>
                          <td>${missingCount > 0 ? `<span class="status-missing">${missingCount}</span>` : '0'}</td>
                      </tr>
                    `;
                  }).join('')}
            </tbody>
        </table>
        ${Object.keys(result.keysByFile).length > 20 ? 
          `<p><em>Affichage limité aux 20 premiers fichiers. Total: ${Object.keys(result.keysByFile).length}</em></p>` : 
          ''}
    </div>
</body>
</html>`;

    return html;
  }

  /**
   * Génère un rapport de couverture des traductions
   */
  static generateCoverageReport(result: ExtractionResult): {
    totalKeys: number;
    existingKeys: number;
    missingKeys: number;
    coverage: number;
    keysByStatus: Record<string, number>;
  } {
    const totalKeys = result.totalKeys;
    const missingKeys = result.missingKeys.length;
    const existingKeys = totalKeys - missingKeys;
    const coverage = totalKeys > 0 ? Math.round((existingKeys / totalKeys) * 100) : 100;

    return {
      totalKeys,
      existingKeys,
      missingKeys,
      coverage,
      keysByStatus: {
        existing: existingKeys,
        missing: missingKeys,
        orphaned: result.orphanedKeys.length
      }
    };
  }
}