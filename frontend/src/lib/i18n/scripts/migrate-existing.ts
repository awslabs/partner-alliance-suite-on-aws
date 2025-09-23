#!/usr/bin/env tsx

/**
 * Script de migration des données existantes vers l'architecture modulaire
 * 
 * Ce script analyse les fichiers monolithiques fr.json et en.json existants,
 * extrait les domaines automatiquement et crée les fichiers modulaires correspondants.
 * 
 * Usage:
 *   npm run i18n:migrate
 *   npm run i18n:migrate -- --dry-run
 *   npm run i18n:migrate -- --backup-only
 */

import { Command } from 'commander';
import path from 'path';
import fs from 'fs/promises';

interface MigrationStats {
  totalKeys: number;
  migratedKeys: number;
  domainsCreated: string[];
  errors: string[];
  warnings: string[];
}

interface DomainMapping {
  [domain: string]: {
    [key: string]: any;
  };
}

class MigrationService {
  private stats: MigrationStats;

  constructor() {
    this.stats = {
      totalKeys: 0,
      migratedKeys: 0,
      domainsCreated: [],
      errors: [],
      warnings: []
    };
  }

  /**
   * Exécute la migration complète
   */
  async migrate(options: { dryRun?: boolean; backupOnly?: boolean } = {}): Promise<MigrationStats> {
    console.log('🚀 Début de la migration des données existantes...\n');

    try {
      // 1. Créer une sauvegarde
      const backupId = await this.createBackup();
      console.log(`✅ Sauvegarde créée: ${backupId}\n`);

      if (options.backupOnly) {
        console.log('📦 Mode backup-only activé, arrêt après sauvegarde');
        return this.stats;
      }

      // 2. Analyser les fichiers existants
      const monolithicData = await this.analyzeMonolithicFiles();
      console.log(`📊 Analyse terminée: ${this.stats.totalKeys} clés trouvées\n`);

      // 3. Extraire les domaines
      const domainMappings = await this.extractDomains(monolithicData);
      console.log(`🏗️  Domaines extraits: ${Object.keys(domainMappings.fr).length} domaines\n`);

      // 4. Créer les fichiers modulaires
      if (!options.dryRun) {
        await this.createModularFiles(domainMappings);
        console.log(`✅ Fichiers modulaires créés pour ${this.stats.domainsCreated.length} domaines\n`);

        // 5. Valider la migration
        await this.validateMigration(monolithicData, domainMappings);
        console.log('✅ Validation de la migration terminée\n');

        // 6. Archiver les anciens fichiers
        await this.archiveMonolithicFiles();
        console.log('📦 Anciens fichiers archivés\n');
      } else {
        console.log('🔍 Mode dry-run: aucun fichier n\'a été modifié\n');
        this.displayDryRunResults(domainMappings);
      }

      // 7. Afficher le résumé
      this.displaySummary();

      return this.stats;

    } catch (error: any) {
      console.error('❌ Erreur lors de la migration:', error.message);
      this.stats.errors.push(`Migration failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Crée une sauvegarde des fichiers existants
   */
  private async createBackup(): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupId = `migration-${timestamp}`;
    
    const cwd = process.cwd();
    const isTestEnv = cwd.includes('test-migration');
    
    let basePath: string;
    let backupBasePath: string;
    if (isTestEnv) {
      basePath = path.join(cwd, 'frontend/src/lib/i18n/locales');
      backupBasePath = path.join(cwd, 'frontend/src/lib/i18n/backups');
    } else {
      basePath = path.join(cwd, 'src/lib/i18n/locales');
      backupBasePath = path.join(cwd, 'src/lib/i18n/backups');
    }
    
    // Créer le répertoire de sauvegarde
    const backupDir = path.join(backupBasePath, backupId);
    await fs.mkdir(backupDir, { recursive: true });
    
    // Copier les fichiers existants
    const filesToBackup = ['fr.json', 'en.json'];
    
    for (const file of filesToBackup) {
      const sourcePath = path.join(basePath, file);
      const targetPath = path.join(backupDir, file);
      
      try {
        await fs.copyFile(sourcePath, targetPath);
      } catch (error: any) {
        if (error.code !== 'ENOENT') {
          throw error;
        }
        console.warn(`⚠️  Fichier non trouvé (ignoré): ${file}`);
      }
    }

    return backupId;
  }

  /**
   * Analyse les fichiers monolithiques existants
   */
  private async analyzeMonolithicFiles(): Promise<{ fr: any; en: any }> {
    // Detect if we're in a test environment or normal environment
    const cwd = process.cwd();
    const isTestEnv = cwd.includes('test-migration');
    
    let basePath: string;
    if (isTestEnv) {
      basePath = path.join(cwd, 'frontend/src/lib/i18n/locales');
    } else {
      // We're already in the frontend directory
      basePath = path.join(cwd, 'src/lib/i18n/locales');
    }
    
    const frPath = path.join(basePath, 'fr.json');
    const enPath = path.join(basePath, 'en.json');

    console.log('📖 Lecture des fichiers monolithiques...');

    const [frContent, enContent] = await Promise.all([
      fs.readFile(frPath, 'utf-8'),
      fs.readFile(enPath, 'utf-8')
    ]);

    // Valider la syntaxe JSON
    try {
      JSON.parse(frContent);
    } catch (error: any) {
      throw new Error(`Fichier fr.json invalide: ${error.message}`);
    }

    try {
      JSON.parse(enContent);
    } catch (error: any) {
      throw new Error(`Fichier en.json invalide: ${error.message}`);
    }

    const frData = JSON.parse(frContent);
    const enData = JSON.parse(enContent);

    // Compter les clés
    this.stats.totalKeys = this.countKeys(frData) + this.countKeys(enData);

    return { fr: frData, en: enData };
  }

  /**
   * Extrait les domaines des données monolithiques
   */
  private async extractDomains(monolithicData: { fr: any; en: any }): Promise<{ fr: DomainMapping; en: DomainMapping }> {
    console.log('🔍 Extraction des domaines...');

    const domainMappings: { fr: DomainMapping; en: DomainMapping } = {
      fr: {},
      en: {}
    };

    // Définir les domaines connus
    const knownDomains = [
      'common',
      'navigation', 
      'auth',
      'examples',
      'dashboard',
      'customerReferences',
      'businessPlans',
      'packagedOfferings',
      'apnDesignations',
      'solutionMatrix',
      'swot',
      'cvp',
      'narratives',
      'enterprise'
    ];

    // Extraire pour chaque langue
    for (const lang of ['fr', 'en'] as const) {
      const data = monolithicData[lang];
      
      for (const domain of knownDomains) {
        if (data[domain]) {
          domainMappings[lang][domain] = data[domain];
          console.log(`  ✓ Domaine '${domain}' extrait pour ${lang}`);
        }
      }

      // Gérer les clés racine qui ne correspondent pas à un domaine
      const rootKeys = Object.keys(data).filter(key => 
        !knownDomains.includes(key) && 
        !key.startsWith('_') && 
        key !== 'meta'
      );

      if (rootKeys.length > 0) {
        console.log(`  ⚠️  Clés racine non classées en ${lang}: ${rootKeys.join(', ')}`);
        this.stats.warnings.push(`Clés racine non classées en ${lang}: ${rootKeys.join(', ')}`);
        
        // Les ajouter au domaine 'common'
        if (!domainMappings[lang]['common']) {
          domainMappings[lang]['common'] = {};
        }
        
        for (const key of rootKeys) {
          domainMappings[lang]['common'][key] = data[key];
        }
      }
    }

    return domainMappings;
  }

  /**
   * Crée les fichiers modulaires
   */
  private async createModularFiles(domainMappings: { fr: DomainMapping; en: DomainMapping }): Promise<void> {
    console.log('📝 Création des fichiers modulaires...');

    const allDomains = new Set([
      ...Object.keys(domainMappings.fr),
      ...Object.keys(domainMappings.en)
    ]);

    for (const domain of allDomains) {
      console.log(`  📄 Création du domaine '${domain}'...`);

      // Créer les répertoires si nécessaire
      const cwd = process.cwd();
      const isTestEnv = cwd.includes('test-migration');
      
      let basePath: string;
      if (isTestEnv) {
        basePath = path.join(cwd, 'frontend/src/lib/i18n/locales');
      } else {
        basePath = path.join(cwd, 'src/lib/i18n/locales');
      }
      
      const frDir = path.join(basePath, 'fr');
      const enDir = path.join(basePath, 'en');

      await fs.mkdir(frDir, { recursive: true });
      await fs.mkdir(enDir, { recursive: true });

      // Créer les fichiers pour chaque langue
      for (const lang of ['fr', 'en'] as const) {
        const domainData = domainMappings[lang][domain] || {};
        
        // Ajouter les métadonnées
        const fileContent = {
          _metadata: {
            domain: domain,
            version: '1.0.0',
            lastUpdated: new Date().toISOString(),
            maintainer: 'i18n-migration-script',
            locale: lang,
            description: `Traductions ${lang} pour le domaine ${domain} - migrées automatiquement`
          },
          ...domainData
        };

        const filePath = path.join(basePath, lang, `${this.getDomainFileName(domain)}.json`);

        await fs.writeFile(filePath, JSON.stringify(fileContent, null, 2), 'utf-8');
        console.log(`    ✓ ${lang}/${this.getDomainFileName(domain)}.json créé`);
      }

      this.stats.domainsCreated.push(domain);
    }
  }

  /**
   * Valide que la migration a préservé toutes les données
   */
  private async validateMigration(
    originalData: { fr: any; en: any },
    domainMappings: { fr: DomainMapping; en: DomainMapping }
  ): Promise<void> {
    console.log('🔍 Validation de la migration...');

    for (const lang of ['fr', 'en'] as const) {
      const originalKeys = this.getAllKeys(originalData[lang]);
      const migratedKeys = new Set<string>();

      // Collecter toutes les clés migrées
      for (const domain of Object.keys(domainMappings[lang])) {
        const domainKeys = this.getAllKeys(domainMappings[lang][domain], domain);
        domainKeys.forEach(key => migratedKeys.add(key));
      }

      // Vérifier que toutes les clés originales sont présentes
      const missingKeys = originalKeys.filter(key => 
        !migratedKeys.has(key) && 
        !key.startsWith('_') && 
        key !== 'meta'
      );

      if (missingKeys.length > 0) {
        const error = `Clés manquantes après migration (${lang}): ${missingKeys.join(', ')}`;
        this.stats.errors.push(error);
        console.error(`  ❌ ${error}`);
      } else {
        console.log(`  ✅ Toutes les clés ${lang} ont été migrées avec succès`);
      }

      this.stats.migratedKeys += migratedKeys.size;
    }
  }

  /**
   * Archive les fichiers monolithiques
   */
  private async archiveMonolithicFiles(): Promise<void> {
    console.log('📦 Archivage des fichiers monolithiques...');

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    
    const cwd = process.cwd();
    const isTestEnv = cwd.includes('test-migration');
    
    let basePath: string;
    if (isTestEnv) {
      basePath = path.join(cwd, 'frontend/src/lib/i18n/locales');
    } else {
      basePath = path.join(cwd, 'src/lib/i18n/locales');
    }
    
    const files = ['fr.json', 'en.json'];

    for (const file of files) {
      const sourcePath = path.join(basePath, file);
      const archivePath = path.join(basePath, `${file}.archive-${timestamp}`);

      try {
        await fs.rename(sourcePath, archivePath);
        console.log(`  ✓ ${file} → ${path.basename(archivePath)}`);
      } catch (error: any) {
        console.warn(`  ⚠️  Impossible d'archiver ${file}: ${error.message}`);
        this.stats.warnings.push(`Impossible d'archiver ${file}: ${error.message}`);
      }
    }
  }

