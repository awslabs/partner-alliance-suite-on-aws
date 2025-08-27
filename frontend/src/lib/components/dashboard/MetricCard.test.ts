import { render, screen } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import '@testing-library/jest-dom';
import MetricCard from './MetricCard.svelte';

describe('MetricCard', () => {
  const defaultProps = {
    title: 'Test Card',
    description: 'Test description',
    icon: 'house',
    href: '/test',
    value: 42,
    color: 'primary' as const
  };

  it('should render title and description', () => {
    render(MetricCard, { props: defaultProps });
    
    expect(screen.getByText('Test Card')).toBeInTheDocument();
    expect(screen.getByText('Test description')).toBeInTheDocument();
  });

  it('should render value correctly', () => {
    render(MetricCard, { props: defaultProps });
    
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('should render access button with correct href', () => {
    render(MetricCard, { props: defaultProps });
    
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/test');
    expect(link).toHaveAttribute('title', 'Accéder');
  });

  it('should show loading state', () => {
    render(MetricCard, { 
      props: { ...defaultProps, loading: true } 
    });
    
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('should handle different colors', () => {
    render(MetricCard, { 
      props: { ...defaultProps, color: 'secondary' } 
    });
    
    expect(screen.getByText('Test Card')).toBeInTheDocument();
    expect(screen.getByRole('link')).toBeInTheDocument();
  });
});