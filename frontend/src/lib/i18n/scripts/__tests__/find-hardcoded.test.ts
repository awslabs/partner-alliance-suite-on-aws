import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import { HardcodedTextDetector } from '../find-hardcoded.js';
import { TranslationFileManager } from '../utils/file-manager.js';
import { TranslationKeyParser } from '../utils/key-parser.js';
import { BackupManager } from '../utils/backup-manager.js';
import { _ } from '$lib/i18n';
import { get } from 'svelte/store';

// Mock des dépendances
vi.mock('fs', () => ({
  default: {
    promises: {
      readFile: vi.fn(),
      writeFile: vi.fn(),
      readdir: vi.fn(),
      mkdir: vi.fn(),
      access: vi.fn(),
      copyFile: vi.fn(),
      unlink: vi.fn()
    }
  },
  promises: {
    readFile: vi.fn(),
    writeFile: vi.fn(),
    readdir: vi.fn(),
    mkdir: vi.fn(),
    access: vi.fn(),
    copyFile: vi.fn(),
    unlink: vi.fn()
  }
}));

vi.mock('glob', () => ({
  glob: vi.fn()
}));

vi.mock('../utils/file-manager.js');
vi.mock('../utils/key-parser.js');
vi.mock('../utils/backup-manager.js');

describe('HardcodedTextDetector', () => {
  let detector: HardcodedTextDetector;
  let mockFileManager: any;
  let mockKeyParser: any;
  let mockBackupManager: any;

  beforeEach(() => {
    // Reset des mocks
    vi.clearAllMocks();

    // Mock des classes utilitaires
    mockFileManager = {
      loadDomainTranslations: vi.fn().mockResolvedValue({}),
      saveDomainTranslations: vi.fn().mockResolvedValue(undefined),
      getAllDomains: vi.fn().mockResolvedValue(['common', 'customerReferences']),
      getAllLanguages: vi.fn().mockResolvedValue(['fr', 'en'])
    };

    mockKeyParser = {
      validateKeyFormat: vi.fn().mockReturnValue(true),
      parseKeyPath: vi.fn().mockReturnValue({
        path: 'domains.common.general.test',
        domain: 'common',
        section: ['general', 'test'],
        fullPath: ['domains', 'common', 'general', 'test']
      }),
      setKeyInObject: vi.fn()
    };

    mockBackupManager = {
      createBackup: vi.fn().mockResolvedValue('backup-id')
    };

    vi.mocked(TranslationFileManager).mockImplementation(() => mockFileManager);
    vi.mocked(TranslationKeyParser).mockImplementation(() => mockKeyParser);
    vi.mocked(BackupManager).mockImplementation(() => mockBackupManager);

    detector = new HardcodedTextDetector();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('findHardcodedTexts', () => {
    it('should detect hardcoded texts in source files', async () => {
      // Mock glob pour retourner des fichiers de test
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue([
        '/test/src/components/TestComponent.svelte',
        '/test/src/lib/TestService.ts'
      ]);

      // Mock du contenu des fichiers
      vi.mocked(fs.readFile).mockImplementation(async (filePath: any) => {
        if (filePath.includes('TestComponent.svelte')) {
          return `
            <script>
              let title = "Mon Titre";
            </script>
            <h1>{title}</h1>
            <button>Créer un élément</button>
          `;
        }
        if (filePath.includes('TestService.ts')) {
          return `
            export class TestService {
              getMessage() {
                return "Message d'erreur";
              }
            }
          `;
        }
        return 'const test = "default content";';
      });

      const result = await detector.findHardcodedTexts({
        validateOnly: true,
        minConfidence: 0.5
      });

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);

      // Vérifier qu'au moins un texte a été détecté
      const foundTexts = result.map(r => r.text);
      expect(foundTexts).toContain('Mon Titre');
    });

    it('should filter texts by confidence level', async () => {
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue(['/test/src/test.svelte']);

      vi.mocked(fs.readFile).mockResolvedValue(`
        <script>
          let userMessage = "Bienvenue sur notre application";
          let technicalId = "abc123def456";
          console.log("Debug message");
        </script>
      `);

      // Test avec confiance élevée
      const highConfidenceResult = await detector.findHardcodedTexts({
        validateOnly: true,
        minConfidence: 0.8
      });

      // Test avec confiance faible
      const lowConfidenceResult = await detector.findHardcodedTexts({
        validateOnly: true,
        minConfidence: 0.3
      });

      expect(lowConfidenceResult.length).toBeGreaterThanOrEqual(highConfidenceResult.length);
    });

    it('should exclude technical patterns', async () => {
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue(['/test/src/test.ts']);

      vi.mocked(fs.readFile).mockResolvedValue(`
        const API_URL = "https://api.example.com";
        const VERSION = "1.2.3";
        const USER_ID = "abc123def456";
        const EMAIL = "test@example.com";
        const userMessage = "Bonjour utilisateur";
      `);

      const result = await detector.findHardcodedTexts({
        validateOnly: true,
        minConfidence: 0.5
      });

      const foundTexts = result.map(r => r.text);
      
      // Ne devrait pas détecter les patterns techniques
      expect(foundTexts).not.toContain('https://api.example.com');
      expect(foundTexts).not.toContain('1.2.3');
      expect(foundTexts).not.toContain('abc123def456');
      expect(foundTexts).not.toContain('test@example.com');
      
      // Devrait détecter le message utilisateur
      expect(foundTexts).toContain('Bonjour utilisateur');
    });

    it('should exclude console.log and technical contexts', async () => {
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue(['/test/src/test.ts']);

      vi.mocked(fs.readFile).mockResolvedValue(`
        console.log("Debug information");
        console.error("Error occurred");
        throw new Error("Technical error");
        const userTitle = "Titre de la page";
        localStorage.setItem("key", "value");
      `);

      const result = await detector.findHardcodedTexts({
        validateOnly: true,
        minConfidence: 0.5
      });

      const foundTexts = result.map(r => r.text);
      
      // Ne devrait pas détecter les contextes techniques
      expect(foundTexts).not.toContain('Debug information');
      expect(foundTexts).not.toContain('Error occurred');
      expect(foundTexts).not.toContain('Technical error');
      expect(foundTexts).not.toContain('key');
      expect(foundTexts).not.toContain('value');
      
      // Devrait détecter le titre utilisateur
      expect(foundTexts).toContain('Titre de la page');
    });

    it('should suggest appropriate keys and domains', async () => {
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue(['/test/src/routes/customer-references/list.svelte']);

      vi.mocked(fs.readFile).mockResolvedValue(`
        <h1>Liste des références clients</h1>
        <button>Créer une référence</button>
      `);

      const result = await detector.findHardcodedTexts({
        validateOnly: true,
        minConfidence: 0.5
      });

      expect(result.length).toBeGreaterThan(0);
      
      const firstResult = result[0];
      expect(firstResult.suggestedDomain).toBe('customerReferences');
      expect(firstResult.suggestedKey).toMatch(/^domains\.customerReferences\./);
    });

    it('should handle different file types appropriately', async () => {
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue([
        '/test/src/Component.svelte',
        '/test/src/service.ts'
      ]);

      vi.mocked(fs.readFile).mockImplementation(async (filePath: any) => {
        if (filePath.includes('Component.svelte')) {
          return '<button>Sauvegarder</button>';
        }
        if (filePath.includes('service.ts')) {
          return 'return "Données sauvegardées";';
        }
        return '';
      });

      const result = await detector.findHardcodedTexts({
        validateOnly: true,
        minConfidence: 0.5
      });

      // Vérifier que les fichiers .svelte ont une confiance plus élevée
      const svelteResults = result.filter(r => r.file.includes('Component.svelte'));
      const tsResults = result.filter(r => r.file.includes('service.ts'));

      if (svelteResults.length > 0 && tsResults.length > 0) {
        expect(svelteResults[0].confidence).toBeGreaterThanOrEqual(tsResults[0].confidence);
      }
    });
  });

  describe('confidence calculation', () => {
    it('should give high confidence to user-facing text', async () => {
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue(['/test/src/test.svelte']);

      vi.mocked(fs.readFile).mockResolvedValue(`
        <button class="btn">Créer un nouveau projet</button>
        <span title="Aide contextuelle">Information</span>
        <p>Bienvenue dans l'application</p>
      `);

      const result = await detector.findHardcodedTexts({
        validateOnly: true,
        minConfidence: 0.1
      });

      // Tous ces textes devraient avoir une confiance élevée
      const highConfidenceTexts = result.filter(r => r.confidence > 0.7);
      expect(highConfidenceTexts.length).toBeGreaterThan(0);
    });

    it('should give low confidence to technical text', async () => {
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue(['/test/src/test.ts']);

      vi.mocked(fs.readFile).mockResolvedValue(`
        const API_ENDPOINT = "https://api.example.com/v1";
        const camelCaseVariable = "someValue";
        const CONSTANT_VALUE = "CONFIGURATION";
        console.log("Debug message");
      `);

      const result = await detector.findHardcodedTexts({
        validateOnly: true,
        minConfidence: 0.1
      });

      // Ces textes devraient avoir une confiance faible ou être exclus
      const lowConfidenceTexts = result.filter(r => r.confidence < 0.5);
      expect(result.length).toBe(lowConfidenceTexts.length);
    });
  });

  describe('domain and key suggestion', () => {
    it('should infer domain from file path correctly', async () => {
      const testCases = [
        {
          path: '/src/routes/customer-references/list.svelte',
          expectedDomain: 'customerReferences'
        },
        {
          path: '/src/routes/business-plans/edit.svelte',
          expectedDomain: 'businessPlans'
        },
        {
          path: '/src/lib/components/navigation/menu.svelte',
          expectedDomain: 'navigation'
        },
        {
          path: '/src/routes/dashboard/overview.svelte',
          expectedDomain: 'dashboard'
        },
        {
          path: '/src/lib/utils/helper.ts',
          expectedDomain: 'common'
        }
      ];

      const { glob } = await import('glob');

      for (const testCase of testCases) {
        vi.mocked(glob).mockResolvedValue([testCase.path]);
        vi.mocked(fs.readFile).mockResolvedValue('const message = "Test message";');

        const result = await detector.findHardcodedTexts({
          validateOnly: true,
          minConfidence: 0.5
        });

        if (result.length > 0) {
          expect(result[0].suggestedDomain).toBe(testCase.expectedDomain);
        }
      }
    });

    it('should infer section from file path correctly', async () => {
      const testCases = [
        {
          path: '/src/components/list/ItemList.svelte',
          expectedSection: 'list'
        },
        {
          path: '/src/components/form/EditForm.svelte',
          expectedSection: 'form'
        },
        {
          path: '/src/components/card/ItemCard.svelte',
          expectedSection: 'card'
        },
        {
          path: '/src/components/modal/ConfirmModal.svelte',
          expectedSection: 'modal'
        },
        {
          path: '/src/components/navigation/NavBar.svelte',
          expectedSection: 'navigation'
        }
      ];

      const { glob } = await import('glob');

      for (const testCase of testCases) {
        vi.mocked(glob).mockResolvedValue([testCase.path]);
        vi.mocked(fs.readFile).mockResolvedValue('const message = "Test message";');

        const result = await detector.findHardcodedTexts({
          validateOnly: true,
          minConfidence: 0.5
        });

        if (result.length > 0) {
          expect(result[0].suggestedKey).toContain(`.${testCase.expectedSection}.`);
        }
      }
    });

    it('should convert text to valid key names', async () => {
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue(['/test/src/test.svelte']);

      vi.mocked(fs.readFile).mockResolvedValue(`
        <span>Créer un nouveau projet</span>
        <span>Message d'erreur</span>
        <span>État de connexion</span>
      `);

      const result = await detector.findHardcodedTexts({
        validateOnly: true,
        minConfidence: 0.5
      });

      expect(result.length).toBeGreaterThan(0);
      
      // Vérifier que les clés suggérées sont valides
      for (const hardcoded of result) {
        expect(hardcoded.suggestedKey).toMatch(/^domains\.[a-zA-Z][a-zA-Z0-9]*\.[a-zA-Z][a-zA-Z0-9]*\.[a-zA-Z][a-zA-Z0-9]*$/);
      }
    });
  });

  describe('file exclusions', () => {
    it('should exclude test files and build directories', async () => {
      const { glob } = await import('glob');
      
      // Simuler que glob retourne des fichiers qui devraient être exclus
      const mockGlob = vi.mocked(glob);
      
      // Vérifier que les patterns d'exclusion sont appliqués
      await detector.findHardcodedTexts({ validateOnly: true });
      
      expect(mockGlob).toHaveBeenCalled();
      const globCall = mockGlob.mock.calls[0];
      const options = globCall[1];
      
      expect(options.ignore).toContain('**/node_modules/**');
      expect(options.ignore).toContain('**/dist/**');
      expect(options.ignore).toContain('**/build/**');
      expect(options.ignore).toContain('**/*.test.ts');
      expect(options.ignore).toContain('**/*.test.js');
      expect(options.ignore).toContain('**/i18n/scripts/**');
      expect(options.ignore).toContain('**/i18n/locales/**');
    });

    it('should exclude comment lines', async () => {
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue(['/test/src/test.ts']);

      vi.mocked(fs.readFile).mockResolvedValue(`
        // This is a comment with "hardcoded text"
        /* Another comment with "more text" */
        * JSDoc comment with "documentation text"
        <!-- HTML comment with "html text" -->
        const validText = "This should be detected";
      `);

      const result = await detector.findHardcodedTexts({
        validateOnly: true,
        minConfidence: 0.1
      });

      const foundTexts = result.map(r => r.text);
      
      // Ne devrait pas détecter les textes dans les commentaires
      expect(foundTexts).not.toContain('hardcoded text');
      expect(foundTexts).not.toContain('more text');
      expect(foundTexts).not.toContain('documentation text');
      expect(foundTexts).not.toContain('html text');
      
      // Devrait détecter le texte valide
      expect(foundTexts).toContain('This should be detected');
    });

    it('should exclude existing translation calls', async () => {
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue(['/test/src/test.svelte']);

      vi.mocked(fs.readFile).mockResolvedValue(`
        <script>
          const translated = "Translation: domains.common.actions.save";
          const alsoTranslated = t("domains.common.actions.cancel");
          const hardcoded = "This should be detected";
        </script>
      `);

      const result = await detector.findHardcodedTexts({
        validateOnly: true,
        minConfidence: 0.1
      });

      const foundTexts = result.map(r => r.text);
      
      // Ne devrait pas détecter les appels de traduction existants
      expect(foundTexts).not.toContain('domains.common.actions.save');
      expect(foundTexts).not.toContain('domains.common.actions.cancel');
      
      // Devrait détecter le texte en dur
      expect(foundTexts).toContain('This should be detected');
    });
  });

  describe('error handling', () => {
    it('should handle file read errors gracefully', async () => {
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue(['/test/src/test.svelte']);

      vi.mocked(fs.readFile).mockRejectedValue(new Error('File not found'));

      // Ne devrait pas lever d'exception
      await expect(detector.findHardcodedTexts({
        validateOnly: true
      })).resolves.toBeDefined();
    });

    it('should handle invalid file content gracefully', async () => {
      const { glob } = await import('glob');
      vi.mocked(glob).mockResolvedValue(['/test/src/test.svelte']);

      // Contenu avec des caractères invalides
      vi.mocked(fs.readFile).mockResolvedValue('\uFFFD\uFFFE\uFFFF');

      const result = await detector.findHardcodedTexts({
        validateOnly: true
      });

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });
});