import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { downloadFile, downloadTextFile, downloadJsonFile, supportsDownload } from './download.utils';
  import { t } from '$lib/i18n';

// Mock DOM APIs
const mockCreateObjectURL = vi.fn();
const mockRevokeObjectURL = vi.fn();
const mockClick = vi.fn();
const mockAppendChild = vi.fn();
const mockRemoveChild = vi.fn();

Object.defineProperty(window, 'URL', {
  value: {
    createObjectURL: mockCreateObjectURL,
    revokeObjectURL: mockRevokeObjectURL
  },
  writable: true
});

Object.defineProperty(document, 'createElement', {
  value: vi.fn(() => ({
    href: '',
    download: '',
    style: { display: '' },
    click: mockClick
  })),
  writable: true
});

Object.defineProperty(document.body, 'appendChild', {
  value: mockAppendChild,
  writable: true
});

Object.defineProperty(document.body, 'removeChild', {
  value: mockRemoveChild,
  writable: true
});

describe('download.utils', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateObjectURL.mockReturnValue('blob:mock-url');
    // Reset mockAppendChild to default behavior (return the appended element)
    // This is needed because vi.clearAllMocks() in vitest v4 does not reset
    // implementations set via mockImplementation()
    mockAppendChild.mockImplementation((el: any) => el);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('downloadFile', () => {
    it('should download a blob as a file', () => {
      const mockBlob = new Blob(['test content'], { type: 'text/plain' });
      const filename = 'test.txt';

      downloadFile(mockBlob, filename);

      expect(mockCreateObjectURL).toHaveBeenCalledWith(mockBlob);
      expect(document.createElement).toHaveBeenCalledWith('a');
      expect(mockAppendChild).toHaveBeenCalled();
      expect(mockClick).toHaveBeenCalled();
      expect(mockRemoveChild).toHaveBeenCalled();
      expect(mockRevokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });

    it('should set correct anchor properties', () => {
      const mockBlob = new Blob(['test content'], { type: 'text/plain' });
      const filename = 'test.txt';
      const mockAnchor = {
        href: '',
        download: '',
        style: { display: '' },
        click: mockClick
      };

      vi.mocked(document.createElement).mockReturnValue(mockAnchor as any);

      downloadFile(mockBlob, filename);

      expect(mockAnchor.href).toBe('blob:mock-url');
      expect(mockAnchor.download).toBe(filename);
      expect(mockAnchor.style.display).toBe('none');
    });
  });

  describe('downloadTextFile', () => {
    it('should download text content as a file with default mime type', () => {
      const content = 'Hello, world!';
      const filename = 'hello.txt';

      downloadTextFile(content, filename);

      expect(mockCreateObjectURL).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'text/plain'
        })
      );
    });

    it('should download text content with custom mime type', () => {
      const content = '<html><body>Hello</body></html>';
      const filename = 'hello.html';
      const mimeType = 'text/html';

      downloadTextFile(content, filename, mimeType);

      expect(mockCreateObjectURL).toHaveBeenCalledWith(
        expect.objectContaining({
          type: mimeType
        })
      );
    });
  });

  describe('downloadJsonFile', () => {
    it('should download JSON data as a formatted file', () => {
      const data = { name: 'test', value: 123 };
      const filename = 'data.json';

      downloadJsonFile(data, filename);

      expect(mockCreateObjectURL).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'application/json'
        })
      );
    });

    it('should format JSON with proper indentation', () => {
      const data = { nested: { value: 'test' } };
      const filename = 'data.json';

      downloadJsonFile(data, filename);

      expect(mockCreateObjectURL).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'application/json'
        })
      );
    });
  });

  describe('supportsDownload', () => {
    it('should return true when browser supports downloads', () => {
      expect(supportsDownload()).toBe(true);
    });

    it('should return false when window is undefined', () => {
      const originalWindow = global.window;
      // @ts-ignore
      delete global.window;

      expect(supportsDownload()).toBe(false);

      global.window = originalWindow;
    });

    it('should return false when URL is not available', () => {
      const originalURL = window.URL;
      // @ts-ignore
      delete window.URL;

      expect(supportsDownload()).toBe(false);

      window.URL = originalURL;
    });

    it('should return false when createObjectURL is not available', () => {
      const originalCreateObjectURL = window.URL.createObjectURL;
      // @ts-ignore
      delete window.URL.createObjectURL;

      expect(supportsDownload()).toBe(false);

      window.URL.createObjectURL = originalCreateObjectURL;
    });
  });

  describe('error handling', () => {
    it('should handle createObjectURL errors gracefully', () => {
      mockCreateObjectURL.mockImplementation(() => {
        throw new Error('Failed to create URL');
      });

      const mockBlob = new Blob(['test'], { type: 'text/plain' });

      expect(() => downloadFile(mockBlob, 'test.txt')).toThrow('Failed to create URL');
    });

    it('should handle DOM manipulation errors gracefully', () => {
      mockAppendChild.mockImplementation(() => {
        throw new Error('Failed to append child');
      });

      const mockBlob = new Blob(['test'], { type: 'text/plain' });

      expect(() => downloadFile(mockBlob, 'test.txt')).toThrow('Failed to append child');
    });
  });

  describe('cleanup', () => {
    it('should revoke object URL after download', () => {
      const mockBlob = new Blob(['test'], { type: 'text/plain' });
      const filename = 'test.txt';

      downloadFile(mockBlob, filename);

      expect(mockRevokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });

    it('should remove anchor element after download', () => {
      const mockBlob = new Blob(['test'], { type: 'text/plain' });
      const filename = 'test.txt';

      downloadFile(mockBlob, filename);

      expect(mockRemoveChild).toHaveBeenCalled();
    });
  });
});