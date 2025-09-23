/**
 * Tests de Validation Système Complets - Task 10
 * 
 * Tests pour valider l'intégrité complète du système i18n,
 * incluant la validation des données, la cohérence et la robustesse.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import { TranslationFileManager } from '../utils/file-manager';
import { TranslationValidator } from '../utils/validation';
import { TranslationKeyParser } from '../utils/key-parser';
import { BackupManager } from '../utils/backup-manager';
import { TranslationAssembler } from '../../locales/index';

const TEST_DIR = path.join(process.cwd(), 'frontend/src/lib/i18n/scripts/__tests__/temp/system-validation');

describe('System Validation Tests - Task 10', () => {
  let fileManager: TranslationFileManager;
  let validator: TranslationValidator;
  let keyParser: TranslationKeyParser;
  let backupManager: BackupManager;
  let assembler: TranslationAssembler;

  beforeEach(async () => {
    await fs.rm(TEST_DIR, { recursive: true, force: true });
    await fs.mkdir(TEST_DIR, { recursive: true });

    fileManager = new TranslationFileManager(TEST_DIR);
    validator = new TranslationValidator();
    keyParser = new TranslationKeyParser();
    assembler = new TranslationAssembler();
    backupManager = new BackupManager(TEST_DIR);
  });

  afterEach(async () => {
    await fs.rm(TEST_DIR, { recursive: true, force: true });
  });

  describe('Data Integrity Validation', () => {
    it('should validate JSON syntax across all files', async () => {
      // Créer des fichiers JSON valides
      await createValidTranslationFiles();
      
      // Valider tous les fichiers
      const domains = await fileManager.getAllDomains();
      const languages = await fileManager.getAllLanguages();
      
      for (const domain of domains) {
        for (const lang of languages) {
          const filePath = path.join(TEST_DIR, 'locales', lang, `${domain}.json`);
          const validation = await validator.validateJsonSyntax(filePath);
          
          expect(validation.isValid).toBe(true);
          expect(validation.errors).toHaveLength(0);
        }
      }
    });

    it('should detect and report JSON syntax errors', async () => {
      // Créer un fichier avec erreur de syntaxe
      const invalidPath = path.join(TEST_DIR, 'locales/fr/invalid.json');
      await fs.mkdir(path.dirname(invalidPath), { recursive: true });
      await fs.writeFile(invalidPath, '{ "invalid": json, "missing": "quote }');
      
      const validation = await validator.validateJsonSyntax(invalidPath);
      
      expect(validation.isValid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
      expect(validation.errors[0].type).toBe('INVALID_JSON');
    });

    it('should validate UTF-8 encoding integrity', async () => {
      const specialChars = {
        french: 'àáâãäåæçèéêëìíîïñòóôõöøùúûüý',
        symbols: '€£¥§©®™°±×÷',
        unicode: '🚀 中文 العربية русский 🎉',
        quotes: '«»""\'\'',
        spaces: 'espace\u00A0insécable'
      };

      // Créer des traductions avec caractères spéciaux
      for (const [category, text] of Object.entries(specialChars)) {
        await createTranslation(`encoding.${category}`, text, text);
      }

      // Valider l'encodage
      const domains = await fileManager.getAllDomains();
      for (const domain of domains) {
        const frContent = await fs.readFile(
          path.join(TEST_DIR, 'locales/fr', `${domain}.json`),
          'utf-8'
        );
        
        // Vérifier que les caractères spéciaux sont préservés
        for (const text of Object.values(specialChars)) {
          expect(frContent).toContain(text);
        }
        
        // Valider l'encodage UTF-8
        const encodingValidation = await validator.detectEncodingIssues(frContent);
        expect(encodingValidation.isValid).toBe(true);
      }
    });

    it('should validate translation structure consistency', async () => {
      // Créer une structure de traduction complexe
      const structure = {
        title: 'Titre',
        description: 'Description',
        nested: {
          level1: {
            level2: {
              deepValue: 'Valeur profonde'
            }
          }
        },
        array: {
          item1: 'Élément 1',
          item2: 'Élément 2'
        }
      };

      await fileManager.saveDomainTranslations('structure', 'fr', structure);
      await fileManager.saveDomainTranslations('structure', 'en', structure);

      // Valider la structure
      const frTranslations = await fileManager.loadDomainTranslations('structure', 'fr');
      const structureValidation = await validator.validateTranslationStructure(frTranslations);
      
      expect(structureValidation.isValid).toBe(true);
      expect(structureValidation.errors).toHaveLength(0);
    });
  });

  describe('Cross-Language Consistency', () => {
    it('should detect missing keys between languages', async () => {
      // Créer des traductions incohérentes
      const frTranslations = {
        common: 'Commun',
        onlyInFrench: 'Seulement en français',
        shared: 'Partagé'
      };

      const enTranslations = {
        common: 'Common',
        onlyInEnglish: 'Only in English',
        shared: 'Shared'
      };

      await fileManager.saveDomainTranslations('consistency', 'fr', frTranslations);
      await fileManager.saveDomainTranslations('consistency', 'en', enTranslations);

      // Détecter les incohérences
      const allLanguages = await assembler.assembleAllLanguages();
      const consistencyResult = validator.validateLanguageConsistency(allLanguages);
      const inconsistencies = consistencyResult.warnings;
      
      expect(inconsistencies.length).toBeGreaterThan(0);
      
      // Vérifier que les clés manquantes sont détectées
      const missingInEn = inconsistencies.find((i: any) => 
        i.message && i.message.includes('onlyInFrench')
      );
      const missingInFr = inconsistencies.find((i: any) => 
        i.message && i.message.includes('onlyInEnglish')
      );
      
      expect(missingInEn).toBeDefined();
      expect(missingInFr).toBeDefined();
    });

    it('should validate key format consistency', async () => {
      const validKeys = [
        'domains.customerReferences.title',
        'common.actions.save',
        'navigation.breadcrumbs.home'
      ];

      const invalidKeys = [
        'domains..invalid',
        'domains.invalid.',
        '.domains.invalid',
        'domains.invalid..key',
        'domains.123invalid.key'
      ];

      // Tester les clés valides
      for (const key of validKeys) {
        const validation = keyParser.validateKeyFormat(key);
        expect(validation).toBe(true);
      }

      // Tester les clés invalides
      for (const key of invalidKeys) {
        const validation = keyParser.validateKeyFormat(key);
        expect(validation).toBe(false);
      }
    });

    it('should ensure domain isolation', async () => {
      // Créer des traductions dans différents domaines
      await createTranslation('domain1.test', 'Domaine 1', 'Domain 1');
      await createTranslation('domain2.test', 'Domaine 2', 'Domain 2');
      await createTranslation('domain3.test', 'Domaine 3', 'Domain 3');

      // Vérifier que les domaines sont isolés
      const domain1 = await fileManager.loadDomainTranslations('domain1', 'fr');
      const domain2 = await fileManager.loadDomainTranslations('domain2', 'fr');
      
      expect(domain1.test).toBe('Domaine 1');
      expect(domain2.test).toBe('Domaine 2');
      expect(domain1).not.toHaveProperty('domain2');
      expect(domain2).not.toHaveProperty('domain1');
    });
  });

  describe('Backup and Recovery Validation', () => {
    it('should create and restore backups correctly', async () => {
      // Créer des données initiales
      await createTranslation('backup.original', 'Données originales', 'Original data');
      
      // Créer un backup
      const backupId = await backupManager.createBackup('test-backup');
      expect(backupId).toBeDefined();
      
      // Modifier les données
      await createTranslation('backup.original', 'Données modifiées', 'Modified data');
      await createTranslation('backup.new', 'Nouvelles données', 'New data');
      
      // Vérifier les modifications
      let current = await fileManager.loadDomainTranslations('backup', 'fr');
      expect(current.original).toBe('Données modifiées');
      expect(current.new).toBe('Nouvelles données');
      
      // Restaurer le backup
      await backupManager.restoreFromBackup(backupId);
      
      // Vérifier la restauration
      current = await fileManager.loadDomainTranslations('backup', 'fr');
      expect(current.original).toBe('Données originales');
      expect(current).not.toHaveProperty('new');
    });

    it('should list and manage backups', async () => {
      // Créer plusieurs backups
      const backup1 = await backupManager.createBackup('backup-1');
      await new Promise(resolve => setTimeout(resolve, 10)); // Petit délai
      const backup2 = await backupManager.createBackup('backup-2');
      
      // Lister les backups
      const backups = await backupManager.listBackups();
      
      expect(backups.length).toBeGreaterThanOrEqual(2);
      expect(backups.find(b => b.id === backup1)).toBeDefined();
      expect(backups.find(b => b.id === backup2)).toBeDefined();
      
      // Vérifier les métadonnées
      const backup1Info = backups.find(b => b.id === backup1);
      expect(backup1Info).toBeDefined();
      expect(backup1Info!.operation).toBe('backup-1');
      expect(backup1Info!.timestamp).toBeInstanceOf(Date);
    });

    it('should handle backup corruption gracefully', async () => {
      // Créer un backup valide
      await createTranslation('corruption.test', 'Test', 'Test');
      const backupId = await backupManager.createBackup('valid-backup');
      
      // Corrompre le backup (simuler une corruption)
      const backupPath = path.join(TEST_DIR, 'backups', backupId);
      if (await fs.access(backupPath).then(() => true).catch(() => false)) {
        await fs.writeFile(path.join(backupPath, 'corrupted.json'), 'invalid json');
      }
      
      // Tenter de restaurer le backup corrompu
      let errorCaught = false;
      try {
        await backupManager.restoreFromBackup(backupId);
      } catch (error) {
        errorCaught = true;
        expect(error instanceof Error ? error.message : String(error)).toContain('backup');
      }
      
      // Le système devrait détecter la corruption
      expect(errorCaught).toBe(true);
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should handle file system errors gracefully', async () => {
      // Créer un répertoire en lecture seule
      const readOnlyDir = path.join(TEST_DIR, 'readonly');
      await fs.mkdir(readOnlyDir, { recursive: true });
      
      try {
        await fs.chmod(readOnlyDir, 0o444);
        
        // Tenter d'écrire dans le répertoire en lecture seule
        let errorHandled = false;
        try {
          const readOnlyManager = new TranslationFileManager(readOnlyDir);
          await readOnlyManager.saveDomainTranslations('test', 'fr', { test: 'test' });
        } catch (error) {
          errorHandled = true;
          expect(error instanceof Error ? error.message : String(error)).toMatch(/permission|access|EACCES/i);
        }
        
        expect(errorHandled).toBe(true);
        
      } finally {
        // Restaurer les permissions pour le nettoyage
        await fs.chmod(readOnlyDir, 0o755);
      }
    });

    it('should validate input sanitization', async () => {
      const maliciousInputs = [
        '../../../etc/passwd',
        '..\\..\\..\\windows\\system32',
        '<script>alert("xss")</script>',
        '${process.env.HOME}',
        '`rm -rf /`',
        'null\x00byte'
      ];

      for (const input of maliciousInputs) {
        // Tester la validation des clés
        const keyValidation = keyParser.validateKeyFormat(input);
        expect(keyValidation).toBe(false);
        
        // Tester la validation des valeurs
        const validationResult = validator.validateTranslationValue(input);
        expect(validationResult.errors.length).toBeGreaterThan(0);
      }
    });

    it('should handle concurrent access conflicts', async () => {
      // Simuler des accès concurrents au même fichier
      const concurrentWrites = [];
      
      for (let i = 0; i < 10; i++) {
        concurrentWrites.push(
          createTranslation(`concurrent.key${i}`, `Valeur ${i}`, `Value ${i}`)
        );
      }
      
      // Toutes les écritures devraient réussir sans corruption
      await Promise.all(concurrentWrites);
      
      // Vérifier l'intégrité des données
      const result = await fileManager.loadDomainTranslations('concurrent', 'fr');
      
      // Toutes les clés devraient être présentes
      for (let i = 0; i < 10; i++) {
        expect(result[`key${i}`]).toBe(`Valeur ${i}`);
      }
    });
  });

  describe('System Integration Validation', () => {
    it('should validate complete system workflow', async () => {
      console.log('Running complete system workflow validation...');
      
      // 1. Créer une structure de base
      await createCompleteTranslationStructure();
      
      // 2. Valider la structure initiale
      let allLanguages = await assembler.assembleAllLanguages();
      let validation = validator.validateLanguageConsistency(allLanguages);
      expect(validation.isValid).toBe(true);
      
      // 3. Effectuer des opérations CRUD
      await createTranslation('workflow.create', 'Créé', 'Created');
      await updateTranslation('workflow.create', 'Modifié', 'Modified');
      
      // 4. Valider après modifications
      allLanguages = await assembler.assembleAllLanguages();
      validation = validator.validateLanguageConsistency(allLanguages);
      expect(validation.isValid).toBe(true);
      
      // 5. Tester la suppression
      await removeTranslation('workflow.create');
      
      // 6. Validation finale
      allLanguages = await assembler.assembleAllLanguages();
      validation = validator.validateLanguageConsistency(allLanguages);
      expect(validation.isValid).toBe(true);
      
      console.log('Complete system workflow validation passed');
    });

    it('should maintain system stability under stress', async () => {
      console.log('Running system stability test...');
      
      const operations = 200;
      const errors = [];
      
      // Effectuer de nombreuses opérations variées
      for (let i = 0; i < operations; i++) {
        try {
          const operation = i % 4;
          
          switch (operation) {
            case 0: // Create
              await createTranslation(`stress.create${i}`, `Créé ${i}`, `Created ${i}`);
              break;
            case 1: // Update
              if (i > 0) {
                await updateTranslation(`stress.create${i-1}`, `Modifié ${i}`, `Modified ${i}`);
              }
              break;
            case 2: // Read
              await fileManager.getAllDomains();
              break;
            case 3: // Validate
              const allLangs = await assembler.assembleAllLanguages();
              validator.validateLanguageConsistency(allLangs);
              break;
          }
        } catch (error) {
          errors.push({ operation: i, error: error instanceof Error ? error.message : String(error) });
        }
      }
      
      // Le système devrait rester stable avec un taux d'erreur minimal
      const errorRate = errors.length / operations;
      expect(errorRate).toBeLessThan(0.05); // Moins de 5% d'erreurs
      
      console.log(`System stability test completed with ${errors.length}/${operations} errors`);
    });
  });

  // Helper functions
  async function createValidTranslationFiles() {
    const domains = ['common', 'navigation', 'customerReferences'];
    const languages = ['fr', 'en'];
    
    for (const domain of domains) {
      for (const lang of languages) {
        const translations = {
          title: lang === 'fr' ? `Titre ${domain}` : `Title ${domain}`,
          description: lang === 'fr' ? `Description ${domain}` : `Description ${domain}`
        };
        
        await fileManager.saveDomainTranslations(domain, lang, translations);
      }
    }
  }

  async function createTranslation(key: string, frValue: string, enValue: string) {
    const parsedKey = keyParser.parseKeyPath(`domains.${key}`);
    
    // Charger ou créer les traductions
    let frTranslations = {};
    let enTranslations = {};
    
    try {
      frTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, 'fr');
    } catch (error) {
      // Nouveau domaine
    }
    
    try {
      enTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, 'en');
    } catch (error) {
      // Nouveau domaine
    }
    
    // Ajouter la traduction
    keyParser.setKeyInObject(frTranslations, parsedKey.section, frValue);
    keyParser.setKeyInObject(enTranslations, parsedKey.section, enValue);
    
    // Sauvegarder
    await fileManager.saveDomainTranslations(parsedKey.domain, 'fr', frTranslations);
    await fileManager.saveDomainTranslations(parsedKey.domain, 'en', enTranslations);
  }

  async function updateTranslation(key: string, frValue: string, enValue: string) {
    return createTranslation(key, frValue, enValue); // Même logique
  }

  async function removeTranslation(key: string) {
    const parsedKey = keyParser.parseKeyPath(`domains.${key}`);
    
    const frTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, 'fr');
    const enTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, 'en');
    
    keyParser.removeKeyFromObject(frTranslations, parsedKey.section);
    keyParser.removeKeyFromObject(enTranslations, parsedKey.section);
    
    await fileManager.saveDomainTranslations(parsedKey.domain, 'fr', frTranslations);
    await fileManager.saveDomainTranslations(parsedKey.domain, 'en', enTranslations);
  }

  async function createCompleteTranslationStructure() {
    const structure = {
      common: {
        actions: { save: 'Enregistrer', cancel: 'Annuler', delete: 'Supprimer' },
        messages: { success: 'Succès', error: 'Erreur', warning: 'Attention' },
        states: { loading: 'Chargement...', empty: 'Aucun résultat' }
      },
      navigation: {
        breadcrumbs: { home: 'Accueil', back: 'Retour' },
        menu: { dashboard: 'Tableau de bord', settings: 'Paramètres' }
      },
      customerReferences: {
        title: 'Références Clients',
        card: { title: 'Titre', description: 'Description', client: 'Client' },
        list: { empty: 'Aucune référence', loading: 'Chargement...' }
      }
    };

    // Créer la structure française
    for (const [domain, content] of Object.entries(structure)) {
      await fileManager.saveDomainTranslations(domain, 'fr', content);
    }

    // Créer la structure anglaise (traduction basique)
    const enStructure = JSON.parse(JSON.stringify(structure));
    enStructure.common.actions.save = 'Save';
    enStructure.common.actions.cancel = 'Cancel';
    enStructure.customerReferences.title = 'Customer References';

    for (const [domain, content] of Object.entries(enStructure)) {
      await fileManager.saveDomainTranslations(domain, 'en', content as any);
    }
  }
});