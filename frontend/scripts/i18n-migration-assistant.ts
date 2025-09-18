#!/usr/bin/env node

/**
 * Assistant de migration par lots pour la migration i18n
 * 
 * Ce script aide à migrer les fichiers par lots logiques avec validation
 * et tests automatiques.
 * 
 * Usage:
 *   npm run i18n:migrate-batch ui-components
 *   npm run i18n:migrate-batch cvp-components
 *   npm run i18n:migrate-batch -- --analyze-only
 */

import { promises as fs } from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

// Configuration
const CONFIG = {
  projectRoot: process.cwd(),
  srcPath: 'frontend/src',
  backupDir: path.join(process.cwd(), '.i18n-migration-batches'),
  logFile: 'i18n-migration.log'
};

// Types
interface MigrationBatch {
  name: string;
  files: string[];
  priority: number;
  dependencies: string[];
  estimatedTime: number;
  description: string;
}

interface MigrationValidation {
  canMigrate: boolean;
  issues: ValidationIssue[];
  suggestions: string[];
}

interface ValidationIssue {
  type: 'syntax' | 'import' | 'dependency' | 'test';
  severity: 'error' | 'warning';
  file: string;
  message: string;
  line?: number;
}

interface MigrationInstructions {
  steps: MigrationStep[];
  testingGuidance: string[];
  rollbackPlan: string[];
}

interface MigrationStep {
  order: number;
  description: string;
  file: string;
  action: 'replace-import' | 'update-usage' | 'test' | 'validate';
  details: string;
}

class I18nMigrationAssistant {
  private logger: (message: string, level?: 'info' | 'warn' | 'error') => void;
  private batches: MigrationBatch[];

  constructor() {
    this.logger = (message: string, level: 'info' | 'warn' | 'error' = 'info') => {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
      console.log(logMessage);
      
      fs.appendFile(CONFIG.logFile, logMessage + '\n').catch(console.error);
    };

    this.batches = this.defineMigrationBatches();
  }

  /**
   * Définir les lots de migration
   */
  private defineMigrationBatches(): MigrationBatch[] {
    return [
      {
        name: 'ui-components',
        description: 'Composants UI de base (boutons, formulaires, navigation)',
        files: [],
        priority: 1,
        dependencies: [],
        estimatedTime: 30
      },
      {
        name: 'cvp-components',
        description: 'Composants CVP',
        files: [],
        priority: 2,
        dependencies: ['ui-components'],
        estimatedTime: 60
      },
      {
        name: 'swot-components',
        description: 'Composants SWOT',
        files: [],
        priority: 3,
        dependencies: ['ui-components'],
        estimatedTime: 45
      },
      {
        name: 'business-plan-components',
        description: 'Composants Business Plan (les plus complexes)',
        files: [],
        priority: 4,
        dependencies: ['ui-components', 'cvp-components', 'swot-components'],
        estimatedTime: 90
      },
      {
        name: 'remaining-components',
        description: 'Composants restants (divers)',
        files: [],
        priority: 5,
        dependencies: ['business-plan-components'],
        estimatedTime: 45
      }
    ];
  }

  /**
   * Point d'entrée principal
   */
  async runMigrationAssistant(batchName?: string, options: { analyzeOnly?: boolean } = {}): Promise<void> {
    this.logger('🚀 Démarrage de l\'assistant de migration i18n');

    try {
      // 1. Analyser les dépendances et créer les lots
      await this.analyzeMigrationBatches();

      if (options.analyzeOnly) {
        this.printBatchAnalysis();
        return;
      }

      // 2. Migrer un lot spécifique ou afficher les options
      if (batchName) {
        await this.migrateBatch(batchName);
      } else {
        this.printAvailableBatches();
      }

    } catch (error) {
      this.logger(`❌ Erreur dans l'assistant de migration: ${error}`, 'error');
      throw error;
    }
  }

