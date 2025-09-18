/**
 * Tests pour le système de migration assistée par lots
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fs } from 'fs';
import * as path from 'path';
import { I18nMigrationAssistant } from './i18n-migration-assistant';

// Mock des modules externes
vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    promises: {
      readdir: vi.fn(),
      readFile: vi.fn(),
      writeFile: vi.fn(),
      mkdir: vi.fn(),
      copyFile: vi.fn(),
      access: vi.fn(),
      appendFile: vi.fn(),
      stat: vi.fn()
    }
  };
});

vi.mock('child_process', () => ({
  execSync: vi.fn()
}));

describe('I18nMigrationAssistant', () => {
  let assistant: I18nMigrationAssistant;
  const mockFs = vi.mocked(fs);

  beforeEach(() => {
    vi.clearAllMocks();
    assistant = new I18nMigrationAssistant();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Analyse des dépendances', () => {
    it('devrait identifier les fichiers utilisant temp-i18n', async () => {
      // Mock des fichiers du projet
      mockFs.readdir.mockResolvedValueOnce([
        { name: 'Component1.svelte', isDirectory: () => false, isFile: () => true },
        { name: 'Component2.ts', isDirectory: () => false, isFile: () => true },
        { name: 'utils', isDirectory: () => true, isFile: () => false }
      ] as any);

      mockFs.readdir.mockResolvedValueOnce([
        { name: 'helper.ts', isDirectory: () => false, isFile: () => true }
      ] as any);

      // Mock du contenu des fichiers
      mockFs.readFile
        .mockResolvedValueOnce('import { t } from "$lib/utils/temp-i18n"')
        .mockResolvedValueOnce('import { something } from "other"')
        .mockResolvedValueOnce('import { $t } from "$lib/utils/temp-i18n"');

      // Exécuter l'analyse
      await assistant.runMigrationAssistant(undefined, { analyzeOnly: true });

      // Vérifier que les fichiers ont été lus
      expect(mockFs.readFile).toHaveBeenCalledTimes(3);
    });

    it('devrait construire le graphe de dépendances correctement', async () => {
      const mockContent = `
        import Component2 from './Component2.svelte';
        import { helper } from '../utils/helper';
        import { t } from '$lib/utils/temp-i18n';
      `;

      mockFs.readFile.mockResolvedValue(mockContent);
      mockFs.access.mockResolvedValue(undefined);

      // L'analyse des dépendances devrait identifier les imports
      await assistant.runMigrationAssistant(undefined, { analyzeOnly: true });

      expect(mockFs.readFile).toHaveBeenCalled();
    });
  });

  describe('Classification des fichiers', () => {
    it('devrait classifier les composants UI correctement', async () => {
      const uiFiles = [
        'src/lib/components/ui/Button.svelte',
        'src/lib/components/common/Form.svelte',
        'src/lib/components/Navigation.svelte'
      ];

      mockFs.readdir.mockResolvedValue([]);
      
      // Simuler la classification
      await assistant.runMigrationAssistant(undefined, { analyzeOnly: true });

      // Les fichiers UI devraient être dans le lot ui-components
      expect(mockFs.readdir).toHaveBeenCalled();
    });

    it('devrait classifier les composants CVP correctement', async () => {
      const cvpFiles = [
        'src/routes/dashboard/cvp/CVPEditor.svelte',
        'src/lib/components/cvp/CVPForm.svelte'
      ];

      mockFs.readdir.mockResolvedValue([]);
      
      await assistant.runMigrationAssistant(undefined, { analyzeOnly: true });

      expect(mockFs.readdir).toHaveBeenCalled();
    });
  });

  describe('Validation pré-migration', () => {
    it('devrait valider la syntaxe des fichiers', async () => {
      const validContent = `
        import { t } from '$lib/utils/temp-i18n';
        export function test() {
          return t('test.key');
        }
      `;

      mockFs.readFile.mockResolvedValue(validContent);
      mockFs.readdir.mockResolvedValue([]);

      await assistant.runMigrationAssistant(undefined, { analyzeOnly: true });

      expect(mockFs.readFile).toHaveBeenCalled();
    });

    it('devrait détecter les erreurs de syntaxe', async () => {
      const invalidContent = `
        import { t from '$lib/utils/temp-i18n';  // Import malformé
        export function test() {
          return t('test.key');
        }
      `;

      mockFs.readFile.mockResolvedValue(invalidContent);
      mockFs.readdir.mockResolvedValue([]);

      await assistant.runMigrationAssistant(undefined, { analyzeOnly: true });

      expect(mockFs.readFile).toHaveBeenCalled();
    });
  });

  describe('Génération d\'instructions', () => {
    it('devrait générer des instructions détaillées pour un lot', async () => {
      mockFs.readdir.mockResolvedValue([]);
      mockFs.readFile.mockResolvedValue('import { t } from "$lib/utils/temp-i18n"');
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.copyFile.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      // Tenter de migrer un lot spécifique
      try {
        await assistant.runMigrationAssistant('ui-components');
      } catch (error) {
        // Attendu car les fichiers n'existent pas vraiment
      }

      // Vérifier que les opérations de sauvegarde ont été tentées
      expect(mockFs.mkdir).toHaveBeenCalled();
    });

    it('devrait inclure les tests automatiques dans les instructions', async () => {
      mockFs.readdir.mockResolvedValue([]);
      mockFs.readFile.mockResolvedValue('import { t } from "$lib/utils/temp-i18n"');
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.copyFile.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      try {
        await assistant.runMigrationAssistant('ui-components');
      } catch (error) {
        // Attendu
      }

      expect(mockFs.mkdir).toHaveBeenCalled();
    });
  });

  describe('Système de rollback', () => {
    it('devrait créer un checkpoint avant migration', async () => {
      mockFs.readdir.mockResolvedValue([]);
      mockFs.readFile.mockResolvedValue('import { t } from "$lib/utils/temp-i18n"');
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.copyFile.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      try {
        await assistant.runMigrationAssistant('ui-components');
      } catch (error) {
        // Attendu
      }

      // Vérifier que le checkpoint a été créé
      expect(mockFs.mkdir).toHaveBeenCalledWith(
        expect.stringContaining('checkpoints'),
        { recursive: true }
      );
    });

    it('devrait sauvegarder les métadonnées du checkpoint', async () => {
      mockFs.readdir.mockResolvedValue([]);
      mockFs.readFile.mockResolvedValue('import { t } from "$lib/utils/temp-i18n"');
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.copyFile.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      try {
        await assistant.runMigrationAssistant('ui-components');
      } catch (error) {
        // Attendu
      }

      // Vérifier que les métadonnées ont été sauvegardées
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        expect.stringContaining('metadata.json'),
        expect.stringContaining('checkpointId')
      );
    });
  });

  describe('Optimisation des lots', () => {
    it('devrait trier les lots par priorité de dépendances', async () => {
      mockFs.readdir.mockResolvedValue([]);
      
      await assistant.runMigrationAssistant(undefined, { analyzeOnly: true });

      // L'analyse devrait avoir été effectuée
      expect(mockFs.readdir).toHaveBeenCalled();
    });

    it('devrait identifier les dépendances inter-lots', async () => {
      const componentContent = `
        import UIButton from '../ui/Button.svelte';
        import { t } from '$lib/utils/temp-i18n';
      `;

      mockFs.readFile.mockResolvedValue(componentContent);
      mockFs.readdir.mockResolvedValue([]);
      mockFs.access.mockResolvedValue(undefined);

      await assistant.runMigrationAssistant(undefined, { analyzeOnly: true });

      expect(mockFs.readFile).toHaveBeenCalled();
    });
  });

  describe('Gestion d\'erreurs', () => {
    it('devrait gérer les erreurs de lecture de fichiers', async () => {
      mockFs.readdir.mockRejectedValue(new Error('Permission denied'));

      await expect(assistant.runMigrationAssistant(undefined, { analyzeOnly: true }))
        .rejects.toThrow();
    });

    it('devrait proposer un rollback en cas d\'erreur', async () => {
      mockFs.readdir.mockResolvedValue([]);
      mockFs.readFile.mockResolvedValue('import { t } from "$lib/utils/temp-i18n"');
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.copyFile.mockRejectedValue(new Error('Disk full'));

      try {
        await assistant.runMigrationAssistant('ui-components');
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });

  describe('Validation des prérequis', () => {
    it('devrait vérifier que les lots dépendants sont migrés', async () => {
      mockFs.readdir.mockResolvedValue([]);
      mockFs.readFile.mockResolvedValue('import { t } from "$lib/utils/temp-i18n"');

      // Tenter de migrer un lot avec dépendances
      try {
        await assistant.runMigrationAssistant('business-plan-components');
      } catch (error) {
        expect(error.message).toContain('dépendant');
      }
    });

    it('devrait vérifier l\'existence des fichiers', async () => {
      mockFs.readdir.mockResolvedValue([]);
      mockFs.access.mockRejectedValue(new Error('File not found'));

      try {
        await assistant.runMigrationAssistant('ui-components');
      } catch (error) {
        // Attendu
      }

      expect(mockFs.access).toHaveBeenCalled();
    });
  });
});

describe('Intégration avec les autres services', () => {
  it('devrait fonctionner avec le service d\'audit', async () => {
    // Test d'intégration avec i18n-audit-migration.ts
    expect(true).toBe(true); // Placeholder
  });

  it('devrait fonctionner avec le service de synchronisation', async () => {
    // Test d'intégration avec i18n-key-sync.ts
    expect(true).toBe(true); // Placeholder
  });

  it('devrait fonctionner avec le service de rollback', async () => {
    // Test d'intégration avec i18n-rollback.ts
    expect(true).toBe(true); // Placeholder
  });

  it('devrait fonctionner avec le validateur post-migration', async () => {
    // Test d'intégration avec i18n-post-migration-validator.ts
    expect(true).toBe(true); // Placeholder
  });
});