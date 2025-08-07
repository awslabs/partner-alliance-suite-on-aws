import { vi } from 'vitest';
import '@testing-library/jest-dom';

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