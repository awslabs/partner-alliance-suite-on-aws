import { BackupManager } from './backup-manager.js';
import { TranslationFileManager } from './file-manager.js';
import type { BackupInfo } from '../../types/translation-types';

/**
 * Gestionnaire de rollback pour les opérations de traduction
 * Permet d'annuler les opérations en cas d'erreur
 */
export class RollbackManager {
  private backupManager: BackupManager;
  private fileManager: TranslationFileManager;

  constructor() {
    this.backupManager = new BackupManager();
    this.fileManager = new TranslationFileManager();
  }

  /**
   * Effectue un rollback vers une sauvegarde spécifique
   */
  async rollbackToBackup(backupId: string): Promise<void> {
    try {
      console.log(`🔄 Rollback vers la sauvegarde: ${backupId}`);
      
      // Vérifier que la sauvegarde existe et est valide
      const backupInfo = await this.backupManager.getBackupInfo(backupId);
      if (!backupInfo) {
        throw new Error(`Sauvegarde non trouvée: ${backupId}`);
      }

      const isValid = await this.backupManager.verifyBackupIntegrity(backupId);
      if (!isValid) {
        throw new Error(`Sauvegarde corrompue: ${backupId}`);
      }

      console.log(`📋 Informations de la sauvegarde:`);
      console.log(`   - Opération: ${backupInfo.operation}`);
      console.log(`   - Date: ${backupInfo.timestamp.toLocaleString()}`);
      console.log(`   - Fichiers: ${backupInfo.files.length}`);

      // Créer une sauvegarde de l'état actuel avant le rollback
      const preRollbackBackup = await this.backupManager.createBackup(`pre_rollback_${backupId}`);
      console.log(`💾 Sauvegarde pré-rollback créée: ${preRollbackBackup}`);

      // Effectuer la restauration
      await this.backupManager.restoreFromBackup(backupId);

      console.log(`✅ Rollback terminé avec succès`);
      console.log(`🔄 Pour annuler ce rollback: utiliser la sauvegarde ${preRollbackBackup}`);

    } catch (error: any) {
      console.error(`❌ Erreur lors du rollback:`, error.message);
      throw error;
    }
  }

  /**
   * Liste les sauvegardes disponibles pour rollback
   */
  async listAvailableBackups(): Promise<BackupInfo[]> {
    try {
      const backups = await this.backupManager.listBackups();
      
      if (backups.length === 0) {
        console.log('ℹ️ Aucune sauvegarde disponible pour rollback');
        return [];
      }

      console.log(`📋 Sauvegardes disponibles (${backups.length}):`);
      console.log('═'.repeat(80));
      
      backups.forEach((backup, index) => {
        const age = this.getBackupAge(backup.timestamp);
        console.log(`${index + 1}. ${backup.id}`);
        console.log(`   📅 ${backup.timestamp.toLocaleString()} (${age})`);
        console.log(`   🔧 Opération: ${backup.operation}`);
        console.log(`   📁 Fichiers: ${backup.files.length}`);
        console.log('');
      });

      return backups;

    } catch (error: any) {
      console.error(`❌ Erreur lors de la liste des sauvegardes:`, error.message);
      return [];
    }
  }

  /**
   * Trouve la dernière sauvegarde pour une opération spécifique
   */
  async findLastBackupForOperation(operation: string): Promise<BackupInfo | null> {
    try {
      const backups = await this.backupManager.listBackups();
      
      // Filtrer par opération et prendre la plus récente
      const operationBackups = backups.filter(backup => 
        backup.operation === operation || backup.operation.includes(operation)
      );

      if (operationBackups.length === 0) {
        return null;
      }

      // Les sauvegardes sont déjà triées par date décroissante
      return operationBackups[0];

    } catch (error: any) {
      console.error(`❌ Erreur lors de la recherche de sauvegarde:`, error.message);
      return null;
    }
  }

  /**
   * Effectue un rollback automatique de la dernière opération
   */
  async rollbackLastOperation(): Promise<void> {
    try {
      const backups = await this.backupManager.listBackups();
      
      if (backups.length === 0) {
        throw new Error('Aucune sauvegarde disponible pour rollback');
      }

      // Exclure les sauvegardes de rollback pour éviter les boucles
      const nonRollbackBackups = backups.filter(backup => 
        !backup.operation.includes('rollback') && 
        !backup.operation.includes('pre_rollback')
      );

      if (nonRollbackBackups.length === 0) {
        throw new Error('Aucune sauvegarde d\'opération normale disponible');
      }

      const lastBackup = nonRollbackBackups[0];
      console.log(`🔄 Rollback automatique de la dernière opération: ${lastBackup.operation}`);
      
      await this.rollbackToBackup(lastBackup.id);

    } catch (error: any) {
      console.error(`❌ Erreur lors du rollback automatique:`, error.message);
      throw error;
    }
  }

  /**
   * Valide qu'un rollback est sûr à effectuer
   */
  async validateRollbackSafety(backupId: string): Promise<{
    isSafe: boolean;
    warnings: string[];
    errors: string[];
  }> {
    const warnings: string[] = [];
    const errors: string[] = [];

    try {
      // Vérifier que la sauvegarde existe
      const backupInfo = await this.backupManager.getBackupInfo(backupId);
      if (!backupInfo) {
        errors.push(`Sauvegarde non trouvée: ${backupId}`);
        return { isSafe: false, warnings, errors };
      }

      // Vérifier l'intégrité
      const isValid = await this.backupManager.verifyBackupIntegrity(backupId);
      if (!isValid) {
        errors.push(`Sauvegarde corrompue ou incomplète: ${backupId}`);
      }

      // Vérifier l'âge de la sauvegarde
      const age = Date.now() - backupInfo.timestamp.getTime();
      const ageInHours = age / (1000 * 60 * 60);
      
      if (ageInHours > 24) {
        warnings.push(`Sauvegarde ancienne (${Math.round(ageInHours)}h). Vérifier la pertinence du rollback.`);
      }

      // Vérifier s'il y a eu des modifications depuis
      const recentBackups = await this.backupManager.listBackups();
      const newerBackups = recentBackups.filter(backup => 
        backup.timestamp > backupInfo.timestamp &&
        !backup.operation.includes('rollback')
      );

      if (newerBackups.length > 0) {
        warnings.push(`${newerBackups.length} opération(s) plus récente(s) seront perdues lors du rollback.`);
      }

      return {
        isSafe: errors.length === 0,
        warnings,
        errors
      };

    } catch (error: any) {
      errors.push(`Erreur lors de la validation: ${error.message}`);
      return { isSafe: false, warnings, errors };
    }
  }

  // Méthodes privées

  private getBackupAge(timestamp: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - timestamp.getTime();
    
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays > 0) {
      return `il y a ${diffDays} jour${diffDays > 1 ? 's' : ''}`;
    } else if (diffHours > 0) {
      return `il y a ${diffHours} heure${diffHours > 1 ? 's' : ''}`;
    } else if (diffMinutes > 0) {
      return `il y a ${diffMinutes} minute${diffMinutes > 1 ? 's' : ''}`;
    } else {
      return 'à l\'instant';
    }
  }
}