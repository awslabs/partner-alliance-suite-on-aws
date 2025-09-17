import { writable, derived } from 'svelte/store';
  import { t } from '$lib/utils/temp-i18n';

export interface ListState<T> {
  items: T[];
  loading: boolean;
  error: string | null;
  selectedItems: Set<string>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

export interface ListActions<T> {
  setItems: (items: T[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  selectItem: (id: string) => void;
  selectAll: () => void;
  clearSelection: () => void;
  updatePagination: (pagination: Partial<ListState<T>['pagination']>) => void;
  refresh: () => Promise<void>;
}

/**
 * Hook réutilisable pour la gestion des listes
 */
export function useListManagement<T extends { id: string }>(
  initialState?: Partial<ListState<T>>
) {
  const defaultState: ListState<T> = {
    items: [],
    loading: false,
    error: null,
    selectedItems: new Set(),
    pagination: {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
      hasNext: false,
      hasPrevious: false
    },
    ...initialState
  };

  const state = writable<ListState<T>>(defaultState);

  // Actions
  const actions: ListActions<T> = {
    setItems: (items: T[]) => {
      state.update(s => ({ ...s, items, error: null }));
    },

    setLoading: (loading: boolean) => {
      state.update(s => ({ ...s, loading }));
    },

    setError: (error: string | null) => {
      state.update(s => ({ ...s, error, loading: false }));
    },

    selectItem: (id: string) => {
      state.update(s => {
        const newSelection = new Set(s.selectedItems);
        if (newSelection.has(id)) {
          newSelection.delete(id);
        } else {
          newSelection.add(id);
        }
        return { ...s, selectedItems: newSelection };
      });
    },

    selectAll: () => {
      state.update(s => ({
        ...s,
        selectedItems: new Set(s.items.map(item => item.id))
      }));
    },

    clearSelection: () => {
      state.update(s => ({ ...s, selectedItems: new Set() }));
    },

    updatePagination: (pagination: Partial<ListState<T>['pagination']>) => {
      state.update(s => ({
        ...s,
        pagination: { ...s.pagination, ...pagination }
      }));
    },

    refresh: async () => {
      // Cette méthode sera surchargée par l'implémentation spécifique
      console.warn('refresh method should be implemented by the consumer');
    }
  };

  // Stores dérivés pour un accès facile
  const items = derived(state, $state => $state.items);
  const loading = derived(state, $state => $state.loading);
  const error = derived(state, $state => $state.error);
  const selectedItems = derived(state, $state => $state.selectedItems);
  const pagination = derived(state, $state => $state.pagination);

  // Computed values
  const hasSelection = derived(selectedItems, $selectedItems => $selectedItems.size > 0);
  const isAllSelected = derived(
    [items, selectedItems],
    ([$items, $selectedItems]) => $items.length > 0 && $selectedItems.size === $items.length
  );
  const isEmpty = derived(
    [items, loading],
    ([$items, $loading]) => !$loading && $items.length === 0
  );

  return {
    // State
    state,
    items,
    loading,
    error,
    selectedItems,
    pagination,
    
    // Computed
    hasSelection,
    isAllSelected,
    isEmpty,
    
    // Actions
    ...actions
  };
}

/**
 * Hook pour la gestion des confirmations de suppression
 */
export function useDeleteConfirmation<T extends { id: string }>(
  getConfirmMessage: (item: T) => string,
  onDelete: (id: string) => Promise<void>
) {
  return {
    confirmDelete: async (item: T) => {
      const confirmed = confirm(getConfirmMessage(item));
      if (confirmed) {
        await onDelete(item.id);
      }
    }
  };
}

/**
 * Hook pour la navigation dans les listes
 */
export function useListNavigation<T extends { id: string }>(
  basePath: string
) {
  return {
    goToCreate: () => {
      window.location.href = `${basePath}/create`;
    },
    
    goToView: (item: T) => {
      window.location.href = `${basePath}/${item.id}`;
    },
    
    goToEdit: (item: T) => {
      window.location.href = `${basePath}/${item.id}/edit`;
    }
  };
}