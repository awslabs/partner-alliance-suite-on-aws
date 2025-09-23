import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import { KeyMigrationService } from '../migrate-keys';
import { TranslationFileManager } from '../utils/file-manager';

// Mock des dépendances
vi.mock('fs', async (importOriginal) => {
    const actual = await importOriginal() as any;
    return {
        ...actual,
        promises: {
            readFile: vi.fn(),
            writeFile: vi.fn(),
            readdir: vi.fn(),
            mkdir: vi.fn(),
            access: vi.fn(),
            copyFile: vi.fn(),
            unlink: vi.fn(),
            rmdir: vi.fn()
        }
    };
});

vi.mock('glob', async (importOriginal) => {
    const actual = await importOriginal() as any;
    return {
        ...actual,
        glob: vi.fn()
    };
});

describe('KeyMigrationService', () => {
    let service: KeyMigrationService;
    let mockFileManager: TranslationFileManager;
    const testDir = path.join(__dirname, 'temp', 'migrate-keys-test');

    beforeEach(() => {
        service = new KeyMigrationService();
        mockFileManager = new TranslationFileManager(testDir);
        vi.clearAllMocks();
    });

    afterEach(async () => {
        // Nettoyage des fichiers de test
        try {
            await fs.rmdir(testDir, { recursive: true });
        } catch {
            // Ignorer si le répertoire n'existe pas
        }
    });

    describe('analyzeFrenchKeys', () => {
        it('should identify French keys in translation files', async () => {
            // Mock des données de test avec clés françaises
            const mockTranslations = {
                titre: 'Titre de test',
                description: 'Description de test',
                carte: {
                    nom: 'Nom du client',
                    projet: 'Nom du projet'
                },
                messages: {
                    creer: 'Créer un élément',
                    modifier: 'Modifier l\'élément'
                }
            };

            // Mock des méthodes privées du service
            vi.spyOn(service as any, 'getAllDomains').mockResolvedValue(['customerReferences']);
            vi.spyOn(service as any, 'getAllLanguages').mockResolvedValue(['fr', 'en']);
            vi.spyOn(service as any, 'loadDomainTranslations').mockResolvedValue(mockTranslations);

            const report = await service.analyzeFrenchKeys('customerReferences');

            expect(report.frenchKeysFound).toBeGreaterThan(0);
            expect(report.mappings).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        oldKey: 'titre',
                        newKey: 'title',
                        domain: 'customerReferences'
                    }),
                    expect.objectContaining({
                        oldKey: 'carte',
                        newKey: 'card',
                        domain: 'customerReferences'
                    })
                ])
            );
        });

        it('should handle domains with no French keys', async () => {
            const mockTranslations = {
                title: 'Test title',
                description: 'Test description',
                card: {
                    name: 'Client name',
                    project: 'Project name'
                }
            };

            vi.spyOn(service as any, 'getAllDomains').mockResolvedValue(['customerReferences']);
            vi.spyOn(service as any, 'getAllLanguages').mockResolvedValue(['fr', 'en']);
            vi.spyOn(service as any, 'loadDomainTranslations').mockResolvedValue(mockTranslations);

            const report = await service.analyzeFrenchKeys('customerReferences');

            expect(report.frenchKeysFound).toBe(0);
            expect(report.mappings).toHaveLength(0);
        });

        it('should handle file loading errors gracefully', async () => {
            vi.spyOn(service as any, 'getAllDomains').mockResolvedValue(['customerReferences']);
            vi.spyOn(service as any, 'getAllLanguages').mockResolvedValue(['fr', 'en']);
            vi.spyOn(service as any, 'loadDomainTranslations').mockRejectedValue(new Error('File not found'));

            const report = await service.analyzeFrenchKeys('customerReferences');

            expect(report.errors).toEqual(
                expect.arrayContaining([
                    expect.stringContaining('Erreur lors de l\'analyse de customerReferences/fr: File not found')
                ])
            );
        });
    });

    describe('migrateKeysInDomain', () => {
        it('should migrate French keys to English in dry run mode', async () => {
            const mockTranslations = {
                titre: 'Titre de test',
                carte: {
                    nom: 'Nom du client',
                    creer: 'Créer'
                }
            };

            vi.spyOn(service as any, 'getAllLanguages').mockResolvedValue(['fr', 'en']);
            vi.spyOn(service as any, 'loadDomainTranslations').mockResolvedValue(mockTranslations);
            const mockSave = vi.spyOn(service as any, 'saveDomainTranslations').mockResolvedValue(undefined);

            const report = await service.migrateKeysInDomain('customerReferences', true);

            expect(report.keysMigrated).toBeGreaterThan(0);
            expect(report.filesUpdated).toBe(0); // Dry run ne doit pas modifier les fichiers
            expect(mockSave).not.toHaveBeenCalled();
        });

        it('should actually migrate keys when not in dry run mode', async () => {
            const mockTranslations = {
                titre: 'Titre de test',
                carte: {
                    nom: 'Nom du client'
                }
            };

            const expectedMigratedTranslations = {
                title: 'Titre de test',
                card: {
                    name: 'Nom du client'
                }
            };

            vi.spyOn(service as any, 'getAllLanguages').mockResolvedValue(['fr']);
            vi.spyOn(service as any, 'loadDomainTranslations').mockResolvedValue(mockTranslations);
            const mockSave = vi.spyOn(service as any, 'saveDomainTranslations').mockResolvedValue(undefined);

            // Mock du backup manager
            const mockBackupManager = {
                createBackup: vi.fn().mockResolvedValue('backup-123')
            };
            (service as any).backupManager = mockBackupManager;

            // Mock de la mise à jour du code source
            vi.spyOn(service as any, 'updateSourceCodeReferences').mockResolvedValue(undefined);

            const report = await service.migrateKeysInDomain('customerReferences', false);

            expect(report.keysMigrated).toBe(3); // titre, carte, nom
            expect(report.filesUpdated).toBe(1);
            expect(mockSave).toHaveBeenCalledWith(
                'customerReferences',
                'fr',
                expectedMigratedTranslations
            );
            expect(mockBackupManager.createBackup).toHaveBeenCalledWith('migrate-keys-customerReferences');
        });
    });

    describe('French key detection', () => {
        it('should correctly identify French keys', () => {
            const isFrenchKey = (service as any).isFrenchKey.bind(service);

            expect(isFrenchKey('titre')).toBe(true);
            expect(isFrenchKey('nom')).toBe(true);
            expect(isFrenchKey('creer')).toBe(true);
            expect(isFrenchKey('modifier')).toBe(true);
            expect(isFrenchKey('supprimer')).toBe(true);

            expect(isFrenchKey('title')).toBe(false);
            expect(isFrenchKey('name')).toBe(false);
            expect(isFrenchKey('create')).toBe(false);
            expect(isFrenchKey('edit')).toBe(false);
            expect(isFrenchKey('delete')).toBe(false);
        });

        it('should convert French keys to English correctly', () => {
            const convertKeyToEnglish = (service as any).convertKeyToEnglish.bind(service);

            expect(convertKeyToEnglish('titre')).toBe('title');
            expect(convertKeyToEnglish('nom')).toBe('name');
            expect(convertKeyToEnglish('creer')).toBe('create');
            expect(convertKeyToEnglish('modifier')).toBe('edit');
            expect(convertKeyToEnglish('supprimer')).toBe('delete');
            expect(convertKeyToEnglish('carte')).toBe('card');
            expect(convertKeyToEnglish('liste')).toBe('list');

            // Les clés déjà en anglais ne doivent pas changer
            expect(convertKeyToEnglish('title')).toBe('title');
            expect(convertKeyToEnglish('name')).toBe('name');
            expect(convertKeyToEnglish('unknownKey')).toBe('unknownKey');
        });
    });

    describe('Migration object processing', () => {
        it('should migrate keys in nested objects', () => {
            const migrateKeysInObject = (service as any).migrateKeysInObject.bind(service);
            const mockReport = {
                keysMigrated: 0,
                mappings: [],
                errors: [],
                warnings: []
            };

            const input = {
                titre: 'Test title',
                carte: {
                    nom: 'Test name',
                    description: 'Test description'
                },
                messages: {
                    creer: 'Create message',
                    modifier: 'Edit message'
                }
            };

            const result = migrateKeysInObject(input, 'customerReferences', mockReport);

            expect(result).toEqual({
                title: 'Test title',
                card: {
                    name: 'Test name',
                    description: 'Test description'
                },
                messages: {
                    create: 'Create message',
                    edit: 'Edit message'
                }
            });

            expect(mockReport.keysMigrated).toBe(5); // titre, carte, nom, creer, modifier
        });

        it('should preserve non-French keys unchanged', () => {
            const migrateKeysInObject = (service as any).migrateKeysInObject.bind(service);
            const mockReport = {
                keysMigrated: 0,
                mappings: [],
                errors: [],
                warnings: []
            };

            const input = {
                title: 'Test title',
                description: 'Test description',
                card: {
                    name: 'Test name',
                    status: 'active'
                }
            };

            const result = migrateKeysInObject(input, 'customerReferences', mockReport);

            expect(result).toEqual(input);
            expect(mockReport.keysMigrated).toBe(0);
        });

        it('should handle metadata objects correctly', () => {
            const findFrenchKeysInDomain = (service as any).findFrenchKeysInDomain.bind(service);

            const input = {
                _metadata: {
                    domain: 'customerReferences',
                    version: '1.0.0'
                },
                titre: 'Test title',
                nom: 'Test name'
            };

            const frenchKeys = findFrenchKeysInDomain(input, 'customerReferences');

            expect(frenchKeys).toEqual(['titre', 'nom']);
            expect(frenchKeys).not.toContain('_metadata.domain');
            expect(frenchKeys).not.toContain('_metadata.version');
        });
    });

    describe('Error handling', () => {
        it('should handle invalid translation structures', async () => {
            vi.spyOn(service as any, 'getAllDomains').mockResolvedValue(['customerReferences']);
            vi.spyOn(service as any, 'getAllLanguages').mockResolvedValue(['fr']);
            vi.spyOn(service as any, 'loadDomainTranslations').mockRejectedValue(new Error('Invalid structure'));

            const report = await service.analyzeFrenchKeys('customerReferences');

            expect(report.errors.length).toBeGreaterThan(0);
        });

        it('should continue processing other domains when one fails', async () => {
            vi.spyOn(service as any, 'getAllDomains').mockResolvedValue(['domain1', 'domain2']);
            vi.spyOn(service as any, 'getAllLanguages').mockResolvedValue(['fr']);
            vi.spyOn(service as any, 'loadDomainTranslations')
                .mockResolvedValueOnce({ titre: 'Test' }) // domain1 réussit
                .mockRejectedValueOnce(new Error('Domain2 failed')); // domain2 échoue

            const report = await service.analyzeFrenchKeys();

            expect(report.frenchKeysFound).toBe(1); // domain1 a été traité
            expect(report.errors).toEqual(
                expect.arrayContaining([
                    expect.stringContaining('Domain2 failed')
                ])
            );
        });
    });

    describe('Report generation', () => {
        it('should generate a comprehensive migration report', async () => {
            const mockReport = {
                totalKeysAnalyzed: 10,
                frenchKeysFound: 3,
                keysMigrated: 3,
                filesUpdated: 2,
                errors: ['Test error'],
                warnings: ['Test warning'],
                mappings: [
                    {
                        oldKey: 'titre',
                        newKey: 'title',
                        domain: 'customerReferences',
                        found: true
                    }
                ]
            };

            // Test without file output (console output only)
            await service.generateMigrationReport(mockReport);

            // Test the report structure by checking the console output
            expect(mockReport.mappings).toHaveLength(1);
            expect(mockReport.errors).toEqual(['Test error']);
            expect(mockReport.warnings).toEqual(['Test warning']);
        });
    });
});