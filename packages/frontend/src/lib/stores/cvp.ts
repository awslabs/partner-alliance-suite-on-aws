import { writable, derived, get } from 'svelte/store';
import { cvpService } from '$lib/services/cvp.service';
import type { CVP, CreateCVPRequest, UpdateCVPRequest, CVPStatus } from '$lib/types/domains.types';
import { logger } from '$lib/utils/logger';
import { _ } from '$lib/i18n';

// ============================================================================
// TYPES POUR LE STORE CVP
// ============================================================================

export interface CVPStore {
  items: CVP[];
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
    status: CVPStatus | '';
  };
}

export interface CVPOperations {
  creating: boolean;
  updating: boolean;
  deleting: boolean;
  loadingMetadata: boolean;
}

export interface CVPStats {
  total: number;
  active: number;
  draft: number;
  inactive: number;
  archived: number;
}

// ============================================================================
// STORES PRINCIPAUX
// ============================================================================

// Store principal des CVP
export const cvpStore = writable<CVPStore>({
  items: [],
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
    status: ''
  }
});

// Store des opérations en cours
export const cvpOperations = writable<CVPOperations>({
  creating: false,
  updating: false,
  deleting: false,
  loadingMetadata: false
});

// Store de la CVP sélectionnée
export const selectedCVP = writable<CVP | null>(null);

// Store des statistiques
export const cvpStats = writable<CVPStats | null>(null);

// ============================================================================
// STORES DÉRIVÉS
// ============================================================================

// CVP filtrées selon les critères
export const filteredCVPs = derived(
  cvpStore,
  ($cvpStore: any) => {
    let filtered = [...$cvpStore.items];

    // Filtrage par recherche
    if ($cvpStore.filters.search) {
      const searchTerm = $cvpStore.filters.search.toLowerCase();
      filtered = filtered.filter(cvp =>
        cvp.title.toLowerCase().includes(searchTerm)
      );
    }

    // Filtrage par statut
    if ($cvpStore.filters.status) {
      filtered = filtered.filter(cvp => cvp.status === $cvpStore.filters.status);
    }

    return filtered;
  }
);

// ============================================================================
// ACTIONS
// ============================================================================

