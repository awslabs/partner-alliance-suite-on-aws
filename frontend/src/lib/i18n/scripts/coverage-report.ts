#!/usr/bin/env tsx

import { Command } from 'commander';
import { TranslationFileManager } from './utils/file-manager.js';
import { TranslationKeyParser } from './utils/key-parser.js';
import type { CoverageReport, TranslationFile } from '../types/translation-types.js';

/**
 * Script de rapport de couverture des traductions
 * Génère un tableau avec domaines en lignes et langues en colonnes
 * Affiche les pourcentages de completion et liste les clés manquantes
 */

interface CoverageOptions {
  lang?: string;
  domain?: string;
  verbose?: boolean;
  format?: 'table' | 'json' | 'csv';
}

class CoverageReportGenerator {
  private fileManager: TranslationFileManager;
  private keyParser: TranslationKeyParser;

  constructor() {
    this.fileManager = new TranslationFileManager();
    this.keyParser = new TranslationKeyParser();
  }

  /**
   * Génère le rapport de couverture complet
   */
  async generateCoverageReport(options: CoverageOptions = {}): Promise<CoverageReport> {
    console.log('🔍 Analyse de la couverture des traductions...\n');

    // Récupérer tous les domaines et langues
    const allDomains = await this.fileManager.getAllDomains();
    const allLanguages = await this.fileManager.getAllLanguages();

    // Filtrer selon les options
    const domains = options.domain ? [options.domain] : allDomains;
    const languages = options.lang ? [options.lang] : allLanguages;

    // Valider les filtres
    if (options.domain && !allDomains.includes(options.domain)) {
      throw new Error(`Domaine "${options.domain}" non trouvé. Domaines disponibles: ${allDomains.join(', ')}`);
    }

    if (options.lang && !allLanguages.includes(options.lang)) {
      throw new Error(`Langue "${options.lang}" non trouvée. Langues disponibles: ${allLanguages.join(', ')}`);
    }

    // Analyser chaque domaine/langue
    const coverageData: CoverageReport['domains'] = {};

    for (const domain of domains) {
      coverageData[domain] = {};

      // Récupérer toutes les clés possibles en analysant toutes les langues pour ce domaine
      const allKeysForDomain = await this.getAllKeysForDomain(domain, allLanguages);

      for (const language of languages) {
        const translations = await this.fileManager.loadDomainTranslations(domain, language);
        const existingKeys = this.keyParser.getAllKeysFromObject(translations);
        
        // Exclure les métadonnées des clés
        const filteredExistingKeys = existingKeys.filter(key => !key.startsWith('_metadata'));
        const filteredAllKeys = allKeysForDomain.filter(key => !key.startsWith('_metadata'));

        const missingKeys = filteredAllKeys.filter(key => !filteredExistingKeys.includes(key));
        const completionPercentage = filteredAllKeys.length > 0 
          ? Math.round((filteredExistingKeys.length / filteredAllKeys.length) * 100)
          : 100;

        coverageData[domain][language] = {
          totalKeys: filteredExistingKeys.length,
          missingKeys,
          completionPercentage
        };
      }
    }

    // Calculer le résumé global
    const summary = this.calculateSummary(coverageData, domains, languages);

    return {
      domains: coverageData,
      summary
    };
  }

