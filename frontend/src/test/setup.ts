import { vi } from 'vitest';
import '@testing-library/jest-dom';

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

// Mock document.body.appendChild and removeChild
document.body.appendChild = vi.fn();
document.body.removeChild = vi.fn();

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
};