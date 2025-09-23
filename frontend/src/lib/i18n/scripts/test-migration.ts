#!/usr/bin/env tsx

/**
 * Script de test de migration sur une copie des données
 * 
 * Ce script crée une copie de sauvegarde des fichiers existants,
 * exécute la migration sur les copies, valide la cohérence des données migrées,
 * teste l'assemblage des modules migrés et compare avec les fichiers originaux.
 * 
 * Usage:
 *   npm run i18n:test-migration
 */

import { Command } from 'commander';
import { MigrationService } from './migrate-existing.js';
import path from 'path';
import fs from 'fs/promises';

interface TestResults {
  backupCreated: boolean;
  migrationSuccessful: boolean;
  dataIntegrityValid: boolean;
  assemblyWorking: boolean;
  comparisonResults: ComparisonResult[];
  errors: string[];
  warnings: string[];
}

interface ComparisonResult {
  domain: string;
  language: string;
  keysMatched: number;
  keysMissing: number;
  keysExtra: number;
  valuesMatched: number;
  valuesDifferent: number;
}

class MigrationTester {
  private testDir: string;
  private originalDir: string;
  private results: TestResults;

  constructor() {
    this.testDir = path.join(process.cwd(), 'frontend/src/lib/i18n/test-migration');
    this.originalDir = path.join(process.cwd(), 'frontend/src/lib/i18n/locales');
    this.results = {
      backupCreated: false,
      migrationSuccessful: false,
      dataIntegrityValid: false,
      assemblyWorking: false,
      comparisonResults: [],
      errors: [],
      warnings: []
    };
  }

  /**
   * Exécute le test complet de migration
   */
  async runTest(): Promise<TestResults> {
    console.log('🧪 Début du test de migration sur copie des données...\n');

    try {
      // 1. Créer une copie de sauvegarde
      await this.createTestCopy();
      console.log('✅ Copie de test créée\n');

      // 2. Exécuter la migration sur la copie
      await this.runMigrationOnCopy();
      console.log('✅ Migration exécutée sur la copie\n');

      // 3. Valider la cohérence des données migrées
      await this.validateMigratedData();
      console.log('✅ Validation des données migrées terminée\n');

      // 4. Tester l'assemblage des modules migrés
      await this.testAssembly();
      console.log('✅ Test d\'assemblage terminé\n');

      // 5. Comparer avec les fichiers originaux
      await this.compareWithOriginals();
      console.log('✅ Comparaison avec les originaux terminée\n');

      // 6. Nettoyer les fichiers de test
      await this.cleanup();
      console.log('✅ Nettoyage terminé\n');

      // 7. Afficher le résumé
      this.displayResults();

      return this.results;

    } catch (error: any) {
      console.error('❌ Erreur lors du test de migration:', error.message);
      this.results.errors.push(`Test failed: ${error.message}`);
      
      // Nettoyer même en cas d'erreur
      try {
        await this.cleanup();
      } catch (cleanupError) {
        console.warn('⚠️  Erreur lors du nettoyage:', cleanupError);
      }
      
      throw error;
    }
  }

  /**
   * Crée une copie des fichiers existants pour les tests
   */
  private async createTestCopy(): Promise<void> {
    console.log('📋 Création de la copie de test...');

    // Créer le répertoire de test
    await fs.mkdir(this.testDir, { recursive: true });
    await fs.mkdir(path.join(this.testDir, 'locales'), { recursive: true });

    // Copier les fichiers monolithiques
    const filesToCopy = [
      'fr.json',
      'en.json',
      'fr.json.backup',
      'en.json.backup'
    ];

    for (const file of filesToCopy) {
      const sourcePath = path.join(this.originalDir, file);
      const destPath = path.join(this.testDir, 'locales', file);

      try {
        await fs.copyFile(sourcePath, destPath);
        console.log(`  ✓ Copié: ${file}`);
      } catch (error: any) {
        if (error.code !== 'ENOENT') {
          throw error;
        }
        console.log(`  ⚠️  Fichier non trouvé (ignoré): ${file}`);
      }
    }

    // Vérifier qu'au moins les fichiers principaux existent
    const mainFiles = ['fr.json', 'en.json'];
    let hasMainFiles = false;
    
    for (const file of mainFiles) {
      const sourcePath = path.join(this.originalDir, file);
      try {
        await fs.access(sourcePath);
        hasMainFiles = true;
        break;
      } catch {
        // File doesn't exist
      }
    }
    
    if (!hasMainFiles) {
      throw new Error('Aucun fichier monolithique trouvé pour la migration. Les fichiers fr.json et en.json sont requis.');
    }

    // Copier aussi les répertoires modulaires existants si ils existent
    const dirsToCheck = ['fr', 'en'];
    for (const dir of dirsToCheck) {
      const sourceDir = path.join(this.originalDir, dir);
      const destDir = path.join(this.testDir, 'locales', dir);

      try {
        await fs.mkdir(destDir, { recursive: true });
        const files = await fs.readdir(sourceDir);
        
        for (const file of files) {
          if (file.endsWith('.json')) {
            await fs.copyFile(
              path.join(sourceDir, file),
              path.join(destDir, file)
            );
          }
        }
        console.log(`  ✓ Répertoire copié: ${dir}/ (${files.length} fichiers)`);
      } catch (error: any) {
        if (error.code !== 'ENOENT') {
          throw error;
        }
        console.log(`  ⚠️  Répertoire non trouvé (ignoré): ${dir}/`);
      }
    }

    this.results.backupCreated = true;
  }

