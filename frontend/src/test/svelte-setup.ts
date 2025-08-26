// Configuration spécifique pour les tests Svelte
import { vi } from 'vitest';

// Force browser environment
Object.defineProperty(globalThis, 'window', {
  value: globalThis,
  writable: true
});

Object.defineProperty(globalThis, 'document', {
  value: globalThis.document || {},
  writable: true
});

// Mock du module $app/environment pour forcer browser = true
vi.mock('$app/environment', () => ({
  browser: true,
  dev: false,
  building: false,
  version: '1.0.0'
}));

// Mock du module $app/navigation
vi.mock('$app/navigation', () => ({
  goto: vi.fn(),
  invalidate: vi.fn(),
  invalidateAll: vi.fn(),
  preloadData: vi.fn(),
  preloadCode: vi.fn(),
  beforeNavigate: vi.fn(),
  afterNavigate: vi.fn(),
  pushState: vi.fn(),
  replaceState: vi.fn()
}));

// Mock du module $app/stores
vi.mock('$app/stores', () => ({
  page: {
    subscribe: vi.fn(() => vi.fn())
  },
  navigating: {
    subscribe: vi.fn(() => vi.fn())
  },
  updated: {
    subscribe: vi.fn(() => vi.fn())
  }
}));

// Mock pour éviter les erreurs SSR
vi.mock('svelte', async () => {
  const actual = await vi.importActual('svelte');
  return {
    ...actual,
    onMount: vi.fn(),
    onDestroy: vi.fn(),
    beforeUpdate: vi.fn(),
    afterUpdate: vi.fn(),
    tick: vi.fn(() => Promise.resolve())
  };
});