/**
 * Tests de Performance pour le système d'internationalisation (i18n)
 * 
 * Ces tests valident que l'impact performance du système i18n reste acceptable
 * et que les changements de langue sont rapides et fluides.
 */

import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/svelte';
import '@testing-library/jest-dom';

// Services et stores i18n
import { 
  setLocale, 
  getCurrentLocale, 
  initializeI18nRobust,
  locale,
  translationLoading
} from '$lib/i18n';
import { _ } from '$lib/i18n';

// Composants de test
import TestI18nComponent from '../components/TestI18nComponent.svelte';
import TestFormComponent from '../components/TestFormComponent.svelte';
import TestNavigationComponent from '../components/TestNavigationComponent.svelte';
import { t } from '$lib/i18n';
import { get } from 'svelte/store';

// Helper function to get translation
const getTranslation = (key: string) => get(t)(key);

// Mock du localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
};
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// Mock de performance.now pour les tests de timing
const originalPerformanceNow = performance.now;
let mockTime: number = 0;

// Utilitaires de mesure de performance
interface PerformanceMetrics {
  duration: number;
  memoryBefore?: number;
  memoryAfter?: number;
  memoryDelta?: number;
}

async function measurePerformance<T>(
  operation: () => Promise<T>,
  measureMemory = false
): Promise<{ result: T; metrics: PerformanceMetrics }> {
  const memoryBefore = measureMemory && (performance as any)?.memory.usedJSHeapSize;
  const startTime = performance.now();
  
  const result = await operation();
  
  const endTime = performance.now();
  const memoryAfter = measureMemory && (performance as any)?.memory.usedJSHeapSize;
  
  const metrics: PerformanceMetrics = {
    duration: endTime - startTime,
    memoryBefore,
    memoryAfter,
    memoryDelta: memoryBefore && memoryAfter ? memoryAfter - memoryBefore : undefined
  };
  
  return { result, metrics };
}

function simulateSlowNetwork(...args: any[]): any {
  // Mock des imports dynamiques pour simuler un réseau lent
  const originalImport = (global as any).__vite_ssr_import__;
  if (originalImport) {
    (global as any).__vite_ssr_import__ = async (path: string) => {
      await new Promise(resolve => setTimeout(resolve, 100));
      return originalImport(path);
    };
  }
}

