import { vi } from 'vitest';
import { addMessages, init } from 'svelte-i18n';
import { frTranslations } from '$lib/i18n/fr';
import { enTranslations } from '$lib/i18n/en';

// Initialiser i18n de manière synchrone pour les tests
addMessages('fr', frTranslations);
addMessages('en', enTranslations);

init({
  fallbackLocale: 'fr',
  initialLocale: 'fr',
});

// Mock des modules SvelteKit
vi.mock('$app/environment', () => ({
  browser: false,
  dev: true,
  building: false,
  version: 'test'
}));

vi.mock('$app/navigation', () => ({
  goto: vi.fn(),
  replaceState: vi.fn(),
  pushState: vi.fn(),
  invalidate: vi.fn(),
  invalidateAll: vi.fn(),
  preloadData: vi.fn(),
  preloadCode: vi.fn(),
  beforeNavigate: vi.fn(),
  afterNavigate: vi.fn()
}));

vi.mock('$app/stores', () => ({
  page: {
    subscribe: vi.fn()
  },
  navigating: {
    subscribe: vi.fn()
  },
  updated: {
    subscribe: vi.fn()
  }
}));

// Mock localStorage
Object.defineProperty(window, 'localStorage', {
  value: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn()
  },
  writable: true
});