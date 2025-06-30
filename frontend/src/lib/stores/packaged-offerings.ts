import { writable, derived, get } from 'svelte/store';
import { browser } from '$app/environment';
import type { 
  PackagedOffering, 
  CreatePackagedOfferingRequest, 
  UpdatePackagedOfferingRequest 
} from '$lib/types/domains.types';
import type { PaginatedResponse } from '$lib/types/api.types';
import { packagedOfferingsService } from '$lib/services/packaged-offerings.service';

// Types pour l'état du store
interface PackagedOfferingsState {
  items: PackagedOffering[];
  currentItem: PackagedOffering | null;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    search: string;
    status: string;
    category: string;
    deliveryMethod: string;
    sortBy: string;
    sortOrder: 'asc' | 'desc';
  };
  stats: {
    total: number;
    active: number;
    byCategory: Record<string, number>;
    byStatus: Record<string, number>;
    byDeliveryMethod: Record<string, number>;
  } | null;
}

// État initial
const initialState: PackagedOfferingsState = {
  items: [],
  currentItem: null,
  loading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  },
  filters: {
    search: '',
    status: '',
    category: '',
    deliveryMethod: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  },
  stats: null
};

// Store principal
export const packagedOfferingsStore = writable<PackagedOfferingsState>(initialState);

// Stores dérivés
export const packagedOfferings = derived(packagedOfferingsStore, $store => $store.items);
export const currentPackagedOffering = derived(packagedOfferingsStore, $store => $store.currentItem);
export const packagedOfferingsLoading = derived(packagedOfferingsStore, $store => $store.loading);
export const packagedOfferingsError = derived(packagedOfferingsStore, $store => $store.error);
export const packagedOfferingsPagination = derived(packagedOfferingsStore, $store => $store.pagination);
export const packagedOfferingsFilters = derived(packagedOfferingsStore, $store => $store.filters);
export const packagedOfferingsStats = derived(packagedOfferingsStore, $store => $store.stats);

/**
 * Actions du store Packaged Offerings
 */
