import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import { I18nAuditTool } from './i18n-audit-migration';

// Mock fs operations
vi.mock('fs', async (importOriginal) => {
    const actual = await importOriginal<typeof import('fs')>();
    return {
        ...actual,
        promises: {
            readdir: vi.fn(),
            readFile: vi.fn(),
            writeFile: vi.fn(),
            stat: vi.fn(),
            mkdir: vi.fn(),
            copyFile: vi.fn(),
            unlink: vi.fn(),
            access: vi.fn(),
            appendFile: vi.fn()
        }
    };
});

// Mock execSync
vi.mock('child_process', async (importOriginal) => {
    const actual = await importOriginal<typeof import('child_process')>();
    return {
        ...actual,
        execSync: vi.fn()
    };
});

describe('I18nAuditTool', () => {
    let auditTool: I18nAuditTool;
    const mockFs = fs as any;

    beforeEach(() => {
        auditTool = new I18nAuditTool();
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('File Classification', () => {
        it('should identify temp-i18n usage files', async () => {
            const mockContent = `
        import { t, $t } from '$lib/utils/temp-i18n';
        
        function test() {
          return t('common.save');
        }
      `;

            mockFs.readFile.mockResolvedValue(mockContent);
            mockFs.stat.mockResolvedValue({
                size: 1000,
                mtime: new Date()
            });

            const classification = await (auditTool as any).classifyFile('src/components/Test.svelte');

            expect(classification).toBeDefined();
            expect(classification.type).toBe('temp-i18n-usage');
            expect(classification.usageCount).toBeGreaterThan(0);
            expect(classification.keys).toContain('common.save');
        });

        it('should identify obsolete documentation files', async () => {
            const mockContent = 'This is a TRANSLATION_REPORT document';

            mockFs.readFile.mockResolvedValue(mockContent);
            mockFs.stat.mockResolvedValue({
                size: 500,
                mtime: new Date()
            });

            const classification = await (auditTool as any).classifyFile('TRANSLATION_REPORT.md');

            expect(classification).toBeDefined();
            expect(classification.type).toBe('obsolete-doc');
        });

        it('should identify obsolete script files', async () => {
            const mockContent = 'Script to fix translation issues';

            mockFs.readFile.mockResolvedValue(mockContent);
            mockFs.stat.mockResolvedValue({
                size: 800,
                mtime: new Date()
            });

            const classification = await (auditTool as any).classifyFile('fix-translation-issues.js');

            expect(classification).toBeDefined();
            expect(classification.type).toBe('obsolete-script');
        });

        it('should identify files to keep', async () => {
            const mockContent = 'i18n system file';

            mockFs.readFile.mockResolvedValue(mockContent);
            mockFs.stat.mockResolvedValue({
                size: 1200,
                mtime: new Date()
            });

            const classification = await (auditTool as any).classifyFile('src/lib/i18n/index.ts');

            expect(classification).toBeDefined();
            expect(classification.type).toBe('to-keep');
        });
    });

    describe('Key Extraction', () => {
        it('should extract keys from temp-i18n usage', () => {
            const content = `
        const result1 = t('common.save');
        const result2 = $t('forms.required');
        const result3 = t("actions.delete");
      `;

            const keys = (auditTool as any).extractUsedKeys(content);

            expect(keys).toContain('common.save');
            expect(keys).toContain('forms.required');
            expect(keys).toContain('actions.delete');
            expect(keys.length).toBe(3);
        });

        it('should count temp-i18n usage correctly', () => {
            const content = `
        t('key1');
        $t('key2');
        t('key3');
        someOtherFunction();
      `;

            const count = (auditTool as any).countTempI18nUsage(content);

            expect(count).toBe(3);
        });

        it('should detect temp-i18n imports', () => {
            const content1 = `import { t } from '$lib/utils/temp-i18n';`;
            const content2 = `import { something } from 'other-module';`;

            expect((auditTool as any).containsTempI18nUsage(content1)).toBe(true);
            expect((auditTool as any).containsTempI18nUsage(content2)).toBe(false);
        });
    });

    describe('Temp-i18n Key Analysis', () => {
        it('should analyze temp-i18n keys correctly', async () => {
            const mockTempI18nContent = `
        const translations = {
          'common.save': 'Sauvegarder',
          'common.cancel': 'Annuler',
          'forms.required': 'Ce champ est requis'
        };
      `;

            mockFs.readFile.mockResolvedValue(mockTempI18nContent);

            await (auditTool as any).analyzeTempI18nKeys();

            const report = (auditTool as any).report;
            expect(report.tempI18nKeys.length).toBe(3);
            expect(report.tempI18nKeys[0].key).toBe('common.save');
            expect(report.tempI18nKeys[0].value).toBe('Sauvegarder');
        });
    });

    describe('Missing Keys Detection', () => {
        it('should identify missing keys in i18n system', async () => {
            const mockI18nContent = JSON.stringify({
                common: {
                    save: 'Save'
                }
            });

            mockFs.readFile.mockResolvedValue(mockI18nContent);

            // Setup temp-i18n keys
            (auditTool as any).report.tempI18nKeys = [
                { key: 'common.save', value: 'Sauvegarder' },
                { key: 'common.cancel', value: 'Annuler' },
                { key: 'forms.required', value: 'Requis' }
            ];

            await (auditTool as any).checkMissingKeysInI18n();

            const report = (auditTool as any).report;
            expect(report.missingKeysInI18n).toContain('common.cancel');
            expect(report.missingKeysInI18n).toContain('forms.required');
            expect(report.missingKeysInI18n).not.toContain('common.save');
        });
    });

    describe('Backup Creation', () => {
        it('should create backup successfully', async () => {
            mockFs.mkdir.mockResolvedValue(undefined);
            mockFs.copyFile.mockResolvedValue(undefined);
            mockFs.writeFile.mockResolvedValue(undefined);

            // Setup files to backup
            (auditTool as any).report.classifications = {
                obsoleteDocs: [
                    { path: 'doc1.md', size: 100, reason: 'test' }
                ],
                obsoleteScripts: [
                    { path: 'script1.js', size: 200, reason: 'test' }
                ],
                obsoleteReports: [],
                tempI18nUsage: [],
                toKeep: [],
                toMigrate: []
            };

            await (auditTool as any).createBackup();

            expect(mockFs.mkdir).toHaveBeenCalled();
            expect(mockFs.copyFile).toHaveBeenCalledTimes(2);
            expect(mockFs.writeFile).toHaveBeenCalled();
            expect((auditTool as any).report.summary.backupCreated).toBe(true);
        });
    });

    describe('File Cleanup', () => {
        it('should clean obsolete files', async () => {
            mockFs.unlink.mockResolvedValue(undefined);

            // Setup files to delete
            (auditTool as any).report.classifications = {
                obsoleteDocs: [
                    { path: 'doc1.md', size: 100, reason: 'test' }
                ],
                obsoleteScripts: [
                    { path: 'script1.js', size: 200, reason: 'test' }
                ],
                obsoleteReports: [
                    { path: 'report1.md', size: 150, reason: 'test' }
                ],
                tempI18nUsage: [],
                toKeep: [],
                toMigrate: []
            };

            await (auditTool as any).cleanObsoleteFiles();

            expect(mockFs.unlink).toHaveBeenCalledTimes(3);
            expect((auditTool as any).report.summary.filesToDelete).toBe(3);
            expect((auditTool as any).report.summary.totalSizeToClean).toBe(450);
        });
    });

    describe('Report Generation', () => {
        it('should generate comprehensive report', async () => {
            mockFs.writeFile.mockResolvedValue(undefined);

            // Setup report data
            (auditTool as any).report = {
                timestamp: new Date().toISOString(),
                totalFilesScanned: 100,
                classifications: {
                    tempI18nUsage: [
                        { path: 'file1.svelte', usageCount: 5, size: 1000 }
                    ],
                    obsoleteDocs: [
                        { path: 'doc1.md', size: 500 }
                    ],
                    obsoleteScripts: [],
                    obsoleteReports: [],
                    toKeep: [],
                    toMigrate: []
                },
                tempI18nKeys: [
                    { key: 'common.save', value: 'Save', usageCount: 10 }
                ],
                missingKeysInI18n: ['common.cancel'],
                summary: {
                    filesToDelete: 1,
                    filesToMigrate: 1,
                    totalSizeToClean: 500,
                    backupCreated: true,
                    compilationValid: true
                }
            };

            await (auditTool as any).generateReport();

            expect(mockFs.writeFile).toHaveBeenCalledTimes(2); // JSON + MD reports
        });
    });

    describe('Integration Tests', () => {
        it('should run complete audit workflow', async () => {
            // Mock all file system operations
            mockFs.readdir.mockResolvedValue([
                { name: 'test.svelte', isDirectory: () => false, isFile: () => true }
            ]);

            mockFs.readFile
                .mockResolvedValueOnce(`import { t } from '$lib/utils/temp-i18n'; t('test.key');`) // test.svelte
                .mockResolvedValueOnce(`const translations = { 'test.key': 'Test Value' };`) // temp-i18n.ts
                .mockResolvedValueOnce('{}'); // fr.json

            mockFs.stat.mockResolvedValue({
                size: 1000,
                mtime: new Date()
            });

            mockFs.mkdir.mockResolvedValue(undefined);
            mockFs.copyFile.mockResolvedValue(undefined);
            mockFs.writeFile.mockResolvedValue(undefined);

            await auditTool.runAudit({ clean: false });

            const report = (auditTool as any).report;
            expect(report.totalFilesScanned).toBeGreaterThan(0);
            expect(report.classifications.tempI18nUsage.length).toBeGreaterThan(0);
        });
    });

    describe('Error Handling', () => {
        it('should handle file read errors gracefully', async () => {
            mockFs.readFile.mockRejectedValue(new Error('File not found'));
            mockFs.stat.mockResolvedValue({
                size: 1000,
                mtime: new Date()
            });

            const classification = await (auditTool as any).classifyFile('nonexistent.svelte');

            expect(classification).toBeNull();
        });

        it('should handle JSON parsing errors', async () => {
            mockFs.readFile.mockResolvedValue('invalid json content');

            await expect((auditTool as any).checkMissingKeysInI18n()).resolves.not.toThrow();
        });

        it('should handle backup creation errors', async () => {
            mockFs.mkdir.mockRejectedValue(new Error('Permission denied'));

            await expect((auditTool as any).createBackup()).rejects.toThrow('Permission denied');
        });
    });

    describe('Utility Functions', () => {
        it('should format bytes correctly', () => {
            const formatBytes = (auditTool as any).formatBytes;

            expect(formatBytes(0)).toBe('0 B');
            expect(formatBytes(1024)).toBe('1 KB');
            expect(formatBytes(1048576)).toBe('1 MB');
            expect(formatBytes(1536)).toBe('1.5 KB');
        });

        it('should ignore correct directories', () => {
            const shouldIgnore = (auditTool as any).shouldIgnoreDirectory;

            expect(shouldIgnore('node_modules')).toBe(true);
            expect(shouldIgnore('.git')).toBe(true);
            expect(shouldIgnore('src')).toBe(false);
            expect(shouldIgnore('lib')).toBe(false);
        });

        it('should scan correct files', () => {
            const shouldScan = (auditTool as any).shouldScanFile;

            expect(shouldScan('component.svelte')).toBe(true);
            expect(shouldScan('service.ts')).toBe(true);
            expect(shouldScan('config.js')).toBe(true);
            expect(shouldScan('readme.md')).toBe(true);
            expect(shouldScan('package-lock.json')).toBe(false);
            expect(shouldScan('image.png')).toBe(false);
        });
    });
});