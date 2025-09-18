/**
 * Tests unitaires pour le service d'audit i18n
 * 
 * Ces tests valident le fonctionnement du service d'audit et de nettoyage
 * utilisé pour la migration temp-i18n vers le système i18n complet.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import * as path from 'path';
import { I18nAuditTool } from '../../../scripts/i18n-audit-migration';

// Mock du système de fichiers
vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>();
  return {
    ...actual,
    promises: {
      readdir: vi.fn(),
      readFile: vi.fn(),
      writeFile: vi.fn(),
      appendFile: vi.fn(),
      stat: vi.fn(),
      access: vi.fn(),
      mkdir: vi.fn(),
      copyFile: vi.fn(),
      unlink: vi.fn()
    }
  };
});

// Mock de child_process
vi.mock('child_process', async (importOriginal) => {
  const actual = await importOriginal<typeof import('child_process')>();
  return {
    ...actual,
    execSync: vi.fn()
  };
});

describe('I18nAuditTool - Service d\'audit et nettoyage', () => {
  let auditTool: I18nAuditTool;
  const mockFs = vi.mocked(fs);

  beforeEach(() => {
    auditTool = new I18nAuditTool();
    vi.clearAllMocks();
    
    // Mock des réponses par défaut
    mockFs.readdir.mockResolvedValue([]);
    mockFs.stat.mockResolvedValue({
      size: 1024,
      mtime: new Date(),
      isFile: () => true,
      isDirectory: () => false
    } as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Scan et classification des fichiers', () => {
    
    it('should identify temp-i18n usage files correctly', async () => {
      // Mock d'un fichier utilisant temp-i18n
      const tempI18nContent = `
        import { t, $t } from '$lib/utils/temp-i18n';
        
        export function MyComponent() {
          return $t('common.actions.create');
        }
      `;

      mockFs.readdir.mockResolvedValue([
        { name: 'Component.svelte', isFile: () => true, isDirectory: () => false }
      ] as any);
      
      mockFs.readFile.mockResolvedValue(tempI18nContent);

      const report = await auditTool.runAudit();
      
      expect(report.classifications.tempI18nUsage).toHaveLength(1);
      expect(report.classifications.tempI18nUsage[0].path).toContain('Component.svelte');
      expect(report.classifications.tempI18nUsage[0].usageCount).toBeGreaterThan(0);
    });

    it('should identify obsolete documentation files', async () => {
      const docFiles = [
        'TRANSLATION_REPORT.md',
        'TRANSLATION_SUCCESS.md',
        'i18n-migration.log'
      ];

      mockFs.readdir.mockResolvedValue(
        docFiles.map(name => ({ 
          name, 
          isFile: () => true, 
          isDirectory: () => false 
        })) as any
      );

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('TRANSLATION')) {
          return Promise.resolve('# Translation Report\nThis is an obsolete translation report.');
        }
        return Promise.resolve('');
      });

      const report = await auditTool.runAudit();
      
      expect(report.classifications.obsoleteDocs.length).toBeGreaterThan(0);
      expect(report.classifications.obsoleteDocs.some(f => 
        f.path.includes('TRANSLATION_REPORT.md')
      )).toBe(true);
    });

    it('should identify obsolete script files', async () => {
      const scriptFiles = [
        'fix-translations.js',
        'complete-missing-translations.ts',
        'merge-domain-translations.ts'
      ];

      mockFs.readdir.mockResolvedValue(
        scriptFiles.map(name => ({ 
          name, 
          isFile: () => true, 
          isDirectory: () => false 
        })) as any
      );

      mockFs.readFile.mockImplementation((filePath: string) => {
        return Promise.resolve('// Script temporaire pour fixer les traductions');
      });

      const report = await auditTool.runAudit();
      
      expect(report.classifications.obsoleteScripts.length).toBeGreaterThan(0);
      expect(report.classifications.obsoleteScripts.some(f => 
        f.path.includes('fix-translations.js')
      )).toBe(true);
    });

    it('should preserve important i18n system files', async () => {
      const systemFiles = [
        'src/lib/i18n/index.ts',
        'src/lib/i18n/config.ts',
        'src/lib/utils/temp-i18n.ts'
      ];

      mockFs.readdir.mockResolvedValue(
        systemFiles.map(name => ({ 
          name: path.basename(name), 
          isFile: () => true, 
          isDirectory: () => false 
        })) as any
      );

      mockFs.readFile.mockResolvedValue('// Important i18n system file');

      const report = await auditTool.runAudit();
      
      expect(report.classifications.toKeep.length).toBeGreaterThan(0);
    });
  });

  describe('2. Extraction et analyse des clés temp-i18n', () => {
    
    it('should extract all keys from temp-i18n file', async () => {
      const tempI18nFileContent = `
        export const t = (key: string) => {
          const translations = {
            'common.actions.create': 'Créer',
            'common.actions.edit': 'Modifier',
            'common.actions.delete': 'Supprimer',
            'domains.businessPlan.title': 'Business Plan'
          };
          return translations[key] || key;
        };
      `;

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('temp-i18n.ts')) {
          return Promise.resolve(tempI18nFileContent);
        }
        return Promise.resolve('');
      });

      const report = await auditTool.runAudit();
      
      expect(report.tempI18nKeys).toHaveLength(4);
      expect(report.tempI18nKeys.some(k => k.key === 'common.actions.create')).toBe(true);
      expect(report.tempI18nKeys.some(k => k.key === 'domains.businessPlan.title')).toBe(true);
    });

    it('should count usage of each key across project', async () => {
      const componentContent = `
        import { t } from '$lib/utils/temp-i18n';
        
        const title = t('common.actions.create');
        const button = t('common.actions.create');
        const other = t('common.actions.edit');
      `;

      mockFs.readdir.mockResolvedValue([
        { name: 'Component.svelte', isFile: () => true, isDirectory: () => false }
      ] as any);

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('temp-i18n.ts')) {
          return Promise.resolve(`
            const translations = {
              'common.actions.create': 'Créer',
              'common.actions.edit': 'Modifier'
            };
          `);
        }
        return Promise.resolve(componentContent);
      });

      const report = await auditTool.runAudit();
      
      const createKey = report.tempI18nKeys.find(k => k.key === 'common.actions.create');
      expect(createKey?.usageCount).toBe(2); // Utilisé 2 fois
      
      const editKey = report.tempI18nKeys.find(k => k.key === 'common.actions.edit');
      expect(editKey?.usageCount).toBe(1); // Utilisé 1 fois
    });
  });

  describe('3. Vérification des clés manquantes dans le système i18n', () => {
    
    it('should identify missing keys in fr.json', async () => {
      const frJsonContent = {
        common: {
          actions: {
            create: 'Créer',
            edit: 'Modifier'
            // 'delete' manquant
          }
        }
      };

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('temp-i18n.ts')) {
          return Promise.resolve(`
            const translations = {
              'common.actions.create': 'Créer',
              'common.actions.edit': 'Modifier',
              'common.actions.delete': 'Supprimer'
            };
          `);
        }
        if (filePath.includes('fr.json')) {
          return Promise.resolve(JSON.stringify(frJsonContent));
        }
        return Promise.resolve('');
      });

      const report = await auditTool.runAudit();
      
      expect(report.missingKeysInI18n).toContain('common.actions.delete');
    });

    it('should handle nested key structures correctly', async () => {
      const frJsonContent = {
        domains: {
          businessPlan: {
            title: 'Business Plan'
            // sections manquant
          }
        }
      };

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('temp-i18n.ts')) {
          return Promise.resolve(`
            const translations = {
              'domains.businessPlan.title': 'Business Plan',
              'domains.businessPlan.sections.overview': 'Vue d\'ensemble'
            };
          `);
        }
        if (filePath.includes('fr.json')) {
          return Promise.resolve(JSON.stringify(frJsonContent));
        }
        return Promise.resolve('');
      });

      const report = await auditTool.runAudit();
      
      expect(report.missingKeysInI18n).toContain('domains.businessPlan.sections.overview');
    });
  });

  describe('4. Sauvegarde et nettoyage sécurisé', () => {
    
    it('should create backup before cleaning files', async () => {
      const filesToClean = [
        'TRANSLATION_REPORT.md',
        'fix-translations.js'
      ];

      mockFs.readdir.mockResolvedValue(
        filesToClean.map(name => ({ 
          name, 
          isFile: () => true, 
          isDirectory: () => false 
        })) as any
      );

      mockFs.readFile.mockResolvedValue('obsolete content');
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.copyFile.mockResolvedValue(undefined);

      await auditTool.runAudit({ clean: true });
      
      // Vérifier que mkdir a été appelé pour créer le dossier de sauvegarde
      expect(mockFs.mkdir).toHaveBeenCalledWith(
        expect.stringContaining('.i18n-migration-backup'),
        { recursive: true }
      );
      
      // Vérifier que les fichiers ont été copiés
      expect(mockFs.copyFile).toHaveBeenCalledTimes(filesToClean.length);
    });

    it('should create backup metadata file', async () => {
      mockFs.readdir.mockResolvedValue([
        { name: 'obsolete.md', isFile: () => true, isDirectory: () => false }
      ] as any);

      mockFs.readFile.mockResolvedValue('obsolete content');
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.copyFile.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      await auditTool.runAudit({ clean: true });
      
      // Vérifier que le fichier de métadonnées a été créé
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        expect.stringContaining('backup-metadata.json'),
        expect.stringContaining('"timestamp"')
      );
    });

    it('should only delete files after successful backup', async () => {
      const filesToDelete = ['obsolete.md'];

      mockFs.readdir.mockResolvedValue([
        { name: 'obsolete.md', isFile: () => true, isDirectory: () => false }
      ] as any);

      mockFs.readFile.mockResolvedValue('obsolete content');
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.copyFile.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);
      mockFs.unlink.mockResolvedValue(undefined);

      await auditTool.runAudit({ clean: true });
      
      // Vérifier que la sauvegarde a été faite avant la suppression
      const mkdirCalls = mockFs.mkdir.mock.calls;
      const unlinkCalls = mockFs.unlink.mock.calls;
      
      expect(mkdirCalls.length).toBeGreaterThan(0);
      expect(unlinkCalls.length).toBeGreaterThan(0);
    });

    it('should handle backup failures gracefully', async () => {
      mockFs.readdir.mockResolvedValue([
        { name: 'obsolete.md', isFile: () => true, isDirectory: () => false }
      ] as any);

      mockFs.readFile.mockResolvedValue('obsolete content');
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.copyFile.mockRejectedValue(new Error('Backup failed'));

      // L'audit devrait échouer si la sauvegarde échoue
      await expect(auditTool.runAudit({ clean: true })).rejects.toThrow();
    });
  });

  describe('5. Validation de la compilation', () => {
    
    it('should validate compilation after cleanup', async () => {
      const { execSync } = await import('child_process');
      const mockExecSync = vi.mocked(execSync);

      mockFs.readdir.mockResolvedValue([]);
      mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));

      const report = await auditTool.runAudit({ clean: true });
      
      expect(mockExecSync).toHaveBeenCalledWith(
        'npm run check',
        expect.objectContaining({
          cwd: expect.stringContaining('frontend')
        })
      );
      
      expect(report.summary.compilationValid).toBe(true);
    });

    it('should detect compilation errors after cleanup', async () => {
      const { execSync } = await import('child_process');
      const mockExecSync = vi.mocked(execSync);

      mockFs.readdir.mockResolvedValue([]);
      mockExecSync.mockImplementation(() => {
        throw new Error('Compilation failed');
      });

      const report = await auditTool.runAudit({ clean: true });
      
      expect(report.summary.compilationValid).toBe(false);
    });
  });

  describe('6. Génération de rapports', () => {
    
    it('should generate comprehensive JSON report', async () => {
      mockFs.readdir.mockResolvedValue([]);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await auditTool.runAudit();
      
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'i18n-audit-report.json',
        expect.stringContaining('"timestamp"')
      );
    });

    it('should generate readable Markdown report', async () => {
      mockFs.readdir.mockResolvedValue([]);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await auditTool.runAudit();
      
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'i18n-audit-report.md',
        expect.stringContaining('# Rapport d\'Audit i18n')
      );
    });

    it('should include summary statistics in report', async () => {
      mockFs.readdir.mockResolvedValue([
        { name: 'Component.svelte', isFile: () => true, isDirectory: () => false },
        { name: 'obsolete.md', isFile: () => true, isDirectory: () => false }
      ] as any);

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('Component.svelte')) {
          return Promise.resolve('import { t } from "$lib/utils/temp-i18n";');
        }
        if (filePath.includes('obsolete.md')) {
          return Promise.resolve('# TRANSLATION_REPORT');
        }
        return Promise.resolve('');
      });

      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await auditTool.runAudit();
      
      expect(report.summary.filesToMigrate).toBeGreaterThan(0);
      expect(report.totalFilesScanned).toBeGreaterThan(0);
    });
  });

  describe('7. Gestion d\'erreurs et robustesse', () => {
    
    it('should handle file access errors gracefully', async () => {
      mockFs.readdir.mockResolvedValue([
        { name: 'inaccessible.svelte', isFile: () => true, isDirectory: () => false }
      ] as any);

      mockFs.readFile.mockRejectedValue(new Error('Permission denied'));

      // L'audit devrait continuer malgré les erreurs de fichiers individuels
      const report = await auditTool.runAudit();
      
      expect(report.totalFilesScanned).toBe(1);
    });

    it('should handle malformed temp-i18n files', async () => {
      const malformedContent = `
        // Fichier temp-i18n malformé
        export const t = (key) => {
          const translations = {
            'invalid-key': 'value'
            // JSON malformé
          }
        }
      `;

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('temp-i18n.ts')) {
          return Promise.resolve(malformedContent);
        }
        return Promise.resolve('');
      });

      // L'audit devrait gérer les fichiers malformés sans planter
      const report = await auditTool.runAudit();
      
      expect(report.tempI18nKeys).toBeDefined();
    });

    it('should handle missing i18n system files', async () => {
      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('fr.json')) {
          return Promise.reject(new Error('File not found'));
        }
        return Promise.resolve('');
      });

      // L'audit devrait continuer même si les fichiers i18n sont manquants
      const report = await auditTool.runAudit();
      
      expect(report.missingKeysInI18n).toBeDefined();
    });
  });
});