/**
 * Tests pour le service d'extraction et synchronisation des clés i18n
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { KeySyncService } from './key-sync.service';

// Mock fs module
vi.mock('fs');
const mockFs = vi.mocked(fs);

describe('KeySyncService', () => {
  let service: KeySyncService;
  let mockTempI18nContent: string;
  let mockFrJsonContent: any;
  let mockEnJsonContent: any;

  beforeEach(() => {
    service = new KeySyncService();

    // Mock temp-i18n.ts content
    mockTempI18nContent = `
const translations: Record<string, string> = {
  'states.erreurChargementEntreprise': 'Erreur chargement entreprise',
  'navigation.plan.cvp': 'CVP',
  'actions.configurezVotreEntreprise': 'Configurez votre entreprise',
  'common.monEntreprise': 'Mon Entreprise',
  'forms.nomDeVotreEntreprise': 'Nom de votre entreprise'
};

const additionalTranslations: Record<string, string> = {
  'states.erreurChargementStatistiquesCvp': 'Erreur chargement statistiques CVP',
  'common.exportPowerpointDemarre': 'Export PowerPoint démarré'
};
`;

    // Mock fr.json content
    mockFrJsonContent = {
      common: {
        actions: {
          save: 'Sauvegarder',
          cancel: 'Annuler'
        }
      },
      states: {
        loading: 'Chargement...'
      }
    };

    // Mock en.json content
    mockEnJsonContent = {
      common: {
        actions: {
          save: 'Save',
          cancel: 'Cancel'
        }
      },
      states: {
        loading: 'Loading...'
      }
    };

    // Setup fs mocks
    mockFs.existsSync.mockReturnValue(true);
    mockFs.readFileSync.mockImplementation((filePath: any) => {
      const pathStr = String(filePath);
      if (pathStr.includes('temp-i18n.ts')) {
        return mockTempI18nContent;
      } else if (pathStr.includes('fr.json')) {
        return JSON.stringify(mockFrJsonContent, null, 2);
      } else if (pathStr.includes('en.json')) {
        return JSON.stringify(mockEnJsonContent, null, 2);
      }
      return '';
    });

    mockFs.writeFileSync.mockImplementation(() => { });
    mockFs.copyFileSync.mockImplementation(() => { });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('extractKeysFromTempI18n', () => {
    it('should extract all keys from temp-i18n.ts', async () => {
      const keys = await service.extractKeysFromTempI18n();

      expect(keys).toHaveLength(7); // 5 from translations + 2 from additionalTranslations

      // Vérifier quelques clés spécifiques
      const statesKey = keys.find(k => k.key === 'states.erreurChargementEntreprise');
      expect(statesKey).toBeDefined();
      expect(statesKey?.value).toBe('Erreur chargement entreprise');
      expect(statesKey?.metadata.category).toBe('states');
      expect(statesKey?.metadata.context).toBe('États et messages de statut');

      const navigationKey = keys.find(k => k.key === 'navigation.plan.cvp');
      expect(navigationKey).toBeDefined();
      expect(navigationKey?.value).toBe('CVP');
      expect(navigationKey?.metadata.category).toBe('navigation');
      expect(navigationKey?.metadata.component).toBe('CVP');
    });

    it('should generate correct metadata for different key categories', async () => {
      const keys = await service.extractKeysFromTempI18n();

      // Vérifier les métadonnées par catégorie
      const statesKey = keys.find(k => k.key.startsWith('states.'));
      expect(statesKey?.metadata.category).toBe('states');
      expect(statesKey?.metadata.context).toBe('États et messages de statut');

      const actionsKey = keys.find(k => k.key.startsWith('actions.'));
      expect(actionsKey?.metadata.category).toBe('actions');
      expect(actionsKey?.metadata.context).toBe('Actions utilisateur');

      const formsKey = keys.find(k => k.key.startsWith('forms.'));
      expect(formsKey?.metadata.category).toBe('forms');
      expect(formsKey?.metadata.context).toBe('Formulaires et validation');
    });

    it('should handle missing temp-i18n.ts file', async () => {
      mockFs.existsSync.mockReturnValue(false);

      await expect(service.extractKeysFromTempI18n()).rejects.toThrow('Fichier temp-i18n.ts non trouvé');
    });

    it('should handle malformed temp-i18n.ts content', async () => {
      mockFs.readFileSync.mockReturnValue('invalid content');

      const keys = await service.extractKeysFromTempI18n();
      expect(keys).toHaveLength(0);
    });
  });

  describe('syncKeysToI18nSystem', () => {
    it('should add missing keys to fr.json and en.json', async () => {
      const extractedKeys = await service.extractKeysFromTempI18n();
      const result = await service.syncKeysToI18nSystem(extractedKeys);

      expect(result.totalProcessed).toBe(7);
      expect(result.addedToFr.length).toBeGreaterThan(0);
      expect(result.addedToEn.length).toBeGreaterThan(0);
      expect(result.errors).toHaveLength(0);

      // Vérifier que writeFileSync a été appelé pour sauvegarder les fichiers
      expect(mockFs.writeFileSync).toHaveBeenCalled();
    });

    it('should not add keys that already exist', async () => {
      // Ajouter une clé existante dans les mocks
      mockFrJsonContent.states.erreurChargementEntreprise = 'Erreur chargement entreprise';
      mockEnJsonContent.states.erreurChargementEntreprise = 'Company loading error';

      const extractedKeys = await service.extractKeysFromTempI18n();
      const result = await service.syncKeysToI18nSystem(extractedKeys);

      expect(result.addedToFr).not.toContain('states.erreurChargementEntreprise');
      expect(result.addedToEn).not.toContain('states.erreurChargementEntreprise');
    });

    it('should generate English translations for French text', async () => {
      const extractedKeys = await service.extractKeysFromTempI18n();
      await service.syncKeysToI18nSystem(extractedKeys);

      // Vérifier que writeFileSync a été appelé avec du contenu traduit
      const writeFileCalls = mockFs.writeFileSync.mock.calls;
      const enJsonCall = writeFileCalls.find(call =>
        typeof call[0] === 'string' && call[0].includes('en.json')
      );

      expect(enJsonCall).toBeDefined();
      if (enJsonCall) {
        const savedContent = JSON.parse(enJsonCall[1] as string);
        // Vérifier qu'il y a des traductions générées
        expect(savedContent).toBeDefined();
      }
    });

    it('should handle JSON parsing errors gracefully', async () => {
      mockFs.readFileSync.mockImplementation((filePath: any) => {
        const pathStr = String(filePath);
        if (pathStr.includes('fr.json')) {
          return 'invalid json';
        }
        return mockTempI18nContent;
      });

      const extractedKeys = await service.extractKeysFromTempI18n();

      await expect(service.syncKeysToI18nSystem(extractedKeys)).rejects.toThrow();
    });

    it('should create backup before modifying files', async () => {
      const extractedKeys = await service.extractKeysFromTempI18n();
      await service.syncKeysToI18nSystem(extractedKeys);

      // Vérifier que copyFileSync a été appelé pour créer des sauvegardes
      expect(mockFs.copyFileSync).toHaveBeenCalled();
    });
  });

  describe('validateKeyStructure', () => {
    it('should identify missing keys in fr.json and en.json', async () => {
      const validation = await service.validateKeyStructure();

      expect(validation.missingInFr.length).toBeGreaterThan(0);
      expect(validation.missingInEn.length).toBeGreaterThan(0);
      expect(validation.isValid).toBe(false);
    });

    it('should identify valid keys that exist in both files', async () => {
      // Ajouter quelques clés dans les deux fichiers
      mockFrJsonContent.states.erreurChargementEntreprise = 'Erreur chargement entreprise';
      mockEnJsonContent.states.erreurChargementEntreprise = 'Company loading error';

      const validation = await service.validateKeyStructure();

      expect(validation.validKeys).toContain('states.erreurChargementEntreprise');
    });

    it('should return valid structure when all keys are present', async () => {
      // Mock tous les fichiers avec toutes les clés présentes
      const extractedKeys = await service.extractKeysFromTempI18n();

      // Ajouter toutes les clés aux mocks
      extractedKeys.forEach(key => {
        const keys = key.key.split('.');
        let frCurrent = mockFrJsonContent;
        let enCurrent = mockEnJsonContent;

        for (let i = 0; i < keys.length - 1; i++) {
          if (!frCurrent[keys[i]]) frCurrent[keys[i]] = {};
          if (!enCurrent[keys[i]]) enCurrent[keys[i]] = {};
          frCurrent = frCurrent[keys[i]];
          enCurrent = enCurrent[keys[i]];
        }

        frCurrent[keys[keys.length - 1]] = key.value;
        enCurrent[keys[keys.length - 1]] = `EN: ${key.value}`;
      });

      const validation = await service.validateKeyStructure();

      expect(validation.isValid).toBe(true);
      expect(validation.missingInFr).toHaveLength(0);
      expect(validation.missingInEn).toHaveLength(0);
      expect(validation.validKeys.length).toBe(extractedKeys.length);
    });
  });

  describe('generateSyncReport', () => {
    it('should generate a comprehensive sync report', async () => {
      const report = await service.generateSyncReport();

      expect(report).toContain('# Rapport de Synchronisation des Clés i18n');
      expect(report).toContain('## Statistiques');
      expect(report).toContain('## Répartition par catégorie');
      expect(report).toContain('Clés extraites:');
      expect(report).toContain('Clés valides:');
    });

    it('should include missing keys sections when applicable', async () => {
      const report = await service.generateSyncReport();

      // Comme il y aura des clés manquantes dans notre test
      expect(report).toContain('## Clés manquantes en français');
      expect(report).toContain('## Clés manquantes en anglais');
    });

    it('should show category breakdown', async () => {
      const report = await service.generateSyncReport();

      expect(report).toContain('states:');
      expect(report).toContain('navigation:');
      expect(report).toContain('actions:');
      expect(report).toContain('common:');
      expect(report).toContain('forms:');
    });
  });

  describe('nested key operations', () => {
    it('should correctly handle nested key paths', async () => {
      const extractedKeys = [
        {
          key: 'deep.nested.key.path',
          value: 'Test value',
          metadata: {
            context: 'Test',
            component: 'Test',
            category: 'test',
            extractedFrom: 'test',
            extractedAt: new Date().toISOString()
          }
        }
      ];

      const result = await service.syncKeysToI18nSystem(extractedKeys);

      expect(result.addedToFr).toContain('deep.nested.key.path');
      expect(result.addedToEn).toContain('deep.nested.key.path');
    });

    it('should not overwrite existing nested structures', async () => {
      // Ajouter une structure imbriquée existante
      mockFrJsonContent.existing = {
        nested: {
          key: 'existing value'
        }
      };

      const extractedKeys = [
        {
          key: 'existing.nested.newkey',
          value: 'New value',
          metadata: {
            context: 'Test',
            component: 'Test',
            category: 'test',
            extractedFrom: 'test',
            extractedAt: new Date().toISOString()
          }
        }
      ];

      const result = await service.syncKeysToI18nSystem(extractedKeys);

      expect(result.addedToFr).toContain('existing.nested.newkey');
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('error handling', () => {
    it('should handle file system errors gracefully', async () => {
      mockFs.readFileSync.mockImplementation(() => {
        throw new Error('File system error');
      });

      await expect(service.extractKeysFromTempI18n()).rejects.toThrow('Erreur extraction clés temp-i18n');
    });

    it('should handle JSON write errors', async () => {
      mockFs.writeFileSync.mockImplementation(() => {
        throw new Error('Write error');
      });

      const extractedKeys = await service.extractKeysFromTempI18n();

      await expect(service.syncKeysToI18nSystem(extractedKeys)).rejects.toThrow('Erreur synchronisation clés');
    });

    it('should validate JSON syntax before saving', async () => {
      // Mock pour créer un objet qui ne peut pas être sérialisé
      const extractedKeys = [
        {
          key: 'test.key',
          value: 'test value',
          metadata: {
            context: 'Test',
            component: 'Test',
            category: 'test',
            extractedFrom: 'test',
            extractedAt: new Date().toISOString()
          }
        }
      ];

      // Le service devrait gérer cela sans erreur
      const result = await service.syncKeysToI18nSystem(extractedKeys);
      expect(result.errors).toHaveLength(0);
    });
  });
});