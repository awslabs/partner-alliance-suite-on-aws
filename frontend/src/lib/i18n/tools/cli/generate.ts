#!/usr/bin/env node

/**
 * Script CLI pour la génération de clés manquantes
 * Usage: npx ts-node src/lib/i18n/tools/cli/generate.ts [options]
 */

import { writeFileSync } from 'fs';
import { TranslationManager } from '../translation-manager';
  import { t } from '$lib/utils/temp-i18n';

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

async function runGeneration(...args: any[]): any {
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
    console.log('🔧 Lancement de la génération de clés manquantes...');
    console.log(`📁 Répertoire d'audit: ${auditPath}`);
    console.log(`📁 Répertoire des traductions: ${localesPath}`);
    console.log(`💾 Sauvegarde automatique: ${autoSave ? 'Oui' : 'Non'}`);
    console.log(`🔄 Mode dry-run: ${dryRun ? 'Oui' : 'Non'}`);
    
    if (targetLocales) {
      console.log(`🌐 Langues cibles: ${targetLocales.join(', ')}`);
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
    console.log('\n📊 Résumé de la génération:');
    console.log(`   Nouvelles clés: ${result.newKeysCount}`);
    console.log(`   Clés mises à jour: ${result.updatedKeys.length}`);
    console.log(`   Fichiers modifiés: ${result.modifiedFiles.length}`);
    console.log(`   Erreurs: ${result.errors.length}`);
    console.log(`   Avertissements: ${result.warnings.length}`);
    console.log(`   Durée: ${result.duration}ms`);

    // Afficher la répartition par domaine
    if (Object.keys(result.newKeysByDomain).length > 0) {
      console.log('\n🏷️ Nouvelles clés par domaine:');
      Object.entries(result.newKeysByDomain)
        .sort(([,a], [,b]) => b.length - a.length)
        .forEach(([domain, keys]) => {
          console.log(`   ${domain}: ${keys.length} clé(s)`);
          
          if (verbose && keys.length > 0) {
            keys.slice(0, 5).forEach(key => {
              console.log(`     - ${key}`);
            });
            if (keys.length > 5) {
              console.log(`     ... et ${keys.length - 5} autres`);
            }
          }
        });
    }

    // Afficher les clés mises à jour
    if (result.updatedKeys.length > 0 && verbose) {
      console.log('\n🔄 Clés mises à jour:');
      result.updatedKeys.slice(0, 10).forEach((key, index) => {
        console.log(`   ${index + 1}. ${key}`);
      });
      
      if (result.updatedKeys.length > 10) {
        console.log(`   ... et ${result.updatedKeys.length - 10} autres`);
      }
    }

    // Afficher les fichiers modifiés
    if (result.modifiedFiles.length > 0) {
      console.log('\n📁 Fichiers modifiés:');
      result.modifiedFiles.forEach(file => {
        console.log(`   ✅ ${file}`);
      });
    }

    // Afficher les erreurs
    if (result.errors.length > 0) {
      console.log('\n❌ Erreurs:');
      result.errors.forEach((error, index) => {
        console.log(`   ${index + 1}. ${error}`);
      });
    }

    // Afficher les avertissements
    if (result.warnings.length > 0) {
      console.log('\n⚠️ Avertissements:');
      result.warnings.forEach((warning, index) => {
        console.log(`   ${index + 1}. ${warning}`);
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
      console.log(`\n💾 Rapport exporté: ${outputPath}`);
    }

    // Recommandations
    console.log('\n💡 Recommandations:');
    
    if (dryRun && result.newKeysCount > 0) {
      console.log('   🔄 Relancez sans --dry-run pour appliquer les modifications');
    }
    
    if (!autoSave && result.newKeysCount > 0 && !dryRun) {
      console.log('   💾 Utilisez --auto-save pour sauvegarder automatiquement les fichiers');
    }
    
    if (result.newKeysCount > 0) {
      console.log('   📝 Vérifiez les nouvelles traductions générées');
      console.log('   🌐 Complétez les traductions pour les langues non-référence');
      console.log('   ✅ Lancez la validation pour vérifier la cohérence');
    }
    
    if (result.newKeysCount === 0 && result.updatedKeys.length === 0) {
      console.log('   ✅ Aucune nouvelle clé nécessaire - Toutes les traductions sont à jour !');
    }

    // Prochaines étapes
    if (result.newKeysCount > 0 || result.updatedKeys.length > 0) {
      console.log('\n🚀 Prochaines étapes:');
      console.log('   1. Vérifiez les traductions générées');
      console.log('   2. Complétez les traductions manquantes');
      console.log('   3. Remplacez les textes codés en dur par les appels $_()');
      console.log('   4. Testez l\'application dans les différentes langues');
      console.log('   5. Validez avec le script de validation');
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
        console.log(`
Usage: npx ts-node src/lib/i18n/tools/cli/generate.ts [options]

Options:
  -l, --locales <path>      Répertoire des fichiers de traduction (défaut: frontend/src/lib/i18n/locales)
  -a, --audit <path>        Répertoire racine pour l'audit (défaut: frontend/src)
  -o, --output <file>       Fichier de sortie pour le rapport
  -f, --format <format>     Format du rapport: json, html (défaut: json)
  --auto-save               Sauvegarder automatiquement les fichiers modifiés
  --no-backup               Ne pas créer de sauvegarde avant modification
  --dry-run                 Mode simulation (ne pas modifier les fichiers)
  --locales-target <list>   Langues cibles séparées par des virgules (ex: fr,en)
  -v, --verbose             Affichage détaillé
  -h, --help                Afficher cette aide

Exemples:
  npx ts-node src/lib/i18n/tools/cli/generate.ts --dry-run
  npx ts-node src/lib/i18n/tools/cli/generate.ts --auto-save --verbose
  npx ts-node src/lib/i18n/tools/cli/generate.ts --locales-target fr,en --output generation-report --format html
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
if (require.main === module) {
  const options = parseArgs();
  runGeneration(options);
}

export { runGeneration };