  /**
   * Analyser les dépendances entre fichiers pour créer des lots logiques
   */
  private async analyzeMigrationBatches(): Promise<void> {
    this.logger('🔍 Analyse des dépendances pour créer les lots...');

    // Trouver tous les fichiers utilisant temp-i18n
    const tempI18nFiles = await this.findTempI18nFiles();
    
    // Classifier les fichiers par domaine
    for (const filePath of tempI18nFiles) {
      const batch = this.classifyFileIntoBatch(filePath);
      if (batch) {
        batch.files.push(filePath);
      }
    }

    // Trier les fichiers dans chaque lot par complexité
    for (const batch of this.batches) {
      batch.files.sort((a, b) => this.getFileComplexity(a) - this.getFileComplexity(b));
    }

    this.logger(`📊 ${tempI18nFiles.length} fichiers classifiés en ${this.batches.length} lots`);
  }

  /**
   * Trouver tous les fichiers utilisant temp-i18n
   */
  private async findTempI18nFiles(): Promise<string[]> {
    const files: string[] = [];
    
    const scanDirectory = async (dir: string): Promise<void> => {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        
        if (entry.isDirectory() && !this.shouldIgnoreDirectory(entry.name)) {
          await scanDirectory(fullPath);
        } else if (entry.isFile() && this.shouldScanFile(entry.name)) {
          const content = await fs.readFile(fullPath, 'utf-8');
          if (this.containsTempI18nUsage(content)) {
            const relativePath = path.relative(CONFIG.projectRoot, fullPath);
            files.push(relativePath);
          }
        }
      }
    };

    const srcPath = path.join(CONFIG.projectRoot, CONFIG.srcPath);
    await scanDirectory(srcPath);
    
