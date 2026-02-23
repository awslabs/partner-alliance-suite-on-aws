import { writable, derived, get } from 'svelte/store';
import { browser } from '$app/environment';
import type {
  CustomerReference,
  CreateCustomerReferenceRequest,
  UpdateCustomerReferenceRequest
} from '$lib/types/domains.types';
import type { PaginatedResponse } from '$lib/types/api.types';
import { customerReferencesService } from '$lib/services/customer-references.service';
import { logger } from '$lib/utils/logger';
import { _, t } from '$lib/i18n';

// Types pour l'état du store
interface CustomerReferencesState {
  items: CustomerReference[];
  currentItem: CustomerReference | null;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
  filters: {
    search: string;
    industry: string;
    sortBy: string;
    sortOrder: 'asc' | 'desc';
  };
  stats: {
    total: number;
    active: number;
    byIndustry: Record<string, number>;
    byStatus: Record<string, number>;
    recentlyAdded: number;
  } | null;
}

// État initial
const initialState: CustomerReferencesState = {
  items: [],
  currentItem: null,
  loading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false
  },
  filters: {
    search: '',
    industry: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  },
  stats: null
};

// Store principal
export const customerReferencesStore = writable<CustomerReferencesState>(initialState);

// Stores dérivés
export const customerReferences = derived(customerReferencesStore, $store => $store.items);
export const currentCustomerReference = derived(customerReferencesStore, $store => $store.currentItem);
export const customerReferencesLoading = derived(customerReferencesStore, $store => $store.loading);
export const customerReferencesError = derived(customerReferencesStore, $store => $store.error);
export const customerReferencesPagination = derived(customerReferencesStore, $store => $store.pagination);
export const customerReferencesFilters = derived(customerReferencesStore, $store => $store.filters);
export const customerReferencesStats = derived(customerReferencesStore, $store => $store.stats);

/**
 * Actions du store Customer References
 */
