/**
 * Setup i18n pour les tests
 * Initialise le système i18n avant l'exécution des tests
 */

import { init, register, addMessages } from 'svelte-i18n';
import { frTranslations } from '$lib/i18n/fr';
import { enTranslations } from '$lib/i18n/en';

// Mock localStorage pour les tests si pas déjà défini
if (typeof global.localStorage === 'undefined') {
  const localStorageMock = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
    clear: () => {}
  };

  Object.defineProperty(global, 'localStorage', {
    value: localStorageMock,
    writable: true
  });
}

// Mock navigator.language si pas déjà défini
if (typeof global.navigator === 'undefined') {
  Object.defineProperty(global, 'navigator', {
    value: { language: 'fr-FR' },
    writable: true,
    configurable: true
  });
} else if (!global.navigator.language) {
  Object.defineProperty(global.navigator, 'language', {
    value: 'fr-FR',
    writable: true,
    configurable: true
  });
}

// Initialiser i18n pour les tests de manière synchrone
function setupI18nForTestsSync() {
  // Ajouter les messages directement (méthode synchrone)
  addMessages('fr', frTranslations);
  addMessages('en', enTranslations);

  // Initialiser avec la langue française par défaut
  init({
    fallbackLocale: 'fr',
    initialLocale: 'fr',
  });
}

// Initialiser immédiatement au chargement du module
setupI18nForTestsSync();
