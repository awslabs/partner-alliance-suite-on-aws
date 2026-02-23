import { writable, derived, get } from 'svelte/store';
import type {
  APNDesignation,
  CreateAPNDesignationRequest,
  UpdateAPNDesignationRequest,
  APNDesignationType,
  APNDesignationStatus
} from '$lib/types/domains.types';
import {
  APN_DESIGNATION_TYPES,
  APN_DESIGNATION_STATUSES,
  AVAILABLE_DESIGNATIONS
} from '$lib/types/domains.types';
import type { PaginatedResponse } from '$lib/types/api.types';
import { apnDesignationsService } from '$lib/services/apn-designations.service';
import { logger } from '$lib/utils/logger';

// Helper function to get translation
const getTranslation = (key: string): string => {
  // For now, return the key as fallback until i18n is properly set up
  return key;
};

// ============================================================================
// TYPES INTERNES DU STORE
// ============================================================================

interface ApnDesignationsState {
  items: APNDesignation[];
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
    statut?: APNDesignationStatus;
    type?: APNDesignationType;
  };
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

interface ApnDesignationsStats {
  total: number;
  passees: number;
  enCours: number;
  aRenouveler: number;
  byType: Record<string, number>;
  byStatut: Record<string, number>;
}

interface ApnDesignationsMetadata {
  types: { value: APNDesignationType; label: string }[];
  statuses: { value: APNDesignationStatus; label: string; color: string; description: string }[];
  availableDesignations: Record<APNDesignationType, string[]>;
}

// ============================================================================
// ÉTAT INITIAL
// ============================================================================

const initialState: ApnDesignationsState = {
  items: [],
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
    statut: undefined,
    type: undefined
  },
  sortBy: 'createdAt',
  sortOrder: 'desc'
};

// ============================================================================
// STORES PRINCIPAUX
// ============================================================================

export const apnDesignationsStore = writable<ApnDesignationsState>(initialState);
export const apnDesignationsStats = writable<ApnDesignationsStats | null>(null);
export const apnDesignationsMetadata = writable<ApnDesignationsMetadata | null>(null);

// Store pour l'élément actuellement sélectionné
export const selectedApnDesignation = writable<APNDesignation | null>(null);

// Store pour les opérations en cours
export const apnDesignationsOperations = writable<{
  creating: boolean;
  updating: boolean;
  deleting: boolean;
  loadingStats: boolean;
  loadingMetadata: boolean;
}>({
  creating: false,
  updating: false,
  deleting: false,
  loadingStats: false,
  loadingMetadata: false
});

// ============================================================================
// STORES DÉRIVÉS
// ============================================================================

// Désignations filtrées et triées
export const filteredApnDesignations = derived(
  apnDesignationsStore,
  ($store: any) => {
    let filtered = [...$store.items];

    // Filtrage par recherche
    if ($store.filters.search) {
      const searchLower = $store.filters.search.toLowerCase();
      filtered = filtered.filter(item =>
        item.nom.toLowerCase().includes(searchLower) ||
        item.designation.toLowerCase().includes(searchLower)
      );
    }

    // Filtrage par statut
    if ($store.filters.statut) {
      filtered = filtered.filter(item => item.statut === $store.filters.statut);
    }

    // Filtrage par type
    if ($store.filters.type) {
      filtered = filtered.filter(item => item.type === $store.filters.type);
    }

    // Tri
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;

      switch ($store.sortBy) {
        case 'nom':
          aValue = a.nom;
          bValue = b.nom;
          break;
        case 'type':
          aValue = a.type;
          bValue = b.type;
          break;
        case 'statut':
          aValue = a.statut;
          bValue = b.statut;
          break;
        case 'dateObtention':
          aValue = a?.dateObtention ? new Date(a.dateObtention) : new Date(0);
          bValue = b?.dateObtention ? new Date(b.dateObtention) : new Date(0);
          break;
        case 'dateRenouvellement':
          aValue = a?.dateRenouvellement ? new Date(a.dateRenouvellement) : new Date(0);
          bValue = b?.dateRenouvellement ? new Date(b.dateRenouvellement) : new Date(0);
          break;
        default:
          aValue = new Date(a.createdAt);
          bValue = new Date(b.createdAt);
      }

      if (aValue < bValue) return $store.sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return $store.sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }
);

