import { promises as fs } from 'fs';
import path from 'path';
import type { BackupInfo } from '../../types/translation-types';

/**
 * Gestionnaire de sauvegardes pour les fichiers de traduction
 * Crée des sauvegardes automatiques avant chaque opération de modification
 */
export class BackupManager {
  private readonly backupPath: string;
  private readonly maxBackups: number;
  private readonly maxAge: number; // en jours

  constructor(basePath?: string, maxBackups: number = 50, maxAge: number = 30) {
    const localesPath = basePath || path.join(process.cwd(), 'frontend/src/lib/i18n/locales');
    this.backupPath = path.join(path.dirname(localesPath), 'backups');
    this.maxBackups = maxBackups;
    this.maxAge = maxAge;
  }

  /**
   * Crée une sauvegarde complète avec timestamp
   */
  async createBackup(operation: string): Promise<string> {
    const timestamp = this.generateTimestamp();
    const backupId = `${timestamp}_${operation}`;
    const targetPath = path.join(this.backupPath, backupId);

    try {
      // Créer le répertoire de sauvegarde
      await this.ensureDirectoryExists(targetPath);

      // Copier tous les fichiers de traduction
      const localesPath = path.join(path.dirname(this.backupPath), 'locales');
      const files = await this.copyLocalesDirectory(localesPath, targetPath);

      // Créer le fichier de métadonnées
      const metadata: BackupInfo = {
        id: backupId,
        timestamp: new Date(),
        operation,
        files
      };

      await fs.writeFile(
        path.join(targetPath, 'backup-info.json'),
        JSON.stringify(metadata, null, 2),
        'utf-8'
      );

      console.log(`✅ Sauvegarde créée: ${backupId}`);
      
      // Nettoyer les anciennes sauvegardes
      await this.cleanOldBackups();

      return backupId;

    } catch (error: any) {
      console.error(`❌ Erreur lors de la création de la sauvegarde:`, error);
      throw new Error(`Impossible de créer la sauvegarde: ${error.message}`);
    }
  }

  /**
   * Restaure une sauvegarde spécifique
   */
  async restoreFromBackup(backupId: string): Promise<void> {
    const backupDir = path.join(this.backupPath, backupId);
    
    try {
      // Vérifier que la sauvegarde existe
      await fs.access(backupDir);

      // Lire les métadonnées
      const metadataPath = path.join(backupDir, 'backup-info.json');
      const metadataContent = await fs.readFile(metadataPath, 'utf-8');
      const metadata: BackupInfo = JSON.parse(metadataContent);

      // Créer une sauvegarde de l'état actuel avant restauration
      await this.createBackup(`restore_from_${backupId}`);

      // Restaurer les fichiers
      const localesPath = path.join(path.dirname(this.backupPath), 'locales');
      await this.restoreLocalesDirectory(backupDir, localesPath);

      console.log(`✅ Restauration terminée depuis: ${backupId}`);
      console.log(`📁 Fichiers restaurés: ${metadata.files.length}`);

    } catch (error: any) {
      console.error(`❌ Erreur lors de la restauration:`, error);
      throw new Error(`Impossible de restaurer la sauvegarde ${backupId}: ${error.message}`);
    }
  }

  /**
   * Liste toutes les sauvegardes disponibles
   */
  async listBackups(): Promise<BackupInfo[]> {
    try {
      await fs.access(this.backupPath);
    } catch {
      return []; // Aucune sauvegarde disponible
    }

    try {
      const entries = await fs.readdir(this.backupPath, { withFileTypes: true });
      const backups: BackupInfo[] = [];

      for (const entry of entries) {
        if (entry.isDirectory()) {
          try {
            const metadataPath = path.join(this.backupPath, entry.name, 'backup-info.json');
            const metadataContent = await fs.readFile(metadataPath, 'utf-8');
            const metadata: BackupInfo = JSON.parse(metadataContent);
            
            // Convertir la chaîne de date en objet Date si nécessaire
            if (typeof metadata.timestamp === 'string') {
              metadata.timestamp = new Date(metadata.timestamp);
            }
            
            backups.push(metadata);
          } catch (error) {
            console.warn(`⚠️ Impossible de lire les métadonnées pour ${entry.name}:`, error);
          }
        }
      }

      // Trier par date décroissante (plus récent en premier)
      return backups.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    } catch (error: any) {
      console.error(`❌ Erreur lors de la liste des sauvegardes:`, error);
      return [];
    }
  }

  /**
   * Nettoie les anciennes sauvegardes selon les critères configurés
   */
  async cleanOldBackups(maxAge?: number): Promise<void> {
    const ageLimit = maxAge || this.maxAge;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - ageLimit);