describe('Tests de Performance i18n', () => {
  
  beforeAll(async () => {
    await initializeI18nRobust();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue('fr');
    mockTime = 0;
  });

  afterEach(() => {
    cleanup();
    // Restaurer performance.now
    performance.now = originalPerformanceNow;
  });

  describe('1. Performance de Changement de Langue', () => {
    
    it('should change language in less than 100ms', async () => {
      const { metrics } = await measurePerformance(async () => {
        await setLocale('en');
      });

      expect(metrics.duration).toBeLessThan(100);
      expect(getCurrentLocale()).toBe('en');
    });

    it('should handle rapid language switching efficiently', async () => {
      const languages = ['fr', 'en', 'fr', 'en', 'fr'];
      const switchTimes: number[] = [];

      for (const lang of languages) {
        const { metrics } = await measurePerformance(async () => {
          await setLocale(lang);
        });
        
        switchTimes.push(metrics.duration);
        expect(getCurrentLocale()).toBe(lang);
      }

      // Chaque changement devrait être rapide
      switchTimes.forEach(time => {
        expect(time).toBeLessThan(100);
      });

      // Le temps moyen ne devrait pas augmenter significativement
      const averageTime = switchTimes.reduce((a, b) => a + b, 0) / switchTimes.length;
      expect(averageTime).toBeLessThan(50);
    });

    it('should maintain performance under concurrent language changes', async () => {
      const concurrentChanges = Array.from({ length: 5 }, (_, i) => 
        measurePerformance(async () => {
          await setLocale(i % 2 === 0 ? 'fr' : 'en');
        })
      );

      const results = await Promise.all(concurrentChanges);
      
      results.forEach(({ metrics }) => {
        expect(metrics.duration).toBeLessThan(200); // Plus de tolérance pour les changements concurrents
      });
    });

    it('should handle language switching with slow network gracefully', async () => {
      simulateSlowNetwork(50);

      const { metrics } = await measurePerformance(async () => {
        await setLocale('en');
      });

      // Même avec un réseau lent, le changement devrait rester raisonnable
      expect(metrics.duration).toBeLessThan(300);
      expect(getCurrentLocale()).toBe('en');
    });
  });

  describe(getTranslation('common.2PerformanceDeRenduDesComposants'), () => {
    
    it('should render translated components quickly', async () => {
      const { metrics } = await measurePerformance(async () => {
        const component = render(TestI18nComponent, {
          props: { comprehensive: true }
        });
        
        await waitFor(() => {
          expect(screen.getByText(/créer|create/i)).toBeInTheDocument();
        });
        
        return component;
      });

      expect(metrics.duration).toBeLessThan(100);
    });

    it('should re-render efficiently after language change', async () => {
      const component = render(TestI18nComponent, {
        props: { comprehensive: true }
      });

      // Mesurer le temps de re-rendu après changement de langue
      const { metrics } = await measurePerformance(async () => {
        await setLocale('en');
        
        await waitFor(() => {
          expect(screen.getByText('Create')).toBeInTheDocument();
        });
      });

      expect(metrics.duration).toBeLessThan(150);
    });

    it('should handle complex forms without performance degradation', async () => {
      const { metrics } = await measurePerformance(async () => {
        const component = render(TestFormComponent, {
          props: { 
            formType: 'businessPlan',
            showValidationErrors: true,
            showMessages: true,
            showActions: true
          }
        });
        
        await waitFor(() => {
          expect(screen.getByRole('button', { name: /sauvegarder|save/i })).toBeInTheDocument();
        });
        
        return component;
      });

      expect(metrics.duration).toBeLessThan(200);
    });

    it('should maintain performance with navigation components', async () => {
      const { metrics } = await measurePerformance(async () => {
        const component = render(TestNavigationComponent, {
          props: { 
            currentRoute: '/dashboard/business-plans',
            showMainMenu: true,
            breadcrumbs: [
              { key: 'navigation.breadcrumbs.dashboard', href: '/dashboard' },
              { key: 'domains.businessPlan.title', href: '/dashboard/business-plans' }
            ]
          }
        });
        
        await waitFor(() => {
          expect(screen.getByTestId('page-title')).toBeInTheDocument();
        });
        
        return component;
      });

      expect(metrics.duration).toBeLessThan(150);
    });
  });

  describe(getTranslation('states.3PerformanceDeChargementInitial'), () => {
    
    it('should initialize i18n system quickly', async () => {
      // Réinitialiser le système pour mesurer le chargement initial
      const { metrics } = await measurePerformance(async () => {
        await initializeI18nRobust();
      });

      expect(metrics.duration).toBeLessThan(200);
    });

    it('should load translation files efficiently', async () => {
      const { metrics } = await measurePerformance(async () => {
        // Forcer le rechargement des traductions
        await setLocale('fr');
        await setLocale('en');
        await setLocale('fr');
      });

      // Le chargement des fichiers devrait être mis en cache
      expect(metrics.duration).toBeLessThan(150);
    });

    it('should handle initial page load with translations', async () => {
      const { metrics } = await measurePerformance(async () => {
        await initializeI18nRobust();
        
        const component = render(TestI18nComponent, {
          props: { comprehensive: true }
        });
        
        await waitFor(() => {
          expect(screen.getByText(/créer|create/i)).toBeInTheDocument();
        });
        
        return component;
      });

      // Le chargement initial complet devrait rester raisonnable
      expect(metrics.duration).toBeLessThan(300);
    });
  });

  describe(getTranslation('common.4UtilisationMemoire'), () => {
    
    it('should not cause memory leaks during language switching', async () => {
      const initialMemory = (performance as any)?.memory.usedJSHeapSize || 0;
      
      // Effectuer plusieurs cycles de changement de langue
      for (let cycle: number = 0; cycle < 3; cycle++) {
        for (let i: number = 0; i < 10; i++) {
          await setLocale(i % 2 === 0 ? 'fr' : 'en');
        }
        
        // Forcer le garbage collection si disponible
        if ((global as any).gc) {
          (global as any).gc();
        }
      }
      
      const finalMemory = (performance as any)?.memory.usedJSHeapSize || 0;
      
      if (initialMemory > 0 && finalMemory > 0) {
        const memoryIncrease = finalMemory - initialMemory;
        // L'augmentation de mémoire devrait être minimale (< 1MB)
        expect(memoryIncrease).toBeLessThan(1024 * 1024);
      }
    });

    it('should efficiently manage translation cache', async () => {
      const { metrics } = await measurePerformance(async () => {
        // Charger plusieurs fois les mêmes traductions
        for (let i: number = 0; i < 5; i++) {
          await setLocale('fr');
          await setLocale('en');
        }
      }, true);

      // La mémoire ne devrait pas augmenter significativement avec le cache
      if (metrics.memoryDelta !== undefined) {
        expect(metrics.memoryDelta).toBeLessThan(512 * 1024); // < 512KB
      }
    });

    it('should handle component mounting/unmounting without memory leaks', async () => {
      const { metrics } = await measurePerformance(async () => {
        // Monter et démonter plusieurs composants
        for (let i: number = 0; i < 5; i++) {
          const component = render(TestI18nComponent, {
            props: { comprehensive: true }
          });
          
          await setLocale(i % 2 === 0 ? 'fr' : 'en');
          
          cleanup();
        }
      }, true);

      if (metrics.memoryDelta !== undefined) {
        expect(metrics.memoryDelta).toBeLessThan(1024 * 1024); // < 1MB
      }
    });
  });

  describe('5. Performance sous Charge', () => {
    
    it('should handle multiple simultaneous translation requests', async () => {
      const { metrics } = await measurePerformance(async () => {
        // Créer plusieurs composants simultanément
        const components = Array.from({ length: 10 }, () => 
          render(TestI18nComponent, { props: { comprehensive: true } })
        );

        // Attendre que tous soient rendus
        await waitFor(() => {
          expect(screen.getAllByText(/créer|create/i)).toHaveLength(10);
        });

        return components;
      });

      expect(metrics.duration).toBeLessThan(500);
    });

    it('should maintain performance with large translation files', async () => {
      // Simuler un grand nombre de traductions
      const component = render(TestI18nComponent, {
        props: { 
          comprehensive: true,
          testDomain: 'businessPlan'
        }
      });

      const { metrics } = await measurePerformance(async () => {
        await setLocale('en');
        
        await waitFor(() => {
          expect(screen.getByText('Create')).toBeInTheDocument();
        });
      });

      expect(metrics.duration).toBeLessThan(200);
    });

    it('should handle rapid UI updates efficiently', async () => {
      const component = render(TestFormComponent, {
        props: { 
          formType: 'businessPlan',
          interactive: true,
          showActions: true
        }
      });

      const { metrics } = await measurePerformance(async () => {
        // Effectuer plusieurs actions rapides
        const button = screen.getByRole('button', { name: /sauvegarder|save/i });
        
        for (let i: number = 0; i < 5; i++) {
          await fireEvent.click(button);
          await setLocale(i % 2 === 0 ? 'en' : 'fr');
        }
      });

      expect(metrics.duration).toBeLessThan(1000);
    });
  });

  describe(getTranslation('common.6MetriquesDePerformanceGlobales'), () => {
    
    it('should meet overall performance targets', async () => {
      const performanceTargets = {
        languageSwitch: 100, // ms
        componentRender: 150, // ms
        initialLoad: 300, // ms
        memoryUsage: 2 * 1024 * 1024 // 2MB
      };

      // Test de changement de langue
      const { metrics: switchMetrics } = await measurePerformance(async () => {
        await setLocale('en');
      });

      // Test de rendu de composant
      const { metrics: renderMetrics } = await measurePerformance(async () => {
        const component = render(TestI18nComponent, { props: { comprehensive: true } });
        await waitFor(() => {
          expect(screen.getByText('Create')).toBeInTheDocument();
        });
        return component;
      });

      // Test de chargement initial
      const { metrics: loadMetrics } = await measurePerformance(async () => {
        await initializeI18nRobust();
        const component = render(TestNavigationComponent, { 
          props: { showMainMenu: true } 
        });
        await waitFor(() => {
          expect(screen.getByTestId('page-title')).toBeInTheDocument();
        });
        return component;
      }, true);

      // Vérifier que tous les targets sont respectés
      expect(switchMetrics.duration).toBeLessThan(performanceTargets.languageSwitch);
      expect(renderMetrics.duration).toBeLessThan(performanceTargets.componentRender);
      expect(loadMetrics.duration).toBeLessThan(performanceTargets.initialLoad);
      
      if (loadMetrics.memoryDelta !== undefined) {
        expect(loadMetrics.memoryDelta).toBeLessThan(performanceTargets.memoryUsage);
      }
    });

    it('should provide performance monitoring data', async () => {
      const performanceData = {
        languageSwitches: 0,
        averageSwitchTime: 0,
        totalRenderTime: 0,
        componentRenders: 0
      };

      // Simuler une session utilisateur typique
      const languages = ['fr', 'en', 'fr', 'en'];
      const switchTimes: number[] = [];

      for (const lang of languages) {
        const { metrics } = await measurePerformance(async () => {
          await setLocale(lang);
        });
        
        switchTimes.push(metrics.duration);
        performanceData.languageSwitches++;
      }

      performanceData.averageSwitchTime = switchTimes.reduce((a, b) => a + b, 0) / switchTimes.length;

      // Rendu de plusieurs composants
      const componentTypes = ['navigation', 'form', 'comprehensive'];
      for (const type of componentTypes) {
        const { metrics } = await measurePerformance(async () => {
          let component;
          switch (type) {
            case 'navigation':
              component = render(TestNavigationComponent, { props: { showMainMenu: true } });
              break;
            case 'form':
              component = render(TestFormComponent, { props: { showActions: true } });
              break;
            default:
              component = render(TestI18nComponent, { props: { comprehensive: true } });
          }
          
          await waitFor(() => {
            expect(component.container.firstChild).toBeInTheDocument();
          });
          
          return component;
        });

        performanceData.totalRenderTime += metrics.duration;
        performanceData.componentRenders++;
      }

      // Vérifier les métriques de performance
      expect(performanceData.languageSwitches).toBe(4);
      expect(performanceData.averageSwitchTime).toBeLessThan(100);
      expect(performanceData.componentRenders).toBe(3);
      expect(performanceData.totalRenderTime / performanceData.componentRenders).toBeLessThan(200);

      // Log des métriques pour monitoring
      console.log('Performance Metrics:', performanceData);
    });
  });

  describe(getTranslation('common.7TestsDeRegressionDePerformance'), () => {
    
    it('should not degrade performance with additional translations', async () => {
      // Baseline avec traductions actuelles
      const { metrics: baseline } = await measurePerformance(async () => {
        await setLocale('en');
        const component = render(TestI18nComponent, { props: { comprehensive: true } });
        await waitFor(() => {
          expect(screen.getByText('Create')).toBeInTheDocument();
        });
        return component;
      });

      // Simuler l'ajout de nouvelles traductions (via props supplémentaires)
      const { metrics: withMore } = await measurePerformance(async () => {
        await setLocale('fr');
        const component = render(TestI18nComponent, { 
          props: { 
            comprehensive: true,
            testDomain: 'businessPlan',
            showLoadingStates: true
          } 
        });
        await waitFor(() => {
          expect(screen.getByText('Créer')).toBeInTheDocument();
        });
        return component;
      });

      // La performance ne devrait pas se dégrader significativement
      const degradation = withMore.duration - baseline.duration;
      expect(degradation).toBeLessThan(50); // Moins de 50ms de dégradation
    });

    it('should maintain consistent performance across browser sessions', async () => {
      const sessionTimes: number[] = [];

      // Simuler plusieurs "sessions" (réinitialisations)
      for (let session: number = 0; session < 3; session++) {
        const { metrics } = await measurePerformance(async () => {
          await initializeI18nRobust();
          await setLocale('en');
          const component = render(TestI18nComponent, { props: { comprehensive: true } });
          await waitFor(() => {
            expect(screen.getByText('Create')).toBeInTheDocument();
          });
          cleanup();
          return component;
        });

        sessionTimes.push(metrics.duration);
      }

      // Les temps devraient être consistants
      const maxTime = Math.max(...sessionTimes);
      const minTime = Math.min(...sessionTimes);
      const variance = maxTime - minTime;
      
      expect(variance).toBeLessThan(100); // Variance < 100ms
    });
  });
});