  /**
   * Affiche le rapport de couverture dans la console
   */
  displayCoverageReport(report: CoverageReport, options: CoverageOptions = {}): void {
    const { domains, summary } = report;
    const domainNames = Object.keys(domains);
    const languages = Object.keys(domains[domainNames[0]] || {});

    if (options.format === 'json') {
      console.log(JSON.stringify(report, null, 2));
      return;
    }

    if (options.format === 'csv') {
      this.displayCsvFormat(report);
      return;
    }

    // Format tableau par défaut
    console.log('📊 RAPPORT DE COUVERTURE DES TRADUCTIONS\n');

    // En-tête du tableau
    const headerRow = ['Domaine', ...languages.map(lang => `${lang.toUpperCase()} (%)`)];
    const colWidths = this.calculateColumnWidths(headerRow, domains);

    // Afficher l'en-tête
    console.log('┌' + colWidths.map(w => '─'.repeat(w + 2)).join('┬') + '┐');
    console.log('│ ' + headerRow.map((header, i) => header.padEnd(colWidths[i])).join(' │ ') + ' │');
    console.log('├' + colWidths.map(w => '─'.repeat(w + 2)).join('┼') + '┤');

    // Afficher les données
    for (const domain of domainNames) {
      const row = [domain];
      
      for (const language of languages) {
        const data = domains[domain][language];
        if (data) {
          const percentage = data.completionPercentage;
          const icon = percentage === 100 ? '✅' : percentage >= 80 ? '⚠️' : '❌';
          row.push(`${icon} ${percentage}%`);
        } else {
          row.push('❌ N/A');
        }
      }

      console.log('│ ' + row.map((cell, i) => cell.padEnd(colWidths[i])).join(' │ ') + ' │');
    }

    console.log('└' + colWidths.map(w => '─'.repeat(w + 2)).join('┴') + '┘');

    // Résumé global
    console.log('\n📈 RÉSUMÉ GLOBAL');
    console.log(`   Domaines analysés: ${summary.totalDomains}`);
    console.log(`   Langues analysées: ${summary.totalLanguages}`);
    console.log(`   Completion globale: ${summary.overallCompletion}%`);

    // Afficher les clés manquantes si demandé
    if (options.verbose) {
      console.log('\n🔍 DÉTAIL DES CLÉS MANQUANTES\n');
      
      for (const domain of domainNames) {
        for (const language of languages) {
          const data = domains[domain][language];
          if (data && data.missingKeys.length > 0) {
            console.log(`📁 ${domain} (${language.toUpperCase()}) - ${data.missingKeys.length} clés manquantes:`);
            data.missingKeys.forEach(key => {
              console.log(`   • domains.${domain}.${key}`);
            });
            console.log('');
          }
        }
      }
    } else if (this.hasMissingKeys(domains)) {
      console.log('\n💡 Utilisez --verbose pour voir le détail des clés manquantes');
    }

    // Légende
    console.log('\n📋 LÉGENDE');
    console.log('   ✅ 100% - Complet');
    console.log('   ⚠️  80%+ - Presque complet');
    console.log('   ❌ <80% - Incomplet');
  }

  /**
   * Récupère toutes les clés possibles pour un domaine en analysant toutes les langues
   */
  private async getAllKeysForDomain(domain: string, languages: string[]): Promise<string[]> {
    const allKeys = new Set<string>();

    for (const language of languages) {
      try {
        const translations = await this.fileManager.loadDomainTranslations(domain, language);
        const keys = this.keyParser.getAllKeysFromObject(translations);
        keys.forEach(key => allKeys.add(key));
      } catch (error) {
        // Ignorer les erreurs de fichiers manquants
        continue;
      }
    }

    return Array.from(allKeys).sort();
  }

  /**
   * Calcule le résumé global du rapport
   */
  private calculateSummary(
    domains: CoverageReport['domains'], 
    domainNames: string[], 
    languages: string[]
  ): CoverageReport['summary'] {
    let totalCompletion = 0;
    let totalEntries = 0;

    for (const domain of domainNames) {
      for (const language of languages) {
        const data = domains[domain][language];
        if (data) {
          totalCompletion += data.completionPercentage;
          totalEntries++;
        }
      }
    }

    const overallCompletion = totalEntries > 0 
      ? Math.round(totalCompletion / totalEntries)
      : 100;

    return {
      totalDomains: domainNames.length,
      totalLanguages: languages.length,
      overallCompletion
    };
  }