export const packagedOfferingsActions = {
  /**
   * Charger les offres packagées
   */
  async loadPackagedOfferings(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    category?: string;
    deliveryMethod?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<void> {
    if (!browser) return;

    packagedOfferingsStore.update(state => ({ 
      ...state, 
      loading: true, 
      error: null 
    }));

    try {
      const currentState = get(packagedOfferingsStore);
      const requestParams = {
        ...currentState.filters,
        ...currentState.pagination,
        ...params
      };

      const response: any = await packagedOfferingsService.getPackagedOfferings(requestParams);

      // Gérer les différentes structures de réponse possibles
      let items: PackagedOffering[] = [];
      let pagination = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
      };

      if (response) {
        // Structure API actuelle: {success: true, data: [...], pagination: {...}}
        if (response.success && response.data && Array.isArray(response.data)) {
          items = response.data;
          if (response.pagination) {
            pagination = {
              page: response.pagination.page || 1,
              limit: response.pagination.limit || 10,
              total: response.pagination.total || 0,
              totalPages: response.pagination.totalPages || Math.ceil((response.pagination.total || 0) / (response.pagination.limit || 10))
            };
          } else {
            pagination = {
              page: 1,
              limit: response.data.length,
              total: response.data.length,
              totalPages: 1
            };
          }
        }
        // Structure standard PaginatedResponse du frontend (fallback)
        else if (response.items && Array.isArray(response.items)) {
          items = response.items;
          pagination = {
            page: response.page || 1,
            limit: response.limit || 10,
            total: response.total || 0,
            totalPages: Math.ceil((response.total || 0) / (response.limit || 10))
          };
        }
        // Structure directe si response est un tableau (fallback)
        else if (Array.isArray(response)) {
          items = response;
          pagination = {
            page: 1,
            limit: response.length,
            total: response.length,
            totalPages: 1
          };
        }
      }

      console.log('📊 Données reçues:', {
        responseType: typeof response,
        hasSuccess: response?.success,
        hasData: response?.data ? 'oui' : 'non',
        dataType: Array.isArray(response?.data) ? 'array' : typeof response?.data,
        dataLength: Array.isArray(response?.data) ? response.data.length : 'N/A',
        hasPagination: response?.pagination ? 'oui' : 'non',
        itemsExtracted: items.length,
        paginationExtracted: pagination
      });

      packagedOfferingsStore.update(state => ({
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
      console.error('Erreur chargement offres packagées:', error);
      packagedOfferingsStore.update(state => ({
        ...state,
        loading: false,
        error: error.message || 'Erreur lors du chargement des offres packagées'
      }));
    }
  },

  /**
   * Charger une offre packagée spécifique
   */
  async loadPackagedOffering(id: string): Promise<void> {
    if (!browser) return;

    packagedOfferingsStore.update(state => ({ 
      ...state, 
      loading: true, 
      error: null 
    }));

    try {
      const response = await packagedOfferingsService.getPackagedOffering(id);
      
      // Gérer la structure de réponse API: {success: true, data: {...}}
      let currentItem: PackagedOffering | null = null;
      if (response) {
        if (response.success && response.data) {
          currentItem = response.data;
        } else if (response.data) {
          // Fallback pour structure ApiResponse standard
          currentItem = response.data;
        }
      }
      
      packagedOfferingsStore.update(state => ({
        ...state,
        currentItem,
        loading: false
      }));
    } catch (error: any) {
      console.error(`Erreur chargement offre packagée ${id}:`, error);
      packagedOfferingsStore.update(state => ({
        ...state,
        loading: false,
        error: error.message || 'Erreur lors du chargement de l\'offre packagée'
      }));
    }
  },

  /**
   * Créer une nouvelle offre packagée
   */
  async createPackagedOffering(data: CreatePackagedOfferingRequest): Promise<PackagedOffering | null> {
    if (!browser) return null;

    packagedOfferingsStore.update(state => ({ 
      ...state, 
      loading: true, 
      error: null 
    }));

    try {
      const response = await packagedOfferingsService.createPackagedOffering(data);
      
      // Gérer la structure de réponse API: {success: true, data: {...}}
      let newItem: PackagedOffering | null = null;
      if (response) {
        if (response.success && response.data) {
          newItem = response.data;
        } else if (response.data) {
          // Fallback pour structure ApiResponse standard
          newItem = response.data;
        }
      }

      if (newItem) {
        packagedOfferingsStore.update(state => ({
          ...state,
          items: [newItem!, ...state.items],
          loading: false,
          pagination: {
            ...state.pagination,
            total: state.pagination.total + 1
          }
        }));
      } else {
        packagedOfferingsStore.update(state => ({
          ...state,
          loading: false
        }));
      }

      return newItem;
    } catch (error: any) {
      console.error('Erreur création offre packagée:', error);
      packagedOfferingsStore.update(state => ({
        ...state,
        loading: false,
        error: error.message || 'Erreur lors de la création de l\'offre packagée'
      }));
      return null;
    }
  },

  /**
   * Mettre à jour une offre packagée
   */
  async updatePackagedOffering(id: string, data: UpdatePackagedOfferingRequest): Promise<PackagedOffering | null> {
    if (!browser) return null;

    packagedOfferingsStore.update(state => ({ 
      ...state, 
      loading: true, 
      error: null 
    }));

    try {
      const response = await packagedOfferingsService.updatePackagedOffering(id, data);
      
      // Gérer la structure de réponse API: {success: true, data: {...}}
      let updatedItem: PackagedOffering | null = null;
      if (response) {
        if (response.success && response.data) {
          updatedItem = response.data;
        } else if (response.data) {
          // Fallback pour structure ApiResponse standard
          updatedItem = response.data;
        }
      }

      if (updatedItem) {
        packagedOfferingsStore.update(state => ({
          ...state,
          items: state.items.map(item =>
            item.id === id ? updatedItem! : item
          ),
          currentItem: state.currentItem?.id === id ? updatedItem : state.currentItem,
          loading: false
        }));

        console.log('✅ Store mis à jour avec:', updatedItem);
      } else {
        packagedOfferingsStore.update(state => ({
          ...state,
          loading: false
        }));
      }

      return updatedItem;
    } catch (error: any) {
      console.error(`Erreur mise à jour offre packagée ${id}:`, error);
      packagedOfferingsStore.update(state => ({
        ...state,
        loading: false,
        error: error.message || 'Erreur lors de la mise à jour de l\'offre packagée'
      }));
      return null;
    }
  },

  /**
   * Supprimer une offre packagée
   */
  async deletePackagedOffering(id: string): Promise<boolean> {
    if (!browser) return false;

    packagedOfferingsStore.update(state => ({ 
      ...state, 
      loading: true, 
      error: null 
    }));

    try {
      await packagedOfferingsService.deletePackagedOffering(id);
      
      packagedOfferingsStore.update(state => ({
        ...state,
        items: state.items.filter(item => item.id !== id),
        currentItem: state.currentItem?.id === id ? null : state.currentItem,
        loading: false,
        pagination: {
          ...state.pagination,
          total: Math.max(0, state.pagination.total - 1)
        }
      }));

      return true;
    } catch (error: any) {
      console.error(`Erreur suppression offre packagée ${id}:`, error);
      packagedOfferingsStore.update(state => ({
        ...state,
        loading: false,
        error: error.message || 'Erreur lors de la suppression de l\'offre packagée'
      }));
      return false;
    }
  },

  /**
   * Rechercher des offres packagées
   */
  async searchPackagedOfferings(query: string, filters?: {
    status?: string;
    category?: string;
    deliveryMethod?: string;
  }): Promise<void> {
    if (!browser) return;

    packagedOfferingsStore.update(state => ({ 
      ...state, 
      loading: true, 
      error: null,
      filters: {
        ...state.filters,
        search: query
      }
    }));

    try {
      const response = await packagedOfferingsService.searchPackagedOfferings(query, filters);
      
      // Gérer les différentes structures de réponse possibles
      let items: PackagedOffering[] = [];
      let pagination = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
      };

      if (response) {
        // Structure API actuelle: {success: true, data: [...], pagination: {...}}
        if (response.success && response.data && Array.isArray(response.data)) {
          items = response.data;
          if (response.pagination) {
            pagination = {
              page: response.pagination.page || 1,
              limit: response.pagination.limit || 10,
              total: response.pagination.total || 0,
              totalPages: response.pagination.totalPages || Math.ceil((response.pagination.total || 0) / (response.pagination.limit || 10))
            };
          } else {
            pagination = {
              page: 1,
              limit: response.data.length,
              total: response.data.length,
              totalPages: 1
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
            totalPages: 1
          };
        }
      }

      packagedOfferingsStore.update(state => ({
        ...state,
        items,
        loading: false,
        pagination
      }));
    } catch (error: any) {
      console.error('Erreur recherche offres packagées:', error);
      packagedOfferingsStore.update(state => ({
        ...state,
        loading: false,
        error: error.message || 'Erreur lors de la recherche'
      }));
    }
  },

  /**
   * Charger les statistiques
   */
  async loadStats(): Promise<void> {
    if (!browser) return;

    try {
      const response = await packagedOfferingsService.getPackagedOfferingsStats();
      
      // Gérer la structure de réponse API: {success: true, data: {...}}
      let stats = null;
      if (response) {
        if (response.success && response.data) {
          stats = response.data;
        } else if (response.data) {
          // Fallback pour structure ApiResponse standard
          stats = response.data;
        }
      }
      
      packagedOfferingsStore.update(state => ({
        ...state,
        stats
      }));
    } catch (error: any) {
      console.error('Erreur chargement statistiques:', error);
      // Ne pas mettre à jour l'erreur globale pour les stats
    }
  },

  /**
   * Mettre à jour les filtres
   */
  updateFilters(filters: Partial<PackagedOfferingsState['filters']>): void {
    packagedOfferingsStore.update(state => ({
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
    const currentState = get(packagedOfferingsStore);
    await this.loadPackagedOfferings({
      ...currentState.filters,
      page
    });
  },

  /**
   * Changer la limite par page
   */
  async changeLimit(limit: number): Promise<void> {
    const currentState = get(packagedOfferingsStore);
    await this.loadPackagedOfferings({
      ...currentState.filters,
      page: 1, // Reset à la première page
      limit
    });
  },

  /**
   * Réinitialiser les filtres
   */
  async resetFilters(): Promise<void> {
    packagedOfferingsStore.update(state => ({
      ...state,
      filters: initialState.filters
    }));
    
    await this.loadPackagedOfferings();
  },

  /**
   * Actualiser les données
   */
  async refresh(): Promise<void> {
    const currentState = get(packagedOfferingsStore);
    await this.loadPackagedOfferings({
      ...currentState.filters,
      page: currentState.pagination.page,
      limit: currentState.pagination.limit
    });
  },

  /**
   * Effacer les erreurs
   */
  clearError(): void {
    packagedOfferingsStore.update(state => ({ 
      ...state, 
      error: null 
    }));
  },

  /**
   * Effacer l'élément courant
   */
  clearCurrentItem(): void {
    packagedOfferingsStore.update(state => ({ 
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
      const blob = await packagedOfferingsService.exportPackagedOfferings(format);
      
      // Créer un lien de téléchargement
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `packaged-offerings.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      console.error('Erreur export:', error);
      packagedOfferingsStore.update(state => ({
        ...state,
        error: error.message || 'Erreur lors de l\'export'
      }));
    }
  }
};

// Initialisation automatique si on est dans le navigateur
if (browser) {
  // Charger les données initiales et les stats
  packagedOfferingsActions.loadPackagedOfferings();
  packagedOfferingsActions.loadStats();
}