  /**
   * Exécute la migration sur la copie
   */
  private async runMigrationOnCopy(): Promise<void> {
    console.log('🔄 Exécution de la migration sur la copie...');

    // Temporairement changer le répertoire de travail pour la migration
    const originalCwd = process.cwd();
    const testCwd = this.testDir;

    try {
      // Créer une structure temporaire pour la migration
      const tempLocalesPath = path.join(testCwd, 'frontend/src/lib/i18n/locales');
      await fs.mkdir(path.dirname(tempLocalesPath), { recursive: true });
      
      // Créer un lien symbolique ou copier la structure
      await fs.cp(path.join(this.testDir, 'locales'), tempLocalesPath, { recursive: true });

      // Changer temporairement le CWD
      process.chdir(testCwd);

      // Exécuter la migration
      const migrationService = new MigrationService();
      const stats = await migrationService.migrate({ dryRun: false });

      console.log(`  ✓ Migration terminée: ${stats.migratedKeys} clés migrées`);
      console.log(`  ✓ Domaines créés: ${stats.domainsCreated.join(', ')}`);

      if (stats.errors.length > 0) {
        this.results.errors.push(...stats.errors);
        console.log(`  ⚠️  Erreurs de migration: ${stats.errors.length}`);
      }

      if (stats.warnings.length > 0) {
        this.results.warnings.push(...stats.warnings);
        console.log(`  ⚠️  Avertissements: ${stats.warnings.length}`);
      }

      this.results.migrationSuccessful = stats.errors.length === 0;

    } finally {
      // Restaurer le CWD original
      process.chdir(originalCwd);
    }
  }

  /**
   * Valide la cohérence des données migrées
   */
  private async validateMigratedData(): Promise<void> {
    console.log('🔍 Validation de la cohérence des données migrées...');

    const migratedLocalesPath = path.join(this.testDir, 'frontend/src/lib/i18n/locales');
    
    // Vérifier que les répertoires modulaires existent
    const languages = ['fr', 'en'];
    let allValid = true;

    for (const lang of languages) {
      const langDir = path.join(migratedLocalesPath, lang);
      
      try {
        const files = await fs.readdir(langDir);
        const jsonFiles = files.filter(f => f.endsWith('.json'));
        
        console.log(`  📁 ${lang}/: ${jsonFiles.length} fichiers trouvés`);

        // Valider chaque fichier JSON
        for (const file of jsonFiles) {
          const filePath = path.join(langDir, file);
          const content = await fs.readFile(filePath, 'utf-8');
          
          try {
            const data = JSON.parse(content);
            console.log(`    ✓ ${file}: JSON valide`);
            
            // Vérifier la structure des métadonnées
            if (!data._metadata) {
              this.results.warnings.push(`Métadonnées manquantes: ${lang}/${file}`);
              console.log(`    ⚠️  ${file}: métadonnées manquantes`);
            } else {
              console.log(`    ✓ ${file}: métadonnées présentes`);
            }
          } catch (parseError: any) {
            this.results.errors.push(`Fichier JSON invalide: ${lang}/${file} - ${parseError.message}`);
            allValid = false;
            console.log(`    ❌ ${file}: JSON invalide - ${parseError.message}`);
          }
        }

      } catch (error: any) {
        this.results.errors.push(`Impossible de lire le répertoire ${lang}: ${error.message}`);
        allValid = false;
        console.log(`  ❌ Erreur lecture ${lang}/: ${error.message}`);
      }
    }

    this.results.dataIntegrityValid = allValid;
  }

