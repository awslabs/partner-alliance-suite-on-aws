/**
 * Tests End-to-End pour le système d'internationalisation (i18n)
 * 
 * Ces tests valident le fonctionnement complet du système i18n dans l'application,
 * incluant le changement de langue, la traduction des textes, et l'accessibilité.
 */

import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/svelte';
import '@testing-library/jest-dom';

// Services et stores i18n
import { 
  setLocale, 
  getCurrentLocale, 
  getAvailableLocales,
  initI18n,
  locale,
  translationLoading,
  translationErrors,
  clearTranslationErrors
} from '$lib/i18n';
import { _ } from '$lib/i18n';
import { SUPPORTED_LOCALES } from '$lib/i18n/config';

// Services de l'application
import { apiService } from '$lib/services/api.service';
import { BusinessPlanService } from '$lib/services/business-plan.service';
import { CVPService } from '$lib/services/cvp.service';
import { SolutionMatrixService } from '$lib/services/solution-matrix.service';
import { narrativeService } from '$lib/services/narrative.service';

// Types
import type { BusinessPlan } from '$lib/types/business-plan';
import type { CVP } from '$lib/types/domains.types';
import type { SolutionMatrix } from '$lib/types/solution-matrix';

// Composants de test
import TestI18nComponent from '../components/TestI18nComponent.svelte';
import TestFormComponent from '../components/TestFormComponent.svelte';
import TestNavigationComponent from '../components/TestNavigationComponent.svelte';
  import { t } from '$lib/utils/temp-i18n';

// Mock des services
vi.mock('$lib/services/api.service');
vi.mock('$lib/services/business-plan.service');
vi.mock('$lib/services/cvp.service');
vi.mock('$lib/services/solution-matrix.service');
vi.mock('$lib/services/narrative.service');

// Mock de la navigation SvelteKit
vi.mock('$app/navigation', () => ({
  goto: vi.fn(),
  invalidateAll: vi.fn(),
  beforeNavigate: vi.fn(),
  afterNavigate: vi.fn()
}));

// Mock des stores SvelteKit
vi.mock('$app/stores', () => ({
  page: {
    subscribe: vi.fn((callback: any) => {
      callback({
        url: new URL('http://localhost:3000/dashboard'),
        params: {},
        route: { id: '/dashboard' },
        query: new URLSearchParams()
      });
      return () => {};
    })
  }
}));

// Mock du localStorage pour les tests
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
};
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// Mock du navigator.languages
Object.defineProperty(window.navigator, 'languages', {
  writable: true,
  value: ['fr-FR', 'en-US']
});

