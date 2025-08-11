import { vi } from 'vitest';

// Mock URL constructor for tests
const MockURL = class {
  href: string;
  searchParams: URLSearchParams;
  
  constructor(url: string, base?: string) {
    if (base && !url.startsWith('http')) {
      this.href = base + (url.startsWith('/') ? url : '/' + url);
    } else {
      this.href = url;
    }
    
    const [, searchWithFragment] = this.href.split('?');
    const search = searchWithFragment ? searchWithFragment.split('#')[0] : '';
    this.searchParams = new MockURLSearchParams(search) as any;
  }
};

// Mock URLSearchParams for tests
const MockURLSearchParams = class {
  private params: Map<string, string> = new Map();
  
  get size(): number {
    return this.params.size;
  }
  
  constructor(search?: string | Record<string, string>) {
    if (typeof search === 'string' && search) {
      search.split('&').forEach(param => {
        const [key, value] = param.split('=');
        if (key) {
          this.params.set(decodeURIComponent(key), decodeURIComponent(value || ''));
        }
      });
    } else if (typeof search === 'object' && search) {
      Object.entries(search).forEach(([key, value]) => {
        this.params.set(key, value);
      });
    }
  }
  
  get(key: string): string | null {
    return this.params.get(key) || null;
  }
  
  set(key: string, value: string): void {
    this.params.set(key, value);
  }
  
  append(key: string, value: string): void {
    const existing = this.params.get(key);
    if (existing) {
      this.params.set(key, existing + ',' + value);
    } else {
      this.params.set(key, value);
    }
  }
  
  delete(key: string): void {
    this.params.delete(key);
  }
  
  getAll(key: string): string[] {
    const value = this.params.get(key);
    return value ? value.split(',') : [];
  }
  
  has(key: string): boolean {
    return this.params.has(key);
  }
  
  keys(): IterableIterator<string> {
    return this.params.keys();
  }
  
  values(): IterableIterator<string> {
    return this.params.values();
  }
  
  entries(): IterableIterator<[string, string]> {
    return this.params.entries();
  }
  
  forEach(callback: (value: string, key: string, parent: URLSearchParams) => void): void {
    this.params.forEach((value, key) => callback(value, key, this as any));
  }
  
  toString(): string {
    const pairs: string[] = [];
    this.params.forEach((value, key) => {
      pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    });
    return pairs.join('&');
  }
  
  sort(): void {
    const sorted = new Map([...this.params.entries()].sort());
    this.params.clear();
    sorted.forEach((value, key) => this.params.set(key, value));
  }
  
  [Symbol.iterator](): IterableIterator<[string, string]> {
    return this.params.entries();
  }
} as any;

// Setup global mocks
global.URL = MockURL as any;
global.URLSearchParams = MockURLSearchParams as any;

// Mock fetch for tests
global.fetch = vi.fn();

// Mock localStorage for tests
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
  length: 0,
  key: vi.fn()
};
global.localStorage = localStorageMock as any;

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
};

// Mock browser environment for Svelte
Object.defineProperty(global, 'window', {
  value: global,
  writable: true
});

// Mock browser environment for Svelte
Object.defineProperty(global, 'window', {
  value: global,
  writable: true
});