  /**
   * Affiche les résultats du dry-run
   */
  private displayDryRunResults(domainMappings: { fr: DomainMapping; en: DomainMapping }): void {
    console.log('📋 Résultats du dry-run:\n');

    const allDomains = new Set([
      ...Object.keys(domainMappings.fr),
      ...Object.keys(domainMappings.en)
    ]);

    console.log('Fichiers qui seraient créés:');
    for (const domain of allDomains) {
      const fileName = this.getDomainFileName(domain);
      console.log(`  📄 fr/${fileName}.json`);
      console.log(`  📄 en/${fileName}.json`);
    }

    console.log('\nFichiers qui seraient archivés:');
    console.log('  📦 fr.json → fr.json.archive-[timestamp]');
    console.log('  📦 en.json → en.json.archive-[timestamp]');
  }

  /**
   * Affiche le résumé de la migration
   */
  private displaySummary(): void {
    console.log('📊 Résumé de la migration:\n');
    console.log(`✅ Clés totales analysées: ${this.stats.totalKeys}`);
    console.log(`✅ Clés migrées: ${this.stats.migratedKeys}`);
    console.log(`✅ Domaines créés: ${this.stats.domainsCreated.length}`);
    console.log(`⚠️  Avertissements: ${this.stats.warnings.length}`);
    console.log(`❌ Erreurs: ${this.stats.errors.length}`);

    if (this.stats.domainsCreated.length > 0) {
      console.log('\nDomaines créés:');
      this.stats.domainsCreated.forEach(domain => {
        console.log(`  • ${domain}`);
      });
    }

    if (this.stats.warnings.length > 0) {
      console.log('\nAvertissements:');
      this.stats.warnings.forEach(warning => {
        console.log(`  ⚠️  ${warning}`);
      });
    }

    if (this.stats.errors.length > 0) {
      console.log('\nErreurs:');
      this.stats.errors.forEach(error => {
        console.log(`  ❌ ${error}`);
      });
    }

    console.log('\n🎉 Migration terminée!');
  }