  /**
   * Calcule les largeurs de colonnes pour l'affichage du tableau
   */
  private calculateColumnWidths(headers: string[], domains: CoverageReport['domains']): number[] {
    const widths = headers.map(header => header.length);

    // Ajuster selon le contenu des données
    Object.keys(domains).forEach(domain => {
      widths[0] = Math.max(widths[0], domain.length);
    });

    // Largeur minimale pour les pourcentages
    for (let i = 1; i < widths.length; i++) {
      widths[i] = Math.max(widths[i], 8); // "❌ 100%" = 8 caractères
    }

    return widths;
  }

  /**
   * Affiche le rapport au format CSV
   */
  private displayCsvFormat(report: CoverageReport): void {
    const { domains } = report;
    const domainNames = Object.keys(domains);
    const languages = Object.keys(domains[domainNames[0]] || {});

    // En-tête CSV
    console.log(['Domain', ...languages.map(lang => `${lang}_percentage`), ...languages.map(lang => `${lang}_missing_count`)].join(','));

    // Données CSV
    for (const domain of domainNames) {
      const row = [domain];
      
      // Pourcentages
      for (const language of languages) {
        const data = domains[domain][language];
        row.push(data ? data.completionPercentage.toString() : '0');
      }
      
      // Nombre de clés manquantes
      for (const language of languages) {
        const data = domains[domain][language];
        row.push(data ? data.missingKeys.length.toString() : '0');
      }

      console.log(row.join(','));
    }
  }

  /**
   * Vérifie s'il y a des clés manquantes dans le rapport
   */
  private hasMissingKeys(domains: CoverageReport['domains']): boolean {
    return Object.values(domains).some(domainData =>
      Object.values(domainData).some(langData => langData.missingKeys.length > 0)
    );
  }
}

// Configuration CLI
const program = new Command();

program
  .name('i18n-coverage')
  .description('Génère un rapport de couverture des traductions')
  .option('--lang <language>', 'Filtrer par langue (ex: fr, en)')
  .option('--domain <domain>', 'Filtrer par domaine (ex: customerReferences)')
  .option('--verbose', 'Afficher le détail des clés manquantes')
  .option('--format <format>', 'Format de sortie (table, json, csv)', 'table')
  .action(async (options: CoverageOptions) => {
    try {
      const generator = new CoverageReportGenerator();
      const report = await generator.generateCoverageReport(options);
      generator.displayCoverageReport(report, options);

      // Code de sortie selon la completion
      if (report.summary.overallCompletion < 80) {
        console.log('\n⚠️  Attention: Couverture globale inférieure à 80%');
        process.exit(1);
      } else if (report.summary.overallCompletion < 100) {
        console.log('\n✅ Couverture acceptable (80%+)');
        process.exit(0);
      } else {
        console.log('\n🎉 Couverture complète (100%)');
        process.exit(0);
      }

    } catch (error: any) {
      console.error('❌ Erreur lors de la génération du rapport:', error.message);
      
      if (error.message.includes('non trouvé')) {
        console.error('\n💡 Utilisez la commande sans filtres pour voir tous les domaines/langues disponibles');
      }
      
      process.exit(1);
    }
  });

// Ajouter des exemples d'utilisation
program.addHelpText('after', `

Exemples d'utilisation:
  npm run i18n:coverage                              # Rapport complet
  npx tsx src/lib/i18n/scripts/coverage-report.ts --lang fr                # Seulement le français
  npx tsx src/lib/i18n/scripts/coverage-report.ts --domain customer-references  # Seulement les références clients
  npx tsx src/lib/i18n/scripts/coverage-report.ts --verbose                # Avec détail des clés manquantes
  npx tsx src/lib/i18n/scripts/coverage-report.ts --format json            # Format JSON
  npx tsx src/lib/i18n/scripts/coverage-report.ts --format csv             # Format CSV

Codes de sortie:
  0 - Couverture >= 80%
  1 - Couverture < 80% ou erreur
`);

program.parse(process.argv);

// Export the class for use in other scripts
export { CoverageReportGenerator };