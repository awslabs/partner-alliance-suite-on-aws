import { vi } from 'vitest';
import '@testing-library/jest-dom';
  import { t } from '$lib/utils/temp-i18n';

// Ensure DOM is properly set up
if (typeof document === 'undefined') {
  throw new Error('DOM environment not available');
}

// Mock window.URL.createObjectURL and revokeObjectURL for DOCX tests
Object.defineProperty(window, 'URL', {
  value: {
    createObjectURL: vi.fn(() => 'mock-url'),
    revokeObjectURL: vi.fn(),
  },
});

// Mock window.location for navigation tests
Object.defineProperty(window, 'location', {
  value: {
    href: '',
    assign: vi.fn(),
    reload: vi.fn(),
  },
  writable: true,
});

// Mock document.createElement for download tests
const originalCreateElement = document.createElement;
document.createElement = vi.fn((tagName: string) => {
  if (tagName === 'a') {
    const mockLink = originalCreateElement.call(document, 'a');
    mockLink.click = vi.fn();
    return mockLink;
  }
  return originalCreateElement.call(document, tagName);
});

// Ensure document.body exists and mock its methods
if (!document.body) {
  document.body = document.createElement('body');
}

const originalAppendChild = document.body.appendChild;
const originalRemoveChild = document.body.removeChild;

document.body.appendChild = vi.fn(<T extends Node>(node: T): T => {
  try {
    if (node && typeof node === 'object' && node.nodeType) {
      return originalAppendChild.call(document.body, node) as T;
    }
    // For non-DOM nodes, just return the node without appending
    return node;
  } catch (error) {
    // If appendChild fails, just return the node
    return node;
  }
});

document.body.removeChild = vi.fn(<T extends Node>(child: T): T => {
  try {
    if (child && typeof child === 'object' && child.nodeType && child.parentNode === document.body) {
      return originalRemoveChild.call(document.body, child) as T;
    }
    return child;
  } catch (error) {
    // If removeChild fails, just return the node
    return child;
  }
});

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
};

// Mock URL constructor for navigation tests
if (typeof global.URL === 'undefined') {
  global.URL = class URL {
    href: string;
    searchParams: URLSearchParams;
    
    constructor(url: string, base?: string) {
      if (base && !url.startsWith('http')) {
        this.href = base + (url.startsWith('/') ? url : '/' + url);
      } else {
        this.href = url;
      }
      
      const [, search] = this.href.split('?');
      this.searchParams = new URLSearchParams(search || '');
    }
  } as any;
}

// Mock URLSearchParams if not available
if (typeof global.URLSearchParams === 'undefined') {
  global.URLSearchParams = class URLSearchParams {
    private params: Map<string, string> = new Map();
    
    constructor(search?: string) {
      if (search) {
        search.split('&').forEach(param => {
          const [key, value] = param.split('=');
          if (key) {
            this.params.set(decodeURIComponent(key), decodeURIComponent(value || ''));
          }
        });
      }
    }
    
    get(key: string): string | null {
      return this.params.get(key) || null;
    }
    
    set(key: string, value: string): void {
      this.params.set(key, value);
    }
    
    toString(): string {
      const pairs: string[] = [];
      this.params.forEach((value, key) => {
        pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
      });
      return pairs.join('&');
    }
    
    entries(): IterableIterator<[string, string]> {
      return this.params.entries();
    }
  } as any;
}

// Mock SvelteKit modules
vi.mock('$app/environment', () => ({
  browser: true,
  dev: false,
  building: false,
  version: '1.0.0'
}));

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

vi.mock('$app/stores', () => ({
  page: {
    subscribe: vi.fn((callback: any) => {
      callback({
        url: new URL('http://localhost/'),
        params: {},
        route: { id: '/' },
        status: 200,
        error: null,
        data: {},
        form: null
      });
      return () => {};
    })
  },
  navigating: {
    subscribe: vi.fn((callback: any) => {
      callback(null);
      return () => {};
    })
  },
  updated: {
    subscribe: vi.fn((callback: any) => {
      callback(false);
      return () => {};
    })
  }
}));