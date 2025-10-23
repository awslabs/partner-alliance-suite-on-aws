import { get } from 'svelte/store';
import { tabNavigationStore } from './tab-navigation.store';
import { describe, beforeEach, it, expect } from 'vitest';

describe('TabNavigationStore', () => {
  beforeEach(() => {
    tabNavigationStore.reset();
  });

  it('should initialize with default values', () => {
    const state = get(tabNavigationStore);
    expect(state.activeTab).toBe('swot');
    expect(state.businessPlanId).toBeNull();
  });

  it('should initialize with provided values', () => {
    tabNavigationStore.initialize('test-id', 'matrix');
    const state = get(tabNavigationStore);
    
    expect(state.activeTab).toBe('matrix');
    expect(state.businessPlanId).toBe('test-id');
  });

  it('should update active tab', () => {
    tabNavigationStore.initialize('test-id', 'swot');
    tabNavigationStore.setActiveTab('roadmap');
    
    const state = get(tabNavigationStore);
    expect(state.activeTab).toBe('roadmap');
    expect(state.businessPlanId).toBe('test-id');
  });

  it('should reset to default values', () => {
    tabNavigationStore.initialize('test-id', 'matrix');
    tabNavigationStore.reset();
    
    const state = get(tabNavigationStore);
    expect(state.activeTab).toBe('swot');
    expect(state.businessPlanId).toBeNull();
  });

  it('should get current active tab', () => {
    tabNavigationStore.initialize('test-id', 'matrix');
    const activeTab = tabNavigationStore.getActiveTab();
    
    expect(activeTab).toBe('matrix');
  });
});