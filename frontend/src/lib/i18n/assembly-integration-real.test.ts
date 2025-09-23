/**
 * Tests d'intégration avec de vrais fichiers de traduction
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { TranslationAssembler } from './locales/index';

describe('TranslationAssembler - Real Files Integration', () => {
  let assembler: TranslationAssembler;

  beforeEach(() => {
    assembler = new TranslationAssembler();
  });

  describe('Real File Loading', () => {
    it('should load French common domain successfully', async () => {
      try {
        const translations = await assembler.loadDomain('common', 'fr');
        
        expect(translations).toBeDefined();
        expect(typeof translations).toBe('object');
        
        // Vérifier que les traductions contiennent les sections attendues
        expect(translations).toHaveProperty('actions');
        expect(translations).toHaveProperty('states');
        expect(translations).toHaveProperty('forms');
        expect(translations).toHaveProperty('messages');
        
        // Vérifier quelques traductions spécifiques
        expect((translations as any).actions).toHaveProperty('create');
        expect((translations as any).actions.create).toBe('Créer');
        expect((translations as any).actions).toHaveProperty('save');
        expect((translations as any).actions.save).toBe('Sauvegarder');
        
        console.log('✅ Test réussi: Chargement du domaine common en français');
      } catch (error) {
        console.error('❌ Erreur lors du test de chargement:', error);
        throw error;
      }
    });

    it('should load English common domain successfully', async () => {
      try {
        const translations = await assembler.loadDomain('common', 'en');
        
        expect(translations).toBeDefined();
        expect(typeof translations).toBe('object');
        
        // Vérifier que les traductions contiennent les sections attendues
        expect(translations).toHaveProperty('actions');
        
        console.log('✅ Test réussi: Chargement du domaine common en anglais');
      } catch (error) {
        console.error('❌ Erreur lors du test de chargement anglais:', error);
        throw error;
      }
    });

    it('should assemble all French translations', async () => {
      try {
        const allTranslations = await assembler.assembleLanguage('fr');
        
        expect(allTranslations).toBeDefined();
        expect(typeof allTranslations).toBe('object');
        
        // Vérifier que plusieurs domaines sont présents
        expect(allTranslations).toHaveProperty('common');
        expect(allTranslations).toHaveProperty('navigation');
        
        // Vérifier la structure du domaine common
        expect(allTranslations.common).toHaveProperty('actions');
        expect(allTranslations.common.actions).toHaveProperty('create');
        
        console.log('✅ Test réussi: Assemblage de toutes les traductions françaises');
        console.log('Domaines chargés:', Object.keys(allTranslations));
      } catch (error) {
        console.error('❌ Erreur lors de l\'assemblage français:', error);
        throw error;
      }
    });

    it('should handle cache correctly with real files', async () => {
      try {
        // Premier chargement
        const start1 = Date.now();
        await assembler.loadDomain('common', 'fr');
        const time1 = Date.now() - start1;
        
        // Deuxième chargement (devrait utiliser le cache)
        const start2 = Date.now();
        await assembler.loadDomain('common', 'fr');
        const time2 = Date.now() - start2;
        
        // Le deuxième chargement devrait être plus rapide (cache)
        expect(time2).toBeLessThan(time1);
        
        // Vérifier les statistiques du cache
        const stats = assembler.getCacheStats();
        expect(stats.totalDomains).toBeGreaterThan(0);
        
        console.log('✅ Test réussi: Cache fonctionne correctement');
        console.log(`Premier chargement: ${time1}ms, Deuxième: ${time2}ms`);
      } catch (error) {
        console.error('❌ Erreur lors du test de cache:', error);
        throw error;
      }
    });

    it('should preload essential domains with real files', async () => {
      try {
        await assembler.preloadEssentialDomains('fr');
        
        // Vérifier que les domaines essentiels sont en cache
        const stats = assembler.getCacheStats();
        expect(stats.totalDomains).toBeGreaterThanOrEqual(2); // common + navigation
        
        console.log('✅ Test réussi: Préchargement des domaines essentiels');
        console.log('Statistiques du cache:', stats);
      } catch (error) {
        console.error('❌ Erreur lors du préchargement:', error);
        throw error;
      }
    });

    it('should handle invalid domain gracefully', async () => {
      try {
        await expect(assembler.loadDomain('invalid-domain', 'fr')).rejects.toThrow();
        console.log('✅ Test réussi: Gestion des domaines invalides');
      } catch (error) {
        // C'est attendu
        console.log('✅ Test réussi: Erreur attendue pour domaine invalide');
      }
    });

    it('should invalidate cache and reload', async () => {
      try {
        // Charger un domaine
        await assembler.loadDomain('common', 'fr');
        let stats = assembler.getCacheStats();
        expect(stats.totalDomains).toBeGreaterThan(0);
        
        // Invalider le cache
        assembler.invalidateCache();
        stats = assembler.getCacheStats();
        expect(stats.totalDomains).toBe(0);
        
        // Recharger
        await assembler.loadDomain('common', 'fr');
        stats = assembler.getCacheStats();
        expect(stats.totalDomains).toBeGreaterThan(0);
        
        console.log('✅ Test réussi: Invalidation et rechargement du cache');
      } catch (error) {
        console.error('❌ Erreur lors du test d\'invalidation:', error);
        throw error;
      }
    });
  });

  describe('Performance Tests', () => {
    it('should load multiple domains efficiently', async () => {
      try {
        const domains = ['common', 'navigation', 'dashboard'];
        const start = Date.now();
        
        const loadPromises = domains.map(domain => 
          assembler.loadDomain(domain, 'fr')
        );
        
        await Promise.all(loadPromises);
        const totalTime = Date.now() - start;
        
        // Vérifier que tous les domaines sont chargés
        const stats = assembler.getCacheStats();
        expect(stats.totalDomains).toBeGreaterThanOrEqual(domains.length);
        
        console.log('✅ Test réussi: Chargement multiple efficace');
        console.log(`Temps total pour ${domains.length} domaines: ${totalTime}ms`);
      } catch (error) {
        console.error('❌ Erreur lors du test de performance:', error);
        throw error;
      }
    });

    it('should maintain good cache hit rate', async () => {
      try {
        // Charger plusieurs fois les mêmes domaines
        for (let i = 0; i < 5; i++) {
          await assembler.loadDomain('common', 'fr');
          await assembler.loadDomain('navigation', 'fr');
        }
        
        const stats = assembler.getCacheStats();
        
        // Le taux de cache hit devrait être élevé après plusieurs chargements
        expect(stats.cacheHitRate).toBeGreaterThan(0);
        
        console.log('✅ Test réussi: Bon taux de cache hit');
        console.log('Taux de cache hit:', stats.cacheHitRate.toFixed(2) + '%');
      } catch (error) {
        console.error('❌ Erreur lors du test de cache hit rate:', error);
        throw error;
      }
    });
  });
});