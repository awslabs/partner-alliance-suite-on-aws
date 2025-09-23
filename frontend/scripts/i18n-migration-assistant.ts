#!/usr/bin/env tsx

/**
 * Assistant de Migration i18n
 * 
 * Script d'automatisation pour migrer l'application vers le système i18n complet.
 * Traite les clés manquantes et les textes en dur par lots.
 */

import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'fs';

interface MigrationConfig {
  batchSize: number;
  domains: string[];
  priorities: Record<string, number>;
  dryRun: boolean;
  verbose: boolean;
}

interface MissingKey {
  key: string;
  file: string;
  line: number;
  context: string;
  domain: string;
  suggested: {
    french: string;
    english: string;
  };
}

interface HardcodedText {
  text: string;
  file: string;
  line: number;
  context: string;
  confidence: number;
  suggestedKey: string;
}

class I18nMigrationAssistant {
  private config: MigrationConfig;
  private processedKeys: Set<string> = new Set();
  private processedTexts: Set<string> = new Set();
  private stats = {
    keysAdded: 0,
    textsReplaced: 0,
    filesModified: 0,
    errors: 0
  };

  constructor(config: Partial<MigrationConfig> = {}) {
    this.config = {
      batchSize: 50,
      domains: [
        'common',
        'navigation',
        'dashboard',
        'businessPlan',
        'swot',
        'cvp',
        'solutionMatrix',
        'customerReferences',
        'packagedOfferings',
        'apnDesignations',
        'narratives',
        'enterprise'
      ],
      priorities: {
        'common': 1,
        'navigation': 2,
        'dashboard': 3,
        'businessPlan': 4,
        'swot': 5,
        'cvp': 6,
        'solutionMatrix': 7,
        'customerReferences': 8,
        'packagedOfferings': 9,
        'apnDesignations': 10,
        'narratives': 11,
        'enterprise': 12
      },
      dryRun: false,
      verbose: false,
      ...config
    };
  }

  /**
   * Lance la migration complète
   */
  async runFullMigration(): Promise<void> {
    console.log('🚀 Démarrage de la migration i18n complète...\n');

    try {
      // Phase 1: Audit initial
      await this.runInitialAudit();

      // Phase 2: Migration des clés manquantes
      await this.migrateMissingKeys();

      // Phase 3: Migration des textes en dur
      await this.migrateHardcodedTexts();

      // Phase 4: Validation finale
      await this.runFinalValidation();

      // Rapport final
      this.printFinalReport();

    } catch (error) {
      console.error('❌ Erreur lors de la migration:', error);
      process.exit(1);
    }
  }

  /**
   * Phase 1: Audit initial
   */
  private async runInitialAudit(): Promise<void> {
    console.log('📊 Phase 1: Audit initial...');

    try {
      // Générer les rapports
      console.log('  Génération du rapport de couverture...');
      execSync('npm run i18n:coverage --verbose > reports/coverage-detailed.txt 2>&1', {
        stdio: this.config.verbose ? 'inherit' : 'pipe'
      });

      console.log('  Détection des clés manquantes...');
      execSync('npm run i18n:find-missing > reports/missing-keys.txt 2>&1', {
        stdio: this.config.verbose ? 'inherit' : 'pipe'
      });

      console.log('  Détection des textes en dur...');
      execSync('npm run i18n:find-hardcoded > reports/hardcoded-texts.txt 2>&1', {
        stdio: this.config.verbose ? 'inherit' : 'pipe'
      });

      console.log('✅ Audit initial terminé\n');

    } catch (error) {
      console.error('❌ Erreur lors de l\'audit initial:', error);
      throw error;
    }
  }

  /**
   * Phase 2: Migration des clés manquantes
   */
  private async migrateMissingKeys(): Promise<void> {
    console.log('🔑 Phase 2: Migration des clés manquantes...');

    try {
      const missingKeys = await this.parseMissingKeys();
      console.log(`  Trouvé ${missingKeys.length} clés manquantes`);

      // Grouper par domaine et priorité
      const keysByDomain = this.groupKeysByDomain(missingKeys);
      const sortedDomains = Object.keys(keysByDomain).sort(
        (a, b) => (this.config.priorities[a] || 999) - (this.config.priorities[b] || 999)
      );

      for (const domain of sortedDomains) {
        console.log(`\n  📁 Traitement du domaine: ${domain}`);
        await this.processDomainKeys(domain, keysByDomain[domain]);
      }

      console.log('✅ Migration des clés manquantes terminée\n');

    } catch (error) {
      console.error('❌ Erreur lors de la migration des clés:', error);
      throw error;
    }
  }