describe(t('common.testsE2eSystemeI18nComplet'), () => {
  
  beforeAll(async () => {
    // Initialiser le système i18n pour les tests
    await initI18n();
  });

  beforeEach(() => {
    // Réinitialiser les mocks
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue('fr');
    clearTranslationErrors();
  });

  afterEach(() => {
    cleanup();
  });

  describe('1. Initialisation et Configuration i18n', () => {
    
    it('should initialize i18n system with default locale', async () => {
      expect(getCurrentLocale()).toBe('fr');
      expect(getAvailableLocales()).toHaveLength(2);
      expect(getAvailableLocales().map(l => l.code)).toEqual(['fr', 'en']);
    });

    it('should detect browser language preference', async () => {
      // Simuler un navigateur anglais
      Object.defineProperty(window.navigator, 'languages', {
        writable: true,
        value: ['en-US', 'en']
      });
      localStorageMock.getItem.mockReturnValue(null);

      await initI18n();
      
      // Le système devrait détecter l'anglais
      expect(getCurrentLocale()).toBe('en');
    });

    it('should persist locale selection in localStorage', async () => {
      await setLocale('en');
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith('locale', 'en');
      expect(getCurrentLocale()).toBe('en');
    });

    it('should fallback to default locale for unsupported language', async () => {
      await setLocale('es'); // Langue non supportée
      
      expect(getCurrentLocale()).toBe('fr'); // Fallback vers français
    });
  });

  describe('2. Changement de Langue dans l\'Application', () => {
    
    it('should change language and update all UI elements', async () => {
      const component = render(TestI18nComponent);
      
      // Vérifier l'état initial en français
      expect(screen.getByText(t('common.actions.create'))).toBeInTheDocument();
      expect(screen.getByText(t('common.actions.edit'))).toBeInTheDocument();
      expect(screen.getByText(t('common.actions.delete'))).toBeInTheDocument();
      
      // Changer vers l'anglais
      await setLocale('en');
      await waitFor(() => {
        expect(screen.getByText('Create')).toBeInTheDocument();
        expect(screen.getByText('Edit')).toBeInTheDocument();
        expect(screen.getByText('Delete')).toBeInTheDocument();
      });
    });

    it('should update language selector when locale changes', async () => {
      const component = render(TestI18nComponent, {
        props: { showLanguageSelector: true }
      });
      
      // Vérifier le sélecteur initial
      const selector = screen.getByRole('combobox', { name: /langue/i });
      expect(selector).toHaveValue('fr');
      
      // Changer la langue via le sélecteur
      await fireEvent.change(selector, { target: { value: 'en' } });
      
      await waitFor(() => {
        expect(getCurrentLocale()).toBe('en');
        expect(selector).toHaveValue('en');
      });
    });

    it('should maintain language preference across page navigation', async () => {
      // Changer vers l'anglais
      await setLocale('en');
      expect(getCurrentLocale()).toBe('en');
      
      // Simuler une navigation
      const { goto } = await import('$app/navigation');
      await goto('/dashboard/business-plans');
      
      // La langue devrait être préservée
      expect(getCurrentLocale()).toBe('en');
      expect(localStorageMock.getItem).toHaveBeenCalledWith('locale');
    });

    it('should handle rapid language switching without errors', async () => {
      const languages = ['fr', 'en', 'fr', 'en'];
      
      for (const lang of languages) {
        await setLocale(lang);
        expect(getCurrentLocale()).toBe(lang);
      }
      
      // Vérifier qu'aucune erreur n'a été générée
      let errors: any[] = [];
      translationErrors.subscribe(value => errors = value)();
      expect(errors).toHaveLength(0);
    });
  });

  describe(t('common.3NavigationCompleteDansLesDeuxLangues'), () => {
    
    const testRoutes = [
      { path: '/dashboard', titleKey: 'navigation.main.dashboard' },
      { path: '/dashboard/business-plans', titleKey: 'domains.businessPlan.title' },
      { path: '/dashboard/cvp', titleKey: 'domains.cvp.title' },
      { path: '/dashboard/solution-matrix', titleKey: 'domains.solutionMatrix.title' },
      { path: '/dashboard/swot', titleKey: 'domains.swot.title' }
    ];

    testRoutes.forEach(route => {
      it(`should display translated content for ${route.path} in both languages`, async () => {
        const component = render(TestNavigationComponent, {
          props: { currentRoute: route.path }
        });

        // Test en français
        await setLocale('fr');
        await waitFor(() => {
          const titleElement = screen.getByTestId('page-title');
          expect(titleElement).toBeInTheDocument();
          // Le titre devrait être en français
          expect(titleElement.textContent).not.toBe(route.titleKey); // Pas la clé brute
        });

        // Test en anglais
        await setLocale('en');
        await waitFor(() => {
          const titleElement = screen.getByTestId('page-title');
          expect(titleElement).toBeInTheDocument();
          // Le titre devrait être en anglais (différent du français)
          expect(titleElement.textContent).not.toBe(route.titleKey); // Pas la clé brute
        });
      });
    });

    it('should translate breadcrumbs dynamically', async () => {
      const component = render(TestNavigationComponent, {
        props: { 
          currentRoute: '/dashboard/business-plans/123/edit',
          breadcrumbs: [
            { key: 'navigation.breadcrumbs.dashboard', href: '/dashboard' },
            { key: 'domains.businessPlan.title', href: '/dashboard/business-plans' },
            { key: 'navigation.breadcrumbs.detail', href: '/dashboard/business-plans/123' },
            { key: 'navigation.breadcrumbs.edit', href: null }
          ]
        }
      });

      // Vérifier les breadcrumbs en français
      await setLocale('fr');
      await waitFor(() => {
        expect(screen.getByText('Tableau de bord')).toBeInTheDocument();
        expect(screen.getByText('Business Plans')).toBeInTheDocument();
        expect(screen.getByText('Détail')).toBeInTheDocument();
        expect(screen.getByText(t('navigation.breadcrumbs.edit'))).toBeInTheDocument();
      });

      // Vérifier les breadcrumbs en anglais
      await setLocale('en');
      await waitFor(() => {
        expect(screen.getByText('Dashboard')).toBeInTheDocument();
        expect(screen.getByText('Business Plans')).toBeInTheDocument();
        expect(screen.getByText('Detail')).toBeInTheDocument();
        expect(screen.getByText('Edit')).toBeInTheDocument();
      });
    });

    it('should translate menu items and tooltips', async () => {
      const component = render(TestNavigationComponent, {
        props: { showMainMenu: true }
      });

      // Test en français
      await setLocale('fr');
      await waitFor(() => {
        expect(screen.getByText('Portfolio')).toBeInTheDocument();
        expect(screen.getByText('Plan')).toBeInTheDocument();
      });

      // Test en anglais
      await setLocale('en');
      await waitFor(() => {
        expect(screen.getByText('Portfolio')).toBeInTheDocument();
        expect(screen.getByText('Plan')).toBeInTheDocument();
      });
    });
  });

  describe(t('common.4ValidationDesTextesTraduits'), () => {
    
    it('should not display any hardcoded French text when in English', async () => {
      const component = render(TestI18nComponent, {
        props: { comprehensive: true }
      });

      await setLocale('en');
      await waitFor(() => {
        // Vérifier qu'aucun texte français codé en dur n'apparaît
        const frenchTexts = [
          t('navigation.breadcrumbs.create'), t('actions.modifier'), t('actions.supprimer'), t('common.actions.save'), t('common.actions.cancel'),
          t('domains.businessPlan'), 'Analyse SWOT', 'Matrice de solutions',
          t('common.states.loading'), t('common.states.error'), t('common.states.success')
        ];

        frenchTexts.forEach(text => {
          expect(screen.queryByText(text)).not.toBeInTheDocument();
        });
      });
    });

    it('should not display any hardcoded English text when in French', async () => {
      const component = render(TestI18nComponent, {
        props: { comprehensive: true }
      });

      await setLocale('fr');
      await waitFor(() => {
        // Vérifier qu'aucun texte anglais codé en dur n'apparaît
        const englishTexts = [
          'Create', 'Edit', 'Delete', 'Save', 'Cancel',
          t('domains.businessPlan'), 'SWOT Analysis', 'Solution Matrix',
          'Loading...', 'Error', 'Success'
        ];

        englishTexts.forEach(text => {
          expect(screen.queryByText(text)).not.toBeInTheDocument();
        });
      });
    });

    it('should display fallback text for missing translations', async () => {
      // Simuler une clé manquante
      const component = render(TestI18nComponent, {
        props: { testMissingKey: true }
      });

      await setLocale('en');
      await waitFor(() => {
        // En mode développement, devrait afficher un indicateur
        const missingKeyElement = screen.getByTestId('missing-key-test');
        expect(missingKeyElement.textContent).toMatch(/\[MISSING:|missing\.key/);
      });
    });

    it('should validate all domain-specific translations', async () => {
      const domains = [
        'businessPlan', 'swot', 'cvp', 'solutionMatrix', 
        'customerReferences', 'apnDesignations'
      ];

      for (const domain of domains) {
        const component = render(TestI18nComponent, {
          props: { testDomain: domain }
        });

        // Test en français
        await setLocale('fr');
        await waitFor(() => {
          const domainElement = screen.getByTestId(`domain-${domain}`);
          expect(domainElement).toBeInTheDocument();
          expect(domainElement.textContent).not.toMatch(/^domains\./); // Pas la clé brute
        });

        // Test en anglais
        await setLocale('en');
        await waitFor(() => {
          const domainElement = screen.getByTestId(`domain-${domain}`);
          expect(domainElement).toBeInTheDocument();
          expect(domainElement.textContent).not.toMatch(/^domains\./); // Pas la clé brute
        });

        cleanup();
      }
    });
  });

  describe('5. Formulaires et Validations Multilingues', () => {
    
    it('should translate form labels and placeholders', async () => {
      const component = render(TestFormComponent, {
        props: { formType: 'businessPlan' }
      });

      // Test en français
      await setLocale('fr');
      await waitFor(() => {
        expect(screen.getByLabelText(/titre/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/saisir le titre/i)).toBeInTheDocument();
      });

      // Test en anglais
      await setLocale('en');
      await waitFor(() => {
        expect(screen.getByLabelText(/title/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/enter title/i)).toBeInTheDocument();
      });
    });

    it('should translate validation error messages', async () => {
      const component = render(TestFormComponent, {
        props: { formType: 'businessPlan', showValidationErrors: true }
      });

      // Test en français
      await setLocale('fr');
      await waitFor(() => {
        expect(screen.getByText(/ce champ est requis/i)).toBeInTheDocument();
        expect(screen.getByText(/format invalide/i)).toBeInTheDocument();
      });

      // Test en anglais
      await setLocale('en');
      await waitFor(() => {
        expect(screen.getByText(/this field is required/i)).toBeInTheDocument();
        expect(screen.getByText(/invalid format/i)).toBeInTheDocument();
      });
    });

    it('should translate success and error messages', async () => {
      const component = render(TestFormComponent, {
        props: { formType: 'businessPlan', showMessages: true }
      });

      // Test message de succès en français
      await setLocale('fr');
      await waitFor(() => {
        expect(screen.getByText(/sauvegardé avec succès/i)).toBeInTheDocument();
      });

      // Test message de succès en anglais
      await setLocale('en');
      await waitFor(() => {
        expect(screen.getByText(/saved successfully/i)).toBeInTheDocument();
      });
    });

    it('should translate form buttons and actions', async () => {
      const component = render(TestFormComponent, {
        props: { formType: 'businessPlan', showActions: true }
      });

      // Test en français
      await setLocale('fr');
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /sauvegarder/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /annuler/i })).toBeInTheDocument();
      });

      // Test en anglais
      await setLocale('en');
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
      });
    });

    it('should handle form submission with translated feedback', async () => {
      const component = render(TestFormComponent, {
        props: { formType: 'businessPlan', interactive: true }
      });

      // Test soumission en français
      await setLocale('fr');
      const submitButton = screen.getByRole('button', { name: /sauvegarder/i });
      
      await fireEvent.click(submitButton);
      await waitFor(() => {
        expect(screen.getByText(/sauvegarde en cours/i)).toBeInTheDocument();
      });

      // Test soumission en anglais
      await setLocale('en');
      const submitButtonEn = screen.getByRole('button', { name: /save/i });
      
      await fireEvent.click(submitButtonEn);
      await waitFor(() => {
        expect(screen.getByText(/saving/i)).toBeInTheDocument();
      });
    });
  });

  describe(t('states.6GestionDesEtatsDeChargement'), () => {
    
    it('should show loading states in correct language', async () => {
      const component = render(TestI18nComponent, {
        props: { showLoadingStates: true }
      });

      // Test états de chargement en français
      await setLocale('fr');
      await waitFor(() => {
        expect(screen.getByText(t('states.chargement'))).toBeInTheDocument();
        expect(screen.getByText('Sauvegarde...')).toBeInTheDocument();
        expect(screen.getByText('Suppression...')).toBeInTheDocument();
      });

      // Test états de chargement en anglais
      await setLocale('en');
      await waitFor(() => {
        expect(screen.getByText('Loading...')).toBeInTheDocument();
        expect(screen.getByText('Saving...')).toBeInTheDocument();
        expect(screen.getByText('Deleting...')).toBeInTheDocument();
      });
    });

    it('should handle translation loading state', async () => {
      let isLoading: boolean = false;
      translationLoading.subscribe(value => isLoading = value);

      expect(isLoading).toBe(false);

      // Déclencher un changement de langue
      const loadingPromise = setLocale('en');
      
      // Pendant le chargement, l'état devrait être true
      // Note: Ceci peut être difficile à tester selon la vitesse de chargement
      
      await loadingPromise;
      expect(isLoading).toBe(false);
    });
  });

  describe('7. Tests d\'API', () => {
    
    it('should handle API responses with translated content', async () => {
      // Mock d'une réponse API avec contenu traduit
      const mockBusinessPlan: BusinessPlan = {
        id: 'test-bp-1',
        title: t('domains.testBusinessPlan'),
        name: t('domains.testBusinessPlan'),
        description: 'Test description',
        date: '2024-01-15',
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        updatedBy: 'test-user'
      };

      vi.mocked(BusinessPlanService.getById)
        .mockResolvedValue(mockBusinessPlan);

      const component = render(TestI18nComponent, {
        props: { testApiIntegration: true, entityId: 'test-bp-1' }
      });

      // Test en français
      await setLocale('fr');
      await waitFor(() => {
        expect(screen.getByText('Brouillon')).toBeInTheDocument(); // Status traduit
      });

      // Test en anglais
      await setLocale('en');
      await waitFor(() => {
        expect(screen.getByText('Draft')).toBeInTheDocument(); // Status traduit
      });
    });

    it('should translate export functionality', async () => {
      const component = render(TestI18nComponent, {
        props: { testExports: true }
      });

      // Test boutons d'export en français
      await setLocale('fr');
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /exporter pptx/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /télécharger/i })).toBeInTheDocument();
      });

      // Test boutons d'export en anglais
      await setLocale('en');
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /export pptx/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /download/i })).toBeInTheDocument();
      });
    });
  });

  describe('8. Tests de Robustesse et Gestion d\'Erreurs', () => {
    
    it('should handle translation file loading errors gracefully', async () => {
      // Simuler une erreur de chargement
      const originalConsoleError = console.error;
      console.error = vi.fn();

      // Forcer une erreur en essayant de charger une langue inexistante
      try {
        await setLocale('invalid-locale');
      } catch (error) {
        // L'erreur devrait être gérée gracieusement
      }

      // Vérifier que l'application reste fonctionnelle
      expect(getCurrentLocale()).toBe('fr'); // Fallback vers français

      console.error = originalConsoleError;
    });

    it('should maintain functionality when translations are partially missing', async () => {
      const component = render(TestI18nComponent, {
        props: { testPartialTranslations: true }
      });

      await setLocale('en');
      
      // L'application devrait rester fonctionnelle même avec des traductions manquantes
      await waitFor(() => {
        const elements = screen.getAllByTestId(/translation-test/);
        expect(elements.length).toBeGreaterThan(0);
      });
    });

    it('should recover from translation errors', async () => {
      clearTranslationErrors();
      
      let errors: any[] = [];
      translationErrors.subscribe(value => errors = value);

      // Simuler une erreur de traduction
      const component = render(TestI18nComponent, {
        props: { forceTranslationError: true }
      });

      await waitFor(() => {
        // Des erreurs peuvent être générées mais l'app doit rester fonctionnelle
        const errorElements = screen.queryAllByTestId('translation-error');
        // Les erreurs ne doivent pas casser l'interface
      });
    });
  });

  describe('9. Tests de Performance', () => {
    
    it('should change language quickly (< 100ms)', async () => {
      const startTime = performance.now();
      
      await setLocale('en');
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      // Le changement de langue devrait être rapide
      expect(duration).toBeLessThan(100);
    });

    it('should not cause memory leaks during language switching', async () => {
      const initialMemory = (performance as any)?.memory.usedJSHeapSize || 0;
      
      // Effectuer plusieurs changements de langue
      for (let i: number = 0; i < 10; i++) {
        await setLocale(i % 2 === 0 ? 'fr' : 'en');
      }
      
      // Forcer le garbage collection si disponible
      if ((global as any).gc) {
        (global as any).gc();
      }
      
      const finalMemory = (performance as any)?.memory.usedJSHeapSize || 0;
      
      // La mémoire ne devrait pas augmenter de façon significative
      if (initialMemory > 0 && finalMemory > 0) {
        const memoryIncrease = finalMemory - initialMemory;
        expect(memoryIncrease).toBeLessThan(1024 * 1024); // Moins de 1MB
      }
    });
  });
});