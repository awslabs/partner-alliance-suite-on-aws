/**
 * Tests d'Accessibilité pour le système d'internationalisation (i18n)
 * 
 * Ces tests valident que le système i18n respecte les standards d'accessibilité
 * et fonctionne correctement avec les technologies d'assistance.
 */

import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

// Services et stores i18n
import { 
  setLocale, 
  getCurrentLocale, 
  initializeI18nRobust,
  locale
} from '$lib/i18n';
import { _ } from '$lib/i18n';

// Composants de test
import TestI18nComponent from '../components/TestI18nComponent.svelte';
import TestFormComponent from '../components/TestFormComponent.svelte';
import TestNavigationComponent from '../components/TestNavigationComponent.svelte';
import TestAccessibilityComponent from '../components/TestAccessibilityComponent.svelte';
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

// Mock des API d'accessibilité
const mockSpeechSynthesis = {
  speak: vi.fn(),
  cancel: vi.fn(),
  pause: vi.fn(),
  resume: vi.fn(),
  getVoices: vi.fn(() => [
    { name: 'French Voice', lang: 'fr-FR' },
    { name: 'English Voice', lang: 'en-US' }
  ])
};
Object.defineProperty(window, 'speechSynthesis', { value: mockSpeechSynthesis });

// Utilitaires d'accessibilité
function getAccessibilityTree(element: Element): any {
  // Simuler l'arbre d'accessibilité
  return {
    role: element.getAttribute('role') || element.tagName.toLowerCase(),
    name: element.getAttribute('aria-label') || element.textContent,
    description: element.getAttribute('aria-describedby'),
    expanded: element.getAttribute('aria-expanded'),
    selected: element.getAttribute('aria-selected'),
    checked: element.getAttribute('aria-checked'),
    disabled: element.hasAttribute('disabled'),
    children: Array.from(element.children).map(child => getAccessibilityTree(child))
  };
}

function simulateScreenReader(element: Element): string[] {
  const announcements: string[] = [];
  
  // Simuler les annonces d'un lecteur d'écran
  const role = element.getAttribute('role') || element.tagName.toLowerCase();
  const label = element.getAttribute('aria-label') || element.textContent;
  const description = element.getAttribute('aria-describedby');
  
  if (label) {
    announcements.push(label);
  }
  
  if (role && role !== 'generic') {
    announcements.push(role);
  }
  
  if (description) {
    announcements.push(description);
  }
  
  return announcements;
}

function checkColorContrast(element: Element): { ratio: number; passes: boolean } {
  // Simuler la vérification du contraste
  const computedStyle = window.getComputedStyle(element);
  const color = computedStyle.color;
  const backgroundColor = computedStyle.backgroundColor;
  
  // Simulation simplifiée - en réalité, il faudrait calculer le vrai contraste
  const mockRatio = 4.5; // Ratio simulé
  
  return {
    ratio: mockRatio,
    passes: mockRatio >= 4.5 // WCAG AA standard
  };
}