export const customerReferencesActions = {
  /**
   * Charger les références clients
   */
  async loadCustomerReferences(params?: {
    page?: number;
    limit?: number;
    search?: string;
    industry?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<void> {
    if (!browser) return;

    customerReferencesStore.update(state => ({
      ...state,
      loading: true,
      error: null
    }));

    try {
      const currentState = get(customerReferencesStore);
      const requestParams = {
        ...currentState.filters,
        ...currentState.pagination,
        ...params
      };

      const response: any = await customerReferencesService.getCustomerReferences(requestParams);

      // Gérer les différentes structures de réponse possibles
      let items: CustomerReference[] = [];
      let pagination = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrevious: false
      };

      if (response) {
        // Structure PaginatedResponse: {items: [...], page: 1, limit: 10, total: 2, hasNext: false, hasPrevious: false}
        if (response.items && Array.isArray(response.items)) {
          items = response.items;
          pagination = {
            page: response.page || 1,
            limit: response.limit || 10,
            total: response.total || 0,
            totalPages: Math.ceil((response.total || 0) / (response.limit || 10)),
            hasNext: response.hasNext || false,
            hasPrevious: response.hasPrevious || false
          };
        }
        // Structure API: {success: true, data: [...], pagination: {...}}
        else if (response.success && response.data && Array.isArray(response.data)) {
          items = response.data;
          if (response.pagination) {
            pagination = {
              page: response.pagination.page || 1,
              limit: response.pagination.limit || 10,
              total: response.pagination.total || 0,
              totalPages: response.pagination.totalPages || Math.ceil((response.pagination.total || 0) / (response.pagination.limit || 10)),
              hasNext: response.pagination.hasNext || false,
              hasPrevious: response.pagination.hasPrevious || false
            };
          } else {
            pagination = {
              page: 1,
              limit: response.data.length,
              total: response.data.length,
              totalPages: 1,
              hasNext: false,
              hasPrevious: false
            };
          }
        }
        // Structure directe si response est un tableau (fallback)
        else if (Array.isArray(response)) {
          items = response;
          pagination = {
            page: 1,
            limit: response.length,
            total: response.length,
            totalPages: 1,
            hasNext: false,
            hasPrevious: false
          };
        }
      }

      logger.debug("Data info");

      customerReferencesStore.update(state => ({
        ...state,
        items,
        loading: false,
        pagination,
        filters: {
          ...state.filters,
          ...params
        }
      }));
    } catch (error: any) {
      logger.error(get(t)('states.erreurChargementReferencesClients'), error);
      customerReferencesStore.update(state => ({
        ...state,
        items: Array.isArray(state.items) ? state.items : [],
        loading: false,
        error: error.message || get(t)('states.erreurLorsDuChargementDesReferencesClients')
      }));
    }
  },

  /**
   * Charger une référence client spécifique
   */
  async loadCustomerReference(id: string): Promise<void> {
    if (!browser) return;

    customerReferencesStore.update(state => ({
      ...state,
      loading: true,
      error: null
    }));

    try {
      const response = await customerReferencesService.getCustomerReference(id);

      customerReferencesStore.update(state => ({
        ...state,
        currentItem: response.data,
        loading: false
      }));
    } catch (error: any) {
      logger.error("Erreur chargement référence client ${id}:", error);
      customerReferencesStore.update(state => ({
        ...state,
        loading: false,
        error: error.message || get(t)('states.erreurLorsDuChargementDeLaReferenceClient')
      }));
    }
  },

  /**
   * Créer une nouvelle référence client
   */
  async createCustomerReference(data: CreateCustomerReferenceRequest): Promise<CustomerReference | null> {
    if (!browser) return null;

    customerReferencesStore.update(state => ({
      ...state,
      loading: true,
      error: null
    }));

    try {
      const response = await customerReferencesService.createCustomerReference(data);

      customerReferencesStore.update(state => ({
        ...state,
        items: [response.data, ...(Array.isArray(state.items) ? state.items : [])],
        loading: false,
        pagination: {
          ...state.pagination,
          total: state.pagination.total + 1
        }
      }));

      return response.data;
    } catch (error: any) {
      logger.error(get(t)('states.erreurCreationReferenceClient'), error);
      customerReferencesStore.update(state => ({
        ...state,
        loading: false,
        error: error.message || get(t)('states.erreurLorsDeLaCreationDeLaReferenceClient')
      }));
      return null;
    }
  },

  /**
   * Mettre à jour une référence client
   */
  async updateCustomerReference(id: string, data: UpdateCustomerReferenceRequest): Promise<CustomerReference | null> {
    if (!browser) return null;

    customerReferencesStore.update(state => ({
      ...state,
      loading: true,
      error: null
    }));

    try {
      const response = await customerReferencesService.updateCustomerReference(id, data);

      customerReferencesStore.update(state => ({
        ...state,
        items: Array.isArray(state.items) ? state.items.map(item =>
          item.id === id ? response.data : item
        ) : [response.data],
        currentItem: state.currentItem?.id === id ? response.data : state.currentItem,
        loading: false
      }));

      return response.data;
    } catch (error: any) {
      logger.error("Erreur mise à jour référence client ${id}:", error);
      customerReferencesStore.update(state => ({
        ...state,
        loading: false,
        error: error.message || get(t)('states.erreurLorsDeLaMiseAJourDeLaReferenceClient')
      }));
      return null;
    }
  },

  /**
   * Supprimer une référence client
   */
  async deleteCustomerReference(id: string): Promise<boolean> {
    if (!browser) return false;

    customerReferencesStore.update(state => ({
      ...state,
      loading: true,
      error: null
    }));

    try {
      await customerReferencesService.deleteCustomerReference(id);

      customerReferencesStore.update(state => ({
        ...state,
        items: Array.isArray(state.items) ? state.items.filter(item => item.id !== id) : [],
        currentItem: state.currentItem?.id === id ? null : state.currentItem,
        loading: false,
        pagination: {
          ...state.pagination,
          total: Math.max(0, state.pagination.total - 1)
        }
      }));

      return true;
    } catch (error: any) {
      logger.error("Erreur suppression référence client ${id}:", error);
      customerReferencesStore.update(state => ({
        ...state,
        loading: false,
        error: error.message || get(t)('states.erreurLorsDeLaSuppressionDeLaReferenceClient')
      }));
      return false;
    }
  },

  /**
   * Rechercher des références clients
   */
  async searchCustomerReferences(query: string, filters?: {
    industry?: string;
    services?: string[];
  }): Promise<void> {
    if (!browser) return;

    customerReferencesStore.update(state => ({
      ...state,
      loading: true,
      error: null,
      filters: {
        ...state.filters,
        search: query
      }
    }));

    try {
      const response: any = await customerReferencesService.searchCustomerReferences(query, filters);

      // Gérer les différentes structures de réponse possibles
      let items: CustomerReference[] = [];
      let pagination = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrevious: false
      };

      if (response) {
        // Structure PaginatedResponse: {items: [...], page: 1, limit: 10, total: 2, hasNext: false, hasPrevious: false}
        if (response.items && Array.isArray(response.items)) {
          items = response.items;
          pagination = {
            page: response.page || 1,
            limit: response.limit || 10,
            total: response.total || 0,
            totalPages: Math.ceil((response.total || 0) / (response.limit || 10)),
            hasNext: response.hasNext || false,
            hasPrevious: response.hasPrevious || false
          };
        }
        // Structure API: {success: true, data: [...], pagination: {...}}
        else if (response.success && response.data && Array.isArray(response.data)) {
          items = response.data;
          if (response.pagination) {
            pagination = {
              page: response.pagination.page || 1,
              limit: response.pagination.limit || 10,
              total: response.pagination.total || 0,
              totalPages: response.pagination.totalPages || Math.ceil((response.pagination.total || 0) / (response.pagination.limit || 10)),
              hasNext: response.pagination.hasNext || false,
              hasPrevious: response.pagination.hasPrevious || false
            };
          }
        }
      }

      customerReferencesStore.update(state => ({
        ...state,
        items,
        loading: false,
        pagination
      }));
    } catch (error: any) {
      logger.error(get(t)('states.erreurRechercheReferencesClients'), error);
      customerReferencesStore.update(state => ({
        ...state,
        items: Array.isArray(state.items) ? state.items : [],
        loading: false,
        error: error.message || get(t)('states.erreurLorsDeLaRecherche')
      }));
    }
  },

  /**
   * Charger les statistiques
   */
  async loadStats(): Promise<void> {
    if (!browser) return;

    try {
      const response = await customerReferencesService.getCustomerReferencesStats();

      customerReferencesStore.update(state => ({
        ...state,
        stats: {
          total: (response.data as any).total || 0,
          active: (response.data as any).active || 0,
          byIndustry: (response.data as any).byIndustry || {},
          byStatus: (response.data as any).byStatus || {},
          recentlyAdded: (response.data as any).recentlyAdded || 0
        }
      }));
    } catch (error: any) {
      logger.error(get(t)('states.erreurChargementStatistiques'), error);
      // Ne pas mettre à jour l'erreur globale pour les stats
    }
  },

  /**
   * Mettre à jour les filtres
   */
  updateFilters(filters: Partial<CustomerReferencesState['filters']>): void {
    customerReferencesStore.update(state => ({
      ...state,
      filters: {
        ...state.filters,
        ...filters
      }
    }));
  },

  /**
   * Changer de page
   */
  async changePage(page: number): Promise<void> {
    const currentState = get(customerReferencesStore);
    await this.loadCustomerReferences({
      ...currentState.filters,
      page
    });
  },

  /**
   * Changer la limite par page
   */
  async changeLimit(limit: number): Promise<void> {
    const currentState = get(customerReferencesStore);
    await this.loadCustomerReferences({
      ...currentState.filters,
      page: 1, // Reset à la première page
      limit
    });
  },

  /**
   * Réinitialiser les filtres
   */
  async resetFilters(): Promise<void> {
    customerReferencesStore.update(state => ({
      ...state,
      filters: initialState.filters
    }));

    await this.loadCustomerReferences();
  },

  /**
   * Actualiser les données
   */
  async refresh(): Promise<void> {
    const currentState = get(customerReferencesStore);
    await this.loadCustomerReferences({
      ...currentState.filters,
      page: currentState.pagination.page,
      limit: currentState.pagination.limit
    });
  },

  /**
   * Effacer les erreurs
   */
  clearError(): void {
    customerReferencesStore.update(state => ({
      ...state,
      error: null
    }));
  },

  /**
   * Effacer l'élément courant
   */
  clearCurrentItem(): void {
    customerReferencesStore.update(state => ({
      ...state,
      currentItem: null
    }));
  },

  /**
   * Exporter les données
   */
  async exportData(format: 'csv' | 'xlsx' = 'csv'): Promise<void> {
    if (!browser) return;

    try {
      const blob = await customerReferencesService.exportCustomerReferences(format);

      // Créer un lien de téléchargement
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `customer-references.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      logger.error(get(t)('states.erreurExport'), error);
      customerReferencesStore.update(state => ({
        ...state,
        error: error.message || "Translation: domains.customerReferences.general.erreurLorsDeLExport"
      }));
    }
  }
};

// Initialisation automatique si on est dans le navigateur
if (browser) {
  // Charger les données initiales et les stats
  customerReferencesActions.loadCustomerReferences();
  customerReferencesActions.loadStats();
}