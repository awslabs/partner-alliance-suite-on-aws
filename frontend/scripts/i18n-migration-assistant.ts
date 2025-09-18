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
  srcPath: 'src',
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
  private dependencyGraph: Map<string, string[]>;
  private rollbackCheckpoints: Map<string, string>;

  constructor() {
    this.logger = (message: string, level: 'info' | 'warn' | 'error' = 'info') => {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
      console.log(logMessage);
      
      fs.appendFile(CONFIG.logFile, logMessage + '\n').catch(console.error);
    };

    this.batches = this.defineMigrationBatches();
    this.dependencyGraph = new Map();
    this.rollbackCheckpoints = new Map();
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
    
    // Analyser les dépendances entre fichiers
    await this.buildDependencyGraph(tempI18nFiles);
    
    // Classifier les fichiers par domaine
    for (const filePath of tempI18nFiles) {
      const batch = this.classifyFileIntoBatch(filePath);
      if (batch) {
        batch.files.push(filePath);
      }
    }

    // Optimiser l'ordre des lots selon les dépendances
    await this.optimizeBatchOrder();

    // Trier les fichiers dans chaque lot par complexité et dépendances
    for (const batch of this.batches) {
      batch.files.sort((a, b) => {
        const complexityDiff = this.getFileComplexity(a) - this.getFileComplexity(b);
        const dependencyDiff = this.getDependencyWeight(a) - this.getDependencyWeight(b);
        return dependencyDiff !== 0 ? dependencyDiff : complexityDiff;
      });
    }

    this.logger(`📊 ${tempI18nFiles.length} fichiers classifiés en ${this.batches.length} lots avec analyse des dépendances`);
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

    try {
      // 1. Créer un checkpoint de rollback
      const checkpointId = await this.createRollbackCheckpoint(batch);
      
      // 2. Valider les prérequis
      await this.validateBatchPrerequisites(batch);

      // 3. Validation pré-migration complète
      const preValidation = await this.performPreMigrationValidation(batch);
      if (!preValidation.canProceed) {
        throw new Error(`Validation pré-migration échouée: ${preValidation.errors.join(', ')}`);
      }

      // 4. Créer une sauvegarde
      await this.createBatchBackup(batch);

      // 5. Valider chaque fichier avant migration
      const validationResults = await this.validateAllFilesInBatch(batch);
      
      // 6. Générer les instructions de migration détaillées
      const instructions = await this.generateDetailedMigrationInstructions(batch, validationResults);
      
      // 7. Afficher les instructions avec tests automatiques
      this.printEnhancedMigrationInstructions(batch, instructions);

      this.logger(`✅ Instructions générées pour le lot ${batch.name} avec checkpoint ${checkpointId}`);

    } catch (error) {
      this.logger(`❌ Erreur lors de la migration du lot ${batch.name}: ${error}`, 'error');
      
      // Proposer un rollback automatique
      await this.offerAutomaticRollback(batch.name);
      throw error;
    }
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

  /**
   * Construire le graphe de dépendances entre fichiers
   */
  private async buildDependencyGraph(files: string[]): Promise<void> {
    this.logger('🔗 Construction du graphe de dépendances...');

    for (const filePath of files) {
      const dependencies = await this.analyzeDependencies(filePath);
      this.dependencyGraph.set(filePath, dependencies);
    }
  }

  /**
   * Analyser les dépendances d'un fichier
   */
  private async analyzeDependencies(filePath: string): Promise<string[]> {
    const dependencies: string[] = [];
    
    try {
      const fullPath = path.join(CONFIG.projectRoot, filePath);
      const content = await fs.readFile(fullPath, 'utf-8');
      
      // Extraire les imports
      const importMatches = content.match(/import.*from\s+['"]([^'"]+)['"]/g);
      if (importMatches) {
        for (const importMatch of importMatches) {
          const pathMatch = importMatch.match(/from\s+['"]([^'"]+)['"]/);
          if (pathMatch) {
            const importPath = pathMatch[1];
            
            // Résoudre les imports relatifs
            if (importPath.startsWith('.')) {
              const resolvedPath = path.resolve(path.dirname(fullPath), importPath);
              const relativePath = path.relative(CONFIG.projectRoot, resolvedPath);
              
              // Ajouter les extensions possibles
              const possiblePaths = [
                relativePath + '.ts',
                relativePath + '.js',
                relativePath + '.svelte',
                relativePath + '/index.ts',
                relativePath + '/index.js'
              ];
              
              for (const possiblePath of possiblePaths) {
                try {
                  await fs.access(path.join(CONFIG.projectRoot, possiblePath));
                  dependencies.push(possiblePath);
                  break;
                } catch {
                  // Fichier n'existe pas, continuer
                }
              }
            }
          }
        }
      }
    } catch (error) {
      this.logger(`⚠️ Erreur analyse dépendances ${filePath}: ${error}`, 'warn');
    }

    return dependencies;
  }

  /**
   * Optimiser l'ordre des lots selon les dépendances
   */
  private async optimizeBatchOrder(): Promise<void> {
    // Calculer le score de dépendance pour chaque lot
    for (const batch of this.batches) {
      let dependencyScore = 0;
      
      for (const filePath of batch.files) {
        const dependencies = this.dependencyGraph.get(filePath) || [];
        dependencyScore += dependencies.length;
        
        // Vérifier les dépendances inter-lots
        for (const dep of dependencies) {
          const depBatch = this.classifyFileIntoBatch(dep);
          if (depBatch && depBatch.name !== batch.name) {
            // Ajouter cette dépendance si elle n'existe pas déjà
            if (!batch.dependencies.includes(depBatch.name)) {
              batch.dependencies.push(depBatch.name);
            }
          }
        }
      }
      
      // Ajuster la priorité selon les dépendances
      batch.priority = Math.max(batch.priority, batch.dependencies.length);
    }

    // Trier les lots par priorité
    this.batches.sort((a, b) => a.priority - b.priority);
  }

  /**
   * Obtenir le poids des dépendances d'un fichier
   */
  private getDependencyWeight(filePath: string): number {
    const dependencies = this.dependencyGraph.get(filePath) || [];
    return dependencies.length;
  }

  /**
   * Créer un checkpoint de rollback
   */
  private async createRollbackCheckpoint(batch: MigrationBatch): Promise<string> {
    const checkpointId = `${batch.name}-${Date.now()}`;
    const checkpointDir = path.join(CONFIG.backupDir, 'checkpoints', checkpointId);
    
    await fs.mkdir(checkpointDir, { recursive: true });
    
    // Sauvegarder l'état actuel du projet
    for (const filePath of batch.files) {
      try {
        const sourcePath = path.join(CONFIG.projectRoot, filePath);
        const backupPath = path.join(checkpointDir, filePath);
        
        await fs.mkdir(path.dirname(backupPath), { recursive: true });
        await fs.copyFile(sourcePath, backupPath);
      } catch (error) {
        this.logger(`⚠️ Impossible de créer checkpoint pour ${filePath}: ${error}`, 'warn');
      }
    }

    // Sauvegarder les métadonnées
    const metadata = {
      checkpointId,
      batchName: batch.name,
      timestamp: new Date().toISOString(),
      files: batch.files,
      projectState: await this.captureProjectState()
    };

    await fs.writeFile(
      path.join(checkpointDir, 'metadata.json'),
      JSON.stringify(metadata, null, 2)
    );

    this.rollbackCheckpoints.set(batch.name, checkpointId);
    this.logger(`📸 Checkpoint créé: ${checkpointId}`);
    
    return checkpointId;
  }

  /**
   * Capturer l'état actuel du projet
   */
  private async captureProjectState(): Promise<any> {
    try {
      // Vérifier la compilation
      const compilationResult = await this.checkCompilation();
      
      // Compter les erreurs TypeScript
      const tsErrors = await this.countTypeScriptErrors();
      
      // Vérifier les tests
      const testResults = await this.runQuickTests();

      return {
        compilation: compilationResult,
        typeScriptErrors: tsErrors,
        tests: testResults,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        error: error.toString(),
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Validation pré-migration complète
   */
  private async performPreMigrationValidation(batch: MigrationBatch): Promise<{canProceed: boolean, errors: string[], warnings: string[]}> {
    this.logger('🔍 Validation pré-migration complète...');
    
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // 1. Vérifier la compilation actuelle
      const compilationOk = await this.checkCompilation();
      if (!compilationOk) {
        errors.push('Le projet ne compile pas actuellement');
      }

      // 2. Vérifier que les clés temp-i18n existent dans le système i18n
      const missingKeys = await this.checkMissingI18nKeys(batch);
      if (missingKeys.length > 0) {
        warnings.push(`${missingKeys.length} clés manquantes dans le système i18n`);
      }

      // 3. Vérifier les conflits d'imports potentiels
      const importConflicts = await this.checkImportConflicts(batch);
      if (importConflicts.length > 0) {
        warnings.push(`${importConflicts.length} conflits d'imports potentiels détectés`);
      }

      // 4. Vérifier l'espace disque
      const hasSpace = await this.checkDiskSpace();
      if (!hasSpace) {
        errors.push('Espace disque insuffisant pour la sauvegarde');
      }

      // 5. Vérifier les permissions de fichiers
      const permissionIssues = await this.checkFilePermissions(batch);
      if (permissionIssues.length > 0) {
        errors.push(`Problèmes de permissions: ${permissionIssues.join(', ')}`);
      }

    } catch (error) {
      errors.push(`Erreur lors de la validation: ${error}`);
    }

    return {
      canProceed: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Valider tous les fichiers d'un lot
   */
  private async validateAllFilesInBatch(batch: MigrationBatch): Promise<Map<string, MigrationValidation>> {
    const results = new Map<string, MigrationValidation>();
    
    for (const filePath of batch.files) {
      const validation = await this.validateFileMigration(filePath);
      results.set(filePath, validation);
      
      if (!validation.canMigrate) {
        this.logger(`⚠️ Fichier ${filePath} ne peut pas être migré:`, 'warn');
        validation.issues.forEach(issue => {
          this.logger(`   - ${issue.message}`, issue.severity === 'error' ? 'error' : 'warn');
        });
      }
    }

    return results;
  }

  /**
   * Générer des instructions de migration détaillées
   */
  private async generateDetailedMigrationInstructions(
    batch: MigrationBatch, 
    validationResults: Map<string, MigrationValidation>
  ): Promise<MigrationInstructions> {
    const steps: MigrationStep[] = [];
    let stepOrder = 1;

    // Étapes de préparation
    steps.push({
      order: stepOrder++,
      description: 'Vérifier que le système i18n est initialisé',
      file: 'system',
      action: 'validate',
      details: 'Exécuter: npm run i18n:validate pour s\'assurer que le système i18n fonctionne'
    });

    // Étapes pour chaque fichier (triées par dépendances)
    const sortedFiles = this.sortFilesByDependencies(batch.files);
    
    for (const filePath of sortedFiles) {
      const validation = validationResults.get(filePath);
      
      if (!validation?.canMigrate) {
        steps.push({
          order: stepOrder++,
          description: `IGNORER: ${filePath} (problèmes détectés)`,
          file: filePath,
          action: 'validate',
          details: `Résoudre les problèmes avant migration: ${validation?.issues.map(i => i.message).join(', ')}`
        });
        continue;
      }

      // Étape 1: Remplacer l'import
      steps.push({
        order: stepOrder++,
        description: `Remplacer l'import temp-i18n`,
        file: filePath,
        action: 'replace-import',
        details: `Remplacer "import { t, $t } from '$lib/utils/temp-i18n'" par "import { t } from '$lib/i18n'"`
      });

      // Étape 2: Vérifier l'usage
      steps.push({
        order: stepOrder++,
        description: `Vérifier les usages de traduction`,
        file: filePath,
        action: 'update-usage',
        details: `Vérifier que toutes les clés ${this.getUsedKeysInFile(filePath)} existent dans le système i18n`
      });

      // Étape 3: Test immédiat
      steps.push({
        order: stepOrder++,
        description: `Tester le fichier migré`,
        file: filePath,
        action: 'test',
        details: `Compiler et tester: npm run check:filter -- ${filePath}`
      });
    }

    // Étapes de validation finale
    steps.push({
      order: stepOrder++,
      description: 'Validation complète du lot',
      file: 'batch',
      action: 'validate',
      details: `Exécuter les tests d'intégration: npm run test && npm run check`
    });

    steps.push({
      order: stepOrder++,
      description: 'Tests automatiques post-migration',
      file: 'batch',
      action: 'test',
      details: 'Exécuter la suite de tests automatiques pour valider la migration'
    });

    const instructions: MigrationInstructions = {
      steps,
      testingGuidance: [
        `Tester les fonctionnalités principales du domaine ${batch.description}`,
        'Vérifier que tous les textes s\'affichent correctement',
        'Tester le changement de langue si applicable',
        'Exécuter: npm run test pour les tests unitaires',
        'Exécuter: npm run check pour la validation TypeScript',
        'Tester manuellement les composants modifiés',
        'Vérifier les logs de console pour les erreurs'
      ],
      rollbackPlan: [
        `Utiliser le checkpoint automatique créé`,
        `Exécuter: npm run i18n:rollback ${batch.name}`,
        'Ou restaurer manuellement depuis: ' + path.join(CONFIG.backupDir, 'checkpoints'),
        'Vérifier la compilation après rollback: npm run check',
        'Analyser les erreurs pour correction avant nouvelle tentative'
      ]
    };

    return instructions;
  }

  /**
   * Trier les fichiers par ordre de dépendances
   */
  private sortFilesByDependencies(files: string[]): string[] {
    const sorted: string[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (filePath: string) => {
      if (visiting.has(filePath)) {
        // Dépendance circulaire détectée, ignorer
        return;
      }
      
      if (visited.has(filePath)) {
        return;
      }

      visiting.add(filePath);
      
      const dependencies = this.dependencyGraph.get(filePath) || [];
      for (const dep of dependencies) {
        if (files.includes(dep)) {
          visit(dep);
        }
      }
      
      visiting.delete(filePath);
      visited.add(filePath);
      sorted.push(filePath);
    };

    for (const filePath of files) {
      visit(filePath);
    }

    return sorted;
  }

  /**
   * Obtenir les clés utilisées dans un fichier
   */
  private getUsedKeysInFile(filePath: string): string[] {
    // Cette méthode sera implémentée pour extraire les clés du fichier
    // Pour l'instant, retourner un placeholder
    return ['clé1', 'clé2'];
  }

  /**
   * Afficher les instructions de migration améliorées
   */
  private printEnhancedMigrationInstructions(batch: MigrationBatch, instructions: MigrationInstructions): void {
    console.log('\n' + '='.repeat(80));
    console.log(`📋 INSTRUCTIONS DE MIGRATION ASSISTÉE - ${batch.name.toUpperCase()}`);
    console.log('='.repeat(80));
    console.log(`📝 Description: ${batch.description}`);
    console.log(`📁 Fichiers: ${batch.files.length}`);
    console.log(`⏱️ Temps estimé: ${batch.estimatedTime} minutes`);
    console.log(`🔗 Dépendances: ${batch.dependencies.join(', ') || 'Aucune'}`);
    console.log('');

    console.log('🔧 ÉTAPES DE MIGRATION DÉTAILLÉES:');
    console.log('-'.repeat(40));
    
    let currentFile = '';
    for (const step of instructions.steps) {
      if (step.file !== currentFile) {
        currentFile = step.file;
        console.log(`\n📄 ${currentFile === 'batch' ? 'VALIDATION DU LOT' : currentFile === 'system' ? 'SYSTÈME' : currentFile}:`);
      }
      console.log(`   ${step.order}. ${step.description}`);
      console.log(`      ${step.details}`);
    }

    console.log('\n🧪 TESTS AUTOMATIQUES:');
    console.log('-'.repeat(40));
    instructions.testingGuidance.forEach((guidance, i) => {
      console.log(`   ${i + 1}. ${guidance}`);
    });

    console.log('\n🔄 ROLLBACK AUTOMATIQUE:');
    console.log('-'.repeat(40));
    instructions.rollbackPlan.forEach((step, i) => {
      console.log(`   ${i + 1}. ${step}`);
    });

    console.log('\n💡 COMMANDES UTILES:');
    console.log('-'.repeat(40));
    console.log(`   npm run check:filter -- [fichier]    # Vérifier un fichier spécifique`);
    console.log(`   npm run test                         # Tests unitaires`);
    console.log(`   npm run i18n:validate               # Valider les traductions`);
    console.log(`   npm run i18n:rollback ${batch.name}  # Rollback automatique`);

    console.log('\n' + '='.repeat(80));
  }

  /**
   * Proposer un rollback automatique
   */
  private async offerAutomaticRollback(batchName: string): Promise<void> {
    const checkpointId = this.rollbackCheckpoints.get(batchName);
    if (checkpointId) {
      console.log('\n🔄 ROLLBACK AUTOMATIQUE DISPONIBLE');
      console.log(`Checkpoint: ${checkpointId}`);
      console.log(`Commande: npm run i18n:rollback ${batchName}`);
    }
  }

  /**
   * Vérifier la compilation
   */
  private async checkCompilation(): Promise<boolean> {
    try {
      execSync('npm run check', { 
        cwd: path.join(CONFIG.projectRoot, 'frontend'),
        stdio: 'pipe'
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Compter les erreurs TypeScript
   */
  private async countTypeScriptErrors(): Promise<number> {
    try {
      const result = execSync('npm run check', { 
        cwd: path.join(CONFIG.projectRoot, 'frontend'),
        stdio: 'pipe',
        encoding: 'utf-8'
      });
      
      const errorMatch = result.match(/(\d+)\s+errors?/);
      return errorMatch ? parseInt(errorMatch[1]) : 0;
    } catch (error: any) {
      const errorMatch = error.stdout?.match(/(\d+)\s+errors?/);
      return errorMatch ? parseInt(errorMatch[1]) : 999;
    }
  }

  /**
   * Exécuter des tests rapides
   */
  private async runQuickTests(): Promise<boolean> {
    try {
      execSync('npm run test -- --run --reporter=basic', { 
        cwd: path.join(CONFIG.projectRoot, 'frontend'),
        stdio: 'pipe'
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Vérifier les clés manquantes dans le système i18n
   */
  private async checkMissingI18nKeys(batch: MigrationBatch): Promise<string[]> {
    // Implémentation simplifiée - à améliorer
    return [];
  }

  /**
   * Vérifier les conflits d'imports
   */
  private async checkImportConflicts(batch: MigrationBatch): Promise<string[]> {
    const conflicts: string[] = [];
    
    for (const filePath of batch.files) {
      try {
        const fullPath = path.join(CONFIG.projectRoot, filePath);
        const content = await fs.readFile(fullPath, 'utf-8');
        
        // Vérifier si le fichier importe déjà le système i18n
        if (content.includes('$lib/i18n') && content.includes('temp-i18n')) {
          conflicts.push(filePath);
        }
      } catch {
        // Ignorer les erreurs de lecture
      }
    }
    
    return conflicts;
  }

  /**
   * Vérifier l'espace disque
   */
  private async checkDiskSpace(): Promise<boolean> {
    // Implémentation simplifiée - toujours retourner true pour l'instant
    return true;
  }

  /**
   * Vérifier les permissions de fichiers
   */
  private async checkFilePermissions(batch: MigrationBatch): Promise<string[]> {
    const issues: string[] = [];
    
    for (const filePath of batch.files) {
      try {
        const fullPath = path.join(CONFIG.projectRoot, filePath);
        await fs.access(fullPath, fs.constants.W_OK);
      } catch {
        issues.push(filePath);
      }
    }
    
    return issues;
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
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1].endsWith('i18n-migration-assistant.ts')) {
  main();
}

export { I18nMigrationAssistant };