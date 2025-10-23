import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PerformanceMonitor } from '$lib/utils/performance-monitor';

describe('NarrativeBlock Performance Optimizations', () => {
  beforeEach(() => {
    PerformanceMonitor.clearStats();
    vi.clearAllMocks();
  });

  describe('PerformanceMonitor', () => {
    it('should measure operation duration', () => {
      const measurementId = PerformanceMonitor.startMeasurement('test-operation');
      
      // Simuler une opération
      const start = performance.now();
      while (performance.now() - start < 10) {
        // Attendre ~10ms
      }
      
      const duration = PerformanceMonitor.endMeasurement(measurementId);
      
      expect(duration).toBeGreaterThan(5);
      expect(duration).toBeLessThan(50); // Tolérance pour les variations
    });

    it('should collect statistics over multiple measurements', () => {
      // Effectuer plusieurs mesures
      for (let i = 0; i < 5; i++) {
        const measurementId = PerformanceMonitor.startMeasurement('multi-test');
        
        // Simuler des durées variables
        const start = performance.now();
        while (performance.now() - start < (i + 1) * 2) {
          // Attendre 2ms, 4ms, 6ms, 8ms, 10ms
        }
        
        PerformanceMonitor.endMeasurement(measurementId);
      }

      const stats = PerformanceMonitor.getStats('multi-test');
      
      expect(stats).toBeDefined();
      if (stats) {
        expect(stats.count).toBe(5);
        expect(stats.avg).toBeGreaterThan(0);
        expect(stats.min).toBeLessThan(stats.max);
      }
    });

    it('should return null for non-existent measurements', () => {
      const stats = PerformanceMonitor.getStats('non-existent');
      expect(stats).toBeNull();
    });

    it('should clear statistics correctly', () => {
      const measurementId = PerformanceMonitor.startMeasurement('clear-test');
      PerformanceMonitor.endMeasurement(measurementId);
      
      expect(PerformanceMonitor.getStats('clear-test')).toBeDefined();
      
      PerformanceMonitor.clearStats('clear-test');
      expect(PerformanceMonitor.getStats('clear-test')).toBeNull();
    });
  });

  describe('Performance Thresholds', () => {
    it('should identify slow operations', () => {
      const SLOW_THRESHOLD = 100; // ms
      
      const measurementId = PerformanceMonitor.startMeasurement('slow-operation');
      
      // Simuler une opération lente
      const start = performance.now();
      while (performance.now() - start < SLOW_THRESHOLD + 10) {
        // Attendre plus que le seuil
      }
      
      const duration = PerformanceMonitor.endMeasurement(measurementId);
      
      expect(duration).toBeGreaterThan(SLOW_THRESHOLD);
    });

    it('should identify fast operations', () => {
      const FAST_THRESHOLD = 50; // ms
      
      const measurementId = PerformanceMonitor.startMeasurement('fast-operation');
      
      // Simuler une opération rapide
      const start = performance.now();
      while (performance.now() - start < 5) {
        // Attendre très peu
      }
      
      const duration = PerformanceMonitor.endMeasurement(measurementId);
      
      expect(duration).toBeLessThan(FAST_THRESHOLD);
    });
  });

  describe('Cache Simulation', () => {
    it('should simulate cache hit performance', () => {
      const cache = new Map();
      const cacheKey = 'test-content-1000-chars';
      
      // Premier accès (cache miss)
      const missStart = PerformanceMonitor.startMeasurement('cache-miss');
      
      // Simuler un calcul coûteux
      const result = 'calculated-result';
      cache.set(cacheKey, result);
      
      const missDuration = PerformanceMonitor.endMeasurement(missStart);
      
      // Deuxième accès (cache hit)
      const hitStart = PerformanceMonitor.startMeasurement('cache-hit');
      
      const cachedResult = cache.get(cacheKey);
      
      const hitDuration = PerformanceMonitor.endMeasurement(hitStart);
      
      expect(cachedResult).toBe(result);
      expect(hitDuration).toBeLessThan(missDuration);
    });
  });

  describe('Memory Usage Simulation', () => {
    it('should simulate memory-efficient operations', () => {
      const elements: HTMLElement[] = [];
      
      // Simuler la création d'éléments DOM (coûteux)
      const createStart = PerformanceMonitor.startMeasurement('dom-creation');
      
      for (let i = 0; i < 100; i++) {
        const element = document.createElement('div');
        element.textContent = `Line ${i}`;
        elements.push(element);
      }
      
      const createDuration = PerformanceMonitor.endMeasurement(createStart);
      
      // Simuler la réutilisation d'éléments (efficace)
      const reuseStart = PerformanceMonitor.startMeasurement('dom-reuse');
      
      elements.forEach((element, i) => {
        element.textContent = `Updated Line ${i}`;
      });
      
      const reuseDuration = PerformanceMonitor.endMeasurement(reuseStart);
      
      expect(reuseDuration).toBeLessThan(createDuration);
      expect(elements.length).toBe(100);
      
      // Nettoyage
      elements.length = 0;
    });
  });
});

describe('Line Calculation Performance', () => {
  it('should simulate optimized line calculation', () => {
    const content = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. '.repeat(50);
    
    // Méthode lente (simulation)
    const slowStart = PerformanceMonitor.startMeasurement('slow-calculation');
    
    // Simuler le calcul DOM coûteux
    const measureElement = document.createElement('div');
    measureElement.style.position = 'absolute';
    measureElement.style.visibility = 'hidden';
    document.body.appendChild(measureElement);
    
    const words = content.split(' ');
    const lines = [];
    let lineNumber = 1;
    
    for (const word of words) {
      measureElement.textContent = word;
      const width = measureElement.offsetWidth;
      
      lines.push({
        id: lineNumber++,
        content: word,
        width
      });
    }
    
    document.body.removeChild(measureElement);
    
    const slowDuration = PerformanceMonitor.endMeasurement(slowStart);
    
    // Méthode rapide (simulation)
    const fastStart = PerformanceMonitor.startMeasurement('fast-calculation');
    
    const fastLines = [];
    let fastLineNumber = 1;
    
    for (const word of words) {
      // Estimation rapide sans DOM
      const estimatedWidth = word.length * 6;
      
      fastLines.push({
        id: fastLineNumber++,
        content: word,
        width: estimatedWidth
      });
    }
    
    const fastDuration = PerformanceMonitor.endMeasurement(fastStart);
    
    expect(fastDuration).toBeLessThan(slowDuration);
    expect(fastLines.length).toBe(lines.length);
  });
});