import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import '@testing-library/jest-dom';
import WorkingBackwardsExportModal from '$lib/components/domains/working-backwards/WorkingBackwardsExportModal.svelte';
import { WorkingBackwardsExportService } from '$lib/services/working-backwards-export.service';
import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt } from '$lib/types/domains.types';

// Mock du service d'export
vi.mock('$lib/services/working-backwards-export.service', () => ({
  WorkingBackwardsExportService: {
    exportToPptx: vi.fn(),
    estimateFileSize: vi.fn(() => 0.5),
    validateExportOptions: vi.fn(() => [])
  }
}));

// Mock du logger
vi.mock('$lib/utils/logger', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    error: vi.fn()
  }
}));

describe('WorkingBackwardsExportModal', () => {
  const mockAnalysis: WorkingBackwardsAnalysis = {
    id: 'test-analysis-001',
    cvpId: 'test-cvp-001',
    title: 'Test Working Backwards Analysis',
    description: 'Une analyse de test pour l\'export PPTX',
    currentStep: 'experience',
    isCompleted: false,
    postIts: [],
    connections: [],
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-01-15T15:30:00Z',
    createdBy: 'test-user@example.com'
  };

  const mockPostIts: WorkingBackwardsPostIt[] = [
    {
      id: 'postit-1',
      analysisId: 'test-analysis-001',
      question: 'customer',
      content: 'Client cible identifié',
      votes: 5,
      position: { x: 100, y: 200 },
      connections: [],
      stackChildren: [],
      stackOrder: 0,
      connectionsRight: [],
      connectionsLeft: [],
      createdAt: '2024-01-15T10:30:00Z',
      updatedAt: '2024-01-15T10:30:00Z',
      createdBy: 'test-user@example.com'
    },
    {
      id: 'postit-2',
      analysisId: 'test-analysis-001',
      question: 'problem',
      content: 'Problème bien défini',
      votes: 8,
      position: { x: 300, y: 200 },
      connections: [],
      stackChildren: [],
      stackOrder: 0,
      connectionsRight: [],
      connectionsLeft: [],
      createdAt: '2024-01-15T11:00:00Z',
      updatedAt: '2024-01-15T11:00:00Z',
      createdBy: 'test-user@example.com'
    },
    {
      id: 'postit-3',
      analysisId: 'test-analysis-001',
      question: 'big_idea',
      content: 'Solution innovante',
      votes: 12,
      position: { x: 500, y: 200 },
      connections: [],
      stackChildren: [],
      stackOrder: 0,
      connectionsRight: [],
      connectionsLeft: [],
      createdAt: '2024-01-15T12:00:00Z',
      updatedAt: '2024-01-15T12:00:00Z',
      createdBy: 'test-user@example.com'
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render the export modal when open', () => {
    render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    expect(screen.getByText('Export PowerPoint')).toBeInTheDocument();
    expect(screen.getByText('Générer une présentation de votre analyse Working Backwards')).toBeInTheDocument();
  });

  it('should not render when closed', () => {
    render(WorkingBackwardsExportModal, {
      props: {
        isOpen: false,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    expect(screen.queryByText('Export PowerPoint')).not.toBeInTheDocument();
  });

  it('should display analysis information correctly', () => {
    render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    expect(screen.getByText('Test Working Backwards Analysis')).toBeInTheDocument();
    expect(screen.getByText('experience')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument(); // Nombre de post-its
    expect(screen.getByText('25')).toBeInTheDocument(); // Total des votes (5+8+12)
  });

  it('should initialize custom title with analysis title', () => {
    render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    const titleInput = screen.getByLabelText('Titre de la présentation') as HTMLInputElement;
    expect(titleInput.value).toBe('Test Working Backwards Analysis');
  });

  it('should display post-its statistics by question', () => {
    render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    expect(screen.getByText('Répartition par question')).toBeInTheDocument();
    expect(screen.getByText('Qui est le client?')).toBeInTheDocument();
    expect(screen.getByText('Quel est le problème?')).toBeInTheDocument();
    expect(screen.getByText('Quelle est la grande idée?')).toBeInTheDocument();
  });

  it('should show estimated file size', () => {
    render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    expect(screen.getByText('0.5 MB')).toBeInTheDocument();
  });

  it('should handle export options correctly', async () => {
    render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    // Vérifier que les options sont cochées par défaut
    const includeVotesCheckbox = screen.getByLabelText(/Inclure les votes/) as HTMLInputElement;
    const includeConnectionsCheckbox = screen.getByLabelText(/Inclure les connexions/) as HTMLInputElement;

    expect(includeVotesCheckbox.checked).toBe(true);
    expect(includeConnectionsCheckbox.checked).toBe(true);

    // Décocher une option
    await fireEvent.click(includeVotesCheckbox);
    expect(includeVotesCheckbox.checked).toBe(false);
  });

  it('should call export service when export button is clicked', async () => {
    const mockExportToPptx = vi.mocked(WorkingBackwardsExportService.exportToPptx);
    mockExportToPptx.mockResolvedValue();

    const { component } = render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    const exportButton = screen.getByText('Exporter PPTX');
    await fireEvent.click(exportButton);

    await waitFor(() => {
      expect(mockExportToPptx).toHaveBeenCalledWith('test-cvp-001', {
        customTitle: 'Test Working Backwards Analysis',
        includeVotes: true,
        includeConnections: true
      });
    });
  });

  it('should emit exported event on successful export', async () => {
    const mockExportToPptx = vi.mocked(WorkingBackwardsExportService.exportToPptx);
    mockExportToPptx.mockResolvedValue();

    const { component } = render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    let exportedEvent: any = null;
    component.$on('exported', (event) => {
      exportedEvent = event.detail;
    });

    const exportButton = screen.getByText('Exporter PPTX');
    await fireEvent.click(exportButton);

    await waitFor(() => {
      expect(exportedEvent).toBeTruthy();
      expect(exportedEvent.fileName).toContain('Working_Backwards_');
      expect(exportedEvent.fileName).toContain('.pptx');
    });
  });

  it('should handle export errors gracefully', async () => {
    const mockExportToPptx = vi.mocked(WorkingBackwardsExportService.exportToPptx);
    mockExportToPptx.mockRejectedValue(new Error('Export failed'));

    // Mock window.alert
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    const exportButton = screen.getByText('Exporter PPTX');
    await fireEvent.click(exportButton);

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Erreur lors de l\'export PPTX: Export failed');
    });

    alertSpy.mockRestore();
  });

  it('should close modal when close button is clicked', async () => {
    const { component } = render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    let closeEventEmitted = false;
    component.$on('close', () => {
      closeEventEmitted = true;
    });

    const closeButton = screen.getByLabelText('Fermer');
    await fireEvent.click(closeButton);

    expect(closeEventEmitted).toBe(true);
  });

  it('should close modal when cancel button is clicked', async () => {
    const { component } = render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    let closeEventEmitted = false;
    component.$on('close', () => {
      closeEventEmitted = true;
    });

    const cancelButton = screen.getByText('Annuler');
    await fireEvent.click(cancelButton);

    expect(closeEventEmitted).toBe(true);
  });

  it('should handle keyboard shortcuts', async () => {
    const { component } = render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    let closeEventEmitted = false;
    component.$on('close', () => {
      closeEventEmitted = true;
    });

    // Test Escape key
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(closeEventEmitted).toBe(true);
  });

  it('should disable export button when no analysis is provided', () => {
    render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: null,
        postIts: [],
        cvpId: 'test-cvp-001'
      }
    });

    const exportButton = screen.getByText('Exporter PPTX');
    expect(exportButton).toBeDisabled();
  });

  it('should show loading state during export', async () => {
    const mockExportToPptx = vi.mocked(WorkingBackwardsExportService.exportToPptx);
    // Simuler un export qui prend du temps
    mockExportToPptx.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));

    render(WorkingBackwardsExportModal, {
      props: {
        isOpen: true,
        analysis: mockAnalysis,
        postIts: mockPostIts,
        cvpId: 'test-cvp-001'
      }
    });

    const exportButton = screen.getByText('Exporter PPTX');
    await fireEvent.click(exportButton);

    // Vérifier l'état de chargement
    expect(screen.getByText('Génération...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Génération/ })).toBeDisabled();

    // Attendre la fin de l'export
    await waitFor(() => {
      expect(screen.queryByText('Génération...')).not.toBeInTheDocument();
    });
  });
});