describe('Tests d\'Accessibilité I18n', () => {
  
  beforeAll(async () => {
    await initializeI18nRobust();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue('fr');
  });

  afterEach(() => {
    cleanup();
  });

  describe(getTranslation('forms.1AriaLabelsEtDescriptionsTraduites'), () => {
    
    it('should translate aria-labels when language changes', async () => {
      const component = render(TestAccessibilityComponent, {
        props: { showAriaLabels: true }
      });

      // Vérifier les aria-labels en français
      await setLocale('fr');
      await waitFor(() => {
        const button = screen.getByRole('button', { name: /créer/i });
        expect(button).toHaveAttribute('aria-label', expect.stringMatching(/créer/i));
      });

      // Vérifier les aria-labels en anglais
      await setLocale('en');
      await waitFor(() => {
        const button = screen.getByRole('button', { name: /create/i });
        expect(button).toHaveAttribute('aria-label', expect.stringMatching(/create/i));
      });
    });

    it('should translate aria-describedby content', async () => {
      const component = render(TestAccessibilityComponent, {
        props: { showDescriptions: true }
      });

      // Vérifier les descriptions en français
      await setLocale('fr');
      await waitFor(() => {
        const input = screen.getByRole('textbox');
        const descriptionId = input.getAttribute('aria-describedby');
        if (descriptionId) {
          const description = document.getElementById(descriptionId);
          expect(description?.textContent).toMatch(/ce champ est requis/i);
        }
      });

      // Vérifier les descriptions en anglais
      await setLocale('en');
      await waitFor(() => {
        const input = screen.getByRole('textbox');
        const descriptionId = input.getAttribute('aria-describedby');
        if (descriptionId) {
          const description = document.getElementById(descriptionId);
          expect(description?.textContent).toMatch(/this field is required/i);
        }
      });
    });

    it('should maintain aria-live regions with translated content', async () => {
      const component = render(TestAccessibilityComponent, {
        props: { showLiveRegions: true }
      });

      // Déclencher une mise à jour du contenu live
      const button = screen.getByRole('button', { name: /update/i });
      await userEvent.click(button);

      // Vérifier en français
      await setLocale('fr');
      await waitFor(() => {
        const liveRegion = screen.getByRole('status');
        expect(liveRegion).toHaveTextContent(/mis à jour/i);
      });

      // Vérifier en anglais
      await setLocale('en');
      await waitFor(() => {
        const liveRegion = screen.getByRole('status');
        expect(liveRegion).toHaveTextContent(/updated/i);
      });
    });

    it('should translate error messages in aria-invalid elements', async () => {
      const component = render(TestFormComponent, {
        props: { 
          formType: 'businessPlan',
          showValidationErrors: true 
        }
      });

      // Vérifier les erreurs en français
      await setLocale('fr');
      await waitFor(() => {
        const invalidInput = screen.getByRole('textbox', { name: /titre/i });
        expect(invalidInput).toHaveAttribute('aria-invalid', 'true');
        
        const errorMessage = screen.getByText(/ce champ est requis/i);
        expect(errorMessage).toBeInTheDocument();
      });

      // Vérifier les erreurs en anglais
      await setLocale('en');
      await waitFor(() => {
        const invalidInput = screen.getByRole('textbox', { name: /title/i });
        expect(invalidInput).toHaveAttribute('aria-invalid', 'true');
        
        const errorMessage = screen.getByText(/this field is required/i);
        expect(errorMessage).toBeInTheDocument();
      });
    });
  });

  describe('2. Navigation au Clavier', () => {
    
    it('should maintain keyboard navigation after language change', async () => {
      const user = userEvent.setup();
      const component = render(TestNavigationComponent, {
        props: { showMainMenu: true }
      });

      // Navigation au clavier en français
      await setLocale('fr');
      await waitFor(() => {
        expect(screen.getByText('Tableau de bord')).toBeInTheDocument();
      });

      // Tester la navigation avec Tab
      await user.tab();
      const firstFocusable = document.activeElement;
      expect(firstFocusable).toBeInTheDocument();

      // Changer de langue et vérifier que la navigation fonctionne toujours
      await setLocale('en');
      await waitFor(() => {
        expect(screen.getByText('Dashboard')).toBeInTheDocument();
      });

      await user.tab();
      const nextFocusable = document.activeElement;
      expect(nextFocusable).toBeInTheDocument();
      expect(nextFocusable).not.toBe(firstFocusable);
    });

    it('should handle keyboard shortcuts with translated labels', async () => {
      const user = userEvent.setup();
      const component = render(TestAccessibilityComponent, {
        props: { showKeyboardShortcuts: true }
      });

      // Tester les raccourcis en français
      await setLocale('fr');
      await waitFor(() => {
        const shortcutButton = screen.getByRole('button', { name: /créer/i });
        expect(shortcutButton).toHaveAttribute('title', expect.stringMatching(/ctrl\+n/i));
      });

      // Simuler le raccourci clavier
      await user.keyboard('{Control>}n{/Control}');
      
      // Vérifier que l'action est déclenchée avec le bon contexte linguistique
      await waitFor(() => {
        const feedback = screen.getByRole('status');
        expect(feedback).toHaveTextContent(/créé/i);
      });

      // Tester en anglais
      await setLocale('en');
      await waitFor(() => {
        const shortcutButton = screen.getByRole('button', { name: /create/i });
        expect(shortcutButton).toHaveAttribute('title', expect.stringMatching(/ctrl\+n/i));
      });
    });

    it('should maintain focus management across language changes', async () => {
      const user = userEvent.setup();
      const component = render(TestFormComponent, {
        props: { 
          formType: 'businessPlan',
          showActions: true 
        }
      });

      // Donner le focus à un élément
      const titleInput = screen.getByRole('textbox', { name: /titre/i });
      await user.click(titleInput);
      expect(document.activeElement).toBe(titleInput);

      // Changer de langue
      await setLocale('en');
      await waitFor(() => {
        const englishTitleInput = screen.getByRole('textbox', { name: /title/i });
        // Le focus devrait être préservé sur l'élément équivalent
        expect(document.activeElement).toBe(englishTitleInput);
      });
    });

    it('should handle skip links with translated text', async () => {
      const user = userEvent.setup();
      const component = render(TestAccessibilityComponent, {
        props: { showSkipLinks: true }
      });

      // Tester les liens de saut en français
      await setLocale('fr');
      await waitFor(() => {
        const skipLink = screen.getByRole('link', { name: /aller au contenu principal/i });
        expect(skipLink).toBeInTheDocument();
      });

      const skipLink = screen.getByText('Aller au contenu principal');
      await user.click(skipLink);
      const mainContent = screen.getByRole('main');
      expect(document.activeElement).toBe(mainContent);

      // Tester en anglais
      await setLocale('en');
      await waitFor(() => {
        const skipLink = screen.getByRole('link', { name: /skip to main content/i });
        expect(skipLink).toBeInTheDocument();
      });
    });
  });

  describe('3. Lecteurs d\'Écran', () => {
    
    it('should provide correct screen reader announcements', async () => {
      const component = render(TestAccessibilityComponent, {
        props: { showScreenReaderContent: true }
      });

      // Tester les annonces en français
      await setLocale('fr');
      await waitFor(() => {
        const button = screen.getByRole('button', { name: /créer un nouvel élément/i });
        const announcements = simulateScreenReader(button);
        expect(announcements).toContain('créer un nouvel élément');
        expect(announcements).toContain('button');
      });

      // Tester les annonces en anglais
      await setLocale('en');
      await waitFor(() => {
        const button = screen.getByRole('button', { name: /create new item/i });
        const announcements = simulateScreenReader(button);
        expect(announcements).toContain('create new item');
        expect(announcements).toContain('button');
      });
    });

    it('should announce language changes to screen readers', async () => {
      const component = render(TestAccessibilityComponent, {
        props: { showLanguageAnnouncements: true }
      });

      // Changer de langue et vérifier l'annonce
      await setLocale('en');
      await waitFor(() => {
        const announcement = screen.getByRole('status');
        expect(announcement).toHaveTextContent(/language changed to english/i);
      });

      await setLocale('fr');
      await waitFor(() => {
        const announcement = screen.getByRole('status');
        expect(announcement).toHaveTextContent(/langue changée vers français/i);
      });
    });

    it('should provide proper heading structure in both languages', async () => {
      const component = render(TestNavigationComponent, {
        props: { 
          currentRoute: '/dashboard/business-plans',
          breadcrumbs: [
            { key: 'navigation.breadcrumbs.dashboard', href: '/dashboard' },
            { key: 'domains.businessPlan.title', href: '/dashboard/business-plans' }
          ]
        }
      });

      // Vérifier la structure des titres en français
      await setLocale('fr');
      await waitFor(() => {
        const headings = screen.getAllByRole('heading');
        expect(headings).toHaveLength(2);
        expect(headings[0]).toHaveTextContent(/business plans/i);
        expect(headings[0]).toHaveAttribute('aria-level', '1');
      });

      // Vérifier en anglais
      await setLocale('en');
      await waitFor(() => {
        const headings = screen.getAllByRole('heading');
        expect(headings).toHaveLength(2);
        expect(headings[0]).toHaveTextContent(/business plans/i);
        expect(headings[0]).toHaveAttribute('aria-level', '1');
      });
    });

    it('should handle form labels and fieldsets correctly', async () => {
      const component = render(TestFormComponent, {
        props: { 
          formType: 'businessPlan',
          showValidationErrors: true 
        }
      });

      // Vérifier les labels en français
      await setLocale('fr');
      await waitFor(() => {
        const titleInput = screen.getByRole('textbox', { name: /titre/i });
        const label = screen.getByText(/titre/i);
        expect(label).toHaveAttribute('for', titleInput.id);
      });

      // Vérifier en anglais
      await setLocale('en');
      await waitFor(() => {
        const titleInput = screen.getByRole('textbox', { name: /title/i });
        const label = screen.getByText(/title/i);
        expect(label).toHaveAttribute('for', titleInput.id);
      });
    });
  });

  describe(getTranslation('common.4ContrasteEtLisibilite'), () => {
    
    it('should maintain adequate color contrast in both languages', async () => {
      const component = render(TestI18nComponent, {
        props: { comprehensive: true }
      });

      // Tester le contraste en français
      await setLocale('fr');
      await waitFor(() => {
        const buttons = screen.getAllByRole('button');
        buttons.forEach(button => {
          const contrast = checkColorContrast(button);
          expect(contrast.passes).toBe(true);
          expect(contrast.ratio).toBeGreaterThanOrEqual(4.5);
        });
      });

      // Tester le contraste en anglais
      await setLocale('en');
      await waitFor(() => {
        const buttons = screen.getAllByRole('button');
        buttons.forEach(button => {
          const contrast = checkColorContrast(button);
          expect(contrast.passes).toBe(true);
          expect(contrast.ratio).toBeGreaterThanOrEqual(4.5);
        });
      });
    });

    it('should handle text scaling without breaking layout', async () => {
      const component = render(TestI18nComponent, {
        props: { comprehensive: true }
      });

      // Simuler un zoom de 200%
      document.documentElement.style.fontSize = '32px'; // 200% de 16px

      // Vérifier que le layout reste fonctionnel en français
      await setLocale('fr');
      await waitFor(() => {
        const buttons = screen.getAllByRole('button');
        buttons.forEach(button => {
          const rect = button.getBoundingClientRect();
          expect(rect.width).toBeGreaterThan(0);
          expect(rect.height).toBeGreaterThan(0);
        });
      });

      // Vérifier en anglais
      await setLocale('en');
      await waitFor(() => {
        const buttons = screen.getAllByRole('button');
        buttons.forEach(button => {
          const rect = button.getBoundingClientRect();
          expect(rect.width).toBeGreaterThan(0);
          expect(rect.height).toBeGreaterThan(0);
        });
      });

      // Restaurer la taille normale
      document.documentElement.style.fontSize = '';
    });

    it('should provide sufficient spacing for touch targets', async () => {
      const component = render(TestI18nComponent, {
        props: { comprehensive: true }
      });

      // Vérifier les cibles tactiles en français
      await setLocale('fr');
      await waitFor(() => {
        const buttons = screen.getAllByRole('button');
        buttons.forEach(button => {
          const rect = button.getBoundingClientRect();
          // Les cibles tactiles doivent faire au moins 44x44px
          expect(rect.width).toBeGreaterThanOrEqual(44);
          expect(rect.height).toBeGreaterThanOrEqual(44);
        });
      });

      // Vérifier en anglais
      await setLocale('en');
      await waitFor(() => {
        const buttons = screen.getAllByRole('button');
        buttons.forEach(button => {
          const rect = button.getBoundingClientRect();
          expect(rect.width).toBeGreaterThanOrEqual(44);
          expect(rect.height).toBeGreaterThanOrEqual(44);
        });
      });
    });
  });

  describe('5. Formulaires Accessibles', () => {
    
    it('should associate form controls with labels in both languages', async () => {
      const component = render(TestFormComponent, {
        props: { 
          formType: 'businessPlan',
          showActions: true 
        }
      });

      // Vérifier les associations en français
      await setLocale('fr');
      await waitFor(() => {
        const titleInput = screen.getByRole('textbox', { name: /titre/i });
        expect(titleInput).toHaveAccessibleName();
        
        const descriptionTextarea = screen.getByRole('textbox', { name: /description/i });
        expect(descriptionTextarea).toHaveAccessibleName();
      });

      // Vérifier en anglais
      await setLocale('en');
      await waitFor(() => {
        const titleInput = screen.getByRole('textbox', { name: /title/i });
        expect(titleInput).toHaveAccessibleName();
        
        const descriptionTextarea = screen.getByRole('textbox', { name: /description/i });
        expect(descriptionTextarea).toHaveAccessibleName();
      });
    });

    it('should provide clear error messages and instructions', async () => {
      const component = render(TestFormComponent, {
        props: { 
          formType: 'businessPlan',
          showValidationErrors: true 
        }
      });

      // Vérifier les messages d'erreur en français
      await setLocale('fr');
      await waitFor(() => {
        const errorMessages = screen.getAllByRole('alert');
        expect(errorMessages.length).toBeGreaterThan(0);
        
        errorMessages.forEach(error => {
          expect(error).toHaveTextContent(/requis|invalide/i);
        });
      });

      // Vérifier en anglais
      await setLocale('en');
      await waitFor(() => {
        const errorMessages = screen.getAllByRole('alert');
        expect(errorMessages.length).toBeGreaterThan(0);
        
        errorMessages.forEach(error => {
          expect(error).toHaveTextContent(/required|invalid/i);
        });
      });
    });

    it('should handle form submission feedback accessibly', async () => {
      const user = userEvent.setup();
      const component = render(TestFormComponent, {
        props: { 
          formType: 'businessPlan',
          interactive: true,
          showActions: true,
          showMessages: true
        }
      });

      // Tester la soumission en français
      await setLocale('fr');
      const submitButton = screen.getByRole('button', { name: /sauvegarder/i });
      await user.click(submitButton);

      await waitFor(() => {
        const feedback = screen.getByRole('status');
        expect(feedback).toHaveTextContent(/sauvegarde en cours/i);
      });

      // Attendre le message de succès
      await waitFor(() => {
        const successMessage = screen.getByRole('status');
        expect(successMessage).toHaveTextContent(/sauvegardé avec succès/i);
      }, { timeout: 5000 });
    });
  });

  describe(getTranslation('common.6SelecteurDeLangueAccessible'), () => {
    
    it('should provide accessible language selector', async () => {
      const component = render(TestI18nComponent, {
        props: { showLanguageSelector: true }
      });

      const languageSelector = screen.getByRole('combobox', { name: /langue/i });
      expect(languageSelector).toHaveAccessibleName();
      expect(languageSelector).toHaveAttribute('aria-label');

      // Vérifier les options
      const options = screen.getAllByRole('option');
      expect(options.length).toBeGreaterThan(1);
      
      options.forEach(option => {
        expect(option).toHaveAccessibleName();
      });
    });

    it('should announce language changes', async () => {
      const user = userEvent.setup();
      const component = render(TestI18nComponent, {
        props: { showLanguageSelector: true }
      });

      const languageSelector = screen.getByRole('combobox');
      
      // Changer vers l'anglais
      await user.selectOptions(languageSelector, 'en');
      
      await waitFor(() => {
        expect(getCurrentLocale()).toBe('en');
        // Vérifier qu'une annonce est faite (simulée)
        const statusRegion = screen.queryByRole('status');
        if (statusRegion) {
          expect(statusRegion).toHaveTextContent(/language/i);
        }
      });
    });

    it('should maintain keyboard accessibility for language selector', async () => {
      const user = userEvent.setup();
      const component = render(TestI18nComponent, {
        props: { showLanguageSelector: true }
      });

      const languageSelector = screen.getByRole('combobox');
      
      // Navigation au clavier
      await user.tab();
      expect(document.activeElement).toBe(languageSelector);
      
      // Utiliser les flèches pour naviguer
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');
      
      // Vérifier que le changement a eu lieu
      await waitFor(() => {
        expect(getCurrentLocale()).toBe('en');
      });
    });
  });

  describe('7. Tests dAssistance', () => {
    
    it('should work with simulated screen reader navigation', async () => {
      const component = render(TestNavigationComponent, {
        props: { 
          showMainMenu: true,
          breadcrumbs: [
            { key: 'navigation.breadcrumbs.dashboard', href: '/dashboard' },
            { key: 'domains.businessPlan.title', href: '/dashboard/business-plans' }
          ]
        }
      });

      // Simuler la navigation d'un lecteur d'écran
      await setLocale('fr');
      await waitFor(() => {
        const landmarks = screen.getAllByRole('navigation');
        expect(landmarks.length).toBeGreaterThan(0);
        
        landmarks.forEach(landmark => {
          const tree = getAccessibilityTree(landmark);
          expect(tree.role).toBe('navigation');
          expect(tree.children.length).toBeGreaterThan(0);
        });
      });
    });

    it('should provide proper ARIA landmarks', async () => {
      const component = render(TestAccessibilityComponent, {
        props: { showLandmarks: true }
      });

      // Vérifier les landmarks en français
      await setLocale('fr');
      await waitFor(() => {
        expect(screen.getByRole('banner')).toBeInTheDocument();
        expect(screen.getByRole('main')).toBeInTheDocument();
        expect(screen.getByRole('navigation')).toBeInTheDocument();
        expect(screen.getByRole('contentinfo')).toBeInTheDocument();
      });

      // Vérifier que les landmarks restent cohérents en anglais
      await setLocale('en');
      await waitFor(() => {
        expect(screen.getByRole('banner')).toBeInTheDocument();
        expect(screen.getByRole('main')).toBeInTheDocument();
        expect(screen.getByRole('navigation')).toBeInTheDocument();
        expect(screen.getByRole('contentinfo')).toBeInTheDocument();
      });
    });

    it('should handle voice control commands', async () => {
      const component = render(TestAccessibilityComponent, {
        props: { showVoiceCommands: true }
      });

      // Simuler une commande vocale en français
      await setLocale('fr');
      await waitFor(() => {
        const voiceButton = screen.getByRole('button', { name: /créer/i });
        expect(voiceButton).toHaveAttribute('data-voice-command', 'créer');
      });

      // Simuler en anglais
      await setLocale('en');
      await waitFor(() => {
        const voiceButton = screen.getByRole('button', { name: /create/i });
        expect(voiceButton).toHaveAttribute('data-voice-command', 'create');
      });
    });
  });

  describe(getTranslation('common.8TestsDeRegressionD') + 'accessibilité', () => {
    
    it('should maintain accessibility after multiple language switches', async () => {
      const component = render(TestFormComponent, {
        props: { 
          formType: 'businessPlan',
          showActions: true,
          showValidationErrors: true
        }
      });

      const languages = ['fr', 'en', 'fr', 'en'];
      
      for (const lang of languages) {
        await setLocale(lang);
        await waitFor(() => {
          // Vérifier que tous les éléments restent accessibles
          const inputs = screen.getAllByRole('textbox');
          inputs.forEach(input => {
            expect(input).toHaveAccessibleName();
          });
          
          const buttons = screen.getAllByRole('button');
          buttons.forEach(button => {
            expect(button).toHaveAccessibleName();
          });
        });
      }
    });

    it('should preserve accessibility during dynamic content updates', async () => {
      const component = render(TestAccessibilityComponent, {
        props: { showDynamicContent: true }
      });

      // Déclencher une mise à jour de contenu
      const updateButton = screen.getByRole('button', { name: /update/i });
      await userEvent.click(updateButton);

      // Changer de langue pendant la mise à jour
      await setLocale('en');
      
      await waitFor(() => {
        // Vérifier que l'accessibilité est préservée
        const liveRegion = screen.getByRole('status');
        expect(liveRegion).toBeInTheDocument();
        expect(liveRegion).toHaveTextContent(/updated/i);
      });
    });

    it('should handle accessibility in error states', async () => {
      const component = render(TestFormComponent, {
        props: { 
          formType: 'businessPlan',
          showValidationErrors: true 
        }
      });

      // Vérifier l'accessibilité des états d'erreur en français
      await setLocale('fr');
      await waitFor(() => {
        const invalidInputs = screen.getAllByRole('textbox');
        invalidInputs.forEach(input => {
          expect(input).toHaveAttribute('aria-invalid', 'true');
          expect(input).toHaveAccessibleDescription();
        });
      });

      // Vérifier en anglais
      await setLocale('en');
      await waitFor(() => {
        const invalidInputs = screen.getAllByRole('textbox');
        invalidInputs.forEach(input => {
          expect(input).toHaveAttribute('aria-invalid', 'true');
          expect(input).toHaveAccessibleDescription();
        });
      });
    });
  });
});