  /**
   * Phase 3: Migration des textes en dur
   */
  private async migrateHardcodedTexts(): Promise<void> {
    console.log('📝 Phase 3: Migration des textes en dur...');

    try {
      const hardcodedTexts = await this.parseHardcodedTexts();
      console.log(`  Trouvé ${hardcodedTexts.length} textes en dur`);

      // Traiter par lots pour éviter la surcharge
      const batches = this.createBatches(hardcodedTexts, this.config.batchSize);

      for (let i = 0; i < batches.length; i++) {
        console.log(`\n  📦 Traitement du lot ${i + 1}/${batches.length}`);
        await this.processBatchTexts(batches[i]);
      }

      console.log('✅ Migration des textes en dur terminée\n');

    } catch (error) {
      console.error('❌ Erreur lors de la migration des textes:', error);
      throw error;
    }
  }

  /**
   * Phase 4: Validation finale
   */
  private async runFinalValidation(): Promise<void> {
    console.log('✅ Phase 4: Validation finale...');

    try {
      console.log('  Vérification des clés manquantes...');
      const missingResult = execSync('npm run i18n:find-missing 2>&1', { encoding: 'utf8' });

      console.log('  Vérification des textes en dur...');
      const hardcodedResult = execSync('npm run i18n:find-hardcoded 2>&1', { encoding: 'utf8' });

      console.log('  Vérification de la couverture...');
      execSync('npm run i18n:coverage 2>&1', { encoding: 'utf8' });

      // Analyser les résultats
      const missingCount = this.extractCount(missingResult, 'clé(s) manquante(s)');
      const hardcodedCount = this.extractCount(hardcodedResult, 'texte(s) en dur');

      console.log(`\n  📊 Résultats de validation:`);
      console.log(`    Clés manquantes: ${missingCount}`);
      console.log(`    Textes en dur: ${hardcodedCount}`);

      if (missingCount === 0 && hardcodedCount === 0) {
        console.log('🎉 Migration complète réussie !');
      } else {
        console.log('⚠️  Migration incomplète - éléments restants détectés');
      }

      console.log('✅ Validation finale terminée\n');

    } catch (error) {
      console.error('❌ Erreur lors de la validation finale:', error);
      throw error;
    }
  }

  /**
   * Parse les clés manquantes depuis le rapport
   */
  private async parseMissingKeys(): Promise<MissingKey[]> {
    const reportPath = 'reports/missing-keys.txt';
    if (!existsSync(reportPath)) {
      throw new Error('Rapport des clés manquantes non trouvé');
    }

    const content = readFileSync(reportPath, 'utf8');
    const keys: MissingKey[] = [];

    // Parser le format du rapport
    const lines = content.split('\n');
    let currentKey: Partial<MissingKey> = {};

    for (const line of lines) {
      if (line.includes('❌')) {
        // Nouvelle clé manquante
        const keyMatch = line.match(/❌\s+(.+)/);
        if (keyMatch) {
          if (currentKey.key) {
            keys.push(currentKey as MissingKey);
          }
          currentKey = {
            key: keyMatch[1].trim(),
            domain: this.extractDomainFromKey(keyMatch[1].trim()),
            suggested: this.generateTranslations(keyMatch[1].trim())
          };
        }
      } else if (line.includes('📍')) {
        // Localisation du fichier
        const fileMatch = line.match(/📍\s+(.+):(\d+)/);
        if (fileMatch && currentKey.key) {
          currentKey.file = fileMatch[1].trim();
          currentKey.line = parseInt(fileMatch[2]);
        }
      } else if (line.includes('💬')) {
        // Contexte d'utilisation
        const contextMatch = line.match(/💬\s+(.+)/);
        if (contextMatch && currentKey.key) {
          currentKey.context = contextMatch[1].trim();
        }
      }
    }

    // Ajouter la dernière clé
    if (currentKey.key) {
      keys.push(currentKey as MissingKey);
    }

    return keys;
  }