    try {
      const backups = await this.listBackups();
      
      // Identifier les sauvegardes à supprimer
      const toDelete = backups.filter(backup => 
        backup.timestamp < cutoffDate || backups.indexOf(backup) >= this.maxBackups
      );

      // Supprimer les sauvegardes obsolètes
      for (const backup of toDelete) {
        try {
          const backupDir = path.join(this.backupPath, backup.id);
          await this.removeDirectory(backupDir);
          console.log(`🗑️ Sauvegarde supprimée: ${backup.id}`);
        } catch (error) {
          console.warn(`⚠️ Impossible de supprimer la sauvegarde ${backup.id}:`, error);
        }
      }

      if (toDelete.length > 0) {
        console.log(`✅ ${toDelete.length} anciennes sauvegardes supprimées`);
      }

    } catch (error: any) {
      console.error(`❌ Erreur lors du nettoyage des sauvegardes:`, error);
    }
  }

  /**
   * Obtient des informations sur une sauvegarde spécifique
   */
  async getBackupInfo(backupId: string): Promise<BackupInfo | null> {
    try {
      const metadataPath = path.join(this.backupPath, backupId, 'backup-info.json');
      const metadataContent = await fs.readFile(metadataPath, 'utf-8');
      const metadata: BackupInfo = JSON.parse(metadataContent);
      
      if (typeof metadata.timestamp === 'string') {
        metadata.timestamp = new Date(metadata.timestamp);
      }
      
      return metadata;
    } catch {
      return null;
    }
  }

  /**
   * Vérifie l'intégrité d'une sauvegarde
   */
  async verifyBackupIntegrity(backupId: string): Promise<boolean> {
    try {
      const backupDir = path.join(this.backupPath, backupId);
      const metadata = await this.getBackupInfo(backupId);
      
      if (!metadata) {
        return false;
      }

      // Vérifier que tous les fichiers listés existent
      for (const file of metadata.files) {
        const filePath = path.join(backupDir, file);
        try {
          await fs.access(filePath);
        } catch {
          console.warn(`⚠️ Fichier manquant dans la sauvegarde ${backupId}: ${file}`);
          return false;
        }
      }

      return true;
    } catch {
      return false;
    }
  }

  // Méthodes privées

  private generateTimestamp(): string {
    const now = new Date();
    return now.toISOString()
      .replace(/[:.]/g, '-')
      .replace('T', '_')
      .substring(0, 19);
  }

  private async ensureDirectoryExists(dirPath: string): Promise<void> {
    try {
      await fs.mkdir(dirPath, { recursive: true });
    } catch (error: any) {
      if (error.code !== 'EEXIST') {
        throw error;
      }
    }
  }

  private async copyLocalesDirectory(sourcePath: string, targetPath: string): Promise<string[]> {
    const copiedFiles: string[] = [];

    try {
      await fs.access(sourcePath);
    } catch {
      // Répertoire source n'existe pas, créer une sauvegarde vide
      return copiedFiles;
    }

    const entries = await fs.readdir(sourcePath, { withFileTypes: true });

    for (const entry of entries) {
      const sourceFile = path.join(sourcePath, entry.name);
      const targetFile = path.join(targetPath, entry.name);

      if (entry.isDirectory()) {
        await this.ensureDirectoryExists(targetFile);
        const subFiles = await this.copyLocalesDirectory(sourceFile, targetFile);
        copiedFiles.push(...subFiles.map(f => path.join(entry.name, f)));
      } else if (entry.name.endsWith('.json')) {
        await fs.copyFile(sourceFile, targetFile);
        copiedFiles.push(entry.name);
      }
    }

    return copiedFiles;
  }

  private async restoreLocalesDirectory(backupPath: string, targetPath: string): Promise<void> {
    // Supprimer le répertoire cible s'il existe
    try {
      await this.removeDirectory(targetPath);
    } catch {
      // Ignore si le répertoire n'existe pas
    }

    // Créer le répertoire cible
    await this.ensureDirectoryExists(targetPath);

    // Copier tous les fichiers depuis la sauvegarde
    const entries = await fs.readdir(backupPath, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name === 'backup-info.json') {
        continue; // Ignorer le fichier de métadonnées
      }

      const sourceFile = path.join(backupPath, entry.name);
      const targetFile = path.join(targetPath, entry.name);

      if (entry.isDirectory()) {
        await this.restoreLocalesDirectory(sourceFile, targetFile);
      } else {
        await fs.copyFile(sourceFile, targetFile);
      }
    }
  }

  private async removeDirectory(dirPath: string): Promise<void> {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        
        if (entry.isDirectory()) {
          await this.removeDirectory(fullPath);
        } else {
          await fs.unlink(fullPath);
        }
      }

      await fs.rmdir(dirPath);
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }
}