// Désignations par statut
export const apnDesignationsByStatus = derived(
  apnDesignationsStore,
  ($store: any) => {
    const byStatus: Record<APNDesignationStatus, APNDesignation[]> = {
      'à démarrer': [],
      'en cours': [],
      'soumise': [],
      'passée': [],
      'archivée': []
    };

    $store.items.forEach((item: APNDesignation) => {
      byStatus[item.statut].push(item);
    });

    return byStatus;
  }
);

// Désignations par type
export const apnDesignationsByType = derived(
  apnDesignationsStore,
  ($store: any) => {
    const byType: Record<APNDesignationType, APNDesignation[]> = {
      'Competency': [],
      'Service Delivery': [],
      'MSP': [],
      'Service Ready': []
    };

    $store.items.forEach((item: APNDesignation) => {
      byType[item.type].push(item);
    });

    return byType;
  }
);

// Désignations à renouveler bientôt
export const apnDesignationsToRenew = derived(
  apnDesignationsStore,
  ($store: any) => {
    const threeMonthsFromNow = new Date();
    threeMonthsFromNow.setMonth(threeMonthsFromNow.getMonth() + 3);

    return $store.items.filter((item: APNDesignation) => {
      if (!item.dateRenouvellement || item.statut !== 'passée') return false;
      const renewalDate = new Date(item.dateRenouvellement);
      return renewalDate <= threeMonthsFromNow;
    });
  }
);

// ============================================================================
// ACTIONS
// ============================================================================