  /**
   * Parse les textes en dur depuis le rapport
   */
  private async parseHardcodedTexts(): Promise<HardcodedText[]> {
    const reportPath = 'reports/hardcoded-texts.txt';
    if (!existsSync(reportPath)) {
      throw new Error('Rapport des textes en dur non trouvé');
    }

    const content = readFileSync(reportPath, 'utf8');
    const texts: HardcodedText[] = [];

    // Parser le format du rapport
    const lines = content.split('\n');
    let currentText: Partial<HardcodedText> = {};

    for (const line of lines) {
      if (line.includes('🟢') || line.includes('🟡')) {
        // Nouveau texte en dur
        const textMatch = line.match(/[🟢🟡]\s+"(.+)"/);
        const confidenceMatch = line.includes('🟢') ? 100 : 70;

        if (textMatch) {
          if (currentText.text) {
            texts.push(currentText as HardcodedText);
          }
          currentText = {
            text: textMatch[1],
            confidence: confidenceMatch,
            suggestedKey: this.generateKeyFromText(textMatch[1])
          };
        }
      } else if (line.includes('📍')) {
        // Localisation du fichier
        const fileMatch = line.match(/📍\s+(.+):(\d+)/);
        if (fileMatch && currentText.text) {
          currentText.file = fileMatch[1].trim();
          currentText.line = parseInt(fileMatch[2]);
        }
      } else if (line.includes('💬')) {
        // Contexte d'utilisation
        const contextMatch = line.match(/💬\s+(.+)/);
        if (contextMatch && currentText.text) {
          currentText.context = contextMatch[1].trim();
        }
      }
    }

    // Ajouter le dernier texte
    if (currentText.text) {
      texts.push(currentText as HardcodedText);
    }

    return texts;
  }

  /**
   * Groupe les clés par domaine
   */
  private groupKeysByDomain(keys: MissingKey[]): Record<string, MissingKey[]> {
    const grouped: Record<string, MissingKey[]> = {};

    for (const key of keys) {
      const domain = key.domain || 'unknown';
      if (!grouped[domain]) {
        grouped[domain] = [];
      }
      grouped[domain].push(key);
    }

    return grouped;
  }

  /**
   * Traite les clés d'un domaine
   */
  private async processDomainKeys(_domain: string, keys: MissingKey[]): Promise<void> {
    for (const key of keys) {
      if (this.processedKeys.has(key.key)) {
        continue;
      }

      try {
        if (!this.config.dryRun) {
          // Ajouter la clé avec les traductions suggérées
          const command = `npm run i18n:add "${key.key}" "${key.suggested.french}" "${key.suggested.english}"`;
          execSync(command, { stdio: this.config.verbose ? 'inherit' : 'pipe' });
        }

        this.processedKeys.add(key.key);
        this.stats.keysAdded++;

        if (this.config.verbose) {
          console.log(`    ✅ Ajouté: ${key.key}`);
        }

      } catch (error) {
        console.error(`    ❌ Erreur pour ${key.key}:`, error);
        this.stats.errors++;
      }
    }
  }

  /**
   * Crée des lots de textes
   */
  private createBatches<T>(items: T[], batchSize: number): T[][] {
    const batches: T[][] = [];
    for (let i = 0; i < items.length; i += batchSize) {
      batches.push(items.slice(i, i + batchSize));
    }
    return batches;
  }

  /**
   * Traite un lot de textes en dur
   */
  private async processBatchTexts(texts: HardcodedText[]): Promise<void> {
    for (const text of texts) {
      if (this.processedTexts.has(text.text) || text.confidence < 80) {
        continue;
      }

      try {
        // Créer la clé de traduction
        const translations = this.generateTranslationsFromText(text.text);

        if (!this.config.dryRun) {
          const command = `npm run i18n:add "${text.suggestedKey}" "${translations.french}" "${translations.english}"`;
          execSync(command, { stdio: this.config.verbose ? 'inherit' : 'pipe' });

          // Remplacer dans le fichier source
          await this.replaceTextInFile(text);
        }

        this.processedTexts.add(text.text);
        this.stats.textsReplaced++;

        if (this.config.verbose) {
          console.log(`    ✅ Remplacé: "${text.text}" -> ${text.suggestedKey}`);
        }

      } catch (error) {
        console.error(`    ❌ Erreur pour "${text.text}":`, error);
        this.stats.errors++;
      }
    }
  }

  /**
   * Remplace un texte en dur dans un fichier
   */
  private async replaceTextInFile(text: HardcodedText): Promise<void> {
    if (!text.file || !existsSync(text.file)) {
      return;
    }

    try {
      const content = readFileSync(text.file, 'utf8');
      const lines = content.split('\n');

      if (text.line > 0 && text.line <= lines.length) {
        const line = lines[text.line - 1];

        // Remplacer le texte en dur par l'appel i18n
        const replacement = this.generateReplacementCode(text.text, text.suggestedKey, line);
        lines[text.line - 1] = line.replace(`"${text.text}"`, replacement);

        writeFileSync(text.file, lines.join('\n'), 'utf8');
        this.stats.filesModified++;
      }

    } catch (error) {
      console.error(`Erreur lors du remplacement dans ${text.file}:`, error);
      throw error;
    }
  }

