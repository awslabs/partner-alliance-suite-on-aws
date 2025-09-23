/**
 * Tests de base pour le système d'assemblage modulaire
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TranslationAssembler } from './locales/index';

describe('TranslationAssembler - Basic Tests', () => {
  let assembler: TranslationAssembler;

  beforeEach(() => {
    assembler = new TranslationAssembler();
  });

  describe('Cache Management', () => {
    it('should initialize with empty cache', () => {
      const stats = assembler.getCacheStats();
      expect(stats.totalEntries).toBe(0);
      expect(stats.totalDomains).toBe(0);
    });

    it('should invalidate cache correctly', () => {
      assembler.invalidateCache();
      const stats = assembler.getCacheStats();
      expect(stats.totalEntries).toBe(0);
    });

    it('should return formatted cache size', () => {
      const stats = assembler.getCacheStats();
      expect(stats.cacheSize).toMatch(/\d+(\.\d+)?\s+(B|KB|MB|GB)/);
    });
  });

  describe('Domain Management', () => {
    it('should preload essential domains without error', async () => {
      // Mock the loadDomain method to avoid actual file loading
      const loadDomainSpy = vi.spyOn(assembler, 'loadDomain').mockResolvedValue({
        test: 'value'
      });

      await assembler.preloadEssentialDomains('fr');

      expect(loadDomainSpy).toHaveBeenCalledWith('common', 'fr');
      expect(loadDomainSpy).toHaveBeenCalledWith('navigation', 'fr');
    });

    it('should handle preload errors gracefully', async () => {
      const error = new Error('Load error');
      vi.spyOn(assembler, 'loadDomain').mockRejectedValue(error);

      await expect(assembler.preloadEssentialDomains('fr')).rejects.toThrow('Load error');
    });
  });

  describe('Performance Stats', () => {
    it('should track cache statistics', () => {
      const stats = assembler.getCacheStats();
      
      expect(stats).toHaveProperty('totalEntries');
      expect(stats).toHaveProperty('totalDomains');
      expect(stats).toHaveProperty('cacheHitRate');
      expect(stats).toHaveProperty('averageLoadTime');
      expect(stats).toHaveProperty('cacheSize');
      
      expect(typeof stats.totalEntries).toBe('number');
      expect(typeof stats.totalDomains).toBe('number');
      expect(typeof stats.cacheHitRate).toBe('number');
      expect(typeof stats.averageLoadTime).toBe('number');
      expect(typeof stats.cacheSize).toBe('string');
    });

    it('should calculate cache hit rate correctly', () => {
      const stats = assembler.getCacheStats();
      expect(stats.cacheHitRate).toBeGreaterThanOrEqual(0);
      expect(stats.cacheHitRate).toBeLessThanOrEqual(100);
    });
  });

  describe('Language Cache Management', () => {
    it('should invalidate language-specific cache', () => {
      assembler.invalidateLanguageCache('fr');
      // Should not throw error
      expect(true).toBe(true);
    });

    it('should handle invalid language codes', () => {
      assembler.invalidateLanguageCache('invalid');
      // Should not throw error
      expect(true).toBe(true);
    });
  });
});