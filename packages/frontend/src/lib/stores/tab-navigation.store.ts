import { writable } from 'svelte/store';

export type TabType = 'swot' | 'matrix' | 'roadmap';

interface TabNavigationState {
  activeTab: TabType;
  businessPlanId: string | null;
}

function createTabNavigationStore() {
  const { subscribe, set, update } = writable<TabNavigationState>({
    activeTab: 'swot',
    businessPlanId: null
  });

  return {
    subscribe,
    
    // Initialiser avec l'onglet depuis l'URL
    initialize: (businessPlanId: string, initialTab: TabType = 'swot') => {
      set({
        activeTab: initialTab,
        businessPlanId
      });
    },
    
    // Changer d'onglet sans modifier l'URL
    setActiveTab: (tab: TabType) => {
      update(state => ({
        ...state,
        activeTab: tab
      }));
    },
    
    // Obtenir l'onglet actuel
    getActiveTab: (): TabType => {
      let currentTab: TabType = 'swot';
      subscribe(state => {
        currentTab = state.activeTab;
      })();
      return currentTab;
    },
    
    // Reset du store
    reset: () => {
      set({
        activeTab: 'swot',
        businessPlanId: null
      });
    }
  };
}

export const tabNavigationStore = createTabNavigationStore();