  /**
   * Génère le code de remplacement pour un texte
   */
  private generateReplacementCode(_originalText: string, key: string, context: string): string {
    // Détecter le contexte (Svelte, TypeScript, etc.)
    if (context.includes('<') && context.includes('>')) {
      // Contexte Svelte template
      return `{$_('${key}')}`;
    } else if (context.includes('console.') || context.includes('logger.')) {
      // Contexte logging
      return `$_('${key}')`;
    } else {
      // Contexte JavaScript/TypeScript général
      return `$_('${key}')`;
    }
  }

  /**
   * Extrait le domaine d'une clé
   */
  private extractDomainFromKey(key: string): string {
    const parts = key.split('.');
    if (parts.length >= 2 && parts[0] === 'domains') {
      return parts[1];
    } else if (parts.length >= 1) {
      return parts[0];
    }
    return 'unknown';
  }

  /**
   * Génère des traductions suggérées pour une clé
   */
  private generateTranslations(key: string): { french: string; english: string } {
    const parts = key.split('.');
    const lastPart = parts[parts.length - 1];

    // Dictionnaire de traductions communes
    const commonTranslations: Record<string, { french: string; english: string }> = {
      'loading': { french: 'Chargement...', english: 'Loading...' },
      'saving': { french: 'Enregistrement...', english: 'Saving...' },
      'error': { french: 'Erreur', english: 'Error' },
      'success': { french: 'Succès', english: 'Success' },
      'create': { french: 'Créer', english: 'Create' },
      'edit': { french: 'Modifier', english: 'Edit' },
      'delete': { french: 'Supprimer', english: 'Delete' },
      'save': { french: 'Enregistrer', english: 'Save' },
      'cancel': { french: 'Annuler', english: 'Cancel' },
      'retry': { french: 'Réessayer', english: 'Retry' },
      'title': { french: 'Titre', english: 'Title' },
      'description': { french: 'Description', english: 'Description' },
      'name': { french: 'Nom', english: 'Name' },
      'dashboard': { french: 'Tableau de bord', english: 'Dashboard' }
    };

    return commonTranslations[lastPart] || {
      french: this.capitalizeFirst(lastPart.replace(/([A-Z])/g, ' $1').trim()),
      english: this.capitalizeFirst(lastPart.replace(/([A-Z])/g, ' $1').trim())
    };
  }

  /**
   * Génère une clé depuis un texte
   */
  private generateKeyFromText(text: string): string {
    // Nettoyer et normaliser le texte
    const normalized = text
      .toLowerCase()
      .replace(/[àáâãäå]/g, 'a')
      .replace(/[èéêë]/g, 'e')
      .replace(/[ìíîï]/g, 'i')
      .replace(/[òóôõö]/g, 'o')
      .replace(/[ùúûü]/g, 'u')
      .replace(/[ç]/g, 'c')
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    // Convertir en camelCase
    const camelCase = normalized
      .split(' ')
      .map((word, index) => index === 0 ? word : this.capitalizeFirst(word))
      .join('');

    // Déterminer le domaine approprié
    const domain = this.determineDomainFromText(text);

    return `${domain}.${camelCase}`;
  }

  /**
   * Génère des traductions depuis un texte
   */
  private generateTranslationsFromText(text: string): { french: string; english: string } {
    // Si le texte semble être en français, le garder tel quel
    const isFrench = this.detectLanguage(text) === 'fr';

    if (isFrench) {
      return {
        french: text,
        english: this.translateToEnglish(text)
      };
    } else {
      return {
        french: this.translateToFrench(text),
        english: text
      };
    }
  }

  /**
   * Détermine le domaine approprié pour un texte
   */
  private determineDomainFromText(text: string): string {
    const lowerText = text.toLowerCase();

    if (lowerText.includes('dashboard') || lowerText.includes('tableau')) return 'domains.dashboard';
    if (lowerText.includes('business') || lowerText.includes('plan')) return 'domains.businessPlan';
    if (lowerText.includes('swot')) return 'domains.swot';
    if (lowerText.includes('matrix') || lowerText.includes('matrice')) return 'domains.solutionMatrix';
    if (lowerText.includes('customer') || lowerText.includes('client')) return 'domains.customerReferences';
    if (lowerText.includes('offering') || lowerText.includes('offre')) return 'domains.packagedOfferings';
    if (lowerText.includes('navigation') || lowerText.includes('menu')) return 'navigation';
    if (lowerText.includes('error') || lowerText.includes('erreur') ||
      lowerText.includes('loading') || lowerText.includes('chargement')) return 'common';

    return 'common';
  }

