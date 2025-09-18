#!/usr/bin/env node

/**
 * Script CLI pour l'audit des textes codés en dur
 * Usage: npx ts-node src/lib/i18n/tools/cli/audit.ts [options]
 */

import { writeFileSync } from 'fs';
import { join } from 'path';
import { TranslationAuditor } from '../audit';
  import { t } from '$lib/utils/temp-i18n';

interface AuditCliOptions {
  rootPath?: string;
  output?: string;
  format?: 'json' | 'csv' | 'html';
  verbose?: boolean;
}

async function runAudit(...args: any[]): any {
  const {
    rootPath = 'frontend/src',
    output,
    format = 'json',
    verbose = false
  } = options;

  try {
    console.log('🔍 Lancement de l\'audit des textes codés en dur...');
    console.log(`📁 Répertoire: ${rootPath}`);
    console.log(`📄 Format: ${format}`);

    const report = await TranslationAuditor.auditProject(rootPath);

    // Afficher le résumé
    console.log('\n📊 Résumé de l\'audit:');
    console.log(`   Fichiers scannés: ${report.totalFiles}`);
    console.log(`   Textes détectés: ${report.totalTexts}`);
    console.log(`   Clés estimées: ${report.estimatedKeys}`);
    console.log(`   Durée: ${report.scanDuration}ms`);

    // Afficher la répartition par domaine
    console.log('\n🏷️ Répartition par domaine:');
    Object.entries(report.textsByDomain)
      .sort(([,a], [,b]) => b.length - a.length)
      .forEach(([domain, texts]) => {
        console.log(`   ${domain}: ${texts.length} texte(s)`);
      });

    // Afficher la répartition par contexte
    console.log('\n📝 Répartition par contexte:');
    Object.entries(report.textsByType)
      .sort(([,a], [,b]) => b.length - a.length)
      .forEach(([type, texts]) => {
        console.log(`   ${type}: ${texts.length} texte(s)`);
      });

    // Afficher quelques exemples si verbose
    if (verbose && report.totalTexts > 0) {
      console.log('\n📋 Exemples de textes détectés:');
      const allTexts = Object.values(report.textsByDomain).flat();
      allTexts.slice(0, 10).forEach((text, index) => {
        console.log(`   ${index + 1}. "${text.text}" (${text.file}:${text.line})`);
        if (text.suggestedKey) {
          console.log(`      Clé suggérée: ${text.suggestedKey}`);
        }
      });
      
      if (allTexts.length > 10) {
        console.log(`   ... et ${allTexts.length - 10} autres`);
      }
    }

    // Exporter le rapport si demandé
    if (output) {
      let content: string;
      let extension: string;

      switch (format) {
        case 'csv':
          content = TranslationAuditor.exportReportAsCSV(report);
          extension = 'csv';
          break;
        case 'html':
          content = TranslationAuditor.exportReportAsHTML(report);
          extension = 'html';
          break;
        default:
          content = TranslationAuditor.exportReportAsJSON(report);
          extension = 'json';
      }

      const outputPath = output.endsWith(`.${extension}`) ? output : `${output}.${extension}`;
      writeFileSync(outputPath, content, 'utf-8');
      console.log(`\n💾 Rapport exporté: ${outputPath}`);
    }

    // Recommandations
    if (report.totalTexts > 0) {
      console.log('\n💡 Recommandations:');
      console.log('   1. Utilisez le script de génération de clés pour créer les traductions');
      console.log('   2. Remplacez les textes codés en dur par des appels $_()');
      console.log('   3. Validez les traductions avec le script de validation');
    } else {
      console.log('\n✅ Aucun texte codé en dur détecté - Excellent travail !');
    }

  } catch (error) {
    console.error('❌ Erreur lors de l\'audit:', error);
    process.exit(1);
  }
}

// Parsing des arguments de ligne de commande
function parseArgs(): AuditCliOptions {
  const args = process.argv.slice(2);
  const options: AuditCliOptions = {};

  for (let i: number = 0; i < args.length; i++) {
    const arg = args[i];
    
    switch (arg) {
      case '--root':
      case '-r':
        options.rootPath = args[++i];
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
      case '--verbose':
      case '-v':
        options.verbose = true;
        break;
      case '--help':
      case '-h':
        console.log(`
Usage: npx ts-node src/lib/i18n/tools/cli/audit.ts [options]

Options:
  -r, --root <path>      Répertoire racine à scanner (défaut: frontend/src)
  -o, --output <file>    Fichier de sortie pour le rapport
  -f, --format <format>  Format du rapport: json, csv, html (défaut: json)
  -v, --verbose          Affichage détaillé
  -h, --help             Afficher cette aide

Exemples:
  npx ts-node src/lib/i18n/tools/cli/audit.ts
  npx ts-node src/lib/i18n/tools/cli/audit.ts --root frontend/src --output audit-report --format html
  npx ts-node src/lib/i18n/tools/cli/audit.ts --verbose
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
runAudit(options);

export { runAudit };