  /**
   * Compte le nombre de clés dans un objet
   */
  private countKeys(obj: any, prefix = ''): number {
    let count = 0;
    
    for (const key in obj) {
      if (key.startsWith('_') || key === 'meta') continue;
      
      if (typeof obj[key] === 'object' && obj[key] !== null) {
        count += this.countKeys(obj[key], `${prefix}${key}.`);
      } else {
        count++;
      }
    }
    
    return count;
  }

  /**
   * Récupère toutes les clés d'un objet avec leur chemin complet
   */
  private getAllKeys(obj: any, prefix = ''): string[] {
    const keys: string[] = [];
    
    for (const key in obj) {
      if (key.startsWith('_') || key === 'meta') continue;
      
      const fullKey = prefix ? `${prefix}.${key}` : key;
      
      if (typeof obj[key] === 'object' && obj[key] !== null) {
        keys.push(...this.getAllKeys(obj[key], fullKey));
      } else {
        keys.push(fullKey);
      }
    }
    
    return keys;
  }

  /**
   * Convertit un nom de domaine en nom de fichier
   */
  private getDomainFileName(domain: string): string {
    // Convertir camelCase en kebab-case
    return domain
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .toLowerCase();
  }
}

// Configuration CLI
const program = new Command();

program
  .name('i18n-migrate')
  .description('Migre les fichiers de traduction monolithiques vers l\'architecture modulaire')
  .option('--dry-run', 'Affiche ce qui serait fait sans modifier les fichiers')
  .option('--backup-only', 'Crée seulement une sauvegarde sans migrer')
  .action(async (options) => {
    try {
      const migrationService = new MigrationService();
      const stats = await migrationService.migrate(options);
      
      if (stats.errors.length > 0) {
        console.error('\n❌ La migration s\'est terminée avec des erreurs');
        process.exit(1);
      } else {
        console.log('\n✅ Migration réussie!');
        process.exit(0);
      }
    } catch (error: any) {
      console.error('\n💥 Erreur fatale:', error.message);
      process.exit(1);
    }
  });

// Exécuter si appelé directement
if (process.argv[1] && process.argv[1].includes('migrate-existing.ts')) {
  program.parse();
}

export { MigrationService };