export const cvpActions = {
  /**
   * Charger les CVP avec pagination
   */
  async loadCVPs(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }) {
    cvpStore.update(store => ({ ...store, loading: true, error: null }));

    try {
      const response = await cvpService.getCVPs(params);
      
      if (response.success) {
        cvpStore.update(store => ({
          ...store,
          items: response.data || [],
          loading: false,
          pagination: response.pagination || store.pagination
        }));
      } else {
        throw new Error(response.error || "Translation: domains.cvp.general.erreurLorsDuChargementDes_");
      }
    } catch (error: any) {
      logger.error('Erreur chargement CVP', error);
      cvpStore.update(store => ({
        ...store,
        loading: false,
        error: error.message || "Translation: domains.cvp.general.erreurLorsDuChargementDes_"
      }));
    }
  },

  /**
   * Charger une CVP spécifique
   */
  async loadCVP(id: string): Promise<CVP | null> {
    cvpOperations.update(ops => ({ ...ops, loadingMetadata: true }));

    try {
      const response = await cvpService.getCVP(id);
      
      if (response.success && response.data) {
        selectedCVP.set(response.data);
        return response.data;
      } else {
        throw new Error(response.message || 'CVP non trouvée');
      }
    } catch (error: any) {
      logger.error("Erreur chargement CVP ${id}:", error);
      selectedCVP.set(null);
      throw error;
    } finally {
      cvpOperations.update(ops => ({ ...ops, loadingMetadata: false }));
    }
  },

  /**
   * Créer une nouvelle CVP
   */
  async createCVP(data: CreateCVPRequest): Promise<CVP | null> {
    cvpOperations.update(ops => ({ ...ops, creating: true }));

    try {
      const response = await cvpService.createCVP(data);
      
      if (response.success && response.data) {
        // Ajouter la nouvelle CVP à la liste
        cvpStore.update(store => ({
          ...store,
          items: [response.data, ...store.items],
          pagination: {
            ...store.pagination,
            total: store.pagination.total + 1
          }
        }));

        return response.data;
      } else {
        throw new Error(response.message || 'Erreur lors de la création de la CVP');
      }
    } catch (error: any) {
      logger.error('Erreur création CVP', error);
      throw error;
    } finally {
      cvpOperations.update(ops => ({ ...ops, creating: false }));
    }
  },

  /**
   * Mettre à jour une CVP
   */
  async updateCVP(id: string, data: UpdateCVPRequest): Promise<CVP | null> {
    cvpOperations.update(ops => ({ ...ops, updating: true }));

    try {
      const response = await cvpService.updateCVP(id, data);
      
      if (response.success && response.data) {
        // Mettre à jour la CVP dans la liste
        cvpStore.update(store => ({
          ...store,
          items: store.items.map(cvp => 
            cvp.id === id ? response.data : cvp
          )
        }));

        // Mettre à jour la CVP sélectionnée si c'est la même
        selectedCVP.update(current => 
          current?.id === id ? response.data : current
        );

        return response.data;
      } else {
        throw new Error(response.message || 'Erreur lors de la mise à jour de la CVP');
      }
    } catch (error: any) {
      logger.error("Erreur mise à jour CVP ${id}:", error);
      throw error;
    } finally {
      cvpOperations.update(ops => ({ ...ops, updating: false }));
    }
  },

  /**
   * Supprimer une CVP
   */
  async deleteCVP(id: string): Promise<void> {
    cvpOperations.update(ops => ({ ...ops, deleting: true }));

    try {
      const response = await cvpService.deleteCVP(id);
      
      if (response.success) {
        // Retirer la CVP de la liste
        cvpStore.update(store => ({
          ...store,
          items: store.items.filter(cvp => cvp.id !== id),
          pagination: {
            ...store.pagination,
            total: Math.max(0, store.pagination.total - 1)
          }
        }));

        // Nettoyer la CVP sélectionnée si c'est celle supprimée
        selectedCVP.update(current => 
          current?.id === id ? null : current
        );
      } else {
        throw new Error(response.message || 'Erreur lors de la suppression de la CVP');
      }
    } catch (error: any) {
      logger.error("Erreur suppression CVP ${id}:", error);
      throw error;
    } finally {
      cvpOperations.update(ops => ({ ...ops, deleting: false }));
    }
  },

  /**
   * Charger les statistiques
   */
  async loadStats() {
    try {
      const response = await cvpService.getCVPStats();
      
      if (response.success && response.data) {
        cvpStats.set(response.data);
      }
    } catch (error: any) {
      logger.error('Erreur chargement statistiques CVP', error);
    }
  },

  /**
   * Changer de page
   */
  async changePage(page: number) {
    cvpStore.update(store => ({
      ...store,
      pagination: { ...store.pagination, page }
    }));

    const currentStore = await new Promise<CVPStore>(resolve => {
      const unsubscribe = cvpStore.subscribe(store => {
        unsubscribe();
        resolve(store);
      });
    });

    await this.loadCVPs({
      page,
      limit: currentStore.pagination.limit,
      search: currentStore.filters.search || undefined,
      status: currentStore.filters.status || undefined
    });
  },

  /**
   * Changer la limite par page
   */
  async changeLimit(limit: number) {
    cvpStore.update(store => ({
      ...store,
      pagination: { ...store.pagination, limit, page: 1 }
    }));

    const currentStore = await new Promise<CVPStore>(resolve => {
      const unsubscribe = cvpStore.subscribe(store => {
        unsubscribe();
        resolve(store);
      });
    });

    await this.loadCVPs({
      page: 1,
      limit,
      search: currentStore.filters.search || undefined,
      status: currentStore.filters.status || undefined
    });
  },

  /**
   * Appliquer des filtres
   */
  async applyFilters(filters: { search?: string; status?: CVPStatus | '' }) {
    cvpStore.update(store => ({
      ...store,
      filters: { ...store.filters, ...filters },
      pagination: { ...store.pagination, page: 1 }
    }));

    await this.loadCVPs({
      page: 1,
      limit: 10,
      search: filters.search || undefined,
      status: filters.status || undefined
    });
  },

  /**
   * Réinitialiser les filtres
   */
  async resetFilters() {
    cvpStore.update(store => ({
      ...store,
      filters: { search: '', status: '' },
      pagination: { ...store.pagination, page: 1 }
    }));

    await this.loadCVPs({ page: 1, limit: 10 });
  }
};