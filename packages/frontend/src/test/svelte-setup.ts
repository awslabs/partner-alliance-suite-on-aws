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

// Mock du composant Icon qui cause des problèmes de préprocessing CSS
vi.mock('$lib/components/ui/Icon.svelte', () => {
  return {
    default: {
      render: (props: any) => ({
        html: `<span class="icon-mock ${props.className || ''}" data-icon="${props.name}" data-size="${props.size || 'md'}">${props.name}</span>`,
        css: { code: '', map: null },
        head: ''
      })
    }
  };
});

// Mock des composants enterprise qui utilisent Icon
vi.mock('$lib/components/domains/enterprise/AIPopulateButton.svelte', () => {
  return {
    default: {
      render: (props: any) => ({
        html: `<button class="ai-populate-mock" data-company="${props.companyName || ''}" ${props?.loading ? 'data-loading="true"' : ''} aria-label="Action">AI Populate</button>`,
        css: { code: '', map: null },
        head: ''
      })
    }
  };
});

// Mock des autres composants problématiques
vi.mock('$lib/components/dashboard/MetricCard.svelte', () => {
  return {
    default: {
      render: (props: any) => ({
        html: `<div class="metric-card-mock" data-title="${props.title || ''}" data-value="${props.value || ''}">MetricCard</div>`,
        css: { code: '', map: null },
        head: ''
      })
    }
  };
});

vi.mock('$lib/components/domains/enterprise/EnterpriseDetails.svelte', () => {
  return {
    default: {
      render: (props: any) => ({
        html: `<div class="enterprise-details-mock">EnterpriseDetails</div>`,
        css: { code: '', map: null },
        head: ''
      })
    }
  };
});

vi.mock('$lib/components/domains/enterprise/EnterpriseForm.svelte', () => {
  return {
    default: {
      render: (props: any) => ({
        html: `<form class="enterprise-form-mock">EnterpriseForm</form>`,
        css: { code: '', map: null },
        head: ''
      })
    }
  };
});

vi.mock('$lib/components/working-backwards-export.svelte', () => {
  return {
    default: {
      render: (props: any) => ({
        html: `<div class="working-backwards-export-mock">WorkingBackwardsExport</div>`,
        css: { code: '', map: null },
        head: ''
      })
    }
  };
});