    return files;
  }

  /**
   * Classifier un fichier dans un lot
   */
  private classifyFileIntoBatch(filePath: string): MigrationBatch | null {
    // Composants UI de base
    if (filePath.includes('/components/ui/') || 
        filePath.includes('/components/common/') ||
        filePath.includes('Button') ||
        filePath.includes('Form') ||
        filePath.includes('Navigation')) {
      return this.batches.find(b => b.name === 'ui-components') || null;
    }

    // Composants CVP
    if (filePath.includes('/cvp/') || 
        filePath.includes('CVP') ||
        filePath.includes('customer-value-proposition')) {
      return this.batches.find(b => b.name === 'cvp-components') || null;
    }

    // Composants SWOT
    if (filePath.includes('/swot/') || 
        filePath.includes('SWOT') ||
        filePath.includes('Swot')) {
      return this.batches.find(b => b.name === 'swot-components') || null;
    }

    // Composants Business Plan
    if (filePath.includes('/business-plan/') || 
        filePath.includes('BusinessPlan') ||
        filePath.includes('business-plans')) {
      return this.batches.find(b => b.name === 'business-plan-components') || null;
    }

    // Composants restants
    return this.batches.find(b => b.name === 'remaining-components') || null;
  }

  /**
   * Calculer la complexité d'un fichier
   */
  private getFileComplexity(filePath: string): number {
    // Facteurs de complexité
    let complexity = 0;
    
    // Taille du nom de fichier (plus long = plus complexe)
    complexity += path.basename(filePath).length;
    
    // Profondeur du chemin
    complexity += filePath.split('/').length * 2;
    
    // Type de fichier
    if (filePath.endsWith('.test.ts') || filePath.endsWith('.test.js')) {
      complexity += 10; // Tests sont plus complexes
    }
    
    if (filePath.includes('store') || filePath.includes('service')) {
      complexity += 5; // Services et stores sont plus complexes
    }

    return complexity;
  }

  /**
   * Migrer un lot spécifique
   */
  private async migrateBatch(batchName: string): Promise<void> {
    const batch = this.batches.find(b => b.name === batchName);
    if (!batch) {
      throw new Error(`Lot non trouvé: ${batchName}`);
    }

    this.logger(`🔄 Migration du lot: ${batch.name} (${batch.files.length} fichiers)`);

    // 1. Valider les prérequis
    await this.validateBatchPrerequisites(batch);

    // 2. Créer une sauvegarde
    await this.createBatchBackup(batch);

    // 3. Valider chaque fichier avant migration
    for (const filePath of batch.files) {
      const validation = await this.validateFileMigration(filePath);
      if (!validation.canMigrate) {
        this.logger(`⚠️ Fichier ${filePath} ne peut pas être migré:`, 'warn');
        validation.issues.forEach(issue => {
          this.logger(`   - ${issue.message}`, issue.severity === 'error' ? 'error' : 'warn');
        });
        continue;
      }
    }

    // 4. Générer les instructions de migration
    const instructions = await this.generateMigrationInstructions(batch);
    
    // 5. Afficher les instructions
    this.printMigrationInstructions(batch, instructions);

    this.logger(`✅ Instructions générées pour le lot ${batch.name}`);
  }

  /**
   * Valider les prérequis d'un lot
   */
  private async validateBatchPrerequisites(batch: MigrationBatch): Promise<void> {
    this.logger(`🔍 Validation des prérequis pour ${batch.name}...`);

    // Vérifier que les lots dépendants sont migrés
    for (const dependency of batch.dependencies) {
      const isCompleted = await this.isBatchCompleted(dependency);
      if (!isCompleted) {
        throw new Error(`Le lot dépendant '${dependency}' doit être migré en premier`);
      }
    }

    // Vérifier que les fichiers existent
    for (const filePath of batch.files) {
      const fullPath = path.join(CONFIG.projectRoot, filePath);
      try {
        await fs.access(fullPath);
      } catch {
        this.logger(`⚠️ Fichier non trouvé: ${filePath}`, 'warn');
      }
    }
  }

  /**
   * Vérifier si un lot est complété
   */
  private async isBatchCompleted(batchName: string): Promise<boolean> {
    // Pour l'instant, on considère qu'un lot est complété s'il n'y a plus de fichiers temp-i18n
    const batch = this.batches.find(b => b.name === batchName);
    if (!batch) return false;

    for (const filePath of batch.files) {
      const fullPath = path.join(CONFIG.projectRoot, filePath);
      try {
        const content = await fs.readFile(fullPath, 'utf-8');
        if (this.containsTempI18nUsage(content)) {
          return false;
        }
      } catch {
        // Fichier supprimé = migré
        continue;
      }
    }

    return true;
  }

  /**
   * Valider qu'un fichier peut être migré
   */
  private async validateFileMigration(filePath: string): Promise<MigrationValidation> {
    const validation: MigrationValidation = {
      canMigrate: true,
      issues: [],
      suggestions: []
    };

    try {
      const fullPath = path.join(CONFIG.projectRoot, filePath);
      const content = await fs.readFile(fullPath, 'utf-8');

      // Vérifier la syntaxe
      if (filePath.endsWith('.ts') || filePath.endsWith('.js')) {
        // Vérifications basiques de syntaxe
        if (content.includes('import {') && !content.includes('} from')) {
          validation.issues.push({
            type: 'syntax',
            severity: 'error',
            file: filePath,
            message: 'Import statement malformé détecté'
          });
          validation.canMigrate = false;
        }
      }

      // Vérifier les imports conflictuels
      if (content.includes('temp-i18n') && content.includes('$lib/i18n')) {
        validation.issues.push({
          type: 'import',
          severity: 'warning',
          file: filePath,
          message: 'Imports temp-i18n et i18n détectés simultanément'
        });
      }

      // Suggestions d'amélioration
      const tempI18nUsageCount = this.countTempI18nUsage(content);
      if (tempI18nUsageCount > 20) {
        validation.suggestions.push('Fichier avec beaucoup d\'usages i18n - considérer une migration en plusieurs étapes');
      }

    } catch (error) {
      validation.issues.push({
        type: 'syntax',
        severity: 'error',
        file: filePath,
        message: `Erreur de lecture du fichier: ${error}`
      });
      validation.canMigrate = false;
    }

    return validation;
  }

  /**
   * Générer les instructions de migration pour un lot
   */
  private async generateMigrationInstructions(batch: MigrationBatch): Promise<MigrationInstructions> {
    const steps: MigrationStep[] = [];
    let stepOrder = 1;

    // Étapes pour chaque fichier
    for (const filePath of batch.files) {
      // Étape 1: Remplacer l'import
      steps.push({
        order: stepOrder++,
        description: `Remplacer l'import temp-i18n par $lib/i18n`,
        file: filePath,
        action: 'replace-import',
        details: `Remplacer "import { t, $t } from '$lib/utils/temp-i18n'" par "import { t } from '$lib/i18n'"`
      });

      // Étape 2: Vérifier l'usage
      steps.push({
        order: stepOrder++,
        description: `Vérifier que les usages $t() et t() fonctionnent`,
        file: filePath,
        action: 'update-usage',
        details: `S'assurer que toutes les clés utilisées existent dans le système i18n`
      });

      // Étape 3: Tester
      steps.push({
        order: stepOrder++,
        description: `Tester le fichier migré`,
        file: filePath,
        action: 'test',
        details: `Vérifier que le composant/service fonctionne correctement après migration`
      });
    }

    // Étape finale: Validation du lot
    steps.push({
      order: stepOrder++,
      description: `Valider l'ensemble du lot`,
      file: 'batch',
      action: 'validate',
      details: `Exécuter les tests d'intégration pour le domaine ${batch.name}`
    });

    const instructions: MigrationInstructions = {
      steps,
      testingGuidance: [
        `Tester les fonctionnalités principales du domaine ${batch.description}`,
        'Vérifier que tous les textes s\'affichent correctement',
        'Tester le changement de langue si applicable',
        'Exécuter les tests unitaires existants',
        'Vérifier que la compilation TypeScript réussit'
      ],
      rollbackPlan: [
        `Restaurer les fichiers depuis la sauvegarde: ${CONFIG.backupDir}/${batch.name}`,
        'Exécuter npm run check pour valider la restauration',
        'Tester que les fonctionnalités marchent après restauration',
        'Analyser les erreurs de migration pour correction'
      ]
    };

    return instructions;
  }

  /**
   * Créer une sauvegarde pour un lot
   */
  private async createBatchBackup(batch: MigrationBatch): Promise<void> {
    this.logger(`💾 Création de la sauvegarde pour ${batch.name}...`);

    const batchBackupDir = path.join(CONFIG.backupDir, batch.name);
    await fs.mkdir(batchBackupDir, { recursive: true });

    for (const filePath of batch.files) {
      try {
        const sourcePath = path.join(CONFIG.projectRoot, filePath);
        const backupPath = path.join(batchBackupDir, path.basename(filePath));
        
        await fs.copyFile(sourcePath, backupPath);
      } catch (error) {
        this.logger(`⚠️ Impossible de sauvegarder ${filePath}: ${error}`, 'warn');
      }
    }

    // Créer les métadonnées de sauvegarde
    const metadata = {
      batchName: batch.name,
      timestamp: new Date().toISOString(),
      files: batch.files,
      description: batch.description
    };

    await fs.writeFile(
      path.join(batchBackupDir, 'metadata.json'),
      JSON.stringify(metadata, null, 2)
    );

    this.logger(`✅ Sauvegarde créée: ${batchBackupDir}`);
  }

  /**
   * Afficher les instructions de migration
   */
  private printMigrationInstructions(batch: MigrationBatch, instructions: MigrationInstructions): void {
    console.log('\n' + '='.repeat(80));
    console.log(`📋 INSTRUCTIONS DE MIGRATION - ${batch.name.toUpperCase()}`);
    console.log('='.repeat(80));
    console.log(`📝 Description: ${batch.description}`);
    console.log(`📁 Fichiers: ${batch.files.length}`);
    console.log(`⏱️ Temps estimé: ${batch.estimatedTime} minutes`);
    console.log('');

    console.log('🔧 ÉTAPES DE MIGRATION:');
    console.log('-'.repeat(40));
    
    let currentFile = '';
    for (const step of instructions.steps) {
      if (step.file !== currentFile) {
        currentFile = step.file;
        console.log(`\n📄 ${currentFile === 'batch' ? 'VALIDATION DU LOT' : currentFile}:`);
      }
      console.log(`   ${step.order}. ${step.description}`);
      console.log(`      ${step.details}`);
    }

    console.log('\n🧪 GUIDE DE TEST:');
    console.log('-'.repeat(40));
    instructions.testingGuidance.forEach((guidance, i) => {
      console.log(`   ${i + 1}. ${guidance}`);
    });

    console.log('\n🔄 PLAN DE ROLLBACK:');
    console.log('-'.repeat(40));
    instructions.rollbackPlan.forEach((step, i) => {
      console.log(`   ${i + 1}. ${step}`);
    });

    console.log('\n💡 COMMANDES UTILES:');
    console.log('-'.repeat(40));
    console.log(`   npm run check                    # Vérifier la compilation`);
    console.log(`   npm run test                     # Exécuter les tests`);
    console.log(`   npm run i18n:validate           # Valider les traductions`);
    console.log(`   npm run i18n:migrate-batch ${batch.name} # Réexécuter ce lot`);

    console.log('\n' + '='.repeat(80));
  }

  /**
   * Afficher l'analyse des lots
   */
  private printBatchAnalysis(): void {
    console.log('\n' + '='.repeat(80));
    console.log('📊 ANALYSE DES LOTS DE MIGRATION');
    console.log('='.repeat(80));

    let totalFiles = 0;
    let totalTime = 0;

    for (const batch of this.batches) {
      totalFiles += batch.files.length;
      totalTime += batch.estimatedTime;

      console.log(`\n${batch.priority}. ${batch.name.toUpperCase()}`);
      console.log(`   📝 ${batch.description}`);
      console.log(`   📁 ${batch.files.length} fichiers`);
      console.log(`   ⏱️ ${batch.estimatedTime} minutes estimées`);
      console.log(`   🔗 Dépendances: ${batch.dependencies.length > 0 ? batch.dependencies.join(', ') : 'Aucune'}`);
      
      if (batch.files.length > 0) {
        console.log(`   📄 Fichiers (échantillon):`);
        batch.files.slice(0, 5).forEach(file => {
          console.log(`      - ${file}`);
        });
        if (batch.files.length > 5) {
          console.log(`      ... et ${batch.files.length - 5} autres`);
        }
      }
    }

    console.log('\n' + '='.repeat(80));
    console.log(`📊 RÉSUMÉ GLOBAL:`);
    console.log(`   📁 Total fichiers: ${totalFiles}`);
    console.log(`   ⏱️ Temps total estimé: ${totalTime} minutes (${Math.round(totalTime / 60)} heures)`);
    console.log(`   🔄 Lots: ${this.batches.length}`);
    console.log('='.repeat(80));
  }

  /**
   * Afficher les lots disponibles
   */
  private printAvailableBatches(): void {
    console.log('\n' + '='.repeat(60));
    console.log('📋 LOTS DE MIGRATION DISPONIBLES');
    console.log('='.repeat(60));

    for (const batch of this.batches) {
      const status = batch.files.length > 0 ? '📁' : '✅';
      console.log(`${status} ${batch.name}`);
      console.log(`   ${batch.description}`);
      console.log(`   ${batch.files.length} fichiers - ${batch.estimatedTime} min`);
      console.log('');
    }

    console.log('💡 Usage:');
    console.log('   npm run i18n:migrate-batch <nom-du-lot>');
    console.log('   npm run i18n:migrate-batch -- --analyze-only');
    console.log('='.repeat(60));
  }

  // Méthodes utilitaires
  private shouldIgnoreDirectory(dirName: string): boolean {
    return ['node_modules', '.svelte-kit', 'build', 'dist'].includes(dirName);
  }

  private shouldScanFile(fileName: string): boolean {
    return fileName.endsWith('.ts') || fileName.endsWith('.js') || fileName.endsWith('.svelte');
  }

  private containsTempI18nUsage(content: string): boolean {
    return /from\s+['"].*temp-i18n['"]/.test(content) || 
           /import.*temp-i18n/.test(content);
  }

  private countTempI18nUsage(content: string): number {
    const matches = content.match(/\$t\(|\bt\(/g);
    return matches ? matches.length : 0;
  }
}

// Point d'entrée du script
async function main() {
  const args = process.argv.slice(2);
  const batchName = args.find(arg => !arg.startsWith('--'));
  const options = {
    analyzeOnly: args.includes('--analyze-only')
  };

  const assistant = new I18nMigrationAssistant();
  
  try {
    await assistant.runMigrationAssistant(batchName, options);
    process.exit(0);
  } catch (error) {
    console.error('❌ Échec de l\'assistant de migration:', error);
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { I18nMigrationAssistant };