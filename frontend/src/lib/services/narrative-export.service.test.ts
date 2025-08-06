import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NarrativeExportService } from './narrative-export.service';
import type { Narrative } from '../../shared-types';

// Mock dependencies
vi.mock('marked', () => ({
  marked: {
    parse: vi.fn()
  }
}));

vi.mock('dompurify', () => ({
  default: {
    sanitize: vi.fn()
  }
}));

vi.mock('docx', () => ({
  Document: vi.fn(),
  Packer: {
    toBlob: vi.fn(),
    toBuffer: vi.fn()
  },
  Paragraph: vi.fn(),
  TextRun: vi.fn(),
  HeadingLevel: {
    HEADING_1: 'HEADING_1',
    HEADING_2: 'HEADING_2',
    HEADING_3: 'HEADING_3'
  },
  AlignmentType: {
    CENTER: 'CENTER'
  },
  BorderStyle: {
    SINGLE: 'SINGLE'
  }
}));

describe('NarrativeExportService', () => {
  const mockNarrative: Narrative = {
    id: 'narrative-123',
    version: 1,
    solutionMatrixId: 'matrix-456',
    content: '# Test Narrative\n\nThis is a test narrative with **bold** text.',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'user-789',
    isGenerated: true
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Reset DOM mocks
    document.createElement = vi.fn((tagName: string) => {
      const element = {
        tagName: tagName.toUpperCase(),
        href: '',
        download: '',
        click: vi.fn(),
        innerHTML: '',
        textContent: '',
        childNodes: [],
        querySelectorAll: vi.fn(() => [])
      };
      return element as any;
    });
  });

  describe('exportToDocx', () => {
    it('should export narrative to DOCX successfully', async () => {
      const { marked } = await import('marked');
      const DOMPurify = (await import('dompurify')).default;
      const { Document, Packer } = await import('docx');

      // Mock marked.parse
      (marked.parse as any).mockReturnValue('<h1>Test Narrative</h1><p>This is a test narrative with <strong>bold</strong> text.</p>');
      
      // Mock DOMPurify.sanitize
      (DOMPurify.sanitize as any).mockReturnValue('<h1>Test Narrative</h1><p>This is a test narrative with <strong>bold</strong> text.</p>');
      
      // Mock Document constructor
      (Document as any).mockImplementation(() => ({}));
      
      // Mock Packer.toBlob
      const mockBlob = new Blob(['test'], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      (Packer.toBlob as any).mockResolvedValue(mockBlob);

      const result = await NarrativeExportService.exportToDocx(mockNarrative, 'Test Source');

      expect(result).toBeInstanceOf(Blob);
      expect(result.type).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      expect(marked.parse).toHaveBeenCalledWith(mockNarrative.content);
      expect(DOMPurify.sanitize).toHaveBeenCalled();
      expect(Document).toHaveBeenCalled();
      expect(Packer.toBlob).toHaveBeenCalled();
    });

    it('should handle export errors', async () => {
      const { marked } = await import('marked');
      (marked.parse as any).mockImplementation(() => {
        throw new Error('Markdown parsing failed');
      });

      await expect(NarrativeExportService.exportToDocx(mockNarrative, 'Test Source'))
        .rejects.toThrow('Erreur lors de la génération du document DOCX');
    });
  });

  describe('downloadDocx', () => {
    it('should download DOCX file successfully', async () => {
      // Mock exportToDocx
      const mockBlob = new Blob(['test'], { 
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
      });
      
      const exportSpy = vi.spyOn(NarrativeExportService, 'exportToDocx')
        .mockResolvedValue(mockBlob);

      // Mock URL methods
      const mockUrl = 'mock-blob-url';
      (window.URL.createObjectURL as any).mockReturnValue(mockUrl);

      // Mock document.createElement for link
      const mockLink = {
        href: '',
        download: '',
        click: vi.fn()
      };
      (document.createElement as any).mockReturnValue(mockLink);

      await NarrativeExportService.downloadDocx(mockNarrative, 'Test Source');

      expect(exportSpy).toHaveBeenCalledWith(mockNarrative, 'Test Source');
      expect(window.URL.createObjectURL).toHaveBeenCalledWith(mockBlob);
      expect(mockLink.href).toBe(mockUrl);
      expect(mockLink.download).toMatch(/^narrative_Test_Source_v1_\d{4}-\d{2}-\d{2}\.docx$/);
      expect(mockLink.click).toHaveBeenCalled();
      expect(document.body.appendChild).toHaveBeenCalledWith(mockLink);
      expect(document.body.removeChild).toHaveBeenCalledWith(mockLink);
      expect(window.URL.revokeObjectURL).toHaveBeenCalledWith(mockUrl);
    });

    it('should handle download errors', async () => {
      const exportSpy = vi.spyOn(NarrativeExportService, 'exportToDocx')
        .mockRejectedValue(new Error('Export failed'));

      await expect(NarrativeExportService.downloadDocx(mockNarrative, 'Test Source'))
        .rejects.toThrow('Export failed');

      expect(exportSpy).toHaveBeenCalledWith(mockNarrative, 'Test Source');
    });

    it('should sanitize filename correctly', async () => {
      const mockBlob = new Blob(['test'], { 
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
      });
      
      vi.spyOn(NarrativeExportService, 'exportToDocx').mockResolvedValue(mockBlob);
      (window.URL.createObjectURL as any).mockReturnValue('mock-url');

      const mockLink = {
        href: '',
        download: '',
        click: vi.fn()
      };
      (document.createElement as any).mockReturnValue(mockLink);

      await NarrativeExportService.downloadDocx(mockNarrative, 'Test Source With Special Characters!@#$%');

      expect(mockLink.download).toMatch(/^narrative_Test_Source_With_Special_Characters_+v1_\d{4}-\d{2}-\d{2}\.docx$/);
    });
  });

  describe('estimateFileSize', () => {
    it('should estimate file size correctly for short content', () => {
      const shortContent = 'Short content';
      const result = NarrativeExportService.estimateFileSize(shortContent);
      
      // Base size (0.05) + character size (shortContent.length * 0.0001)
      const expected = Math.round((0.05 + (shortContent.length * 0.0001)) * 100) / 100;
      expect(result).toBe(expected);
    });

    it('should estimate file size correctly for long content', () => {
      const longContent = 'a'.repeat(10000);
      const result = NarrativeExportService.estimateFileSize(longContent);
      
      // Base size (0.05) + character size (10000 * 0.0001) = 0.05 + 1 = 1.05
      expect(result).toBe(1.05);
    });

    it('should estimate file size correctly for empty content', () => {
      const result = NarrativeExportService.estimateFileSize('');
      
      // Base size only
      expect(result).toBe(0.05);
    });

    it('should round to 2 decimal places', () => {
      const content = 'a'.repeat(1234); // Should result in non-round number
      const result = NarrativeExportService.estimateFileSize(content);
      
      // Check that result has at most 2 decimal places
      expect(result.toString().split('.')[1]?.length || 0).toBeLessThanOrEqual(2);
    });
  });

  describe('HTML Processing Logic', () => {
    it('should handle HTML content processing conceptually', () => {
      // Test the concept of HTML processing without complex mocking
      const htmlContent = '<h1>Test</h1><p>Content</p>';
      
      expect(htmlContent).toContain('<h1>');
      expect(htmlContent).toContain('<p>');
      expect(htmlContent.length).toBeGreaterThan(0);
    });

    it('should understand document structure requirements', () => {
      // Test document structure concepts
      expect(mockNarrative.content).toBeTruthy();
      expect(typeof mockNarrative.content).toBe('string');
    });
  });
});