  /**
   * Teste l'assemblage des modules migrés
   */
  private async testAssembly(): Promise<void> {
    console.log('🔧 Test de l\'assemblage des modules migrés...');

    try {
      // Créer un assembleur temporaire pointant vers les données migrées
      const migratedLocalesPath = path.join(this.testDir, 'frontend/src/lib/i18n/locales');
      
      // Simuler l'assemblage en lisant directement les fichiers
      const languages = ['fr', 'en'];
      let assemblyWorking = true;

      for (const lang of languages) {
        const langDir = path.join(migratedLocalesPath, lang);
        
        try {
          const files = await fs.readdir(langDir);
          const jsonFiles = files.filter(f => f.endsWith('.json'));
          
          const assembled: any = {};
          
          for (const file of jsonFiles) {
            const filePath = path.join(langDir, file);
            const content = await fs.readFile(filePath, 'utf-8');
            const data = JSON.parse(content);
            
            // Extraire le nom du domaine du fichier
            const domain = file.replace('.json', '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
            
            // Assembler (exclure les métadonnées)
            const { _metadata, ...domainData } = data;
            assembled[domain] = domainData;
          }

          console.log(`  ✓ ${lang}: ${Object.keys(assembled).length} domaines assemblés`);
          
          // Vérifier que l'assemblage contient des données
          const totalKeys = this.countKeys(assembled);
          if (totalKeys === 0) {
            this.results.errors.push(`Assemblage vide pour ${lang}`);
            assemblyWorking = false;
            console.log(`  ❌ ${lang}: assemblage vide`);
          } else {
            console.log(`  ✓ ${lang}: ${totalKeys} clés dans l'assemblage`);
          }

        } catch (error: any) {
          this.results.errors.push(`Erreur assemblage ${lang}: ${error.message}`);
          assemblyWorking = false;
          console.log(`  ❌ ${lang}: erreur assemblage - ${error.message}`);
        }
      }

      this.results.assemblyWorking = assemblyWorking;

    } catch (error: any) {
      this.results.errors.push(`Erreur test assemblage: ${error.message}`);
      this.results.assemblyWorking = false;
      console.log(`❌ Erreur test assemblage: ${error.message}`);
    }
  }

  /**
   * Compare les données migrées avec les fichiers originaux
   */
  private async compareWithOriginals(): Promise<void> {
    console.log('🔍 Comparaison avec les fichiers originaux...');

    try {
      // Lire les fichiers originaux
      const originalFr = await this.readJsonFile(path.join(this.originalDir, 'fr.json'));
      const originalEn = await this.readJsonFile(path.join(this.originalDir, 'en.json'));

      // Lire les fichiers migrés et les assembler
      const migratedLocalesPath = path.join(this.testDir, 'frontend/src/lib/i18n/locales');
      const migratedFr = await this.assembleFromModules(path.join(migratedLocalesPath, 'fr'));
      const migratedEn = await this.assembleFromModules(path.join(migratedLocalesPath, 'en'));

      // Comparer
      const frComparison = this.compareObjects(originalFr, migratedFr, 'fr');
      const enComparison = this.compareObjects(originalEn, migratedEn, 'en');

      this.results.comparisonResults.push(frComparison, enComparison);

      console.log(`  📊 FR: ${frComparison.keysMatched} clés correspondantes, ${frComparison.keysMissing} manquantes`);
      console.log(`  📊 EN: ${enComparison.keysMatched} clés correspondantes, ${enComparison.keysMissing} manquantes`);

      if (frComparison.keysMissing > 0 || enComparison.keysMissing > 0) {
        this.results.errors.push('Des clés sont manquantes après la migration');
      }

    } catch (error: any) {
      this.results.errors.push(`Erreur comparaison: ${error.message}`);
      console.log(`❌ Erreur comparaison: ${error.message}`);
    }
  }

  /**
   * Nettoie les fichiers de test
   */
  private async cleanup(): Promise<void> {
    console.log('🧹 Nettoyage des fichiers de test...');

    try {
      await fs.rm(this.testDir, { recursive: true, force: true });
      console.log('  ✓ Répertoire de test supprimé');
    } catch (error: any) {
      console.warn(`  ⚠️  Erreur nettoyage: ${error.message}`);
    }
  }

  /**
   * Affiche les résultats du test
   */
  private displayResults(): void {
    console.log('📊 Résultats du test de migration:\n');

    console.log(`✅ Sauvegarde créée: ${this.results.backupCreated ? 'Oui' : 'Non'}`);
    console.log(`✅ Migration réussie: ${this.results.migrationSuccessful ? 'Oui' : 'Non'}`);
    console.log(`✅ Intégrité des données: ${this.results.dataIntegrityValid ? 'Valide' : 'Invalide'}`);
    console.log(`✅ Assemblage fonctionnel: ${this.results.assemblyWorking ? 'Oui' : 'Non'}`);
    console.log(`⚠️  Avertissements: ${this.results.warnings.length}`);
    console.log(`❌ Erreurs: ${this.results.errors.length}`);

    if (this.results.comparisonResults.length > 0) {
      console.log('\n📋 Détails de la comparaison:');
      this.results.comparisonResults.forEach(result => {
        console.log(`  ${result.language.toUpperCase()}:`);
        console.log(`    • Clés correspondantes: ${result.keysMatched}`);
        console.log(`    • Clés manquantes: ${result.keysMissing}`);
        console.log(`    • Clés supplémentaires: ${result.keysExtra}`);
        console.log(`    • Valeurs identiques: ${result.valuesMatched}`);
        console.log(`    • Valeurs différentes: ${result.valuesDifferent}`);
      });
    }

    if (this.results.warnings.length > 0) {
      console.log('\n⚠️  Avertissements:');
      this.results.warnings.forEach(warning => {
        console.log(`  • ${warning}`);
      });
    }

    if (this.results.errors.length > 0) {
      console.log('\n❌ Erreurs:');
      this.results.errors.forEach(error => {
        console.log(`  • ${error}`);
      });
    }

    const success = this.results.migrationSuccessful && 
                   this.results.dataIntegrityValid && 
                   this.results.assemblyWorking && 
                   this.results.errors.length === 0;

    console.log(`\n${success ? '🎉' : '💥'} Test ${success ? 'RÉUSSI' : 'ÉCHOUÉ'}!`);
  }

  /**
   * Lit un fichier JSON
   */
  private async readJsonFile(filePath: string): Promise<any> {
    const content = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(content);
  }

  /**
   * Assemble les modules d'un répertoire
   */
  private async assembleFromModules(moduleDir: string): Promise<any> {
    const files = await fs.readdir(moduleDir);
    const jsonFiles = files.filter(f => f.endsWith('.json'));
    
    const assembled: any = {};
    
    for (const file of jsonFiles) {
      const filePath = path.join(moduleDir, file);
      const data = await this.readJsonFile(filePath);
      
      // Extraire le nom du domaine
      const domain = file.replace('.json', '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      
      // Assembler (exclure les métadonnées)
      const { _metadata, ...domainData } = data;
      assembled[domain] = domainData;
    }
    
    return assembled;
  }

  /**
   * Compare deux objets et retourne les statistiques
   */
  private compareObjects(original: any, migrated: any, language: string): ComparisonResult {
    const originalKeys = this.getAllKeys(original);
    const migratedKeys = this.getAllKeys(migrated);
    
    const originalKeySet = new Set(originalKeys);
    const migratedKeySet = new Set(migratedKeys);
    
    const keysMatched = originalKeys.filter(key => migratedKeySet.has(key)).length;
    const keysMissing = originalKeys.filter(key => !migratedKeySet.has(key)).length;
    const keysExtra = migratedKeys.filter(key => !originalKeySet.has(key)).length;
    
    // Comparer les valeurs
    let valuesMatched = 0;
    let valuesDifferent = 0;
    
    for (const key of originalKeys) {
      if (migratedKeySet.has(key)) {
        const originalValue = this.getValueByPath(original, key);
        const migratedValue = this.getValueByPath(migrated, key);
        
        if (originalValue === migratedValue) {
          valuesMatched++;
        } else {
          valuesDifferent++;
        }
      }
    }
    
    return {
      domain: 'all',
      language,
      keysMatched,
      keysMissing,
      keysExtra,
      valuesMatched,
      valuesDifferent
    };
  }

  /**
   * Récupère toutes les clés d'un objet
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
   * Récupère une valeur par son chemin
   */
  private getValueByPath(obj: any, path: string): any {
    const parts = path.split('.');
    let current = obj;
    
    for (const part of parts) {
      if (current && typeof current === 'object' && part in current) {
        current = current[part];
      } else {
        return undefined;
      }
    }
    
    return current;
  }

  /**
   * Compte le nombre de clés dans un objet
   */
  private countKeys(obj: any): number {
    let count = 0;
    
    for (const key in obj) {
      if (key.startsWith('_') || key === 'meta') continue;
      
      if (typeof obj[key] === 'object' && obj[key] !== null) {
        count += this.countKeys(obj[key]);
      } else {
        count++;
      }
    }
    
    return count;
  }
}

// Configuration CLI
const program = new Command();

program
  .name('i18n-test-migration')
  .description('Teste la migration sur une copie des données')
  .action(async () => {
    try {
      const tester = new MigrationTester();
      const results = await tester.runTest();
      
      const success = results.migrationSuccessful && 
                     results.dataIntegrityValid && 
                     results.assemblyWorking && 
                     results.errors.length === 0;
      
      process.exit(success ? 0 : 1);
    } catch (error: any) {
      console.error('\n💥 Erreur fatale:', error.message);
      process.exit(1);
    }
  });

// Exécuter si appelé directement
if (process.argv[1] && process.argv[1].includes('test-migration.ts')) {
  program.parse();
}

export { MigrationTester };