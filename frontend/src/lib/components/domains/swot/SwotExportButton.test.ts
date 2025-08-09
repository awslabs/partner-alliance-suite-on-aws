import { render, fireEvent, waitFor } from '@testing-library/svelte/svelte5';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import SwotExportButton from './SwotExportButton.svelte';
import { SwotService } from '$lib/services/swot.service';

// Mock the SwotService
vi.mock('$lib/services/swot.service', () => ({
  SwotService: {
    exportToPowerPoint: vi.fn()
  }
}));

// Mock the download utils
vi.mock('$lib/utils/download.utils', () => ({
  downloadFile: vi.fn()
}));

describe.skip('SwotExportButton', () => {
  const mockBusinessPlanId = 'bp-123';
  const mockBusinessPlanTitle = 'Test Business Plan';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render export button', () => {
    const { getByRole } = render(SwotExportButton, {
      props: {
        businessPlanId: mockBusinessPlanId,
        businessPlanTitle: mockBusinessPlanTitle
      }
    });

    const button = getByRole('button');
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent('Exporter PowerPoint');
  });

  it('should be disabled when no businessPlanId provided', () => {
    const { getByRole } = render(SwotExportButton, {
      props: {
        businessPlanId: '',
        businessPlanTitle: mockBusinessPlanTitle
      }
    });

    const button = getByRole('button');
    expect(button).toBeDisabled();
  });

  it('should be disabled when disabled prop is true', () => {
    const { getByRole } = render(SwotExportButton, {
      props: {
        businessPlanId: mockBusinessPlanId,
        businessPlanTitle: mockBusinessPlanTitle,
        disabled: true
      }
    });

    const button = getByRole('button');
    expect(button).toBeDisabled();
  });

  it('should show loading state during export', async () => {
    const mockBlob = new Blob(['test'], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
    vi.mocked(SwotService.exportToPowerPoint).mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve(mockBlob), 100))
    );

    const { getByRole, getByText } = render(SwotExportButton, {
      props: {
        businessPlanId: mockBusinessPlanId,
        businessPlanTitle: mockBusinessPlanTitle
      }
    });

    const button = getByRole('button');
    await fireEvent.click(button);

    expect(getByText('Export en cours...')).toBeInTheDocument();
    expect(button).toBeDisabled();
  });

  it('should call export service and download file on successful export', async () => {
    const mockBlob = new Blob(['test'], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
    vi.mocked(SwotService.exportToPowerPoint).mockResolvedValue(mockBlob);

    const { getByRole, component } = render(SwotExportButton, {
      props: {
        businessPlanId: mockBusinessPlanId,
        businessPlanTitle: mockBusinessPlanTitle
      }
    });

    const exportStartSpy = vi.fn();
    const exportSuccessSpy = vi.fn();
    component.$on('exportStart', exportStartSpy);
    component.$on('exportSuccess', exportSuccessSpy);

    const button = getByRole('button');
    await fireEvent.click(button);

    await waitFor(() => {
      expect(SwotService.exportToPowerPoint).toHaveBeenCalledWith(mockBusinessPlanId);
      expect(exportStartSpy).toHaveBeenCalled();
      expect(exportSuccessSpy).toHaveBeenCalled();
    });
  });

  it('should handle export errors gracefully', async () => {
    const mockError = new Error('Export failed');
    vi.mocked(SwotService.exportToPowerPoint).mockRejectedValue(mockError);

    const { getByRole, getByText, component } = render(SwotExportButton, {
      props: {
        businessPlanId: mockBusinessPlanId,
        businessPlanTitle: mockBusinessPlanTitle
      }
    });

    const exportErrorSpy = vi.fn();
    component.$on('exportError', exportErrorSpy);

    const button = getByRole('button');
    await fireEvent.click(button);

    await waitFor(() => {
      expect(getByText('Impossible d\'exporter la présentation PowerPoint')).toBeInTheDocument();
      expect(exportErrorSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          detail: { error: 'Impossible d\'exporter la présentation PowerPoint' }
        })
      );
    });
  });

  it('should generate correct filename', async () => {
    const mockBlob = new Blob(['test'], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
    vi.mocked(SwotService.exportToPowerPoint).mockResolvedValue(mockBlob);

    const { downloadFile } = await import('$lib/utils/download.utils');

    const { getByRole } = render(SwotExportButton, {
      props: {
        businessPlanId: mockBusinessPlanId,
        businessPlanTitle: 'Plan "Stratégique" 2024!'
      }
    });

    const button = getByRole('button');
    await fireEvent.click(button);

    await waitFor(() => {
      expect(downloadFile).toHaveBeenCalledWith(
        mockBlob,
        expect.stringMatching(/^swot_plan_strategique_2024_\d{4}-\d{2}-\d{2}\.pptx$/)
      );
    });
  });

  it('should handle different button sizes', () => {
    const { getByRole, rerender } = render(SwotExportButton, {
      props: {
        businessPlanId: mockBusinessPlanId,
        businessPlanTitle: mockBusinessPlanTitle,
        size: 'sm'
      }
    });

    let button = getByRole('button');
    expect(button).toHaveClass('btn-sm');

    rerender({
      businessPlanId: mockBusinessPlanId,
      businessPlanTitle: mockBusinessPlanTitle,
      size: 'lg'
    });

    button = getByRole('button');
    expect(button).toHaveClass('btn-lg');
  });

  it('should allow dismissing error messages', async () => {
    const mockError = new Error('Export failed');
    vi.mocked(SwotService.exportToPowerPoint).mockRejectedValue(mockError);

    const { getByRole, getByText, queryByText } = render(SwotExportButton, {
      props: {
        businessPlanId: mockBusinessPlanId,
        businessPlanTitle: mockBusinessPlanTitle
      }
    });

    const button = getByRole('button');
    await fireEvent.click(button);

    await waitFor(() => {
      expect(getByText('Impossible d\'exporter la présentation PowerPoint')).toBeInTheDocument();
    });

    const closeButton = getByRole('button', { name: 'Fermer' });
    await fireEvent.click(closeButton);

    expect(queryByText('Impossible d\'exporter la présentation PowerPoint')).not.toBeInTheDocument();
  });

  it('should prevent multiple simultaneous exports', async () => {
    const mockBlob = new Blob(['test'], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
    vi.mocked(SwotService.exportToPowerPoint).mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve(mockBlob), 100))
    );

    const { getByRole } = render(SwotExportButton, {
      props: {
        businessPlanId: mockBusinessPlanId,
        businessPlanTitle: mockBusinessPlanTitle
      }
    });

    const button = getByRole('button');
    
    // Click multiple times rapidly
    await fireEvent.click(button);
    await fireEvent.click(button);
    await fireEvent.click(button);

    // Should only call the service once
    expect(SwotService.exportToPowerPoint).toHaveBeenCalledTimes(1);
  });
});