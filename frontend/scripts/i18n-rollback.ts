#!/usr/bin/env node

/**
 * Service de rollback automatique pour la migration i18n
 * 
 * Ce script permet de revenir en arrière automatiquement en cas d'erreur
 * lors de la migration par lots.
 * 
 * Usage:
 *   npm run i18n:rollback <batch-name>
 *   npm run i18n:rollback <checkpoint-id>
 *   npm run i18n:rollback -- --list-checkpoints
 */

import { promises as fs } from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

// Configuration
const CONFIG = {
  projectRoot: process.cwd(),
  backupDir: path.join(process.cwd(), '.i18n-migration-batches'),
  checkpointsDir: path.join(process.cwd(), '.i18n-migration-batches', 'checkpoints'),
  logFile: 'i18n-rollback.log'
};

// Types
interface CheckpointMetadata {
  checkpointId: string;
  batchName: string;
  timestamp: string;
  files: string[];
  projectState: any;
}

interface RollbackResult {
  success: boolean;
  restoredFiles: string[];
  errors: string[];
  validationResults: {
    compilation: boolean;
    tests: boolean;
  };
}

class I18nRollbackService {
  private logger: (message: string, level?: 'info' | 'warn' | 'error') => void;

  constructor() {
    this.logger = (message: string, level: 'info' | 'warn' | 'error' = 'info') => {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
      console.log(logMessage);
      
      fs.appendFile(CONFIG.logFile, logMessage + '\n').catch(console.error);
    };
  }

  /**
   * Point d'entrée principal du rollback
   */
  async performRollback(
    identifier: string, 
    options: { listCheckpoints?: boolean; force?: boolean } = {}
  ): Promise<void> {
    this.logger('🔄 Début du rollback automatique');

    try {
      if (options.listCheckpoints) {
        await this.listAvailableCheckpoints();
        return;
      }

      // Trouver le checkpoint
      const checkpoint = await this.findCheckpoint(identifier);
      if (!checkpoint) {
        throw new Error(`Checkpoint non trouvé: ${identifier}`);
      }

      this.logger(`📸 Rollback vers checkpoint: ${checkpoint.checkpointId}`);

      // Effectuer le rollback
      const result = await this.executeRollback(checkpoint, options.force || false);

      // Valider le rollback
      await this.validateRollback(result);

      // Afficher le résumé
      this.printRollbackSummary(result);

      this.logger('✅ Rollback terminé avec succès');

    } catch (error) {
      this.logger(`❌ Erreur lors du rollback: ${error}`, 'error');
      throw error;
    }
  }

  /**
   * Lister les checkpoints disponibles
   */
  private async listAvailableCheckpoints(): Promise<void> {
    this.logger('📋 Listing des checkpoints disponibles...');

    try {
      const checkpointDirs = await fs.readdir(CONFIG.checkpointsDir);
      
      console.log('\n' + '='.repeat(60));
      console.log('📸 CHECKPOINTS DISPONIBLES');
      console.log('='.repeat(60));

      for (const checkpointDir of checkpointDirs) {
        try {
          const metadataPath = path.join(CONFIG.checkpointsDir, checkpointDir, 'metadata.json');
          const metadataContent = await fs.readFile(metadataPath, 'utf-8');
          const metadata: CheckpointMetadata = JSON.parse(metadataContent);

          console.log(`\n🔖 ${metadata.checkpointId}`);
          console.log(`   Lot: ${metadata.batchName}`);
          console.log(`   Date: ${new Date(metadata.timestamp).toLocaleString('fr-FR')}`);
          console.log(`   Fichiers: ${metadata.files.length}`);
          console.log(`   Commande: npm run i18n:rollback ${metadata.batchName}`);
        } catch (error) {
          console.log(`\n❌ ${checkpointDir} (métadonnées corrompues)`);
        }
      }

      console.log('\n' + '='.repeat(60));
    } catch (error) {
      this.logger(`⚠️ Erreur lors du listing: ${error}`, 'warn');
    }
  }

  /**
   * Trouver un checkpoint par nom de lot ou ID
   */
  private async findCheckpoint(identifier: string): Promise<CheckpointMetadata | null> {
    try {
      const checkpointDirs = await fs.readdir(CONFIG.checkpointsDir);
      
      for (const checkpointDir of checkpointDirs) {
        try {
          const metadataPath = path.join(CONFIG.checkpointsDir, checkpointDir, 'metadata.json');
          const metadataContent = await fs.readFile(metadataPath, 'utf-8');
          const metadata: CheckpointMetadata = JSON.parse(metadataContent);

          // Correspondance par nom de lot ou ID de checkpoint
          if (metadata.batchName === identifier || metadata.checkpointId === identifier) {
            return metadata;
          }
        } catch {
          // Ignorer les checkpoints corrompus
          continue;
        }
      }
    } catch (error) {
      this.logger(`⚠️ Erreur lors de la recherche de checkpoint: ${error}`, 'warn');
    }

    return null;
  }

