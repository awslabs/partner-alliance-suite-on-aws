#!/usr/bin/env node

/**
 * Script CLI pour la génération de clés manquantes
 * Usage: npx ts-node src/lib/i18n/tools/cli/generate.ts [options]
 */

import { writeFileSync } from 'fs';
import { TranslationManager } from '../translation-manager';

interface GenerateCliOptions {
  localesPath?: string;
  auditPath?: string;
  output?: string;
  format?: 'json' | 'html';
  autoSave?: boolean;
  createBackup?: boolean;
  dryRun?: boolean;
  targetLocales?: string[];
  verbose?: boolean;
}

async function runGeneration(options: GenerateCliOptions): Promise<void> {
  const {
    localesPath = 'frontend/src/lib/i18n/locales',
    auditPath = 'frontend/src',
    output,
    format = 'json',
    autoSave = false,
    createBackup = true,
    dryRun = false,
    targetLocales,
    verbose = false
  } = options;

  try {

    if (targetLocales) {
    }

    const result = await TranslationManager.generateMissingKeys({
      localesPath,
      auditPath,
      autoSave,
      createBackup,
      dryRun,
      targetLocales
    });

    // Afficher le résumé

    // Afficher la répartition par domaine
    if (Object.keys(result.newKeysByDomain).length > 0) {
      Object.entries(result.newKeysByDomain)
        .sort(([, a], [, b]) => b.length - a.length)
        .forEach(([domain, keys]) => {

          if (verbose && keys.length > 0) {
            keys.slice(0, 5).forEach(key => {
            });
            if (keys.length > 5) {
            }
          }
        });
    }

    // Afficher les clés mises à jour
    if (result.updatedKeys.length > 0 && verbose) {
      result.updatedKeys.slice(0, 10).forEach((key, index) => {
      });

      if (result.updatedKeys.length > 10) {
      }
    }

    // Afficher les fichiers modifiés
    if (result.modifiedFiles.length > 0) {
      result.modifiedFiles.forEach(file => {
      });
    }

    // Afficher les erreurs
    if (result.errors.length > 0) {
      result.errors.forEach((error, index) => {
      });
    }

    // Afficher les avertissements
    if (result.warnings.length > 0) {
      result.warnings.forEach((warning, index) => {
      });
    }

    // Exporter le rapport si demandé
    if (output) {
      let content: string;
      let extension: string;

      switch (format) {
        case 'html':
          content = TranslationManager.exportResultAsHTML(result);
          extension = 'html';
          break;
        default:
          content = TranslationManager.exportResultAsJSON(result);
          extension = 'json';
      }

      const outputPath = output.endsWith(`.${extension}`) ? output : `${output}.${extension}`;
      writeFileSync(outputPath, content, 'utf-8');
    }

    // Recommandations

    if (dryRun && result.newKeysCount > 0) {
    }

    if (!autoSave && result.newKeysCount > 0 && !dryRun) {
    }

    if (result.newKeysCount > 0) {
    }

    if (result.newKeysCount === 0 && result.updatedKeys.length === 0) {
    }

    // Prochaines étapes
    if (result.newKeysCount > 0 || result.updatedKeys.length > 0) {
    }

  } catch (error) {
    console.error('❌ Erreur lors de la génération:', error);
    process.exit(1);
  }
}

// Parsing des arguments de ligne de commande
function parseArgs(): GenerateCliOptions {
  const args = process.argv.slice(2);
  const options: GenerateCliOptions = {};

  for (let i: number = 0; i < args.length; i++) {
    const arg = args[i];

    switch (arg) {
      case '--locales':
      case '-l':
        options.localesPath = args[++i];
        break;
      case '--audit':
      case '-a':
        options.auditPath = args[++i];
        break;
      case '--output':
      case '-o':
        options.output = args[++i];
        break;
      case '--format':
      case '-f':
        const format = args[++i];
        if (['json', 'html'].includes(format)) {
          options.format = format as 'json' | 'html';
        } else {
          console.error(`Format invalide: ${format}. Formats supportés: json, html`);
          process.exit(1);
        }
        break;
      case '--auto-save':
        options.autoSave = true;
        break;
      case '--no-backup':
        options.createBackup = false;
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--locales-target':
        const locales = args[++i];
        options.targetLocales = locales.split(',').map(l => l.trim());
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
  runGeneration(options);
}

export { runGeneration };