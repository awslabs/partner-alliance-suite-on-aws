import { writable, derived, get } from 'svelte/store';
import type {
  BusinessPlan,
  CreateBusinessPlanRequest,
  UpdateBusinessPlanRequest,
  BusinessPlanWithRelations
} from '$lib/types/business-plan';
import type { BusinessPlanWithCompletion } from '../types';
import { BusinessPlanService } from '$lib/services/business-plan.service';
import { logger } from '$lib/utils/logger';
import { _ } from '$lib/i18n';

// Types pour le store
interface BusinessPlanStore {
  // Données
  businessPlans: BusinessPlanWithRelations[];
  businessPlansWithCompletion: BusinessPlanWithCompletion[];
  currentBusinessPlan: BusinessPlanWithRelations | null;

  // États de chargement
  isLoading: boolean;
  isLoadingBusinessPlan: boolean;
  isSaving: boolean;

  // Pagination
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  } | null;

  // Filtres
  filters: {
    search?: string;
  };

  // Erreurs
  error: string | null;

  // État de modification
  isDirty: boolean;
  lastSaved: string | null;
}

// État initial
const initialState: BusinessPlanStore = {
  businessPlans: [],
  businessPlansWithCompletion: [],
  currentBusinessPlan: null,
  isLoading: false,
  isLoadingBusinessPlan: false,
  isSaving: false,
  pagination: null,
  filters: {},
  error: null,
  isDirty: false,
  lastSaved: null
};

// Store principal
const { subscribe, set, update } = writable<BusinessPlanStore>(initialState);

