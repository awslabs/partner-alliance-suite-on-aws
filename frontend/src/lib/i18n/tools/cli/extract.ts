#!/usr/bin/env node

/**
 * Script CLI pour l'extraction de clés de traduction
 * Usage: npx ts-node src/lib/i18n/tools/cli/extract.ts [options]
 */

import { writeFileSync } from 'fs';
import { TranslationExtractor } from '../extract';

interface ExtractCliOptions {
  rootPath?: string;
  localesPath?: string;
  extensions?: string[];
  output?: string;
  format?: 'json' | 'csv' | 'html';
  includeExisting?: boolean;
  excludeDirs?: string[];
  verbose?: boolean;
}

async function runExtraction(options: ExtractCliOptions): Promise<void> {
  const {
    rootPath = 'frontend/src',
    localesPath = 'frontend/src/lib/i18n/locales',
    extensions = ['.svelte', '.ts', '.js'],
    output,
    format = 'json',
    includeExisting = false,
    excludeDirs,
    verbose = false
  } = options;

  try {

    if (excludeDirs) {
    }

    const result = await TranslationExtractor.extractKeys({
      rootPath,
      localesPath,
      extensions,
      includeExisting,
      excludeDirs
    });

    // Afficher le résumé

    // Afficher les statistiques par fonction
    if (Object.keys(result.functionStats).length > 0) {
      Object.entries(result.functionStats)
        .sort(([, a], [, b]) => b - a)
        .forEach(([func, count]) => {
          const percentage = ((count / result.totalKeys) * 100).toFixed(1);
        });
    }

    // Afficher les fichiers avec le plus de clés
    if (Object.keys(result.keysByFile).length > 0) {
      Object.entries(result.keysByFile)
        .sort(([, a], [, b]) => b.length - a.length)
        .slice(0, 10)
        .forEach(([file, keys]) => {
          const missingCount = keys.filter(k =>
            result.missingKeys.some(mk => mk.key === k.key)
          ).length;
          const fileName = file.split('/').pop();
        });
    }

    // Afficher les clés manquantes si verbose
    if (verbose && result.missingKeys.length > 0) {
      result.missingKeys.slice(0, 15).forEach((key, index) => {
        const fileName = key.file.split('/').pop();
      });

      if (result.missingKeys.length > 15) {
      }
    }

    // Afficher les clés orphelines si verbose et includeExisting
    if (verbose && includeExisting && result.orphanedKeys.length > 0) {
      result.orphanedKeys.slice(0, 10).forEach((key, index) => {
      });

      if (result.orphanedKeys.length > 10) {
      }
    }

    // Calculer et afficher la couverture
    const coverage = TranslationExtractor.generateCoverageReport(result);

    // Exporter le rapport si demandé
    if (output) {
      let content: string;
      let extension: string;

      switch (format) {
        case 'csv':
          content = TranslationExtractor.exportResultAsCSV(result);
          extension = 'csv';
          break;
        case 'html':
          content = TranslationExtractor.exportResultAsHTML(result);
          extension = 'html';
          break;
        default:
          content = TranslationExtractor.exportResultAsJSON(result);
          extension = 'json';
      }

      const outputPath = output.endsWith(`.${extension}`) ? output : `${output}.${extension}`;
      writeFileSync(outputPath, content, 'utf-8');
    }

    // Recommandations

    if (result.missingKeys.length > 0) {
    }

    if (includeExisting && result.orphanedKeys.length > 0) {
    }

    if (coverage.coverage < 100) {
    }

    if (coverage.coverage === 100 && result.orphanedKeys.length === 0) {
    }

    // Prochaines étapes
    if (result.missingKeys.length > 0) {
    }

  } catch (error) {
    console.error('❌ Erreur lors de l\'extraction:', error);
    process.exit(1);
  }
}

// Parsing des arguments de ligne de commande
function parseArgs(): ExtractCliOptions {
  const args = process.argv.slice(2);
  const options: ExtractCliOptions = {};

  for (let i: number = 0; i < args.length; i++) {
    const arg = args[i];

    switch (arg) {
      case '--root':
      case '-r':
        options.rootPath = args[++i];
        break;
      case '--locales':
      case '-l':
        options.localesPath = args[++i];
        break;
      case '--extensions':
      case '-e':
        const extensions = args[++i];
        options.extensions = extensions.split(',').map(e => e.trim());
        break;
      case '--output':
      case '-o':
        options.output = args[++i];
        break;
      case '--format':
      case '-f':
        const format = args[++i];
        if (['json', 'csv', 'html'].includes(format)) {
          options.format = format as 'json' | 'csv' | 'html';
        } else {
          console.error(`Format invalide: ${format}. Formats supportés: json, csv, html`);
          process.exit(1);
        }
        break;
      case '--include-existing':
        options.includeExisting = true;
        break;
      case '--exclude-dirs':
        const excludeDirs = args[++i];
        options.excludeDirs = excludeDirs.split(',').map(d => d.trim());
        break;
      case '--verbose':
      case '-v':
        options.verbose = true;
        break;
      case '--help':
      case '-h':
        process.exit(0);
        break;
      default:
        console.error(`Option inconnue: ${arg}`);
        process.exit(1);
    }
  }

  return options;
}

// Exécution du script
if (require.main === module) {
  const options = parseArgs();
  runExtraction(options);
}

export { runExtraction };