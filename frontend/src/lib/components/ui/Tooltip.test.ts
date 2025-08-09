/**
 * Tests unitaires pour le composant Tooltip
 */

import { render, fireEvent, waitFor } from '@testing-library/svelte';
import { vi } from 'vitest';
import Tooltip from './Tooltip.svelte';

describe('Tooltip', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should render slot content', () => {
    const { container } = render(Tooltip, {
      props: { content: 'Test tooltip' },
      $$slots: {
        default: '<button>Test Button</button>'
      }
    });

    expect(container.textContent).toContain('Test Button');
  });

  it('should show tooltip on mouse enter after delay', async () => {
    const { container } = render(Tooltip, {
      props: { content: 'Test tooltip content', delay: 500 },
      $$slots: {
        default: '<button>Test Button</button>'
      }
    });

    const tooltipContainer = container.querySelector('.tooltip-container');
    
    // Déclencher mouseenter
    await fireEvent.mouseEnter(tooltipContainer!);
    
    // Le tooltip ne devrait pas être visible immédiatement
    expect(container.querySelector('.tooltip')).not.toBeInTheDocument();
    
    // Avancer le temps
    vi.advanceTimersByTime(500);
    await waitFor(() => {
      expect(container.querySelector('.tooltip')).toBeInTheDocument();
    });
    
    // Vérifier le contenu
    expect(container.textContent).toContain('Test tooltip content');
  });

  it('should hide tooltip on mouse leave', async () => {
    const { container } = render(Tooltip, {
      props: { content: 'Test tooltip content', delay: 0 },
      $$slots: {
        default: '<button>Test Button</button>'
      }
    });

    const tooltipContainer = container.querySelector('.tooltip-container');
    
    // Afficher le tooltip
    await fireEvent.mouseEnter(tooltipContainer!);
    vi.advanceTimersByTime(0);
    await waitFor(() => {
      expect(container.querySelector('.tooltip')).toBeInTheDocument();
    });
    
    // Masquer le tooltip
    await fireEvent.mouseLeave(tooltipContainer!);
    await waitFor(() => {
      expect(container.querySelector('.tooltip')).not.toBeInTheDocument();
    });
  });

  it('should show tooltip on focus', async () => {
    const { container } = render(Tooltip, {
      props: { content: 'Test tooltip content' },
      $$slots: {
        default: '<button>Test Button</button>'
      }
    });

    const tooltipContainer = container.querySelector('.tooltip-container');
    
    // Déclencher focus
    await fireEvent.focus(tooltipContainer!);
    
    await waitFor(() => {
      expect(container.querySelector('.tooltip')).toBeInTheDocument();
    });
  });

  it('should hide tooltip on blur', async () => {
    const { container } = render(Tooltip, {
      props: { content: 'Test tooltip content' },
      $$slots: {
        default: '<button>Test Button</button>'
      }
    });

    const tooltipContainer = container.querySelector('.tooltip-container');
    
    // Afficher le tooltip
    await fireEvent.focus(tooltipContainer!);
    await waitFor(() => {
      expect(container.querySelector('.tooltip')).toBeInTheDocument();
    });
    
    // Masquer le tooltip
    await fireEvent.blur(tooltipContainer!);
    await waitFor(() => {
      expect(container.querySelector('.tooltip')).not.toBeInTheDocument();
    });
  });

  it('should not show tooltip when disabled', async () => {
    const { container } = render(Tooltip, {
      props: { content: 'Test tooltip content', disabled: true },
      $$slots: {
        default: '<button>Test Button</button>'
      }
    });

    const tooltipContainer = container.querySelector('.tooltip-container');
    
    // Déclencher mouseenter
    await fireEvent.mouseEnter(tooltipContainer!);
    vi.advanceTimersByTime(1000);
    
    // Le tooltip ne devrait pas apparaître
    expect(container.querySelector('.tooltip')).not.toBeInTheDocument();
  });

  it('should not show tooltip when content is empty', async () => {
    const { container } = render(Tooltip, {
      props: { content: '' },
      $$slots: {
        default: '<button>Test Button</button>'
      }
    });

    const tooltipContainer = container.querySelector('.tooltip-container');
    
    // Déclencher mouseenter
    await fireEvent.mouseEnter(tooltipContainer!);
    vi.advanceTimersByTime(1000);
    
    // Le tooltip ne devrait pas apparaître
    expect(container.querySelector('.tooltip')).not.toBeInTheDocument();
  });

  it('should apply correct position classes', () => {
    const positions = ['top', 'bottom', 'left', 'right'] as const;
    
    positions.forEach(position => {
      const { container } = render(Tooltip, {
        props: { content: 'Test tooltip', position, delay: 0 },
        $$slots: {
          default: '<button>Test Button</button>'
        }
      });

      const tooltipContainer = container.querySelector('.tooltip-container');
      fireEvent.mouseEnter(tooltipContainer!);
      vi.advanceTimersByTime(0);

      const tooltip = container.querySelector('.tooltip');
      
      switch (position) {
        case 'top':
          expect(tooltip).toHaveClass('bottom-full', 'left-1/2', 'mb-2');
          break;
        case 'bottom':
          expect(tooltip).toHaveClass('top-full', 'left-1/2', 'mt-2');
          break;
        case 'left':
          expect(tooltip).toHaveClass('right-full', 'top-1/2', 'mr-2');
          break;
        case 'right':
          expect(tooltip).toHaveClass('left-full', 'top-1/2', 'ml-2');
          break;
      }
    });
  });

  it('should apply custom max width', () => {
    const { container } = render(Tooltip, {
      props: { content: 'Test tooltip', maxWidth: '500px', delay: 0 },
      $$slots: {
        default: '<button>Test Button</button>'
      }
    });

    const tooltipContainer = container.querySelector('.tooltip-container');
    fireEvent.mouseEnter(tooltipContainer!);
    vi.advanceTimersByTime(0);

    const tooltip = container.querySelector('.tooltip');
    expect(tooltip).toHaveStyle('max-width: 500px');
  });

  it('should render HTML content correctly', async () => {
    const htmlContent = '<strong>Bold text</strong> and <em>italic text</em>';
    
    const { container } = render(Tooltip, {
      props: { content: htmlContent, delay: 0 },
      $$slots: {
        default: '<button>Test Button</button>'
      }
    });

    const tooltipContainer = container.querySelector('.tooltip-container');
    await fireEvent.mouseEnter(tooltipContainer!);
    vi.advanceTimersByTime(0);

    await waitFor(() => {
      const tooltip = container.querySelector('.tooltip');
      expect(tooltip).toBeInTheDocument();
      expect(tooltip?.innerHTML).toContain('<strong>Bold text</strong>');
      expect(tooltip?.innerHTML).toContain('<em>italic text</em>');
    });
  });

  it('should dispatch show and hide events', async () => {
    const { container, component } = render(Tooltip, {
      props: { content: 'Test tooltip', delay: 0 },
      $$slots: {
        default: '<button>Test Button</button>'
      }
    });

    const showHandler = vi.fn();
    const hideHandler = vi.fn();
    
    component.$on('show', showHandler);
    component.$on('hide', hideHandler);

    const tooltipContainer = container.querySelector('.tooltip-container');
    
    // Afficher le tooltip
    await fireEvent.mouseEnter(tooltipContainer!);
    vi.advanceTimersByTime(0);
    
    await waitFor(() => {
      expect(showHandler).toHaveBeenCalled();
    });
    
    // Masquer le tooltip
    await fireEvent.mouseLeave(tooltipContainer!);
    
    await waitFor(() => {
      expect(hideHandler).toHaveBeenCalled();
    });
  });

  it('should cancel timeout on mouse leave before delay', async () => {
    const { container } = render(Tooltip, {
      props: { content: 'Test tooltip', delay: 1000 },
      $$slots: {
        default: '<button>Test Button</button>'
      }
    });

    const tooltipContainer = container.querySelector('.tooltip-container');
    
    // Déclencher mouseenter
    await fireEvent.mouseEnter(tooltipContainer!);
    
    // Déclencher mouseleave avant la fin du délai
    await fireEvent.mouseLeave(tooltipContainer!);
    
    // Avancer le temps au-delà du délai
    vi.advanceTimersByTime(1000);
    
    // Le tooltip ne devrait pas apparaître
    expect(container.querySelector('.tooltip')).not.toBeInTheDocument();
  });
});