// Actions du store
export const businessPlanStore = {
  subscribe,

  // Réinitialiser le store
  reset: () => set(initialState),

  // Charger la liste des Business Plans
  loadBusinessPlans: async (params?: { page?: number; limit?: number; search?: string; includeCompletion?: boolean }) => {
    update(state => ({ ...state, isLoading: true, error: null }));

    try {
      const response = await BusinessPlanService.list(params);

      update(state => ({
        ...state,
        businessPlans: params?.includeCompletion ? [] : response.data as BusinessPlanWithRelations[],
        businessPlansWithCompletion: params?.includeCompletion ? response.data as BusinessPlanWithCompletion[] : [],
        pagination: response.pagination,
        filters: params || {},
        isLoading: false
      }));
    } catch (error) {
      logger.error(get(_)('domains.businessPlan.errors.loadingPlansError'), error);
      update(state => ({
        ...state,
        error: "Translation: domains.businessPlans.general.erreurLorsDuChargementDes_",
        isLoading: false
      }));
    }
  },

  // Charger un Business Plan spécifique
  loadBusinessPlan: async (id: string) => {
    update(state => ({ ...state, isLoadingBusinessPlan: true, error: null }));

    try {
      const businessPlan = await BusinessPlanService.getById(id);

      update(state => ({
        ...state,
        currentBusinessPlan: businessPlan,
        isLoadingBusinessPlan: false,
        isDirty: false
      }));

      return businessPlan;
    } catch (error) {
      logger.error(get(_)('domains.businessPlan.errors.loadingPlanError'), error);
      update(state => ({
        ...state,
        error: "Translation: domains.businessPlans.general.erreurLorsDuChargementDuB",
        isLoadingBusinessPlan: false
      }));
      throw error;
    }
  },

  // Créer un nouveau Business Plan
  createBusinessPlan: async (data: CreateBusinessPlanRequest) => {
    update(state => ({ ...state, isSaving: true, error: null }));

    try {
      const businessPlan = await BusinessPlanService.create(data);

      update(state => ({
        ...state,
        currentBusinessPlan: businessPlan,
        businessPlans: [businessPlan, ...state.businessPlans],
        isSaving: false,
        isDirty: false,
        lastSaved: new Date().toISOString()
      }));

      return businessPlan;
    } catch (error) {
      logger.error(get(_)('domains.businessPlan.errors.creatingPlanError'), error);
      update(state => ({
        ...state,
        error: "Translation: domains.businessPlans.general.erreurLorsDeLaCrAtionDu_",
        isSaving: false
      }));
      throw error;
    }
  },

  // Mettre à jour un Business Plan
  updateBusinessPlan: async (id: string, data: UpdateBusinessPlanRequest) => {
    update(state => ({ ...state, isSaving: true, error: null }));

    try {
      const businessPlan = await BusinessPlanService.update(id, data);

      update(state => ({
        ...state,
        currentBusinessPlan: businessPlan,
        businessPlans: state.businessPlans.map(bp => bp.id === id ? businessPlan : bp),
        isSaving: false,
        isDirty: false,
        lastSaved: new Date().toISOString()
      }));

      return businessPlan;
    } catch (error) {
      logger.error(get(_)('domains.businessPlan.errors.updatingPlanError'), error);
      update(state => ({
        ...state,
        error: "Translation: domains.businessPlans.general.erreurLorsDeLaMiseJourDu",
        isSaving: false
      }));
      throw error;
    }
  },

  // Supprimer un Business Plan
  deleteBusinessPlan: async (id: string) => {
    update(state => ({ ...state, isLoading: true, error: null }));

    try {
      await BusinessPlanService.delete(id);

      update(state => ({
        ...state,
        businessPlans: state.businessPlans.filter(bp => bp.id !== id),
        currentBusinessPlan: state.currentBusinessPlan?.id === id ? null : state.currentBusinessPlan,
        isLoading: false
      }));
    } catch (error) {
      logger.error(get(_)('domains.businessPlan.errors.deletingPlanError'), error);
      update(state => ({
        ...state,
        error: "Translation: domains.businessPlans.general.erreurLorsDeLaSuppression_",
        isLoading: false
      }));
      throw error;
    }
  },

  // Marquer comme modifié
  markAsDirty: () => {
    update(state => ({ ...state, isDirty: true }));
  },

  // Effacer les erreurs
  clearError: () => {
    update(state => ({ ...state, error: null }));
  },

  // Définir le Business Plan courant
  setCurrentBusinessPlan: (businessPlan: BusinessPlanWithRelations | null) => {
    update(state => ({ ...state, currentBusinessPlan: businessPlan, isDirty: false }));
  },

  // Mettre à jour les données SWOT
  updateSwotData: async (id: string, swotData: any) => {
    update(state => ({ ...state, isSaving: true, error: null }));

    try {
      // Mettre à jour via l'API
      const businessPlan = await BusinessPlanService.update(id, { swotData });

      update(state => ({
        ...state,
        currentBusinessPlan: businessPlan,
        businessPlans: state.businessPlans.map(bp => bp.id === id ? businessPlan : bp),
        isSaving: false,
        isDirty: false,
        lastSaved: new Date().toISOString()
      }));

      return businessPlan;
    } catch (error) {
      logger.error(get(_)('domains.businessPlan.errors.updatingSwotError'), error);
      update(state => ({
        ...state,
        error: "Translation: domains.businessPlans.general.erreurLorsDeLaMiseJourDe",
        isSaving: false
      }));
      throw error;
    }
  },

  // Changer de page
  changePage: async (page: number) => {
    const currentState = get({ subscribe });
    await businessPlanStore.loadBusinessPlans({
      ...currentState.filters,
      page,
      limit: currentState.pagination?.limit || 10,
      includeCompletion: true
    });
  },

  // Changer la limite par page
  changeLimit: async (limit: number) => {
    const currentState = get({ subscribe });
    await businessPlanStore.loadBusinessPlans({
      ...currentState.filters,
      page: 1, // Retour à la première page
      limit,
      includeCompletion: true
    });
  }
};

// Stores dérivés pour un accès facile aux données
export const currentBusinessPlan = derived(
  { subscribe },
  $store => $store.currentBusinessPlan
);

export const isLoading = derived(
  { subscribe },
  $store => $store.isLoading || $store.isLoadingBusinessPlan || $store.isSaving
);

export const businessPlans = derived(
  { subscribe },
  $store => $store.businessPlans
);

export const businessPlansWithCompletion = derived(
  { subscribe },
  $store => $store.businessPlansWithCompletion
);

export const businessPlanError = derived(
  { subscribe },
  $store => $store.error
);

export const isDirty = derived(
  { subscribe },
  $store => $store.isDirty
);

export const businessPlanPagination = derived(
  { subscribe },
  $store => $store.pagination || {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false
  }
);