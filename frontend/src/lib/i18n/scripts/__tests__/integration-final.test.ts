/**
 * Tests d'intégration et validation finale - Task 10
 * 
 * Ce fichier contient les tests d'intégration complets pour valider:
 * - Le workflow complet : migration → utilisation → validation
 * - Les performances avec un grand nombre de traductions
 * - La robustesse avec des données corrompues
 * - L'encodage UTF-8 avec des caractères spéciaux
 * - Les tests de régression sur l'application complète
 * 
 * Requirements: 1, 2, 8
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import { TranslationFileManager } from '../utils/file-manager';
import { TranslationKeyParser } from '../utils/key-parser';
import { BackupManager } from '../utils/backup-manager';
import { TranslationValidator } from '../utils/validation';
import { TranslationAssembler } from '../utils/assembler';
import { CompleteSystemValidator } from '../utils/system-validator';
// import { CompleteSystemValidator } from '../validate-complete-system'; // TODO: Create this file

// Test utilities
const TEST_DIR = path.join(process.cwd(), 'frontend/src/lib/i18n/scripts/__tests__/temp/integration-final');
const FIXTURES_DIR = path.join(process.cwd(), 'frontend/src/lib/i18n/scripts/__tests__/fixtures');

describe('Integration Tests - Final Validation (Task 10)', () => {
  let fileManager: TranslationFileManager;
  let keyParser: TranslationKeyParser;
  let backupManager: BackupManager;
  let validator: TranslationValidator;
  let assembler: TranslationAssembler;
  let systemValidator: CompleteSystemValidator;

  beforeEach(async () => {
    // Clean and create test directory
    await fs.rm(TEST_DIR, { recursive: true, force: true });
    await fs.mkdir(TEST_DIR, { recursive: true });

    // Initialize services with test directory
    fileManager = new TranslationFileManager(TEST_DIR);
    keyParser = new TranslationKeyParser();
    backupManager = new BackupManager(TEST_DIR);
    validator = new TranslationValidator();
    assembler = new TranslationAssembler();
    systemValidator = new CompleteSystemValidator(TEST_DIR);

    // Create basic test structure
    await createTestStructure();
  });

  afterEach(async () => {
    // Clean up test directory
    await fs.rm(TEST_DIR, { recursive: true, force: true });
  });

  describe('Workflow Complet: Migration → Utilisation → Validation', () => {
    it('should complete full workflow without errors', async () => {
      // Phase 1: Migration des données existantes
      const legacyData = {
        fr: {
          'domains.customerReferences.title': 'Références Clients',
          'domains.customerReferences.card.title': 'Titre de la référence',
          'domains.businessPlans.title': 'Plans d\'affaires',
          'common.actions.save': 'Enregistrer',
          'common.actions.cancel': 'Annuler'
        },
        en: {
          'domains.customerReferences.title': 'Customer References',
          'domains.customerReferences.card.title': 'Reference Title',
          'domains.businessPlans.title': 'Business Plans',
          'common.actions.save': 'Save',
          'common.actions.cancel': 'Cancel'
        }
      };

      // Simuler la migration
      await migrateLegacyData(legacyData);

      // Phase 2: Utilisation des scripts CLI
      // Ajouter une nouvelle clé
      await addTranslationKey(
        'domains.customerReferences.card.description',
        'Description de la référence',
        'Reference description'
      );

      // Modifier une clé existante
      await updateTranslationKey(
        'domains.customerReferences.title',
        'Références de Clients',
        'Client References'
      );

      // Phase 3: Validation complète
      const validationResult = await systemValidator.validateCompleteSystem();
      expect(validationResult.overall).toBe('EXCELLENT');
      expect(validationResult.score).toBeGreaterThanOrEqual(90);

      // Vérifier l'assemblage
      const assembledTranslations = await assembler.assembleAllLanguages();
      expect(assembledTranslations.fr).toBeDefined();
      expect(assembledTranslations.en).toBeDefined();
      expect((assembledTranslations.fr.domains as any).customerReferences.title).toBe('Références de Clients');
      expect((assembledTranslations.en.domains as any).customerReferences.title).toBe('Client References');
    });

    it('should preserve data integrity throughout workflow', async () => {
      const initialData = await createLargeDataset(100);
      
      // Effectuer plusieurs opérations
      for (let i = 0; i < 10; i++) {
        await addTranslationKey(
          `domains.test.item${i}`,
          `Élément ${i}`,
          `Item ${i}`
        );
      }

      // Vérifier que toutes les données sont préservées
      const finalData = await assembler.assembleAllLanguages();
      
      // Compter les clés
      const frKeys = countKeys(finalData.fr);
      const enKeys = countKeys(finalData.en);
      
      expect(frKeys).toBe(enKeys); // Cohérence entre langues
      expect(frKeys).toBeGreaterThanOrEqual(110); // Données initiales + nouvelles
    });
  });

  describe('Performance avec Grand Nombre de Traductions', () => {
    it('should handle 1000+ translations efficiently', async () => {
      const startTime = Date.now();
      
      // Créer un grand dataset
      await createLargeDataset(1000);
      
      const creationTime = Date.now() - startTime;
      expect(creationTime).toBeLessThan(5000); // Moins de 5 secondes

      // Test d'assemblage
      const assemblyStart = Date.now();
      const assembled = await assembler.assembleAllLanguages();
      const assemblyTime = Date.now() - assemblyStart;
      
      expect(assemblyTime).toBeLessThan(2000); // Moins de 2 secondes
      expect(countKeys(assembled.fr)).toBeGreaterThanOrEqual(1000);
    });

    it('should maintain performance with concurrent operations', async () => {
      // Créer un dataset de base
      await createLargeDataset(500);

      // Effectuer des opérations concurrentes
      const operations = [];
      for (let i = 0; i < 20; i++) {
        operations.push(
          addTranslationKey(
            `domains.concurrent.test${i}`,
            `Test concurrent ${i}`,
            `Concurrent test ${i}`
          )
        );
      }

      const startTime = Date.now();
      await Promise.all(operations);
      const duration = Date.now() - startTime;

      expect(duration).toBeLessThan(10000); // Moins de 10 secondes pour 20 opérations

      // Vérifier l'intégrité
      const result = await systemValidator.validateCompleteSystem();
      expect(result.overall).not.toBe('CRITICAL');
    });

    it('should handle memory efficiently with large datasets', async () => {
      const initialMemory = process.memoryUsage().heapUsed;
      
      // Créer et traiter un très grand dataset
      await createLargeDataset(2000);
      await assembler.assembleAllLanguages();
      
      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      
      // L'augmentation de mémoire ne devrait pas dépasser 100MB
      expect(memoryIncrease).toBeLessThan(100 * 1024 * 1024);
    });
  });

  describe('Robustesse avec Données Corrompues', () => {
    it('should handle corrupted JSON gracefully', async () => {
      // Créer un fichier JSON corrompu
      const corruptedPath = path.join(TEST_DIR, 'locales/fr/corrupted.json');
      await fs.mkdir(path.dirname(corruptedPath), { recursive: true });
      await fs.writeFile(corruptedPath, '{ "invalid": json }');

      // Le système devrait détecter et gérer l'erreur
      const corruptedContent = await fs.readFile(corruptedPath, 'utf-8');
      const validationResult = validator.validateJsonSyntax(corruptedContent);
      expect(validationResult.isValid).toBe(false);
      expect(validationResult.errors).toHaveLength(1);
      expect(validationResult.errors[0].type).toBe('syntax');
    });

    it('should recover from backup when corruption detected', async () => {
      // Créer des données valides
      await addTranslationKey('domains.test.valid', 'Valide', 'Valid');
      
      // Créer un backup
      const backupId = await backupManager.createBackup('test-corruption');
      
      // Corrompre les données
      const filePath = path.join(TEST_DIR, 'locales/fr/test.json');
      await fs.writeFile(filePath, 'corrupted data');
      
      // Restaurer depuis le backup
      await backupManager.restoreFromBackup(backupId);
      
      // Vérifier que les données sont restaurées
      const restored = await fileManager.loadDomainTranslations('test', 'fr');
      expect(restored.valid).toBe('Valide');
    });

    it('should validate and fix inconsistent data', async () => {
      // Créer des données incohérentes entre langues
      await fs.mkdir(path.join(TEST_DIR, 'locales/fr'), { recursive: true });
      await fs.mkdir(path.join(TEST_DIR, 'locales/en'), { recursive: true });
      
      await fs.writeFile(
        path.join(TEST_DIR, 'locales/fr/inconsistent.json'),
        JSON.stringify({
          title: 'Titre',
          description: 'Description',
          onlyInFrench: 'Seulement en français'
        }, null, 2)
      );
      
      await fs.writeFile(
        path.join(TEST_DIR, 'locales/en/inconsistent.json'),
        JSON.stringify({
          title: 'Title',
          onlyInEnglish: 'Only in English'
        }, null, 2)
      );

      // Détecter les incohérences via la validation du système
      const systemHealth = await systemValidator.validateCompleteSystem();
      
      // Vérifier que des incohérences sont détectées
      const consistencyResult = systemHealth.categories.find((c: any) => c.category === 'Cohérence');
      expect(consistencyResult).toBeDefined();
      
      // Vérifier manuellement les incohérences
      const frTranslations = await fileManager.loadDomainTranslations('inconsistent', 'fr');
      const enTranslations = await fileManager.loadDomainTranslations('inconsistent', 'en');
      
      const frKeys = Object.keys(frTranslations);
      const enKeys = Object.keys(enTranslations);
      
      // Il devrait y avoir des différences
      expect(frKeys.length).not.toBe(enKeys.length);
    });
  });

  describe('Encodage UTF-8 avec Caractères Spéciaux', () => {
    it('should preserve French accents and special characters', async () => {
      const specialChars = {
        accents: 'àáâãäåæçèéêëìíîïñòóôõöøùúûüý',
        symbols: '€£¥§©®™°±×÷',
        quotes: '«»""' + "''",
        spaces: 'espace\u00A0insécable'
      };

      for (const [category, text] of Object.entries(specialChars)) {
        await addTranslationKey(
          `domains.special.${category}`,
          `Français: ${text}`,
          `English: ${text}`
        );
      }

      // Vérifier que les caractères sont préservés
      const assembled = await assembler.assembleAllLanguages();
      expect((assembled.fr.domains as any).special.accents).toContain('àáâãäåæçèéêëìíîïñòóôõöøùúûüý');
      expect((assembled.fr.domains as any).special.symbols).toContain('€£¥§©®™°±×÷');
    });

    it('should handle emoji and unicode characters', async () => {
      const unicodeText = '🚀 Émojis et caractères Unicode: 中文 العربية русский 🎉';
      
      await addTranslationKey(
        'domains.unicode.test',
        unicodeText,
        unicodeText
      );

      // Lire directement le fichier pour vérifier l'encodage
      const filePath = path.join(TEST_DIR, 'locales/fr/unicode.json');
      const fileContent = await fs.readFile(filePath, 'utf-8');
      expect(fileContent).toContain(unicodeText);

      // Vérifier l'assemblage
      const assembled = await assembler.assembleAllLanguages();
      expect((assembled.fr.domains as any).unicode.test).toBe(unicodeText);
    });

    it('should maintain encoding consistency across operations', async () => {
      const frenchText = 'Caractères spéciaux: àéèêç ñü «guillemets» €';
      
      // Ajouter
      await addTranslationKey('domains.encoding.test', frenchText, 'Special chars');
      
      // Modifier
      const modifiedText = frenchText + ' - modifié';
      await updateTranslationKey('domains.encoding.test', modifiedText, 'Special chars - modified');
      
      // Vérifier que l'encodage est préservé
      const result = await fileManager.loadDomainTranslations('encoding', 'fr');
      expect(result.test).toBe(modifiedText);
      
      // Vérifier l'assemblage
      const assembled = await assembler.assembleAllLanguages();
      expect((assembled.fr.domains as any).encoding.test).toBe(modifiedText);
    });
  });

  describe('Tests de Régression sur l\'Application Complète', () => {
    it('should maintain backward compatibility with existing API', async () => {
      // Créer des traductions avec l'ancienne structure
      await createLegacyCompatibleStructure();
      
      // Vérifier que l'API existante fonctionne toujours
      const assembled = await assembler.assembleAllLanguages();
      
      // Test des patterns d'accès existants
      expect(assembled.fr.domains).toBeDefined();
      expect(assembled.fr.common).toBeDefined();
      expect(assembled.fr.navigation).toBeDefined();
      
      // Vérifier la structure attendue par svelte-i18n
      expect(typeof (assembled.fr.domains as any).customerReferences.title).toBe('string');
      expect(typeof (assembled.en.domains as any).customerReferences.title).toBe('string');
    });

    it('should not break existing translation keys', async () => {
      // Simuler des clés existantes utilisées dans l'application
      const existingKeys = [
        'common.actions.save',
        'common.actions.cancel',
        'common.actions.delete',
        'navigation.breadcrumbs.home',
        'domains.customerReferences.title',
        'domains.customerReferences.card.title',
        'domains.businessPlans.title'
      ];

      // Créer ces clés
      for (const key of existingKeys) {
        await addTranslationKey(key, `FR: ${key}`, `EN: ${key}`);
      }

      // Effectuer des opérations sur d'autres clés
      await addTranslationKey('domains.newFeature.title', 'Nouvelle fonctionnalité', 'New feature');
      await updateTranslationKey('domains.newFeature.title', 'Fonctionnalité mise à jour', 'Updated feature');

      // Vérifier que les clés existantes ne sont pas affectées
      const assembled = await assembler.assembleAllLanguages();
      
      for (const key of existingKeys) {
        const frValue = getNestedValue(assembled.fr, key);
        const enValue = getNestedValue(assembled.en, key);
        
        expect(frValue).toBe(`FR: ${key}`);
        expect(enValue).toBe(`EN: ${key}`);
      }
    });

    it('should handle all CLI commands without breaking the system', async () => {
      // Test de tous les scripts CLI principaux
      const testKey = 'domains.regression.test';
      
      // 1. Add
      await addTranslationKey(testKey, 'Test initial', 'Initial test');
      let result = await systemValidator.validateCompleteSystem();
      expect(result.overall).not.toBe('CRITICAL');
      
      // 2. Update
      await updateTranslationKey(testKey, 'Test modifié', 'Modified test');
      result = await systemValidator.validateCompleteSystem();
      expect(result.overall).not.toBe('CRITICAL');
      
      // 3. List (simulation)
      const domains = await fileManager.getAllDomains();
      expect(domains).toContain('regression');
      
      // 4. Coverage (simulation)
      const coverage = await calculateCoverage();
      expect(coverage.overallCompletion).toBe(100);
      
      // 5. Remove
      await removeTranslationKey(testKey);
      result = await systemValidator.validateCompleteSystem();
      expect(result.overall).not.toBe('CRITICAL');
    });
  });

  describe('Validation des Performances du Système', () => {
    it('should meet performance benchmarks', async () => {
      const benchmarks = {
        addKey: 100, // ms
        updateKey: 100, // ms
        removeKey: 100, // ms
        assembly: 500, // ms pour 100 clés
        validation: 200 // ms
      };

      // Test Add Key
      let start = Date.now();
      await addTranslationKey('domains.perf.add', 'Test ajout', 'Add test');
      expect(Date.now() - start).toBeLessThan(benchmarks.addKey);

      // Test Update Key
      start = Date.now();
      await updateTranslationKey('domains.perf.add', 'Test modifié', 'Modified test');
      expect(Date.now() - start).toBeLessThan(benchmarks.updateKey);

      // Test Assembly
      await createLargeDataset(100);
      start = Date.now();
      await assembler.assembleAllLanguages();
      expect(Date.now() - start).toBeLessThan(benchmarks.assembly);

      // Test Validation
      start = Date.now();
      await systemValidator.validateCompleteSystem();
      expect(Date.now() - start).toBeLessThan(benchmarks.validation);
    });
  });

  // Helper functions
  async function createTestStructure() {
    const localesDir = path.join(TEST_DIR, 'locales');
    await fs.mkdir(path.join(localesDir, 'fr'), { recursive: true });
    await fs.mkdir(path.join(localesDir, 'en'), { recursive: true });
  }

  async function migrateLegacyData(legacyData: any) {
    for (const [lang, translations] of Object.entries(legacyData)) {
      for (const [key, value] of Object.entries(translations as Record<string, string>)) {
        const parsedKey = keyParser.parseKeyPath(key);
        await fileManager.saveDomainTranslations(
          parsedKey.domain,
          lang,
          { [parsedKey.section.join('.')]: value }
        );
      }
    }
  }

  async function addTranslationKey(key: string, frValue: string, enValue: string) {
    const parsedKey = keyParser.parseKeyPath(key);
    
    // Charger les traductions existantes ou créer un objet vide
    let frTranslations = {};
    let enTranslations = {};
    
    try {
      frTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, 'fr');
    } catch (error) {
      // Domaine n'existe pas encore
    }
    
    try {
      enTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, 'en');
    } catch (error) {
      // Domaine n'existe pas encore
    }

    // Ajouter la nouvelle clé
    keyParser.setKeyInObject(frTranslations, parsedKey.section, frValue);
    keyParser.setKeyInObject(enTranslations, parsedKey.section, enValue);

    // Sauvegarder
    await fileManager.saveDomainTranslations(parsedKey.domain, 'fr', frTranslations);
    await fileManager.saveDomainTranslations(parsedKey.domain, 'en', enTranslations);
  }

  async function updateTranslationKey(key: string, frValue: string, enValue: string) {
    return addTranslationKey(key, frValue, enValue); // Même logique
  }

  async function removeTranslationKey(key: string) {
    const parsedKey = keyParser.parseKeyPath(key);
    
    const frTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, 'fr');
    const enTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, 'en');

    keyParser.removeKeyFromObject(frTranslations, parsedKey.section);
    keyParser.removeKeyFromObject(enTranslations, parsedKey.section);

    await fileManager.saveDomainTranslations(parsedKey.domain, 'fr', frTranslations);
    await fileManager.saveDomainTranslations(parsedKey.domain, 'en', enTranslations);
  }

  async function createLargeDataset(count: number) {
    const domains = ['test', 'performance', 'large'];
    
    for (let i = 0; i < count; i++) {
      const domain = domains[i % domains.length];
      await addTranslationKey(
        `domains.${domain}.item${i}`,
        `Élément français ${i}`,
        `English item ${i}`
      );
    }
  }

  async function createLegacyCompatibleStructure() {
    const structure = {
      common: {
        actions: { save: 'Enregistrer', cancel: 'Annuler' },
        messages: { success: 'Succès', error: 'Erreur' }
      },
      navigation: {
        breadcrumbs: { home: 'Accueil', back: 'Retour' }
      },
      domains: {
        customerReferences: {
          title: 'Références Clients',
          card: { title: 'Titre', description: 'Description' }
        }
      }
    };

    await saveStructure('fr', structure);
    
    // Version anglaise
    const enStructure = JSON.parse(JSON.stringify(structure));
    enStructure.common.actions.save = 'Save';
    enStructure.common.actions.cancel = 'Cancel';
    enStructure.domains.customerReferences.title = 'Customer References';
    
    await saveStructure('en', enStructure);
  }

  async function saveStructure(lang: string, structure: any) {
    for (const [domain, content] of Object.entries(structure)) {
      await fileManager.saveDomainTranslations(domain, lang, content as any);
    }
  }

  function countKeys(obj: any, prefix = ''): number {
    let count = 0;
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        count++;
      } else if (typeof value === 'object' && value !== null) {
        count += countKeys(value, `${prefix}${key}.`);
      }
    }
    return count;
  }

  function getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  async function calculateCoverage() {
    const domains = await fileManager.getAllDomains();
    const languages = await fileManager.getAllLanguages();
    
    let totalKeys = 0;
    let consistentKeys = 0;
    
    for (const domain of domains) {
      const translations: Record<string, any> = {};
      for (const lang of languages) {
        try {
          translations[lang] = await fileManager.loadDomainTranslations(domain, lang);
        } catch (error) {
          translations[lang] = {};
        }
      }
      
      // Compter les clés cohérentes
      const frKeys = new Set(getAllKeys(translations['fr'] || {}));
      const enKeys = new Set(getAllKeys(translations['en'] || {}));
      
      totalKeys += Math.max(frKeys.size, enKeys.size);
      consistentKeys += [...frKeys].filter(key => enKeys.has(key)).length;
    }
    
    return {
      overallCompletion: totalKeys > 0 ? (consistentKeys / totalKeys) * 100 : 100
    };
  }

  function getAllKeys(obj: any, prefix = ''): string[] {
    const keys: string[] = [];
    for (const [key, value] of Object.entries(obj)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (typeof value === 'string') {
        keys.push(fullKey);
      } else if (typeof value === 'object' && value !== null) {
        keys.push(...getAllKeys(value, fullKey));
      }
    }
    return keys;
  }
});