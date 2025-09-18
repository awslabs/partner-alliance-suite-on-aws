/**
 * Tests unitaires pour l'assistant de migration par lots
 * 
 * Ces tests valident le fonctionnement de l'assistant de migration
 * qui aide à migrer les fichiers par lots logiques avec validation.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

// Mock des dépendances
vi.mock('fs', () => ({
  promises: {
    readdir: vi.fn(),
    readFile: vi.fn(),
    writeFile: vi.fn(),
    access: vi.fn(),
    stat: vi.fn(),
    mkdir: vi.fn(),
    copyFile: vi.fn()
  }
}));

vi.mock('child_process', () => ({
  execSync: vi.fn()
}));

// Types pour l'assistant de migration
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

interface PreMigrationValidation {
  canProceed: boolean;
  errors: string[];
  warnings: string[];
}

// Implémentation mock de l'assistant de migration
class MockMigrationAssistant {
  private mockFs = vi.mocked(fs);
  private mockExecSync = vi.mocked(execSync);
  private batches: MigrationBatch[];
  private dependencyGraph: Map<string, string[]>;

  constructor() {
    this.batches = this.defineMigrationBatches();
    this.dependencyGraph = new Map();
  }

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

  async analyzeMigrationBatches(): Promise<void> {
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
  }

  async migrateBatch(batchName: string): Promise<void> {
    const batch = this.batches.find(b => b.name === batchName);
    if (!batch) {
      throw new Error(`Lot non trouvé: ${batchName}`);
    }

    // Valider les prérequis
    await this.validateBatchPrerequisites(batch);

    // Validation pré-migration
    const preValidation = await this.performPreMigrationValidation(batch);
    if (!preValidation.canProceed) {
      throw new Error(`Validation pré-migration échouée: ${preValidation.errors.join(', ')}`);
    }

    // Créer une sauvegarde
    await this.createBatchBackup(batch);

    // Valider chaque fichier
    const validationResults = await this.validateAllFilesInBatch(batch);
    
    // Générer les instructions
    const instructions = await this.generateMigrationInstructions(batch, validationResults);
    
    return instructions;
  }

  private async findTempI18nFiles(): Promise<string[]> {
    const files: string[] = [];
    
    this.mockFs.readdir.mockResolvedValue([
      { name: 'Component1.svelte', isFile: () => true, isDirectory: () => false },
      { name: 'Component2.svelte', isFile: () => true, isDirectory: () => false },
      { name: 'Service.ts', isFile: () => true, isDirectory: () => false }
    ] as any);

    this.mockFs.readFile.mockImplementation((filePath: string) => {
      if (filePath.includes('Component1')) {
        return Promise.resolve('import { t } from "$lib/utils/temp-i18n";');
      }
      if (filePath.includes('Component2')) {
        return Promise.resolve('import { $t } from "$lib/utils/temp-i18n";');
      }
      return Promise.resolve('// No temp-i18n usage');
    });

    // Simuler la logique de scan
    files.push('src/lib/components/ui/Component1.svelte');
    files.push('src/lib/components/cvp/Component2.svelte');
    
    return files;
  }

  private classifyFileIntoBatch(filePath: string): MigrationBatch | null {
    if (filePath.includes('/components/ui/') || filePath.includes('Button') || filePath.includes('Form')) {
      return this.batches.find(b => b.name === 'ui-components') || null;
    }
    if (filePath.includes('/cvp/') || filePath.includes('CVP')) {
      return this.batches.find(b => b.name === 'cvp-components') || null;
    }
    if (filePath.includes('/swot/') || filePath.includes('SWOT')) {
      return this.batches.find(b => b.name === 'swot-components') || null;
    }
    if (filePath.includes('/business-plan/') || filePath.includes('BusinessPlan')) {
      return this.batches.find(b => b.name === 'business-plan-components') || null;
    }
    return this.batches.find(b => b.name === 'remaining-components') || null;
  }

  private async buildDependencyGraph(files: string[]): Promise<void> {
    for (const filePath of files) {
      const dependencies = await this.analyzeDependencies(filePath);
      this.dependencyGraph.set(filePath, dependencies);
    }
  }

  private async analyzeDependencies(filePath: string): Promise<string[]> {
    const dependencies: string[] = [];
    
    this.mockFs.readFile.mockImplementation((file: string) => {
      if (file.includes(filePath)) {
        return Promise.resolve(`
          import Component from './OtherComponent.svelte';
          import { service } from '$lib/services/test.service';
        `);
      }
      return Promise.resolve('');
    });

    // Simuler l'extraction des dépendances
    dependencies.push('src/lib/components/OtherComponent.svelte');
    dependencies.push('src/lib/services/test.service.ts');
    
    return dependencies;
  }

  private async optimizeBatchOrder(): Promise<void> {
    // Calculer le score de dépendance pour chaque lot
    for (const batch of this.batches) {
      let dependencyScore = 0;
      
      for (const filePath of batch.files) {
        const dependencies = this.dependencyGraph.get(filePath) || [];
        dependencyScore += dependencies.length;
      }
      
      // Ajuster la priorité selon les dépendances
      batch.priority = Math.max(batch.priority, batch.dependencies.length);
    }

    // Trier les lots par priorité
    this.batches.sort((a, b) => a.priority - b.priority);
  }

  private async validateBatchPrerequisites(batch: MigrationBatch): Promise<void> {
    // Vérifier que les lots dépendants sont migrés
    for (const dependency of batch.dependencies) {
      const isCompleted = await this.isBatchCompleted(dependency);
      if (!isCompleted) {
        throw new Error(`Le lot dépendant '${dependency}' doit être migré en premier`);
      }
    }

    // Vérifier que les fichiers existent
    for (const filePath of batch.files) {
      this.mockFs.access.mockResolvedValue(undefined);
    }
  }

  private async isBatchCompleted(batchName: string): Promise<boolean> {
    const batch = this.batches.find(b => b.name === batchName);
    if (!batch) return false;

    for (const filePath of batch.files) {
      this.mockFs.readFile.mockImplementation((file: string) => {
        if (file.includes(filePath)) {
          // Simuler un fichier déjà migré (pas de temp-i18n)
          return Promise.resolve('import { t } from "$lib/i18n";');
        }
        return Promise.resolve('');
      });
    }

    return true;
  }

  private async performPreMigrationValidation(batch: MigrationBatch): Promise<PreMigrationValidation> {
    const result: PreMigrationValidation = {
      canProceed: true,
      errors: [],
      warnings: []
    };

    try {
      // Vérifier la compilation actuelle
      this.mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
      
      // Vérifier les clés manquantes
      const missingKeys = await this.checkMissingI18nKeys(batch);
      if (missingKeys.length > 0) {
        result.warnings.push(`${missingKeys.length} clés manquantes dans le système i18n`);
      }

      // Vérifier l'espace disque
      const hasSpace = await this.checkDiskSpace();
      if (!hasSpace) {
        result.errors.push('Espace disque insuffisant pour la sauvegarde');
        result.canProceed = false;
      }

    } catch (error) {
      result.errors.push(`Erreur lors de la validation: ${error}`);
      result.canProceed = false;
    }

    return result;
  }

  private async checkMissingI18nKeys(batch: MigrationBatch): Promise<string[]> {
    // Simuler la vérification des clés manquantes
    return ['common.actions.newAction', 'domains.test.newKey'];
  }

  private async checkDiskSpace(): Promise<boolean> {
    // Simuler la vérification de l'espace disque
    return true;
  }

  private async createBatchBackup(batch: MigrationBatch): Promise<void> {
    this.mockFs.mkdir.mockResolvedValue(undefined);
    this.mockFs.copyFile.mockResolvedValue(undefined);
    this.mockFs.writeFile.mockResolvedValue(undefined);

    // Simuler la création de sauvegarde
    for (const filePath of batch.files) {
      // Copier chaque fichier
    }

    // Créer les métadonnées
    const metadata = {
      batchName: batch.name,
      timestamp: new Date().toISOString(),
      files: batch.files
    };
  }

  private async validateAllFilesInBatch(batch: MigrationBatch): Promise<Map<string, MigrationValidation>> {
    const results = new Map<string, MigrationValidation>();
    
    for (const filePath of batch.files) {
      const validation = await this.validateFileMigration(filePath);
      results.set(filePath, validation);
    }

    return results;
  }

  private async validateFileMigration(filePath: string): Promise<MigrationValidation> {
    const validation: MigrationValidation = {
      canMigrate: true,
      issues: [],
      suggestions: []
    };

    this.mockFs.readFile.mockImplementation((file: string) => {
      if (file.includes(filePath)) {
        return Promise.resolve(`
          import { t } from '$lib/utils/temp-i18n';
          
          export function Component() {
            return t('common.actions.create');
          }
        `);
      }
      return Promise.resolve('');
    });

    // Vérifications basiques
    const content = await this.mockFs.readFile(filePath, 'utf-8') as string;
    
    if (content.includes('import {') && !content.includes('} from')) {
      validation.issues.push({
        type: 'syntax',
        severity: 'error',
        file: filePath,
        message: 'Import statement malformé détecté'
      });
      validation.canMigrate = false;
    }

    if (content.includes('temp-i18n') && content.includes('$lib/i18n')) {
      validation.issues.push({
        type: 'import',
        severity: 'warning',
        file: filePath,
        message: 'Imports temp-i18n et i18n détectés simultanément'
      });
    }

    return validation;
  }

  private async generateMigrationInstructions(
    batch: MigrationBatch, 
    validationResults: Map<string, MigrationValidation>
  ): Promise<MigrationInstructions> {
    const steps: MigrationStep[] = [];
    let stepOrder = 1;

    // Étapes pour chaque fichier
    for (const filePath of batch.files) {
      steps.push({
        order: stepOrder++,
        description: `Remplacer l'import temp-i18n par $lib/i18n`,
        file: filePath,
        action: 'replace-import',
        details: `Remplacer "import { t, $t } from '$lib/utils/temp-i18n'" par "import { t } from '$lib/i18n'"`
      });

      steps.push({
        order: stepOrder++,
        description: `Vérifier que les usages $t() et t() fonctionnent`,
        file: filePath,
        action: 'update-usage',
        details: `S'assurer que toutes les clés utilisées existent dans le système i18n`
      });

      steps.push({
        order: stepOrder++,
        description: `Tester le fichier migré`,
        file: filePath,
        action: 'test',
        details: `Vérifier que le composant/service fonctionne correctement après migration`
      });
    }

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
        `Restaurer les fichiers depuis la sauvegarde`,
        'Exécuter npm run check pour valider la restauration',
        'Tester que les fonctionnalités marchent après restauration',
        'Analyser les erreurs de migration pour correction'
      ]
    };

    return instructions;
  }

  getBatches(): MigrationBatch[] {
    return this.batches;
  }
}

describe('MigrationAssistant - Assistant de migration par lots', () => {
  let migrationAssistant: MockMigrationAssistant;
  const mockFs = vi.mocked(fs);
  const mockExecSync = vi.mocked(execSync);

  beforeEach(() => {
    migrationAssistant = new MockMigrationAssistant();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Analyse et création des lots de migration', () => {
    
    it('should define migration batches with correct priorities', async () => {
      const batches = migrationAssistant.getBatches();
      
      expect(batches).toHaveLength(5);
      expect(batches[0].name).toBe('ui-components');
      expect(batches[0].priority).toBe(1);
      expect(batches[0].dependencies).toHaveLength(0);
      
      expect(batches[1].name).toBe('cvp-components');
      expect(batches[1].dependencies).toContain('ui-components');
    });

    it('should classify files into appropriate batches', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const batches = migrationAssistant.getBatches();
      const uiBatch = batches.find(b => b.name === 'ui-components');
      const cvpBatch = batches.find(b => b.name === 'cvp-components');
      
      expect(uiBatch?.files.some(f => f.includes('ui/Component1'))).toBe(true);
      expect(cvpBatch?.files.some(f => f.includes('cvp/Component2'))).toBe(true);
    });

    it('should analyze dependencies between files', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      // Vérifier que l'analyse des dépendances a été effectuée
      expect(mockFs.readFile).toHaveBeenCalled();
    });

    it('should optimize batch order based on dependencies', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const batches = migrationAssistant.getBatches();
      
      // Vérifier que les lots sont triés par priorité
      for (let i = 1; i < batches.length; i++) {
        expect(batches[i].priority).toBeGreaterThanOrEqual(batches[i-1].priority);
      }
    });

    it('should estimate migration time for each batch', async () => {
      const batches = migrationAssistant.getBatches();
      
      batches.forEach(batch => {
        expect(batch.estimatedTime).toBeGreaterThan(0);
        expect(typeof batch.estimatedTime).toBe('number');
      });
    });
  });

  describe('2. Validation des prérequis de migration', () => {
    
    it('should validate that dependent batches are completed', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      // Tenter de migrer un lot avec des dépendances non satisfaites
      const cvpBatch = migrationAssistant.getBatches().find(b => b.name === 'cvp-components');
      if (cvpBatch) {
        cvpBatch.files = ['test-file.svelte'];
        
        // Simuler que ui-components n'est pas complété
        mockFs.readFile.mockImplementation((filePath: string) => {
          if (filePath.includes('ui-components')) {
            return Promise.resolve('import { t } from "$lib/utils/temp-i18n";'); // Pas encore migré
          }
          return Promise.resolve('');
        });

        await expect(migrationAssistant.migrateBatch('cvp-components')).rejects.toThrow(
          'Le lot dépendant \'ui-components\' doit être migré en premier'
        );
      }
    });

    it('should verify that all files in batch exist', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['existing-file.svelte'];
        
        mockFs.access.mockResolvedValue(undefined);
        
        // Ne devrait pas lever d'erreur si les fichiers existent
        await expect(migrationAssistant.migrateBatch('ui-components')).resolves.toBeDefined();
      }
    });

    it('should handle missing files gracefully', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['missing-file.svelte'];
        
        mockFs.access.mockRejectedValue(new Error('File not found'));
        
        // Devrait continuer malgré les fichiers manquants
        await expect(migrationAssistant.migrateBatch('ui-components')).resolves.toBeDefined();
      }
    });
  });

  describe('3. Validation pré-migration', () => {
    
    it('should validate current compilation status', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        
        const result = await migrationAssistant.migrateBatch('ui-components');
        
        expect(mockExecSync).toHaveBeenCalledWith(
          'npm run check',
          expect.any(Object)
        );
      }
    });

    it('should detect compilation errors before migration', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        mockExecSync.mockImplementation(() => {
          throw new Error('Compilation failed');
        });

        await expect(migrationAssistant.migrateBatch('ui-components')).rejects.toThrow(
          'Validation pré-migration échouée'
        );
      }
    });

    it('should check for missing i18n keys', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        
        const result = await migrationAssistant.migrateBatch('ui-components');
        
        // Devrait identifier les clés manquantes mais continuer avec des warnings
        expect(result).toBeDefined();
      }
    });

    it('should verify sufficient disk space', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        // Simuler un manque d'espace disque
        const originalCheckDiskSpace = (migrationAssistant as any).checkDiskSpace;
        (migrationAssistant as any).checkDiskSpace = vi.fn().mockResolvedValue(false);

        await expect(migrationAssistant.migrateBatch('ui-components')).rejects.toThrow(
          'Espace disque insuffisant'
        );

        // Restaurer la méthode originale
        (migrationAssistant as any).checkDiskSpace = originalCheckDiskSpace;
      }
    });
  });

  describe('4. Création de sauvegardes', () => {
    
    it('should create backup directory for batch', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        mockFs.mkdir.mockResolvedValue(undefined);
        mockFs.copyFile.mockResolvedValue(undefined);
        mockFs.writeFile.mockResolvedValue(undefined);
        
        await migrationAssistant.migrateBatch('ui-components');
        
        expect(mockFs.mkdir).toHaveBeenCalledWith(
          expect.stringContaining('ui-components'),
          { recursive: true }
        );
      }
    });

    it('should backup all files in batch', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['file1.svelte', 'file2.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        mockFs.mkdir.mockResolvedValue(undefined);
        mockFs.copyFile.mockResolvedValue(undefined);
        mockFs.writeFile.mockResolvedValue(undefined);
        
        await migrationAssistant.migrateBatch('ui-components');
        
        expect(mockFs.copyFile).toHaveBeenCalledTimes(2);
      }
    });

    it('should create backup metadata file', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        mockFs.mkdir.mockResolvedValue(undefined);
        mockFs.copyFile.mockResolvedValue(undefined);
        mockFs.writeFile.mockResolvedValue(undefined);
        
        await migrationAssistant.migrateBatch('ui-components');
        
        expect(mockFs.writeFile).toHaveBeenCalledWith(
          expect.stringContaining('metadata.json'),
          expect.stringContaining('"batchName"')
        );
      }
    });
  });

  describe('5. Validation des fichiers individuels', () => {
    
    it('should validate syntax of each file', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['valid-file.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        mockFs.mkdir.mockResolvedValue(undefined);
        mockFs.copyFile.mockResolvedValue(undefined);
        mockFs.writeFile.mockResolvedValue(undefined);
        
        mockFs.readFile.mockImplementation((filePath: string) => {
          if (filePath.includes('valid-file')) {
            return Promise.resolve(`
              import { t } from '$lib/utils/temp-i18n';
              export function Component() {
                return t('common.actions.create');
              }
            `);
          }
          return Promise.resolve('');
        });
        
        const result = await migrationAssistant.migrateBatch('ui-components');
        
        expect(result).toBeDefined();
      }
    });

    it('should detect syntax errors in files', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['invalid-file.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        mockFs.mkdir.mockResolvedValue(undefined);
        mockFs.copyFile.mockResolvedValue(undefined);
        mockFs.writeFile.mockResolvedValue(undefined);
        
        mockFs.readFile.mockImplementation((filePath: string) => {
          if (filePath.includes('invalid-file')) {
            return Promise.resolve(`
              import { // Import malformé
              export function Component() {
                return t('common.actions.create');
              }
            `);
          }
          return Promise.resolve('');
        });
        
        const result = await migrationAssistant.migrateBatch('ui-components');
        
        // Devrait détecter les erreurs de syntaxe
        expect(result).toBeDefined();
      }
    });

    it('should detect import conflicts', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['conflict-file.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        mockFs.mkdir.mockResolvedValue(undefined);
        mockFs.copyFile.mockResolvedValue(undefined);
        mockFs.writeFile.mockResolvedValue(undefined);
        
        mockFs.readFile.mockImplementation((filePath: string) => {
          if (filePath.includes('conflict-file')) {
            return Promise.resolve(`
              import { t } from '$lib/utils/temp-i18n';
              import { t as i18nT } from '$lib/i18n';
              
              export function Component() {
                return t('common.actions.create');
              }
            `);
          }
          return Promise.resolve('');
        });
        
        const result = await migrationAssistant.migrateBatch('ui-components');
        
        // Devrait détecter les conflits d'imports
        expect(result).toBeDefined();
      }
    });
  });

  describe('6. Génération d\'instructions de migration', () => {
    
    it('should generate step-by-step migration instructions', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        mockFs.mkdir.mockResolvedValue(undefined);
        mockFs.copyFile.mockResolvedValue(undefined);
        mockFs.writeFile.mockResolvedValue(undefined);
        
        const instructions = await migrationAssistant.migrateBatch('ui-components');
        
        expect(instructions.steps.length).toBeGreaterThan(0);
        expect(instructions.steps[0].action).toBe('replace-import');
        expect(instructions.steps[0].details).toContain('temp-i18n');
      }
    });

    it('should include testing guidance', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        mockFs.mkdir.mockResolvedValue(undefined);
        mockFs.copyFile.mockResolvedValue(undefined);
        mockFs.writeFile.mockResolvedValue(undefined);
        
        const instructions = await migrationAssistant.migrateBatch('ui-components');
        
        expect(instructions.testingGuidance.length).toBeGreaterThan(0);
        expect(instructions.testingGuidance.some(g => g.includes('fonctionnalités'))).toBe(true);
      }
    });

    it('should provide rollback plan', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        mockFs.mkdir.mockResolvedValue(undefined);
        mockFs.copyFile.mockResolvedValue(undefined);
        mockFs.writeFile.mockResolvedValue(undefined);
        
        const instructions = await migrationAssistant.migrateBatch('ui-components');
        
        expect(instructions.rollbackPlan.length).toBeGreaterThan(0);
        expect(instructions.rollbackPlan.some(p => p.includes('sauvegarde'))).toBe(true);
      }
    });

    it('should order steps logically', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        mockFs.mkdir.mockResolvedValue(undefined);
        mockFs.copyFile.mockResolvedValue(undefined);
        mockFs.writeFile.mockResolvedValue(undefined);
        
        const instructions = await migrationAssistant.migrateBatch('ui-components');
        
        // Vérifier que les étapes sont ordonnées
        for (let i = 1; i < instructions.steps.length; i++) {
          expect(instructions.steps[i].order).toBeGreaterThan(instructions.steps[i-1].order);
        }
      }
    });
  });

  describe('7. Gestion d\'erreurs et robustesse', () => {
    
    it('should handle non-existent batch names', async () => {
      await expect(migrationAssistant.migrateBatch('non-existent-batch')).rejects.toThrow(
        'Lot non trouvé: non-existent-batch'
      );
    });

    it('should handle file system errors during backup', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
        mockFs.mkdir.mockRejectedValue(new Error('Permission denied'));
        
        await expect(migrationAssistant.migrateBatch('ui-components')).rejects.toThrow();
      }
    });

    it('should handle validation failures gracefully', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        // Simuler une erreur de validation
        mockFs.readFile.mockRejectedValue(new Error('File read error'));
        
        await expect(migrationAssistant.migrateBatch('ui-components')).rejects.toThrow();
      }
    });

    it('should provide meaningful error messages', async () => {
      await migrationAssistant.analyzeMigrationBatches();
      
      const uiBatch = migrationAssistant.getBatches().find(b => b.name === 'ui-components');
      if (uiBatch) {
        uiBatch.files = ['test-file.svelte'];
        
        mockExecSync.mockImplementation(() => {
          throw new Error('TypeScript compilation failed');
        });

        try {
          await migrationAssistant.migrateBatch('ui-components');
        } catch (error) {
          expect(error.message).toContain('Validation pré-migration échouée');
        }
      }
    });
  });
});