export const apnDesignationsActions = {
  // Charger les désignations avec pagination
  async loadApnDesignations(params?: {
    page?: number;
    limit?: number;
    search?: string;
    statut?: APNDesignationStatus;
    type?: APNDesignationType;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    apnDesignationsStore.update(state => ({
      ...state,
      loading: true,
      error: null
    }));

    try {
      const response = await apnDesignationsService.getApnDesignations(params);

      apnDesignationsStore.update(state => ({
        ...state,
        items: response.data || [],
        loading: false,
        pagination: {
          page: response?.pagination.page || 1,
          limit: response?.pagination.limit || 10,
          total: response?.pagination.total || 0,
          totalPages: response?.pagination.totalPages || 0,
          hasNext: response?.pagination.hasNext || false,
          hasPrevious: response?.pagination.hasPrevious || false
        },
        filters: {
          ...state.filters,
          search: params?.search || '',
          statut: params?.statut,
          type: params?.type
        },
        sortBy: params?.sortBy || state.sortBy,
        sortOrder: params?.sortOrder || state.sortOrder
      }));
    } catch (error) {
      logger.error("Error loading APN designations:", error);
      apnDesignationsStore.update(state => ({
        ...state,
        loading: false,
        error: error instanceof Error ? error.message : getTranslation('common.messages.unknownError')
      }));
    }
  },

  // Charger une désignation spécifique
  async loadApnDesignation(id: string) {
    try {
      const response = await apnDesignationsService.getApnDesignation(id);

      if (response.success && response.data) {
        selectedApnDesignation.set(response.data);
        return response.data;
      } else {
        throw new Error('Désignation APN introuvable');
      }
    } catch (error) {
      logger.error("Error loading APN designation:", error);
      selectedApnDesignation.set(null);
      throw error;
    }
  },

  // Créer une nouvelle désignation
  async createApnDesignation(data: CreateAPNDesignationRequest) {
    apnDesignationsOperations.update(ops => ({ ...ops, creating: true }));

    try {
      const response = await apnDesignationsService.createApnDesignation(data);

      if (response.success && response.data) {
        // Ajouter la nouvelle désignation au store
        apnDesignationsStore.update(state => ({
          ...state,
          items: [response.data!, ...state.items]
        }));

        apnDesignationsOperations.update(ops => ({ ...ops, creating: false }));
        return response.data;
      } else {
        throw new Error('Erreur lors de la création');
      }
    } catch (error) {
      logger.error("Error creating APN designation:", error);
      apnDesignationsOperations.update(ops => ({ ...ops, creating: false }));
      throw error;
    }
  },

  // Mettre à jour une désignation
  async updateApnDesignation(id: string, data: UpdateAPNDesignationRequest) {
    apnDesignationsOperations.update(ops => ({ ...ops, updating: true }));

    try {
      const response = await apnDesignationsService.updateApnDesignation(id, data);

      if (response.success && response.data) {
        // Mettre à jour la désignation dans le store
        apnDesignationsStore.update(state => ({
          ...state,
          items: state.items.map(item =>
            item.id === id ? response.data! : item
          )
        }));

        // Mettre à jour la désignation sélectionnée si c'est la même
        selectedApnDesignation.update(current =>
          current?.id === id ? response.data! : current
        );

        apnDesignationsOperations.update(ops => ({ ...ops, updating: false }));
        return response.data;
      } else {
        throw new Error('Erreur lors de la mise à jour');
      }
    } catch (error) {
      logger.error("Error updating APN designation:", error);
      apnDesignationsOperations.update(ops => ({ ...ops, updating: false }));
      throw error;
    }
  },

  // Supprimer une désignation
  async deleteApnDesignation(id: string) {
    apnDesignationsOperations.update(ops => ({ ...ops, deleting: true }));

    try {
      const response = await apnDesignationsService.deleteApnDesignation(id);

      if (response.success) {
        // Supprimer la désignation du store
        apnDesignationsStore.update(state => ({
          ...state,
          items: state.items.filter(item => item.id !== id)
        }));

        // Réinitialiser la sélection si c'était la désignation supprimée
        selectedApnDesignation.update(current =>
          current?.id === id ? null : current
        );

        apnDesignationsOperations.update(ops => ({ ...ops, deleting: false }));
      } else {
        throw new Error('Erreur lors de la suppression');
      }
    } catch (error) {
      logger.error("Error deleting APN designation:", error);
      apnDesignationsOperations.update(ops => ({ ...ops, deleting: false }));
      throw error;
    }
  },

  // Rechercher des désignations
  async searchApnDesignations(query: string, filters?: {
    statut?: APNDesignationStatus;
    type?: APNDesignationType;
  }) {
    try {
      const response = await apnDesignationsService.searchApnDesignations(query, filters);

      apnDesignationsStore.update(state => ({
        ...state,
        items: response.data || [],
        filters: {
          ...state.filters,
          search: query,
          ...filters
        }
      }));
    } catch (error) {
      logger.error(getTranslation('states.erreurRechercheDesignationsApn'), error);
      throw error;
    }
  },

  // Charger les statistiques
  async loadStats() {
    apnDesignationsOperations.update(ops => ({ ...ops, loadingStats: true }));

    try {
      const response = await apnDesignationsService.getApnDesignationsStats();

      if (response.success && response.data) {
        apnDesignationsStats.set(response.data);
      }

      apnDesignationsOperations.update(ops => ({ ...ops, loadingStats: false }));
    } catch (error) {
      logger.error(getTranslation('states.erreurChargementStatistiques'), error);
      apnDesignationsOperations.update(ops => ({ ...ops, loadingStats: false }));
    }
  },

  // Charger les métadonnées
  async loadMetadata() {
    apnDesignationsOperations.update(ops => ({ ...ops, loadingMetadata: true }));

    try {
      const response = await apnDesignationsService.getApnDesignationsMetadata();

      if (response.success && response.data) {
        apnDesignationsMetadata.set(response.data);
      }

      apnDesignationsOperations.update(ops => ({ ...ops, loadingMetadata: false }));
    } catch (error) {
      logger.error(getTranslation('states.erreurChargementMetadonnees'), error);
      apnDesignationsOperations.update(ops => ({ ...ops, loadingMetadata: false }));
    }
  },

  // Changer le statut d'une désignation
  async changeStatus(id: string, newStatus: APNDesignationStatus) {
    try {
      const response = await apnDesignationsService.changeStatus(id, newStatus);

      if (response.success && response.data) {
        // Mettre à jour dans le store
        apnDesignationsStore.update(state => ({
          ...state,
          items: state.items.map(item =>
            item.id === id ? response.data! : item
          )
        }));

        return response.data;
      } else {
        throw new Error('Erreur lors du changement de statut');
      }
    } catch (error) {
      logger.error(getTranslation('states.erreurChangementStatut'), error);
      throw error;
    }
  },

  // Planifier le renouvellement
  async scheduleRenewal(id: string, renewalDate: string) {
    try {
      const response = await apnDesignationsService.scheduleRenewal(id, renewalDate);

      if (response.success && response.data) {
        // Mettre à jour dans le store
        apnDesignationsStore.update(state => ({
          ...state,
          items: state.items.map(item =>
            item.id === id ? response.data! : item
          )
        }));

        return response.data;
      } else {
        throw new Error('Erreur lors de la planification du renouvellement');
      }
    } catch (error) {
      logger.error(getTranslation('states.erreurPlanificationRenouvellement'), error);
      throw error;
    }
  },

  // Archiver une désignation
  async archiveApnDesignation(id: string) {
    try {
      return await this.changeStatus(id, 'archivée' as APNDesignationStatus);
    } catch (error) {
      logger.error(getTranslation('states.erreurArchivageDesignation'), error);
      throw error;
    }
  },

  // Mettre à jour les filtres
  updateFilters(filters: Partial<ApnDesignationsState['filters']>) {
    apnDesignationsStore.update(state => ({
      ...state,
      filters: { ...state.filters, ...filters }
    }));
  },

  // Mettre à jour le tri
  updateSort(sortBy: string, sortOrder: 'asc' | 'desc') {
    apnDesignationsStore.update(state => ({
      ...state,
      sortBy,
      sortOrder
    }));
  },

  // Réinitialiser les filtres
  resetFilters() {
    apnDesignationsStore.update(state => ({
      ...state,
      filters: {
        search: '',
        statut: undefined,
        type: undefined
      }
    }));
  },

  // Réinitialiser le store
  reset() {
    apnDesignationsStore.set(initialState);
    selectedApnDesignation.set(null);
    apnDesignationsStats.set(null);
    apnDesignationsMetadata.set(null);
    apnDesignationsOperations.set({
      creating: false,
      updating: false,
      deleting: false,
      loadingStats: false,
      loadingMetadata: false
    });
  },

  // Changer de page
  async changePage(page: number): Promise<void> {
    const currentState = get(apnDesignationsStore);
    await this.loadApnDesignations({
      ...currentState.filters,
      page,
      limit: currentState.pagination.limit,
      sortBy: currentState.sortBy,
      sortOrder: currentState.sortOrder
    });
  },

  // Changer la limite par page
  async changeLimit(limit: number): Promise<void> {
    const currentState = get(apnDesignationsStore);
    await this.loadApnDesignations({
      ...currentState.filters,
      page: 1, // Reset à la première page
      limit,
      sortBy: currentState.sortBy,
      sortOrder: currentState.sortOrder
    });
  },

  // Actualiser les données
  async refresh(): Promise<void> {
    const currentState = get(apnDesignationsStore);
    await this.loadApnDesignations({
      ...currentState.filters,
      page: currentState.pagination.page,
      limit: currentState.pagination.limit,
      sortBy: currentState.sortBy,
      sortOrder: currentState.sortOrder
    });
  }
};

// ============================================================================
// UTILITAIRES
// ============================================================================

export const apnDesignationsUtils = {
  // Obtenir le libellé d'un statut
  getStatusLabel(status: APNDesignationStatus): string {
    const statusConfig = APN_DESIGNATION_STATUSES.find(s => s.value === status);
    return statusConfig?.label || status;
  },

  // Obtenir la couleur d'un statut
  getStatusColor(status: APNDesignationStatus): string {
    const statusConfig = APN_DESIGNATION_STATUSES.find(s => s.value === status);
    return statusConfig?.color || 'gray';
  },

  // Obtenir le libellé d'un type
  getTypeLabel(type: APNDesignationType): string {
    const typeConfig = APN_DESIGNATION_TYPES.find(t => t.value === type);
    return typeConfig?.label || type;
  },

  // Obtenir les désignations disponibles pour un type
  getAvailableDesignations(type: APNDesignationType): string[] {
    return AVAILABLE_DESIGNATIONS[type] || [];
  },

  // Vérifier si une désignation doit être renouvelée bientôt
  needsRenewalSoon(designation: APNDesignation, monthsAhead: number = 3): boolean {
    if (!designation.dateRenouvellement || designation.statut !== 'passée') return false;

    const renewalDate = new Date(designation.dateRenouvellement);
    const checkDate = new Date();
    checkDate.setMonth(checkDate.getMonth() + monthsAhead);

    return renewalDate <= checkDate;
  },

  // Formater une date
  formatDate(dateString?: string): string {
    try {
      if (!dateString) return '';
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR');
    } catch (error) {
      return 'Date invalide';
    }
  }
};