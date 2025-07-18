import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import NarrativeBlock from './NarrativeBlock.svelte';
import { narrativeService } from '../../services/narrative.service';
import { 
  mockNarrative, 
  mockNarrativeListResponse, 
  mockNarrativeResponse,
  mockNarrativeWithMultipleVersions 
} from '../../../test/mocks/shared-types';

// Mock the narrative service
vi.mock('../../services/narrative.service', () => ({
  narrativeService: {
    getNarrativesBySourceType: vi.fn(),
    getNarrativeVersion: vi.fn(),
    generateNarrative: vi.fn(),
    deleteNarrative: vi.fn(),
    downloadDocx: vi.fn(),
  }
}));

// Mock marked and DOMPurify
vi.mock('marked', () => ({
  marked: {
    parse: vi.fn((content: string) => `<p>${content}</p>`)
  }
}));

vi.mock('dompurify', () => ({
  default: {
    sanitize: vi.fn((html: string) => html)
  }
}));

describe('NarrativeBlock', () => {
  const mockNarrativeService = narrativeService as any;
  const user = userEvent.setup();

  const defaultProps = {
    sourceType: 'solution-matrix' as const,
    sourceId: 'matrix-456',
    sourceName: 'Test Solution Matrix'
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock window.confirm
    window.confirm = vi.fn(() => true);
    
    // Mock window.location
    Object.defineProperty(window, 'location', {
      value: { href: '' },
      writable: true
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Initial Loading', () => {
    it('should render loading state initially', async () => {
      mockNarrativeService.getNarrativesBySourceType.mockImplementation(
        () => new Promise(() => {}) // Never resolves
      );

      render(NarrativeBlock, { props: defaultProps });

      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('should load narratives on mount', async () => {
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue(mockNarrativeListResponse);
      mockNarrativeService.getNarrativeVersion.mockResolvedValue(mockNarrativeResponse);

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(mockNarrativeService.getNarrativesBySourceType).toHaveBeenCalledWith(
          'solution-matrix',
          'matrix-456'
        );
      });
    });

    it('should display error message when loading fails', async () => {
      mockNarrativeService.getNarrativesBySourceType.mockRejectedValue(
        new Error('Failed to load narratives')
      );

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByText(/Impossible de charger les narratives/)).toBeInTheDocument();
      });
    });
  });

  describe('Empty State', () => {
    it('should display empty state when no narratives exist', async () => {
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue({
        success: true,
        narratives: []
      });

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByText(/Aucun narrative n'a encore été généré/)).toBeInTheDocument();
        expect(screen.getByText(/Cliquez sur "Générer"/)).toBeInTheDocument();
      });
    });

    it('should show generate button in empty state', async () => {
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue({
        success: true,
        narratives: []
      });

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Générer/ })).toBeInTheDocument();
      });
    });
  });

  describe('Narrative Display', () => {
    beforeEach(async () => {
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue(mockNarrativeListResponse);
      mockNarrativeService.getNarrativeVersion.mockResolvedValue(mockNarrativeResponse);
    });

    it('should display narrative content when loaded', async () => {
      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByText('Test Solution Matrix')).toBeInTheDocument();
        expect(screen.getByText(/Version:/)).toBeInTheDocument();
      });
    });

    it('should display version selector with correct options', async () => {
      const multiVersionResponse = {
        success: true,
        narratives: mockNarrativeWithMultipleVersions
      };
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue(multiVersionResponse);

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        const versionSelect = screen.getByLabelText(/Sélectionner une version/);
        expect(versionSelect).toBeInTheDocument();
        
        const options = screen.getAllByRole('option');
        expect(options).toHaveLength(3);
        expect(options[0]).toHaveTextContent('v3');
        expect(options[1]).toHaveTextContent('v2');
        expect(options[2]).toHaveTextContent('v1');
      });
    });

    it('should display action buttons', async () => {
      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByTestId('edit-narrative-button')).toBeInTheDocument();
        expect(screen.getByTestId('delete-narrative-button')).toBeInTheDocument();
        expect(screen.getByTestId('download-docx-button')).toBeInTheDocument();
      });
    });

    it('should render markdown content correctly', async () => {
      const { marked } = await import('marked');
      (marked.parse as any).mockReturnValue('<h1>Test Narrative</h1><p>This is a test narrative with <strong>bold</strong> text.</p>');

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(marked.parse).toHaveBeenCalledWith(mockNarrative.content);
      });
    });
  });

  describe('Generate Narrative', () => {
    it('should generate narrative successfully', async () => {
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue({
        success: true,
        narratives: []
      });
      mockNarrativeService.generateNarrative.mockResolvedValue(mockNarrativeResponse);

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Générer/ })).toBeInTheDocument();
      });

      const generateButton = screen.getByRole('button', { name: /Générer/ });
      await user.click(generateButton);

      await waitFor(() => {
        expect(mockNarrativeService.generateNarrative).toHaveBeenCalledWith({
          solutionMatrixId: 'matrix-456',
          userId: 'current-user'
        });
      });
    });

    it('should generate narrative for CVP', async () => {
      const cvpProps = {
        sourceType: 'cvp' as const,
        sourceId: 'cvp-789',
        sourceName: 'Test CVP'
      };

      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue({
        success: true,
        narratives: []
      });
      mockNarrativeService.generateNarrative.mockResolvedValue(mockNarrativeResponse);

      render(NarrativeBlock, { props: cvpProps });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Générer/ })).toBeInTheDocument();
      });

      const generateButton = screen.getByRole('button', { name: /Générer/ });
      await user.click(generateButton);

      await waitFor(() => {
        expect(mockNarrativeService.generateNarrative).toHaveBeenCalledWith({
          cvpId: 'cvp-789',
          userId: 'current-user'
        });
      });
    });

    it('should show loading state during generation', async () => {
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue({
        success: true,
        narratives: []
      });
      mockNarrativeService.generateNarrative.mockImplementation(
        () => new Promise(() => {}) // Never resolves
      );

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Générer/ })).toBeInTheDocument();
      });

      const generateButton = screen.getByRole('button', { name: /Générer/ });
      await user.click(generateButton);

      await waitFor(() => {
        expect(generateButton).toBeDisabled();
        expect(screen.getByRole('status')).toBeInTheDocument();
      });
    });

    it('should handle generation errors', async () => {
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue({
        success: true,
        narratives: []
      });
      mockNarrativeService.generateNarrative.mockRejectedValue(
        new Error('Generation failed')
      );

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Générer/ })).toBeInTheDocument();
      });

      const generateButton = screen.getByRole('button', { name: /Générer/ });
      await user.click(generateButton);

      await waitFor(() => {
        expect(screen.getByText(/Impossible de générer le narrative/)).toBeInTheDocument();
      });
    });

    it('should call onNarrativeGenerated callback when provided', async () => {
      const onNarrativeGenerated = vi.fn();
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue({
        success: true,
        narratives: []
      });
      mockNarrativeService.generateNarrative.mockResolvedValue(mockNarrativeResponse);

      render(NarrativeBlock, { 
        props: { ...defaultProps, onNarrativeGenerated }
      });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Générer/ })).toBeInTheDocument();
      });

      const generateButton = screen.getByRole('button', { name: /Générer/ });
      await user.click(generateButton);

      await waitFor(() => {
        expect(onNarrativeGenerated).toHaveBeenCalledWith(mockNarrative);
      });
    });
  });

  describe('Version Navigation', () => {
    beforeEach(() => {
      const multiVersionResponse = {
        success: true,
        narratives: mockNarrativeWithMultipleVersions
      };
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue(multiVersionResponse);
      mockNarrativeService.getNarrativeVersion.mockResolvedValue(mockNarrativeResponse);
    });

    it('should change version when selecting from dropdown', async () => {
      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByLabelText(/Sélectionner une version/)).toBeInTheDocument();
      });

      const versionSelect = screen.getByLabelText(/Sélectionner une version/);
      await user.selectOptions(versionSelect, '1'); // Select version 2 (index 1)

      await waitFor(() => {
        expect(mockNarrativeService.getNarrativeVersion).toHaveBeenCalledWith(
          'narrative-123',
          2
        );
      });
    });

    it('should navigate to previous version', async () => {
      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByLabelText(/Version précédente/)).toBeInTheDocument();
      });

      const prevButton = screen.getByLabelText(/Version précédente/);
      await user.click(prevButton);

      await waitFor(() => {
        expect(mockNarrativeService.getNarrativeVersion).toHaveBeenCalledWith(
          'narrative-123',
          2
        );
      });
    });

    it('should navigate to next version', async () => {
      render(NarrativeBlock, { props: defaultProps });

      // First navigate to a previous version
      await waitFor(() => {
        expect(screen.getByLabelText(/Version précédente/)).toBeInTheDocument();
      });

      const prevButton = screen.getByLabelText(/Version précédente/);
      await user.click(prevButton);

      await waitFor(() => {
        expect(screen.getByLabelText(/Version suivante/)).toBeInTheDocument();
      });

      const nextButton = screen.getByLabelText(/Version suivante/);
      await user.click(nextButton);

      await waitFor(() => {
        expect(mockNarrativeService.getNarrativeVersion).toHaveBeenCalledWith(
          'narrative-123',
          3
        );
      });
    });

    it('should disable navigation buttons at boundaries', async () => {
      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        const nextButton = screen.getByLabelText(/Version suivante/);
        expect(nextButton).toBeDisabled(); // Should be disabled at latest version
        
        const prevButton = screen.getByLabelText(/Version précédente/);
        expect(prevButton).not.toBeDisabled(); // Should be enabled
      });
    });
  });

  describe('Actions', () => {
    beforeEach(() => {
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue(mockNarrativeListResponse);
      mockNarrativeService.getNarrativeVersion.mockResolvedValue(mockNarrativeResponse);
    });

    it('should navigate to edit page when edit button is clicked', async () => {
      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByTestId('edit-narrative-button')).toBeInTheDocument();
      });

      const editButton = screen.getByTestId('edit-narrative-button');
      await user.click(editButton);

      expect(window.location.href).toBe('/narrative/edit/narrative-123');
    });

    it('should delete narrative when delete button is clicked', async () => {
      mockNarrativeService.deleteNarrative.mockResolvedValue(undefined);

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByTestId('delete-narrative-button')).toBeInTheDocument();
      });

      const deleteButton = screen.getByTestId('delete-narrative-button');
      await user.click(deleteButton);

      await waitFor(() => {
        expect(window.confirm).toHaveBeenCalledWith(
          expect.stringContaining('Êtes-vous sûr de vouloir supprimer')
        );
        expect(mockNarrativeService.deleteNarrative).toHaveBeenCalledWith('narrative-123');
      });
    });

    it('should not delete narrative when confirmation is cancelled', async () => {
      window.confirm = vi.fn(() => false);

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByTestId('delete-narrative-button')).toBeInTheDocument();
      });

      const deleteButton = screen.getByTestId('delete-narrative-button');
      await user.click(deleteButton);

      expect(window.confirm).toHaveBeenCalled();
      expect(mockNarrativeService.deleteNarrative).not.toHaveBeenCalled();
    });

    it('should call onNarrativeDeleted callback after successful deletion', async () => {
      const onNarrativeDeleted = vi.fn();
      mockNarrativeService.deleteNarrative.mockResolvedValue(undefined);

      render(NarrativeBlock, { 
        props: { ...defaultProps, onNarrativeDeleted }
      });

      await waitFor(() => {
        expect(screen.getByTestId('delete-narrative-button')).toBeInTheDocument();
      });

      const deleteButton = screen.getByTestId('delete-narrative-button');
      await user.click(deleteButton);

      await waitFor(() => {
        expect(onNarrativeDeleted).toHaveBeenCalled();
      });
    });

    it('should download DOCX when download button is clicked', async () => {
      mockNarrativeService.downloadDocx.mockResolvedValue(undefined);

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByTestId('download-docx-button')).toBeInTheDocument();
      });

      const downloadButton = screen.getByTestId('download-docx-button');
      await user.click(downloadButton);

      await waitFor(() => {
        expect(mockNarrativeService.downloadDocx).toHaveBeenCalledWith(
          mockNarrative,
          'Test Solution Matrix'
        );
      });
    });

    it('should handle download errors', async () => {
      mockNarrativeService.downloadDocx.mockRejectedValue(
        new Error('Download failed')
      );

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByTestId('download-docx-button')).toBeInTheDocument();
      });

      const downloadButton = screen.getByTestId('download-docx-button');
      await user.click(downloadButton);

      await waitFor(() => {
        expect(screen.getByText(/Impossible de télécharger le document DOCX/)).toBeInTheDocument();
      });
    });
  });

  describe('Keyboard Shortcuts', () => {
    beforeEach(() => {
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue(mockNarrativeListResponse);
      mockNarrativeService.getNarrativeVersion.mockResolvedValue(mockNarrativeResponse);
    });

    it('should navigate to edit page with Alt+E', async () => {
      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByTestId('edit-narrative-button')).toBeInTheDocument();
      });

      await user.keyboard('{Alt>}e{/Alt}');

      expect(window.location.href).toBe('/narrative/edit/narrative-123');
    });

    it('should download DOCX with Alt+D', async () => {
      mockNarrativeService.downloadDocx.mockResolvedValue(undefined);

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByTestId('download-docx-button')).toBeInTheDocument();
      });

      await user.keyboard('{Alt>}d{/Alt}');

      await waitFor(() => {
        expect(mockNarrativeService.downloadDocx).toHaveBeenCalledWith(
          mockNarrative,
          'Test Solution Matrix'
        );
      });
    });

    it('should not trigger shortcuts when input has focus', async () => {
      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByLabelText(/Sélectionner une version/)).toBeInTheDocument();
      });

      const versionSelect = screen.getByLabelText(/Sélectionner une version/);
      await user.click(versionSelect);
      await user.keyboard('{Alt>}e{/Alt}');

      // Should not navigate because select has focus
      expect(window.location.href).toBe('');
    });
  });

  describe('Error Handling', () => {
    it('should display error when version loading fails', async () => {
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue(mockNarrativeListResponse);
      mockNarrativeService.getNarrativeVersion.mockRejectedValue(
        new Error('Version not found')
      );

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByText(/Impossible de charger cette version du narrative/)).toBeInTheDocument();
      });
    });

    it('should display error when deletion fails', async () => {
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue(mockNarrativeListResponse);
      mockNarrativeService.getNarrativeVersion.mockResolvedValue(mockNarrativeResponse);
      mockNarrativeService.deleteNarrative.mockRejectedValue(
        new Error('Delete failed')
      );

      render(NarrativeBlock, { props: defaultProps });

      await waitFor(() => {
        expect(screen.getByTestId('delete-narrative-button')).toBeInTheDocument();
      });

      const deleteButton = screen.getByTestId('delete-narrative-button');
      await user.click(deleteButton);

      await waitFor(() => {
        expect(screen.getByText(/Impossible de supprimer le narrative/)).toBeInTheDocument();
      });
    });
  });
});