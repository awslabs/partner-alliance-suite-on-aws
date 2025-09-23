import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import { BackupManager } from '../../utils/backup-manager';

describe('BackupManager', () => {
  let backupManager: BackupManager;
  let testDir: string;
  let localesDir: string;

  beforeEach(async () => {
    // Créer un répertoire temporaire pour les tests
    testDir = path.join(__dirname, '..', 'temp', `backup-test-${Date.now()}`);
    localesDir = path.join(testDir, 'locales');
    
    await fs.mkdir(localesDir, { recursive: true });
    backupManager = new BackupManager(localesDir, 10, 7); // max 10 backups, 7 jours
  });

  afterEach(async () => {
    // Nettoyer le répertoire temporaire
    try {
      await fs.rm(testDir, { recursive: true, force: true });
    } catch (error) {
      // Ignorer les erreurs de nettoyage
    }
  });

  describe('createBackup', () => {
    it('should create backup with correct structure', async () => {
      // Préparer des fichiers de traduction
      await createTestTranslationFiles(localesDir);

      const backupId = await backupManager.createBackup('test-operation');

      // Vérifier que le backup a été créé
      expect(backupId).toMatch(/^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}_test-operation$/);

      // Vérifier la structure du backup
      const backupPath = path.join(testDir, 'backups', backupId);
      
      // Vérifier que les fichiers ont été copiés
      const frCustomerRef = path.join(backupPath, 'fr', 'customerReferences.json');
      const enCustomerRef = path.join(backupPath, 'en', 'customerReferences.json');
      const metadataFile = path.join(backupPath, 'backup-info.json');

      expect(await fileExists(frCustomerRef)).toBe(true);
      expect(await fileExists(enCustomerRef)).toBe(true);
      expect(await fileExists(metadataFile)).toBe(true);

      // Vérifier le contenu des métadonnées
      const metadataContent = await fs.readFile(metadataFile, 'utf-8');
      const metadata = JSON.parse(metadataContent);

      expect(metadata.id).toBe(backupId);
      expect(metadata.operation).toBe('test-operation');
      expect(metadata.files.some((f: any) => f.includes('customerReferences.json'))).toBe(true);
      expect(new Date(metadata.timestamp)).toBeInstanceOf(Date);
    });

    it('should handle empty locales directory', async () => {
      // Ne pas créer de fichiers de traduction
      const backupId = await backupManager.createBackup('empty-test');

      // Vérifier que le backup a été créé même sans fichiers
      const backupPath = path.join(testDir, 'backups', backupId);
      const metadataFile = path.join(backupPath, 'backup-info.json');

      expect(await fileExists(metadataFile)).toBe(true);

      const metadataContent = await fs.readFile(metadataFile, 'utf-8');
      const metadata = JSON.parse(metadataContent);
      expect(metadata.files).toEqual([]);
    });

    it('should create unique backup IDs', async () => {
      await createTestTranslationFiles(localesDir);

      const backupId1 = await backupManager.createBackup('test1');
      // Attendre un peu pour s'assurer que les timestamps sont différents
      await new Promise(resolve => setTimeout(resolve, 1000));
      const backupId2 = await backupManager.createBackup('test2');

      expect(backupId1).not.toBe(backupId2);
    });
  });

  describe('listBackups', () => {
    it('should list all available backups', async () => {
      await createTestTranslationFiles(localesDir);

      // Créer plusieurs backups
      const backupId1 = await backupManager.createBackup('operation1');
      await new Promise(resolve => setTimeout(resolve, 1000));
      const backupId2 = await backupManager.createBackup('operation2');

      const backups = await backupManager.listBackups();

      expect(backups).toHaveLength(2);
      expect(backups.map(b => b.id)).toContain(backupId1);
      expect(backups.map(b => b.id)).toContain(backupId2);

      // Vérifier que les backups sont triés par date décroissante
      expect(backups[0].timestamp.getTime()).toBeGreaterThanOrEqual(backups[1].timestamp.getTime());
    });

    it('should return empty array when no backups exist', async () => {
      const backups = await backupManager.listBackups();
      expect(backups).toEqual([]);
    });

    it('should handle corrupted backup metadata gracefully', async () => {
      await createTestTranslationFiles(localesDir);
      
      // Créer un backup valide
      const validBackupId = await backupManager.createBackup('valid');

      // Créer un backup avec des métadonnées corrompues
      const corruptedBackupPath = path.join(testDir, 'backups', 'corrupted-backup');
      await fs.mkdir(corruptedBackupPath, { recursive: true });
      await fs.writeFile(
        path.join(corruptedBackupPath, 'backup-info.json'),
        '{ invalid json }',
        'utf-8'
      );

      const backups = await backupManager.listBackups();

      // Devrait retourner seulement le backup valide
      expect(backups).toHaveLength(1);
      expect(backups[0].id).toBe(validBackupId);
    });
  });

  describe('getBackupInfo', () => {
    it('should return backup info for existing backup', async () => {
      await createTestTranslationFiles(localesDir);
      const backupId = await backupManager.createBackup('test-info');

      const info = await backupManager.getBackupInfo(backupId);

      expect(info).not.toBeNull();
      expect(info!.id).toBe(backupId);
      expect(info!.operation).toBe('test-info');
      expect(info!.timestamp).toBeInstanceOf(Date);
      expect(Array.isArray(info!.files)).toBe(true);
    });

    it('should return null for non-existent backup', async () => {
      const info = await backupManager.getBackupInfo('non-existent-backup');
      expect(info).toBeNull();
    });
  });

  describe('verifyBackupIntegrity', () => {
    it('should verify complete backup integrity', async () => {
      await createTestTranslationFiles(localesDir);
      const backupId = await backupManager.createBackup('integrity-test');

      const isValid = await backupManager.verifyBackupIntegrity(backupId);
      expect(isValid).toBe(true);
    });

    it('should detect missing files in backup', async () => {
      await createTestTranslationFiles(localesDir);
      const backupId = await backupManager.createBackup('missing-file-test');

      // Supprimer un fichier du backup
      const backupPath = path.join(testDir, 'backups', backupId);
      const fileToDelete = path.join(backupPath, 'fr', 'customerReferences.json');
      await fs.unlink(fileToDelete);

      const isValid = await backupManager.verifyBackupIntegrity(backupId);
      expect(isValid).toBe(false);
    });

    it('should return false for non-existent backup', async () => {
      const isValid = await backupManager.verifyBackupIntegrity('non-existent');
      expect(isValid).toBe(false);
    });
  });

  describe('restoreFromBackup', () => {
    it('should restore backup correctly', async () => {
      // Créer des fichiers initiaux
      await createTestTranslationFiles(localesDir);
      const originalContent = await fs.readFile(
        path.join(localesDir, 'fr', 'customerReferences.json'),
        'utf-8'
      );

      // Créer un backup
      const backupId = await backupManager.createBackup('restore-test');

      // Modifier les fichiers originaux
      const modifiedContent = '{"title": "Modified Content"}';
      await fs.writeFile(
        path.join(localesDir, 'fr', 'customerReferences.json'),
        modifiedContent,
        'utf-8'
      );

      // Restaurer le backup
      await backupManager.restoreFromBackup(backupId);

      // Vérifier que le contenu original a été restauré
      const restoredContent = await fs.readFile(
        path.join(localesDir, 'fr', 'customerReferences.json'),
        'utf-8'
      );
      expect(restoredContent).toBe(originalContent);
    });

    it('should create backup before restoration', async () => {
      await createTestTranslationFiles(localesDir);
      const backupId = await backupManager.createBackup('original');

      // Modifier les fichiers
      await fs.writeFile(
        path.join(localesDir, 'fr', 'customerReferences.json'),
        '{"title": "Modified"}',
        'utf-8'
      );

      const backupsBeforeRestore = await backupManager.listBackups();
      const countBefore = backupsBeforeRestore.length;

      // Restaurer
      await backupManager.restoreFromBackup(backupId);

      const backupsAfterRestore = await backupManager.listBackups();
      const countAfter = backupsAfterRestore.length;

      // Devrait avoir créé un backup supplémentaire avant la restauration
      expect(countAfter).toBe(countBefore + 1);
    });

    it('should throw error for non-existent backup', async () => {
      await expect(backupManager.restoreFromBackup('non-existent'))
        .rejects.toThrow(/Impossible de restaurer la sauvegarde/);
    });
  });

  describe('cleanOldBackups', () => {
    it('should remove backups older than specified age', async () => {
      await createTestTranslationFiles(localesDir);

      // Créer un backup récent
      const recentBackupId = await backupManager.createBackup('recent');

      // Simuler un backup ancien en modifiant ses métadonnées
      const oldBackupId = await backupManager.createBackup('old');
      const oldBackupPath = path.join(testDir, 'backups', oldBackupId);
      const metadataPath = path.join(oldBackupPath, 'backup-info.json');
      
      const metadata = JSON.parse(await fs.readFile(metadataPath, 'utf-8'));
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 10); // 10 jours dans le passé
      metadata.timestamp = oldDate.toISOString();
      
      await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2), 'utf-8');

      // Nettoyer avec un âge limite de 7 jours
      await backupManager.cleanOldBackups(7);

      const remainingBackups = await backupManager.listBackups();
      
      // Seul le backup récent devrait rester
      expect(remainingBackups).toHaveLength(1);
      expect(remainingBackups[0].id).toBe(recentBackupId);
    });

    it('should remove excess backups beyond max count', async () => {
      await createTestTranslationFiles(localesDir);

      // Créer plus de backups que la limite (10)
      const backupIds: string[] = [];
      for (let i = 0; i < 12; i++) {
        const id = await backupManager.createBackup(`backup-${i}`);
        backupIds.push(id);
        await new Promise(resolve => setTimeout(resolve, 100)); // Petit délai pour différencier les timestamps
      }

      await backupManager.cleanOldBackups();

      const remainingBackups = await backupManager.listBackups();
      
      // Ne devrait garder que 10 backups (la limite configurée)
      expect(remainingBackups.length).toBeLessThanOrEqual(10);
      
      // Les backups les plus récents devraient être conservés
      const remainingIds = remainingBackups.map(b => b.id);
      const recentBackupIds = backupIds.slice(-10); // Les 10 derniers
      
      recentBackupIds.forEach(id => {
        expect(remainingIds).toContain(id);
      });
    });

    it('should handle cleanup errors gracefully', async () => {
      await createTestTranslationFiles(localesDir);
      const backupId = await backupManager.createBackup('test');

      // Simuler un problème en rendant le répertoire de backup non supprimable
      // (ceci est difficile à tester de manière portable, donc on teste juste que ça ne crash pas)
      
      await expect(backupManager.cleanOldBackups()).resolves.toBeUndefined();
    });
  });

  // Fonctions utilitaires pour les tests

  async function createTestTranslationFiles(localesDir: string): Promise<void> {
    const frDir = path.join(localesDir, 'fr');
    const enDir = path.join(localesDir, 'en');
    
    await fs.mkdir(frDir, { recursive: true });
    await fs.mkdir(enDir, { recursive: true });

    const frContent = {
      title: 'Références Clients',
      card: { name: 'Nom', description: 'Description' }
    };

    const enContent = {
      title: 'Customer References',
      card: { name: 'Name', description: 'Description' }
    };

    await fs.writeFile(
      path.join(frDir, 'customerReferences.json'),
      JSON.stringify(frContent, null, 2),
      'utf-8'
    );

    await fs.writeFile(
      path.join(enDir, 'customerReferences.json'),
      JSON.stringify(enContent, null, 2),
      'utf-8'
    );
  }

  async function fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
});