  /**
   * Exécuter le rollback
   */
  private async executeRollback(checkpoint: CheckpointMetadata, force: boolean): Promise<RollbackResult> {
    this.logger(`🔄 Exécution du rollback pour ${checkpoint.batchName}...`);

    const result: RollbackResult = {
      success: true,
      restoredFiles: [],
      errors: [],
      validationResults: {
        compilation: false,
        tests: false
      }
    };

    const checkpointDir = path.join(CONFIG.checkpointsDir, checkpoint.checkpointId);

    // Vérifier l'état actuel avant rollback
    if (!force) {
      const currentState = await this.captureCurrentState();
      const stateComparison = this.compareProjectStates(checkpoint.projectState, currentState);
      
      if (!stateComparison.safeToRollback) {
        throw new Error(`Rollback non sécurisé: ${stateComparison.reason}`);
      }
    }

    // Restaurer chaque fichier
    for (const filePath of checkpoint.files) {
      try {
        const backupFilePath = path.join(checkpointDir, filePath);
        const targetFilePath = path.join(CONFIG.projectRoot, filePath);

        // Vérifier que le fichier de sauvegarde existe
        await fs.access(backupFilePath);

        // Créer les dossiers nécessaires
        await fs.mkdir(path.dirname(targetFilePath), { recursive: true });

        // Restaurer le fichier
        await fs.copyFile(backupFilePath, targetFilePath);
        
        result.restoredFiles.push(filePath);
        this.logger(`✅ Restauré: ${filePath}`);

      } catch (error) {
        result.errors.push(`${filePath}: ${error}`);
        this.logger(`❌ Erreur restauration ${filePath}: ${error}`, 'error');
        result.success = false;
      }
    }

    return result;
  }

  /**
   * Valider le rollback
   */
  private async validateRollback(result: RollbackResult): Promise<void> {
    this.logger('🔍 Validation du rollback...');

    try {
      // Vérifier la compilation
      result.validationResults.compilation = await this.checkCompilation();
      if (result.validationResults.compilation) {
        this.logger('✅ Compilation validée');
      } else {
        this.logger('❌ Erreurs de compilation détectées', 'error');
        result.success = false;
      }

      // Vérifier les tests
      result.validationResults.tests = await this.runQuickTests();
      if (result.validationResults.tests) {
        this.logger('✅ Tests validés');
      } else {
        this.logger('⚠️ Certains tests échouent', 'warn');
      }

    } catch (error) {
      this.logger(`⚠️ Erreur lors de la validation: ${error}`, 'warn');
      result.success = false;
    }
  }

  /**
   * Capturer l'état actuel du projet
   */
  private async captureCurrentState(): Promise<any> {
    try {
      const compilation = await this.checkCompilation();
      const tsErrors = await this.countTypeScriptErrors();
      const tests = await this.runQuickTests();

      return {
        compilation,
        typeScriptErrors: tsErrors,
        tests,
        timestamp: new Date().toISOString()
      };
    } catch (error: unknown) {
      return {
        error: error instanceof Error ? error.toString() : String(error),
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Comparer les états du projet
   */
  private compareProjectStates(checkpointState: any, currentState: any): {safeToRollback: boolean, reason?: string} {
    // Vérifications de sécurité basiques
    
    // Si l'état actuel est meilleur que l'état du checkpoint, avertir
    if (currentState.compilation && !checkpointState.compilation) {
      return {
        safeToRollback: false,
        reason: 'Le projet compile actuellement mais pas dans le checkpoint'
      };
    }

    if (currentState.typeScriptErrors < checkpointState.typeScriptErrors) {
      return {
        safeToRollback: false,
        reason: 'Moins d\'erreurs TypeScript actuellement que dans le checkpoint'
      };
    }

    return { safeToRollback: true };
  }

  /**
   * Afficher le résumé du rollback
   */
  private printRollbackSummary(result: RollbackResult): void {
    console.log('\n' + '='.repeat(60));
    console.log('📊 RÉSUMÉ DU ROLLBACK');
    console.log('='.repeat(60));
    console.log(`✅ Succès: ${result.success ? 'Oui' : 'Non'}`);
    console.log(`📁 Fichiers restaurés: ${result.restoredFiles.length}`);
    console.log(`❌ Erreurs: ${result.errors.length}`);
    console.log(`🔨 Compilation: ${result.validationResults.compilation ? 'OK' : 'Erreur'}`);
    console.log(`🧪 Tests: ${result.validationResults.tests ? 'OK' : 'Erreur'}`);

    if (result.errors.length > 0) {
      console.log('\n❌ Erreurs rencontrées:');
      result.errors.forEach(error => console.log(`   - ${error}`));
    }

    if (result.restoredFiles.length > 0) {
      console.log('\n✅ Fichiers restaurés (échantillon):');
      result.restoredFiles.slice(0, 10).forEach(file => console.log(`   - ${file}`));
      if (result.restoredFiles.length > 10) {
        console.log(`   ... et ${result.restoredFiles.length - 10} autres`);
      }
    }

    console.log('\n💡 Prochaines étapes:');
    if (result.success) {
      console.log('   - Vérifier manuellement que tout fonctionne');
      console.log('   - Analyser les causes de l\'échec de migration');
      console.log('   - Corriger les problèmes avant nouvelle tentative');
    } else {
      console.log('   - Vérifier les erreurs de restauration');
      console.log('   - Restaurer manuellement les fichiers problématiques');
      console.log('   - Contacter le support si nécessaire');
    }

    console.log('='.repeat(60));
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
}

// Point d'entrée du script
async function main() {
  const args = process.argv.slice(2);
  const identifier = args.find(arg => !arg.startsWith('--'));
  const options = {
    listCheckpoints: args.includes('--list-checkpoints'),
    force: args.includes('--force')
  };

  if (!identifier && !options.listCheckpoints) {
    console.log('Usage:');
    console.log('  npm run i18n:rollback <batch-name>');
    console.log('  npm run i18n:rollback <checkpoint-id>');
    console.log('  npm run i18n:rollback -- --list-checkpoints');
    process.exit(1);
  }

  const rollbackService = new I18nRollbackService();
  
  try {
    await rollbackService.performRollback(identifier || '', options);
    process.exit(0);
  } catch (error) {
    console.error('❌ Échec du rollback:', error);
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1].endsWith('i18n-rollback.ts')) {
  main();
}

export { I18nRollbackService };