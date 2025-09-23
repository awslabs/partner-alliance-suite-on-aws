/**
 * Tests de Performance et Benchmarks - Task 10
 * 
 * Tests spécialisés pour valider les performances du système i18n
 * avec des charges importantes et des scénarios de stress.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import { TranslationFileManager } from '../utils/file-manager';
import { TranslationAssembler } from '../../locales/index';
import { TranslationValidator } from '../utils/validation';

const TEST_DIR = path.join(process.cwd(), 'frontend/src/lib/i18n/scripts/__tests__/temp/performance');

describe('Performance Benchmarks - Task 10', () => {
  let fileManager: TranslationFileManager;
  let assembler: TranslationAssembler;
  let validator: TranslationValidator;

  beforeEach(async () => {
    await fs.rm(TEST_DIR, { recursive: true, force: true });
    await fs.mkdir(TEST_DIR, { recursive: true });

    fileManager = new TranslationFileManager(TEST_DIR);
    assembler = new TranslationAssembler();
    validator = new TranslationValidator();
  });

  afterEach(async () => {
    await fs.rm(TEST_DIR, { recursive: true, force: true });
  });

  describe('Scalability Tests', () => {
    it('should handle 5000+ translation keys efficiently', async () => {
      const keyCount = 5000;
      const domains = ['domain1', 'domain2', 'domain3', 'domain4', 'domain5'];
      
      console.log(`Creating ${keyCount} translation keys across ${domains.length} domains...`);
      
      const startTime = Date.now();
      
      // Créer les traductions
      for (let i = 0; i < keyCount; i++) {
        const domain = domains[i % domains.length];
        const section = `section${Math.floor(i / 100)}`;
        const key = `key${i}`;
        
        await createTranslationInDomain(domain, section, key, `Français ${i}`, `English ${i}`);
      }
      
      const creationTime = Date.now() - startTime;
      console.log(`Creation time: ${creationTime}ms`);
      
      // Benchmark: Création ne devrait pas dépasser 30 secondes
      expect(creationTime).toBeLessThan(30000);
      
      // Test d'assemblage
      const assemblyStart = Date.now();
      const assembled = await assembler.assembleAllLanguages();
      const assemblyTime = Date.now() - assemblyStart;
      
      console.log(`Assembly time: ${assemblyTime}ms`);
      
      // Benchmark: Assemblage ne devrait pas dépasser 5 secondes
      expect(assemblyTime).toBeLessThan(5000);
      
      // Vérifier l'intégrité
      const totalKeys = countAllKeys(assembled.fr);
      expect(totalKeys).toBeGreaterThanOrEqual(keyCount);
    });

    it('should maintain performance with deep nesting', async () => {
      const depth = 10;
      const breadth = 5;
      
      console.log(`Creating deeply nested structure (depth: ${depth}, breadth: ${breadth})...`);
      
      const startTime = Date.now();
      
      await createDeepNestedStructure('deeptest', depth, breadth);
      
      const creationTime = Date.now() - startTime;
      console.log(`Deep structure creation time: ${creationTime}ms`);
      
      // Test d'assemblage avec structure profonde
      const assemblyStart = Date.now();
      const assembled = await assembler.assembleAllLanguages();
      const assemblyTime = Date.now() - assemblyStart;
      
      console.log(`Deep structure assembly time: ${assemblyTime}ms`);
      
      // Vérifier que la performance reste acceptable
      expect(creationTime).toBeLessThan(10000);
      expect(assemblyTime).toBeLessThan(2000);
      
      // Vérifier l'accès aux données profondes
      let current = assembled.fr.domains.deeptest;
      for (let i = 0; i < depth - 1; i++) {
        current = (current as any)[`level${i}`];
        expect(current).toBeDefined();
      }
    });

    it('should handle concurrent operations efficiently', async () => {
      const concurrentOps = 50;
      
      console.log(`Running ${concurrentOps} concurrent operations...`);
      
      const operations = [];
      const startTime = Date.now();
      
      for (let i = 0; i < concurrentOps; i++) {
        operations.push(
          createTranslationInDomain(
            `concurrent${i % 5}`,
            'test',
            `key${i}`,
            `Concurrent FR ${i}`,
            `Concurrent EN ${i}`
          )
        );
      }
      
      await Promise.all(operations);
      
      const duration = Date.now() - startTime;
      console.log(`Concurrent operations time: ${duration}ms`);
      
      // Benchmark: Opérations concurrentes ne devraient pas dépasser 15 secondes
      expect(duration).toBeLessThan(15000);
      
      // Vérifier l'intégrité après opérations concurrentes
      // Use existing validation method instead of non-existent validateCompleteSystem
      const allLanguages = await assembler.assembleAllLanguages();
      const result = validator.validateLanguageConsistency(allLanguages);
      expect(result.isValid).toBe(true);
    });
  });

  describe('Memory Usage Tests', () => {
    it('should not leak memory with repeated operations', async () => {
      const iterations = 100;
      const initialMemory = process.memoryUsage().heapUsed;
      
      console.log(`Initial memory usage: ${Math.round(initialMemory / 1024 / 1024)}MB`);
      
      for (let i = 0; i < iterations; i++) {
        // Créer et assembler des traductions
        await createTranslationInDomain('memory', 'test', `key${i}`, `FR ${i}`, `EN ${i}`);
        
        if (i % 10 === 0) {
          await assembler.assembleAllLanguages();
          
          // Forcer le garbage collection si disponible
          if (global.gc) {
            global.gc();
          }
        }
      }
      
      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      
      console.log(`Final memory usage: ${Math.round(finalMemory / 1024 / 1024)}MB`);
      console.log(`Memory increase: ${Math.round(memoryIncrease / 1024 / 1024)}MB`);
      
      // L'augmentation de mémoire ne devrait pas dépasser 50MB pour 100 opérations
      expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);
    });

    it('should handle large translation values efficiently', async () => {
      const largeText = 'A'.repeat(10000); // 10KB de texte
      const keyCount = 100;
      
      console.log(`Creating ${keyCount} translations with large values (10KB each)...`);
      
      const startTime = Date.now();
      
      for (let i = 0; i < keyCount; i++) {
        await createTranslationInDomain(
          'large',
          'text',
          `key${i}`,
          `FR: ${largeText} ${i}`,
          `EN: ${largeText} ${i}`
        );
      }
      
      const creationTime = Date.now() - startTime;
      console.log(`Large text creation time: ${creationTime}ms`);
      
      // Test d'assemblage
      const assemblyStart = Date.now();
      const assembled = await assembler.assembleAllLanguages();
      const assemblyTime = Date.now() - assemblyStart;
      
      console.log(`Large text assembly time: ${assemblyTime}ms`);
      
      // Vérifier les performances avec de gros volumes de données
      expect(creationTime).toBeLessThan(20000);
      expect(assemblyTime).toBeLessThan(5000);
      
      // Vérifier l'intégrité des données
      expect((assembled.fr.domains.large as any).text.key0).toContain(largeText);
    });
  });

  describe('File I/O Performance', () => {
    it('should optimize file operations', async () => {
      const fileCount = 20;
      const keysPerFile = 50;
      
      console.log(`Creating ${fileCount} files with ${keysPerFile} keys each...`);
      
      // Test de création de nombreux fichiers
      const creationStart = Date.now();
      
      for (let f = 0; f < fileCount; f++) {
        const domain = `file${f}`;
        const translations = {};
        
        for (let k = 0; k < keysPerFile; k++) {
          (translations as any)[`key${k}`] = `Value ${k}`;
        }
        
        await fileManager.saveDomainTranslations(domain, 'fr', translations);
        await fileManager.saveDomainTranslations(domain, 'en', translations);
      }
      
      const creationTime = Date.now() - creationStart;
      console.log(`File creation time: ${creationTime}ms`);
      
      // Test de lecture de tous les fichiers
      const readStart = Date.now();
      
      for (let f = 0; f < fileCount; f++) {
        await fileManager.loadDomainTranslations(`file${f}`, 'fr');
        await fileManager.loadDomainTranslations(`file${f}`, 'en');
      }
      
      const readTime = Date.now() - readStart;
      console.log(`File reading time: ${readTime}ms`);
      
      // Benchmarks pour les opérations de fichiers
      expect(creationTime).toBeLessThan(10000);
      expect(readTime).toBeLessThan(5000);
    });

    it('should handle file system errors gracefully', async () => {
      // Créer un fichier valide
      await createTranslationInDomain('error', 'test', 'valid', 'Valide', 'Valid');
      
      // Simuler une erreur de permission (en lecture seule)
      const filePath = path.join(TEST_DIR, 'locales/fr/error.json');
      
      try {
        await fs.chmod(filePath, 0o444); // Lecture seule
        
        // Tenter d'écrire (devrait échouer gracieusement)
        let errorCaught = false;
        try {
          await createTranslationInDomain('error', 'test', 'invalid', 'Invalide', 'Invalid');
        } catch (error) {
          errorCaught = true;
          expect(error instanceof Error ? error.message : String(error)).toContain('permission');
        }
        
        expect(errorCaught).toBe(true);
        
      } finally {
        // Restaurer les permissions pour le nettoyage
        await fs.chmod(filePath, 0o644);
      }
    });
  });

  describe('Validation Performance', () => {
    it('should validate large datasets quickly', async () => {
      // Créer un dataset de taille moyenne
      await createLargeDataset(1000);
      
      console.log('Running validation on 1000 keys...');
      
      const validationStart = Date.now();
      const allLanguages = await assembler.assembleAllLanguages();
      const result = validator.validateLanguageConsistency(allLanguages);
      const validationTime = Date.now() - validationStart;
      
      console.log(`Validation time: ${validationTime}ms`);
      
      // La validation ne devrait pas dépasser 3 secondes
      expect(validationTime).toBeLessThan(3000);
      expect(result.isValid).toBe(true);
    });

    it('should detect inconsistencies efficiently', async () => {
      // Créer des données avec des incohérences intentionnelles
      await createInconsistentData();
      
      console.log('Running inconsistency detection...');
      
      const detectionStart = Date.now();
      const allLanguages = await assembler.assembleAllLanguages();
      const consistencyResult = validator.validateLanguageConsistency(allLanguages);
      const inconsistencies = consistencyResult.warnings;
      const detectionTime = Date.now() - detectionStart;
      
      console.log(`Inconsistency detection time: ${detectionTime}ms`);
      console.log(`Found ${inconsistencies.length} inconsistencies`);
      
      // La détection ne devrait pas dépasser 2 secondes
      expect(detectionTime).toBeLessThan(2000);
      expect(inconsistencies.length).toBeGreaterThan(0);
    });
  });

  // Helper functions
  async function createTranslationInDomain(
    domain: string,
    section: string,
    key: string,
    frValue: string,
    enValue: string
  ) {
    // Charger ou créer les traductions
    let frTranslations = {};
    let enTranslations = {};
    
    try {
      frTranslations = await fileManager.loadDomainTranslations(domain, 'fr');
    } catch (error) {
      // Nouveau domaine
    }
    
    try {
      enTranslations = await fileManager.loadDomainTranslations(domain, 'en');
    } catch (error) {
      // Nouveau domaine
    }
    
    // Ajouter la nouvelle traduction
    if (!(frTranslations as any)[section]) (frTranslations as any)[section] = {};
    if (!(enTranslations as any)[section]) (enTranslations as any)[section] = {};
    
    (frTranslations as any)[section][key] = frValue;
    (enTranslations as any)[section][key] = enValue;
    
    // Sauvegarder
    await fileManager.saveDomainTranslations(domain, 'fr', frTranslations);
    await fileManager.saveDomainTranslations(domain, 'en', enTranslations);
  }

  async function createDeepNestedStructure(domain: string, depth: number, breadth: number) {
    function createNestedObject(currentDepth: number): any {
      if (currentDepth >= depth) {
        return `Value at depth ${currentDepth}`;
      }
      
      const obj = {};
      for (let i = 0; i < breadth; i++) {
        (obj as any)[`level${currentDepth}_item${i}`] = createNestedObject(currentDepth + 1);
      }
      return obj;
    }
    
    const nestedStructure = createNestedObject(0);
    
    await fileManager.saveDomainTranslations(domain, 'fr', nestedStructure);
    await fileManager.saveDomainTranslations(domain, 'en', nestedStructure);
  }

  async function createLargeDataset(count: number) {
    const domains = ['perf1', 'perf2', 'perf3'];
    
    for (let i = 0; i < count; i++) {
      const domain = domains[i % domains.length];
      const section = `section${Math.floor(i / 50)}`;
      const key = `key${i}`;
      
      await createTranslationInDomain(
        domain,
        section,
        key,
        `Performance FR ${i}`,
        `Performance EN ${i}`
      );
    }
  }

  async function createInconsistentData() {
    // Créer des données cohérentes
    await createTranslationInDomain('consistent', 'test', 'key1', 'Cohérent 1', 'Consistent 1');
    await createTranslationInDomain('consistent', 'test', 'key2', 'Cohérent 2', 'Consistent 2');
    
    // Créer des incohérences
    const frInconsistent = { test: { key1: 'Cohérent 1', key3: 'Seulement en français' } };
    const enInconsistent = { test: { key1: 'Consistent 1', key4: 'Only in English' } };
    
    await fileManager.saveDomainTranslations('inconsistent', 'fr', frInconsistent);
    await fileManager.saveDomainTranslations('inconsistent', 'en', enInconsistent);
  }

  function countAllKeys(obj: any): number {
    let count = 0;
    for (const value of Object.values(obj)) {
      if (typeof value === 'string') {
        count++;
      } else if (typeof value === 'object' && value !== null) {
        count += countAllKeys(value);
      }
    }
    return count;
  }
});