#!/usr/bin/env node

/**
 * Script CLI pour l'audit des textes codés en dur
 * Usage: npx ts-node src/lib/i18n/tools/cli/audit.ts [options]
 */

import { writeFileSync } from 'fs';
import { join } from 'path';
import { TranslationAuditor } from '../audit';

interface AuditCliOptions {
  rootPath?: string;
  output?: string;
  format?: 'json' | 'csv' | 'html';
  verbose?: boolean;
}

async function runAudit(options: AuditCliOptions = {}): Promise<void> {
  const {
    rootPath = 'frontend/src',
    output,
    format = 'json',
    verbose = false
  } = options;

  try {

    const report = await TranslationAuditor.auditProject(rootPath);

    // Afficher le résumé

    // Afficher la répartition par domaine
    Object.entries(report.textsByDomain)
      .sort(([,a], [,b]) => b.length - a.length)
      .forEach(([domain, texts]) => {
      });

    // Afficher la répartition par contexte
    Object.entries(report.textsByType)
      .sort(([,a], [,b]) => b.length - a.length)
      .forEach(([type, texts]) => {
      });

    // Afficher quelques exemples si verbose
    if (verbose && report.totalTexts > 0) {
      const allTexts = Object.values(report.textsByDomain).flat();
      allTexts.slice(0, 10).forEach((text, index) => {
        if (text.suggestedKey) {
        }
      });
      
      if (allTexts.length > 10) {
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
    }

    // Recommandations
    if (report.totalTexts > 0) {
    } else {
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
runAudit(options);

export { runAudit };