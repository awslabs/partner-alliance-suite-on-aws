#!/usr/bin/env node

/**
 * Script CLI pour la validation des traductions
 * Usage: npx ts-node src/lib/i18n/tools/cli/validate.ts [options]
 */

import { writeFileSync } from 'fs';
import { TranslationValidator } from '../validate';
  import { t } from '$lib/utils/temp-i18n';

interface ValidateCliOptions {
  localesPath?: string;
  output?: string;
  format?: 'json' | 'html';
  verbose?: boolean;
  locale?: string;
}

async function runValidation(...args: any[]): any {
  const {
    localesPath = 'frontend/src/lib/i18n/locales',
    output,
    format = 'json',
    verbose = false,
    locale
  } = options;

  try {
    console.log('✅ Lancement de la validation des traductions...');
    console.log(`📁 Répertoire: ${localesPath}`);
    if (locale) {
      console.log(`🌐 Langue spécifique: ${locale}`);
    }

    let report;
    
    if (locale) {
      // Validation d'une langue spécifique
      console.log(`🔍 Validation de la langue ${locale}...`);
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
    console.log('\n📊 Résumé de la validation:');
    console.log(`   Langues validées: ${report.metadata.validatedLocales.join(', ')}`);
    console.log(`   Clés totales: ${report.summary.totalKeys}`);
    console.log(`   Erreurs: ${report.errors.length}`);
    console.log(`   Avertissements: ${report.warnings.length}`);
    console.log(`   Informations: ${report.info.length}`);
    console.log(`   Durée: ${report.metadata.validationDuration}ms`);

    // Afficher la complétude par langue
    console.log('\n🌐 Complétude par langue:');
    Object.entries(report.summary.completeness).forEach(([lang, percentage]) => {
      const translated = report.summary.translatedKeys[lang] || 0;
      const total = report.summary.totalKeys;
      console.log(`   ${lang}: ${percentage}% (${translated}/${total})`);
    });

    // Afficher les erreurs par type
    if (Object.keys(report.summary.errorsByType).length > 0) {
      console.log('\n🏷️ Erreurs par type:');
      Object.entries(report.summary.errorsByType)
        .sort(([,a], [,b]) => b - a)
        .forEach(([type, count]) => {
          console.log(`   ${type}: ${count}`);
        });
    }

    // Afficher les détails si verbose
    if (verbose) {
      if (report.errors.length > 0) {
        console.log('\n❌ Erreurs détaillées:');
        report.errors.slice(0, 10).forEach((error, index) => {
          console.log(`   ${index + 1}. [${error.type}] ${error.key} (${error.locale || 'global'}): ${error.message}`);
        });
        
        if (report.errors.length > 10) {
          console.log(`   ... et ${report.errors.length - 10} autres erreurs`);
        }
      }

      if (report.warnings.length > 0) {
        console.log('\n⚠️ Avertissements détaillés:');
        report.warnings.slice(0, 5).forEach((warning, index) => {
          console.log(`   ${index + 1}. [${warning.type}] ${warning.key} (${warning.locale || 'global'}): ${warning.message}`);
        });
        
        if (report.warnings.length > 5) {
          console.log(`   ... et ${report.warnings.length - 5} autres avertissements`);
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
      console.log(`\n💾 Rapport exporté: ${outputPath}`);
    }

    // Recommandations
    console.log('\n💡 Recommandations:');
    
    if (report.errors.length > 0) {
      console.log('   ❌ Corrigez les erreurs critiques en priorité');
      
      // Recommandations spécifiques par type d'erreur
      const errorTypes = Object.keys(report.summary.errorsByType);
      if (errorTypes.includes('missing_key')) {
        console.log('   📝 Utilisez le script de génération pour créer les clés manquantes');
      }
      if (errorTypes.includes('interpolation_mismatch')) {
        console.log('   🔧 Vérifiez les paramètres d\'interpolation entre les langues');
      }
      if (errorTypes.includes('missing_translation')) {
        console.log('   🌐 Complétez les traductions manquantes');
      }
    }
    
    if (report.warnings.length > 0) {
      console.log('   ⚠️ Examinez les avertissements pour améliorer la qualité');
    }
    
    if (report.errors.length === 0 && report.warnings.length === 0) {
      console.log('   ✅ Toutes les validations sont passées - Excellent travail !');
    }

    // Code de sortie basé sur les erreurs
    if (report.errors.length > 0) {
      console.log(`\n❌ Validation échouée avec ${report.errors.length} erreur(s)`);
      process.exit(1);
    } else {
      console.log('\n✅ Validation réussie');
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
        console.log(`
Usage: npx ts-node src/lib/i18n/tools/cli/validate.ts [options]

Options:
  -l, --locales <path>   Répertoire des fichiers de traduction (défaut: frontend/src/lib/i18n/locales)
  -o, --output <file>    Fichier de sortie pour le rapport
  -f, --format <format>  Format du rapport: json, html (défaut: json)
  --locale <locale>      Valider une langue spécifique seulement
  -v, --verbose          Affichage détaillé des erreurs
  -h, --help             Afficher cette aide

Exemples:
  npx ts-node src/lib/i18n/tools/cli/validate.ts
  npx ts-node src/lib/i18n/tools/cli/validate.ts --output validation-report --format html
  npx ts-node src/lib/i18n/tools/cli/validate.ts --locale en --verbose
        `);
        process.exit(0);
        break;
      default:
        console.error(`Option inconnue: ${arg}`);
        console.log('Utilisez --help pour voir les options disponibles');
        process.exit(1);
    }
  }

  return options;
}

// Exécution du script
const options = parseArgs();
runValidation(options);

export { runValidation };