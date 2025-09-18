#!/usr/bin/env node

/**
 * Script CLI pour l'extraction de clés de traduction
 * Usage: npx ts-node src/lib/i18n/tools/cli/extract.ts [options]
 */

import { writeFileSync } from 'fs';
import { TranslationExtractor } from '../extract';
  import { t } from '$lib/utils/temp-i18n';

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

async function runExtraction(...args: any[]): any {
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
    console.log('🔍 Lancement de l\'extraction des clés de traduction...');
    console.log(`📁 Répertoire racine: ${rootPath}`);
    console.log(`📁 Répertoire des traductions: ${localesPath}`);
    console.log(`📄 Extensions: ${extensions.join(', ')}`);
    console.log(`🔍 Inclure clés orphelines: ${includeExisting ? 'Oui' : 'Non'}`);
    
    if (excludeDirs) {
      console.log(`🚫 Répertoires exclus: ${excludeDirs.join(', ')}`);
    }

    const result = await TranslationExtractor.extractKeys({
      rootPath,
      localesPath,
      extensions,
      includeExisting,
      excludeDirs
    });

    // Afficher le résumé
    console.log('\n📊 Résumé de l\'extraction:');
    console.log(`   Fichiers scannés: ${result.metadata.scannedFiles}`);
    console.log(`   Clés extraites: ${result.totalKeys}`);
    console.log(`   Clés manquantes: ${result.missingKeys.length}`);
    console.log(`   Clés orphelines: ${result.orphanedKeys.length}`);
    console.log(`   Langues analysées: ${result.metadata.analyzedLocales.join(', ')}`);
    console.log(`   Durée: ${result.metadata.extractionDuration}ms`);

    // Afficher les statistiques par fonction
    if (Object.keys(result.functionStats).length > 0) {
      console.log('\n📈 Utilisation des fonctions de traduction:');
      Object.entries(result.functionStats)
        .sort(([,a], [,b]) => b - a)
        .forEach(([func, count]) => {
          const percentage = ((count / result.totalKeys) * 100).toFixed(1);
          console.log(`   ${func}: ${count} (${percentage}%)`);
        });
    }

    // Afficher les fichiers avec le plus de clés
    if (Object.keys(result.keysByFile).length > 0) {
      console.log('\n📁 Fichiers avec le plus de clés:');
      Object.entries(result.keysByFile)
        .sort(([,a], [,b]) => b.length - a.length)
        .slice(0, 10)
        .forEach(([file, keys]) => {
          const missingCount = keys.filter(k => 
            result.missingKeys.some(mk => mk.key === k.key)
          ).length;
          const fileName = file.split('/').pop();
          console.log(`   ${fileName}: ${keys.length} clé(s)${missingCount > 0 ? ` (${missingCount} manquantes)` : ''}`);
        });
    }

    // Afficher les clés manquantes si verbose
    if (verbose && result.missingKeys.length > 0) {
      console.log('\n❌ Clés manquantes (exemples):');
      result.missingKeys.slice(0, 15).forEach((key, index) => {
        const fileName = key.file.split('/').pop();
        console.log(`   ${index + 1}. ${key.key} (${fileName}:${key.line})`);
      });
      
      if (result.missingKeys.length > 15) {
        console.log(`   ... et ${result.missingKeys.length - 15} autres`);
      }
    }

    // Afficher les clés orphelines si verbose et includeExisting
    if (verbose && includeExisting && result.orphanedKeys.length > 0) {
      console.log('\n🗑️ Clés orphelines (exemples):');
      result.orphanedKeys.slice(0, 10).forEach((key, index) => {
        console.log(`   ${index + 1}. ${key}`);
      });
      
      if (result.orphanedKeys.length > 10) {
        console.log(`   ... et ${result.orphanedKeys.length - 10} autres`);
      }
    }

    // Calculer et afficher la couverture
    const coverage = TranslationExtractor.generateCoverageReport(result);
    console.log('\n📊 Couverture des traductions:');
    console.log(`   Clés existantes: ${coverage.existingKeys}`);
    console.log(`   Clés manquantes: ${coverage.missingKeys}`);
    console.log(`   Couverture: ${coverage.coverage}%`);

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
      console.log(`\n💾 Rapport exporté: ${outputPath}`);
    }

    // Recommandations
    console.log('\n💡 Recommandations:');
    
    if (result.missingKeys.length > 0) {
      console.log('   ❌ Utilisez le script de génération pour créer les clés manquantes');
      console.log('   📝 Vérifiez que toutes les clés utilisées sont bien définies');
    }
    
    if (includeExisting && result.orphanedKeys.length > 0) {
      console.log('   🗑️ Considérez supprimer les clés orphelines non utilisées');
      console.log('   🔍 Vérifiez que les clés orphelines ne sont pas utilisées dans des templates dynamiques');
    }
    
    if (coverage.coverage < 100) {
      console.log(`   📈 Améliorez la couverture des traductions (actuellement ${coverage.coverage}%)`);
    }
    
    if (coverage.coverage === 100 && result.orphanedKeys.length === 0) {
      console.log('   ✅ Excellente couverture des traductions - Toutes les clés sont utilisées !');
    }

    // Prochaines étapes
    if (result.missingKeys.length > 0) {
      console.log('\n🚀 Prochaines étapes:');
      console.log('   1. Générez les clés manquantes avec le script de génération');
      console.log('   2. Complétez les traductions pour toutes les langues');
      console.log('   3. Validez la cohérence avec le script de validation');
      console.log('   4. Testez l\'application dans les différentes langues');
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
        console.log(`
Usage: npx ts-node src/lib/i18n/tools/cli/extract.ts [options]

Options:
  -r, --root <path>         Répertoire racine à scanner (défaut: frontend/src)
  -l, --locales <path>      Répertoire des fichiers de traduction (défaut: frontend/src/lib/i18n/locales)
  -e, --extensions <list>   Extensions de fichiers séparées par des virgules (défaut: .svelte,.ts,.js)
  -o, --output <file>       Fichier de sortie pour le rapport
  -f, --format <format>     Format du rapport: json, csv, html (défaut: json)
  --include-existing        Inclure la détection des clés orphelines
  --exclude-dirs <list>     Répertoires à exclure séparés par des virgules
  -v, --verbose             Affichage détaillé
  -h, --help                Afficher cette aide

Exemples:
  npx ts-node src/lib/i18n/tools/cli/extract.ts
  npx ts-node src/lib/i18n/tools/cli/extract.ts --include-existing --verbose
  npx ts-node src/lib/i18n/tools/cli/extract.ts --output extraction-report --format html
  npx ts-node src/lib/i18n/tools/cli/extract.ts --extensions .svelte,.ts --exclude-dirs test,spec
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
  runExtraction(options);
}

export { runExtraction };