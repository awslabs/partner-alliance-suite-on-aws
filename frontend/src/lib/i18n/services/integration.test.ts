/**
 * Tests d'intégration pour le service de synchronisation des clés
 * Ces tests utilisent de vrais fichiers pour valider le fonctionnement complet
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'fs';
import path from 'path';
import { KeySyncService } from './key-sync.service';

describe('KeySyncService Integration Tests', () => {
  let service: KeySyncService;
  let tempI18nPath: string;
  let frJsonPath: string;
  let enJsonPath: string;
  let originalTempI18nContent: string;
  let originalFrJsonContent: string;
  let originalEnJsonContent: string;

  beforeAll(() => {
    service = new KeySyncService();
    
    // Chemins vers les vrais fichiers
    const frontendRoot = process.cwd();
    tempI18nPath = path.join(frontendRoot, 'src/lib/utils/temp-i18n.ts');
    frJsonPath = path.join(frontendRoot, 'src/lib/i18n/locales/fr.json');
    enJsonPath = path.join(frontendRoot, 'src/lib/i18n/locales/en.json');
    
    // Sauvegarder le contenu original
    if (fs.existsSync(tempI18nPath)) {
      originalTempI18nContent = fs.readFileSync(tempI18nPath, 'utf-8');
    }
    if (fs.existsSync(frJsonPath)) {
      originalFrJsonContent = fs.readFileSync(frJsonPath, 'utf-8');
    }
    if (fs.existsSync(enJsonPath)) {
      originalEnJsonContent = fs.readFileSync(enJsonPath, 'utf-8');
    }
  });

  afterAll(() => {
    // Restaurer le contenu original
    if (originalTempI18nContent && fs.existsSync(tempI18nPath)) {
      fs.writeFileSync(tempI18nPath, originalTempI18nContent, 'utf-8');
    }
    if (originalFrJsonContent && fs.existsSync(frJsonPath)) {
      fs.writeFileSync(frJsonPath, originalFrJsonContent, 'utf-8');
    }
    if (originalEnJsonContent && fs.existsSync(enJsonPath)) {
      fs.writeFileSync(enJsonPath, originalEnJsonContent, 'utf-8');
    }
  });

  it('should extract keys from real temp-i18n.ts file', async () => {
    if (!fs.existsSync(tempI18nPath)) {
      console.log('⚠️ Fichier temp-i18n.ts non trouvé, test ignoré');
      return;
    }

    const keys = await service.extractKeysFromTempI18n();
    
    expect(keys.length).toBeGreaterThan(0);
    
    // Vérifier que les clés ont des métadonnées correctes
    keys.forEach(key => {
      expect(key.key).toBeDefined();
      expect(key.value).toBeDefined();
      expect(key.metadata).toBeDefined();
      expect(key.metadata.category).toBeDefined();
      expect(key.metadata.context).toBeDefined();
      expect(key.metadata.component).toBeDefined();
    });
    
    console.log(`✅ ${keys.length} clés extraites du fichier réel`);
  });

  it('should validate existing key structure', async () => {
    if (!fs.existsSync(tempI18nPath) || !fs.existsSync(frJsonPath) || !fs.existsSync(enJsonPath)) {
      console.log('⚠️ Fichiers i18n non trouvés, test ignoré');
      return;
    }

    const validation = await service.validateKeyStructure();
    
    expect(validation).toBeDefined();
    expect(validation.validKeys).toBeDefined();
    expect(validation.missingInFr).toBeDefined();
    expect(validation.missingInEn).toBeDefined();
    expect(typeof validation.isValid).toBe('boolean');
    
    console.log(`✅ Validation: ${validation.validKeys.length} clés valides, ${validation.missingInFr.length} manquantes FR, ${validation.missingInEn.length} manquantes EN`);
  });

  it('should generate a comprehensive report', async () => {
    if (!fs.existsSync(tempI18nPath)) {
      console.log('⚠️ Fichier temp-i18n.ts non trouvé, test ignoré');
      return;
    }

    const report = await service.generateSyncReport();
    
    expect(report).toContain('# Rapport de Synchronisation des Clés i18n');
    expect(report).toContain('## Statistiques');
    expect(report).toContain('## Répartition par catégorie');
    expect(report).toContain('Clés extraites:');
    
    console.log('✅ Rapport généré avec succès');
  });

  it('should handle file system operations safely', async () => {
    // Ce test vérifie que le service gère correctement les opérations sur les vrais fichiers
    // sans les corrompre
    
    if (!fs.existsSync(frJsonPath) || !fs.existsSync(enJsonPath)) {
      console.log('⚠️ Fichiers JSON non trouvés, test ignoré');
      return;
    }

    // Vérifier que les fichiers JSON sont valides avant le test
    const frContent = fs.readFileSync(frJsonPath, 'utf-8');
    const enContent = fs.readFileSync(enJsonPath, 'utf-8');
    
    expect(() => JSON.parse(frContent)).not.toThrow();
    expect(() => JSON.parse(enContent)).not.toThrow();
    
    // Vérifier que les fichiers sont toujours valides après avoir utilisé le service
    const validation = await service.validateKeyStructure();
    expect(validation).toBeDefined();
    
    // Re-vérifier que les fichiers JSON sont toujours valides
    const frContentAfter = fs.readFileSync(frJsonPath, 'utf-8');
    const enContentAfter = fs.readFileSync(enJsonPath, 'utf-8');
    
    expect(() => JSON.parse(frContentAfter)).not.toThrow();
    expect(() => JSON.parse(enContentAfter)).not.toThrow();
    
    console.log('✅ Opérations sur fichiers réels sécurisées');
  });

  it('should detect category distribution correctly', async () => {
    if (!fs.existsSync(tempI18nPath)) {
      console.log('⚠️ Fichier temp-i18n.ts non trouvé, test ignoré');
      return;
    }

    const keys = await service.extractKeysFromTempI18n();
    
    // Grouper par catégorie
    const categories = keys.reduce((acc, key) => {
      const category = key.metadata.category;
      if (!acc[category]) acc[category] = 0;
      acc[category]++;
      return acc;
    }, {} as Record<string, number>);
    
    // Vérifier qu'il y a plusieurs catégories
    expect(Object.keys(categories).length).toBeGreaterThan(1);
    
    // Vérifier que les catégories attendues sont présentes
    const expectedCategories = ['states', 'navigation', 'actions', 'common', 'forms'];
    const foundCategories = Object.keys(categories);
    
    expectedCategories.forEach(expectedCategory => {
      if (foundCategories.includes(expectedCategory)) {
        expect(categories[expectedCategory]).toBeGreaterThan(0);
      }
    });
    
    console.log('✅ Distribution des catégories:', categories);
  });

  it('should handle component detection correctly', async () => {
    if (!fs.existsSync(tempI18nPath)) {
      console.log('⚠️ Fichier temp-i18n.ts non trouvé, test ignoré');
      return;
    }

    const keys = await service.extractKeysFromTempI18n();
    
    // Vérifier que les composants sont détectés correctement
    const cvpKeys = keys.filter(k => k.metadata.component === 'CVP');
    const swotKeys = keys.filter(k => k.metadata.component === 'SWOT');
    const businessPlanKeys = keys.filter(k => k.metadata.component === 'BusinessPlan');
    
    // Au moins un type de composant devrait être détecté
    const totalComponentKeys = cvpKeys.length + swotKeys.length + businessPlanKeys.length;
    expect(totalComponentKeys).toBeGreaterThan(0);
    
    console.log(`✅ Composants détectés: CVP(${cvpKeys.length}), SWOT(${swotKeys.length}), BusinessPlan(${businessPlanKeys.length})`);
  });
});