  /**
   * Détecte la langue d'un texte
   */
  private detectLanguage(text: string): 'fr' | 'en' {
    const frenchWords = ['le', 'la', 'les', 'de', 'du', 'des', 'et', 'ou', 'pour', 'avec', 'dans', 'sur', 'par', 'erreur', 'chargement'];
    const englishWords = ['the', 'and', 'or', 'for', 'with', 'in', 'on', 'by', 'error', 'loading'];

    const lowerText = text.toLowerCase();
    const frenchScore = frenchWords.filter(word => lowerText.includes(word)).length;
    const englishScore = englishWords.filter(word => lowerText.includes(word)).length;

    return frenchScore > englishScore ? 'fr' : 'en';
  }

  /**
   * Traduction basique vers l'anglais
   */
  private translateToEnglish(frenchText: string): string {
    const translations: Record<string, string> = {
      'Chargement...': 'Loading...',
      'Enregistrement...': 'Saving...',
      'Erreur': 'Error',
      'Succès': 'Success',
      'Créer': 'Create',
      'Modifier': 'Edit',
      'Supprimer': 'Delete',
      'Enregistrer': 'Save',
      'Annuler': 'Cancel',
      'Réessayer': 'Retry',
      'Tableau de bord': 'Dashboard',
      'Plan d\'affaires': 'Business Plan',
      'Références clients': 'Customer References',
      'Matrice de solutions': 'Solution Matrix'
    };

    return translations[frenchText] || frenchText;
  }

  /**
   * Traduction basique vers le français
   */
  private translateToFrench(englishText: string): string {
    const translations: Record<string, string> = {
      'Loading...': 'Chargement...',
      'Saving...': 'Enregistrement...',
      'Error': 'Erreur',
      'Success': 'Succès',
      'Create': 'Créer',
      'Edit': 'Modifier',
      'Delete': 'Supprimer',
      'Save': 'Enregistrer',
      'Cancel': 'Annuler',
      'Retry': 'Réessayer',
      'Dashboard': 'Tableau de bord',
      'Business Plan': 'Plan d\'affaires',
      'Customer References': 'Références clients',
      'Solution Matrix': 'Matrice de solutions'
    };

    return translations[englishText] || englishText;
  }

  /**
   * Met en majuscule la première lettre
   */
  private capitalizeFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  /**
   * Extrait un nombre depuis un texte
   */
  private extractCount(text: string, pattern: string): number {
    const regex = new RegExp(`(\\d+)\\s+${pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
    const match = text.match(regex);
    return match ? parseInt(match[1]) : 0;
  }

  /**
   * Affiche le rapport final
   */
  private printFinalReport(): void {
    console.log('\n📊 RAPPORT FINAL DE MIGRATION');
    console.log('================================');
    console.log(`✅ Clés ajoutées: ${this.stats.keysAdded}`);
    console.log(`✅ Textes remplacés: ${this.stats.textsReplaced}`);
    console.log(`✅ Fichiers modifiés: ${this.stats.filesModified}`);
    console.log(`❌ Erreurs: ${this.stats.errors}`);
    console.log('================================\n');

    if (this.stats.errors === 0) {
      console.log('🎉 Migration terminée avec succès !');
    } else {
      console.log('⚠️  Migration terminée avec des erreurs. Vérifiez les logs ci-dessus.');
    }
  }
}

// Exécution du script
async function main() {
  const args = process.argv.slice(2);
  const config: Partial<MigrationConfig> = {};

  // Parser les arguments
  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--dry-run':
        config.dryRun = true;
        break;
      case '--verbose':
        config.verbose = true;
        break;
      case '--batch-size':
        config.batchSize = parseInt(args[++i]) || 50;
        break;
    }
  }

  const assistant = new I18nMigrationAssistant(config);
  await assistant.runFullMigration();
}

// Exécution directe du script si appelé directement
if (process.argv[1] && process.argv[1].includes('i18n-migration-assistant')) {
  main().catch(console.error);
}

export { I18nMigrationAssistant };