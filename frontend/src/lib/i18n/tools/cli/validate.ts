#!/usr/bin/env node

/**
 * Script CLI pour la validation des traductions
 * Usage: npx ts-node src/lib/i18n/tools/cli/validate.ts [options]
 */

import { writeFileSync } from 'fs';
import { TranslationValidator } from '../validate';

interface ValidateCliOptions {
  localesPath?: string;
  output?: string;
  format?: 'json' | 'html';
  verbose?: boolean;
  locale?: string;
}

async function runValidation(options: ValidateCliOptions): Promise<void> {
  const {
    localesPath = 'src/lib/i18n/locales',
    output,
    format = 'json',
    verbose = false,
    locale
  } = options;

  try {
    if (locale) {
    }

    let report;

    if (locale) {
      // Validation d'une langue spécifique
      // Pour l'instant, on utilise validateAll et on filtre
      // TODO: Implémenter validateLocale standalone
      report = await TranslationValidator.validateAll(localesPath);

      // Filtrer les résultats pour la langue spécifiée
      report.errors = report.errors.filter(e => !e.locale || e.locale === locale);
      report.warnings = report.warnings.filter(w => !w.locale || w.locale === locale);
      report.info = report.info.filter(i => !i.locale || i.locale === locale);
    } else {
      // Validation complète
      report = await TranslationValidator.validateAll(localesPath);
    }

    // Afficher le résumé

    // Afficher la complétude par langue
    Object.entries(report.summary.completeness).forEach(([lang, percentage]) => {
      const translated = report.summary.translatedKeys[lang] || 0;
      const total = report.summary.totalKeys;
    });

    // Afficher les erreurs par type
    if (Object.keys(report.summary.errorsByType).length > 0) {
      Object.entries(report.summary.errorsByType)
        .sort(([, a], [, b]) => b - a)
        .forEach(([type, count]) => {
        });
    }

    // Afficher les détails si verbose
    if (verbose) {
      if (report.errors.length > 0) {
        report.errors.slice(0, 10).forEach((error, index) => {
        });

        if (report.errors.length > 10) {
        }
      }

      if (report.warnings.length > 0) {
        report.warnings.slice(0, 5).forEach((warning, index) => {
        });

        if (report.warnings.length > 5) {
        }
      }
    }

    // Exporter le rapport si demandé
    if (output) {
      let content: string;
      let extension: string;

      switch (format) {
        case 'html':
          content = TranslationValidator.exportReportAsHTML(report);
          extension = 'html';
          break;
        default:
          content = TranslationValidator.exportReportAsJSON(report);
          extension = 'json';
      }

      const outputPath = output.endsWith(`.${extension}`) ? output : `${output}.${extension}`;
      writeFileSync(outputPath, content, 'utf-8');
    }

    // Recommandations

    if (report.errors.length > 0) {

      // Recommandations spécifiques par type d'erreur
      const errorTypes = Object.keys(report.summary.errorsByType);
      if (errorTypes.includes('missing_key')) {
      }
      if (errorTypes.includes('interpolation_mismatch')) {
      }
      if (errorTypes.includes('missing_translation')) {
      }
    }

    if (report.warnings.length > 0) {
    }

    if (report.errors.length === 0 && report.warnings.length === 0) {
    }

    // Code de sortie basé sur les erreurs
    if (report.errors.length > 0) {
      process.exit(1);
    } else {
    }

  } catch (error) {
    console.error('❌ Erreur lors de la validation:', error);
    process.exit(1);
  }
}

// Parsing des arguments de ligne de commande
function parseArgs(): ValidateCliOptions {
  const args = process.argv.slice(2);
  const options: ValidateCliOptions = {};

  for (let i: number = 0; i < args.length; i++) {
    const arg = args[i];

    switch (arg) {
      case '--locales':
      case '-l':
        options.localesPath = args[++i];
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
      case '--locale':
        options.locale = args[++i];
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
const options = parseArgs();
runValidation(options);

export { runValidation };