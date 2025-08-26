import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import '@testing-library/jest-dom';
import NarrativeBlock from './NarrativeBlock.svelte';
import { narrativeService } from '../../services/narrative.service';
import { bedrockService } from '../../services/bedrock.service';
import type { Narrative, NarrativeResponse, BedrockModel } from '$lib/types';

// Mock des services
vi.mock('../../services/narrative.service');
vi.mock('../../services/bedrock.service');
vi.mock('$lib/stores/auth', () => ({
  currentUser: {
    subscribe: vi.fn((callback) => {
      callback({ name: 'Test User', email: 'test@example.com' });
      return () => {};
    })
  }
}));

describe('NarrativeBlock - CVP Integration Tests', () => {
  const mockBedrockModels: BedrockModel[] = [
    {
      id: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
      name: 'Claude 3.5 Sonnet v2',
      provider: 'Anthropic',
      description: 'Advanced language model',
      maxTokens: 200000,
      supportsStreaming: true
    },
    {
      id: 'anthropic.claude-3-opus-20240229-v1:0',
      name: 'Claude 3 Opus',
      provider: 'Anthropic',
      description: 'High-performance language model',
      maxTokens: 200000,
      supportsStreaming: true
    }
  ];

  const mockNarrativeResponse: NarrativeResponse = {
    narrative: {
      id: 'narrative-123',
      version: 1,
      cvpId: 'cvp-123',
      content: '# Press Release: Revolutionary Cloud Migration Solution\n\n**FOR IMMEDIATE RELEASE**\n\n## AWS Alliance Partner Launches AI-Powered Migration Platform\n\n*New solution reduces enterprise cloud migration time by 70% while ensuring zero downtime*\n\n**Seattle, WA** - Today, our AWS Alliance Partner announced the launch of the Cloud Migration Accelerator, a revolutionary platform that transforms how enterprises migrate to AWS. This breakthrough solution addresses the critical challenge of lengthy, complex migration processes that have historically prevented organizations from fully realizing cloud benefits.\n\n### The Challenge\n\nEnterprise customers with cloud migration needs face significant obstacles in their digital transformation journey. Complex migration processes often take months or even years, creating bottlenecks that delay business value realization and increase operational costs.\n\n### The Solution\n\nThe Cloud Migration Accelerator introduces an automated migration platform with AI assistance, leveraging AWS Migration Hub with custom automation capabilities. This innovative approach streamlines the entire migration process while maintaining the highest standards of security and reliability.\n\n"This platform represents a paradigm shift in how we approach cloud migration," said [Alliance Lead Name], [Title]. "By combining AWS native services with our proprietary AI algorithms, we\'ve created a solution that doesn\'t just migrate workloads – it optimizes them for cloud-native performance."\n\n### Key Benefits\n\n- **Accelerated Timeline**: Reduce migration time by 70% compared to traditional methods\n- **Zero Downtime**: Seamless migration with continuous business operations\n- **Cost Optimization**: Automatic rightsizing and cost optimization during migration\n- **Risk Mitigation**: AI-powered validation and rollback capabilities\n\n### About the Technology\n\nThe Cloud Migration Accelerator integrates seamlessly with AWS Migration Hub and Database Migration Service, providing a comprehensive solution that handles everything from assessment to cutover. The platform\'s AI engine continuously monitors migration progress and automatically adjusts strategies to ensure optimal outcomes.\n\n### Availability\n\nThe Cloud Migration Accelerator is available immediately to enterprise customers through our AWS Alliance Partner program. Organizations interested in accelerating their cloud journey can contact our migration specialists for a comprehensive assessment.\n\n### Contact Information\n\nFor more information about the Cloud Migration Accelerator:\n- Email: migrations@partner.com\n- Phone: 1-800-MIGRATE\n- Website: www.partner.com/migration-accelerator\n\n---\n\n*About [Partner Name]: As a premier AWS Alliance Partner, we specialize in helping enterprises unlock the full potential of cloud computing through innovative solutions and expert guidance.*',
      createdAt: '2024-01-01T10:00:00Z',
      updatedAt: '2024-01-01T10:00:00Z',
      createdBy: 'user-123',
      isGenerated: true
    },
    sourceType: 'cvp',
    sourceName: 'Test CVP',
    versions: [
      {
        id: 'narrative-123',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }
    ]
  };

  const mockEmptyResponse: NarrativeResponse = {
    narrative: null,
    sourceType: 'cvp',
    sourceName: 'Test CVP',
    versions: []
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock Bedrock service
    vi.mocked(bedrockService.getAvailableModels).mockResolvedValue(mockBedrockModels);
    vi.mocked(bedrockService.organizeModelsByProvider).mockReturnValue({
      'Anthropic': mockBedrockModels
    });
    vi.mocked(bedrockService.findDefaultModel).mockReturnValue(mockBedrockModels[0]);
    
    // Mock narrative service
    vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
    vi.mocked(narrativeService.generateNarrative).mockResolvedValue(mockNarrativeResponse);
    vi.mocked(narrativeService.deleteNarrative).mockResolvedValue(undefined);
    vi.mocked(narrativeService.downloadDocx).mockResolvedValue(undefined);
    vi.mocked(narrativeService.getLastPrompt).mockResolvedValue('Mock prompt content for CVP narrative generation...');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('CVP Narrative Generation', () => {
    it('should generate narrative with CVP-specific parameters', async () => {
      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      // Attendre que les modèles soient chargés
      await waitFor(() => {
        expect(screen.getByText('Claude 3.5 Sonnet v2')).toBeInTheDocument();
      });

      // Cliquer sur générer
      const generateButton = screen.getByText('Générer');
      fireEvent.click(generateButton);

      await waitFor(() => {
        expect(vi.mocked(narrativeService.generateNarrative)).toHaveBeenCalledWith({
          userId: 'current-user',
          modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
          cvpId: 'cvp-123'
        });
      });
    });

    it('should display generated Press Release content correctly', async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [mockNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        expect(screen.getByText(/Press Release: Revolutionary Cloud Migration Solution/)).toBeInTheDocument();
        expect(screen.getByText(/FOR IMMEDIATE RELEASE/)).toBeInTheDocument();
        expect(screen.getByText(/AWS Alliance Partner Launches AI-Powered Migration Platform/)).toBeInTheDocument();
      });
    });

    it('should handle narrative generation callback', async () => {
      const onNarrativeGenerated = vi.fn();
      
      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP',
        onNarrativeGenerated
      });

      // Attendre que les modèles soient chargés
      await waitFor(() => {
        expect(screen.getByText('Générer')).toBeInTheDocument();
      });

      // Générer un narrative
      const generateButton = screen.getByText('Générer');
      fireEvent.click(generateButton);

      await waitFor(() => {
        expect(onNarrativeGenerated).toHaveBeenCalledWith(mockNarrativeResponse.narrative);
      });
    });

    it('should handle narrative deletion callback', async () => {
      const onNarrativeDeleted = vi.fn();
      
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [mockNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP',
        onNarrativeDeleted
      });

      await waitFor(() => {
        expect(screen.getByTitle('Supprimer le narrative')).toBeInTheDocument();
      });

      // Mock window.confirm
      window.confirm = vi.fn(() => true);

      // Supprimer le narrative
      const deleteButton = screen.getByTitle('Supprimer le narrative');
      fireEvent.click(deleteButton);

      await waitFor(() => {
        expect(onNarrativeDeleted).toHaveBeenCalled();
      });
    });
  });

  describe('ActionBar Integration', () => {
    beforeEach(async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [mockNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);
    });

    it('should display all narrative actions in ActionBar', async () => {
      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        expect(screen.getByTitle('Supprimer le narrative')).toBeInTheDocument();
        expect(screen.getByTitle('Voir le prompt')).toBeInTheDocument();
        expect(screen.getByTitle('Télécharger DOCX')).toBeInTheDocument();
        expect(screen.getByTitle('Éditer le narrative')).toBeInTheDocument();
      });
    });

    it('should handle DOCX download action', async () => {
      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        const downloadButton = screen.getByTitle('Télécharger DOCX');
        fireEvent.click(downloadButton);
      });

      expect(vi.mocked(narrativeService.downloadDocx)).toHaveBeenCalledWith(
        mockNarrativeResponse.narrative,
        'Test CVP'
      );
    });

    it('should show loading states for actions', async () => {
      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        const downloadButton = screen.getByTitle('Télécharger DOCX');
        fireEvent.click(downloadButton);
        
        // Vérifier l'état de chargement
        expect(screen.getByRole('status')).toBeInTheDocument();
      });
    });

    it('should handle prompt display action', async () => {
      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        const promptButton = screen.getByTitle('Voir le prompt');
        fireEvent.click(promptButton);
      });

      await waitFor(() => {
        expect(vi.mocked(narrativeService.getLastPrompt)).toHaveBeenCalledWith('narrative-123');
        expect(screen.getByText('Prompt utilisé pour la génération')).toBeInTheDocument();
      });
    });
  });

  describe('Version Management', () => {
    const multiVersionResponse: NarrativeResponse = {
      narrative: mockNarrativeResponse.narrative,
      sourceType: 'cvp',
      sourceName: 'Test CVP',
      versions: [
        {
        id: 'narrative-123',
        version: 2,
        createdAt: '2024-01-02T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      },
        {
        id: 'narrative-123',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }
      ]
    };

    it('should display version selector with multiple versions', async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: multiVersionResponse.versions,
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(multiVersionResponse);

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        expect(screen.getByText('Version:')).toBeInTheDocument();
        expect(screen.getByDisplayValue(/v2 - /)).toBeInTheDocument();
        expect(screen.getByText('2')).toBeInTheDocument(); // Version count badge
      });
    });

    it('should navigate between versions', async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: multiVersionResponse.versions,
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(multiVersionResponse);

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        const previousButton = screen.getByTitle('Version précédente');
        fireEvent.click(previousButton);
      });

      expect(vi.mocked(narrativeService.getNarrativeVersion)).toHaveBeenCalledWith('narrative-123', 1);
    });

    it('should handle version selection from dropdown', async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: multiVersionResponse.versions,
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(multiVersionResponse);

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        const versionSelect = screen.getByRole('combobox');
        fireEvent.change(versionSelect, { target: { value: '1' } });
      });

      expect(vi.mocked(narrativeService.getNarrativeVersion)).toHaveBeenCalledWith('narrative-123', 1);
    });
  });

  describe('Press Release Formatting', () => {
    it('should display Press Release with proper formatting', async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [mockNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        // Vérifier les éléments clés d'une Press Release
        expect(screen.getByText(/FOR IMMEDIATE RELEASE/)).toBeInTheDocument();
        expect(screen.getByText(/Press Release: Revolutionary Cloud Migration Solution/)).toBeInTheDocument();
        expect(screen.getByText(/AWS Alliance Partner Launches AI-Powered Migration Platform/)).toBeInTheDocument();
        expect(screen.getByText(/Seattle, WA/)).toBeInTheDocument();
        expect(screen.getByText(/Contact Information/)).toBeInTheDocument();
      });
    });

    it('should calculate and display line numbers correctly', async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [mockNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        // Vérifier que les numéros de ligne sont présents
        const lineNumbers = screen.getAllByText(/^\d+$/);
        expect(lineNumbers.length).toBeGreaterThan(0);
        expect(lineNumbers[0]).toHaveTextContent('1');
      });
    });

    it('should handle line link copying', async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [mockNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);

      // Mock clipboard API
      Object.assign(navigator, {
        clipboard: {
          writeText: vi.fn().mockResolvedValue(undefined)
        }
      });

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        const firstLineNumber = screen.getByText('1');
        fireEvent.click(firstLineNumber);
      });

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining('#line-1')
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle generation errors gracefully', async () => {
      vi.mocked(narrativeService.generateNarrative).mockRejectedValue(
        new Error('Generation failed')
      );

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        const generateButton = screen.getByText('Générer');
        fireEvent.click(generateButton);
      });

      await waitFor(() => {
        expect(screen.getByText(/Impossible de générer le narrative/)).toBeInTheDocument();
      });
    });

    it('should handle model loading errors', async () => {
      vi.mocked(bedrockService.getAvailableModels).mockRejectedValue(
        new Error('Failed to load models')
      );

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        expect(screen.getByText(/Impossible de charger les modèles/)).toBeInTheDocument();
      });
    });

    it('should handle deletion errors', async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [mockNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);
      vi.mocked(narrativeService.deleteNarrative).mockRejectedValue(
        new Error('Deletion failed')
      );

      window.confirm = vi.fn(() => true);

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        const deleteButton = screen.getByTitle('Supprimer le narrative');
        fireEvent.click(deleteButton);
      });

      await waitFor(() => {
        expect(screen.getByText(/Impossible de supprimer le narrative/)).toBeInTheDocument();
      });
    });

    it('should handle download errors', async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [mockNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);
      vi.mocked(narrativeService.downloadDocx).mockRejectedValue(
        new Error('Download failed')
      );

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        const downloadButton = screen.getByTitle('Télécharger DOCX');
        fireEvent.click(downloadButton);
      });

      await waitFor(() => {
        expect(screen.getByText(/Impossible de télécharger le document DOCX/)).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels for actions', async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [mockNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        expect(screen.getByLabelText('Version précédente')).toBeInTheDocument();
        expect(screen.getByLabelText('Version suivante')).toBeInTheDocument();
        expect(screen.getByLabelText('Sélectionner une version')).toBeInTheDocument();
      });
    });

    it('should handle keyboard navigation', async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [mockNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);

      render(NarrativeBlock, {
        sourceType: 'cvp',
        sourceId: 'cvp-123',
        sourceName: 'Test CVP'
      });

      await waitFor(() => {
        // Simuler Alt+D pour télécharger
        fireEvent.keyDown(document, { key: 'd', altKey: true });
      });

      expect(vi.mocked(narrativeService.downloadDocx)).toHaveBeenCalled();
    });
  });
});