import { writable, derived, get } from 'svelte/store';
import type {
  SolutionMatrix,
  CreateSolutionMatrixRequest,
  UpdateSolutionMatrixRequest,
  UpdateCellContentRequest,
  LinkedDataResponse
} from '$lib/types/solution-matrix';
import { SolutionMatrixService } from '$lib/services/solution-matrix.service';
import { logger } from '$lib/utils/logger';
import { _, translate, t } from '$lib/i18n';

// Types pour le store
interface SolutionMatrixStore {
  // Données
  matrices: SolutionMatrix[];
  currentMatrix: SolutionMatrix | null;
  linkedData: LinkedDataResponse | null;

  // États de chargement
  isLoading: boolean;
  isLoadingMatrix: boolean;
  isLoadingLinkedData: boolean;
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
    status?: string;
    search?: string;
  };

  // Erreurs
  error: string | null;

  // État de modification
  isDirty: boolean;
  lastSaved: string | null;
}

// État initial
const initialState: SolutionMatrixStore = {
  matrices: [],
  currentMatrix: null,
  linkedData: null,
  isLoading: false,
  isLoadingMatrix: false,
  isLoadingLinkedData: false,
  isSaving: false,
  pagination: null,
  filters: {},
  error: null,
  isDirty: false,
  lastSaved: null
};

// Store principal
const { subscribe, set, update } = writable<SolutionMatrixStore>(initialState);

// Actions du store
export const solutionMatrixStore = {
  subscribe,

  // Réinitialiser le store
  reset: () => set(initialState),

  // Charger la liste des matrices
  loadMatrices: async (params?: { page?: number; limit?: number; status?: string; search?: string }) => {
    update(state => ({ ...state, isLoading: true, error: null }));

    try {
      const response = await SolutionMatrixService.list(params);

      update(state => ({
        ...state,
        matrices: response.data,
        pagination: response.pagination,
        filters: params || {},
        isLoading: false
      }));
    } catch (error) {
      logger.error("Translation: domains.solutionMatrix.general.erreurLorsDuChargementDes_", error, { params });
      update(state => ({
        ...state,
        error: "Translation: domains.solutionMatrix.general.erreurLorsDuChargementDes_",
        isLoading: false
      }));
    }
  },

  // Charger une matrice spécifique
  loadMatrix: async (id: string) => {
    update(state => ({ ...state, isLoadingMatrix: true, error: null }));

    try {
      const matrix = await SolutionMatrixService.getById(id);

      update(state => ({
        ...state,
        currentMatrix: matrix,
        isLoadingMatrix: false,
        isDirty: false
      }));

      return matrix;
    } catch (error) {
      logger.error("Translation: domains.solutionMatrix.general.erreurLorsDuChargementDeL", error, { matrixId: id });
      update(state => ({
        ...state,
        error: "Translation: domains.solutionMatrix.general.erreurLorsDuChargementDeL",
        isLoadingMatrix: false
      }));
      throw error;
    }
  },

  // Créer une nouvelle matrice
  createMatrix: async (data: CreateSolutionMatrixRequest) => {
    update(state => ({ ...state, isSaving: true, error: null }));

    try {
      const matrix = await SolutionMatrixService.create(data);

      update(state => ({
        ...state,
        currentMatrix: matrix,
        matrices: [matrix, ...state.matrices],
        isSaving: false,
        isDirty: false,
        lastSaved: new Date().toISOString()
      }));

      return matrix;
    } catch (error) {
      logger.error("Translation: domains.solutionMatrix.general.erreurLorsDeLaCrAtionDe_", error, { data });
      update(state => ({
        ...state,
        error: "Translation: domains.solutionMatrix.general.erreurLorsDeLaCrAtionDe_",
        isSaving: false
      }));
      throw error;
    }
  },

  // Mettre à jour une matrice
  updateMatrix: async (id: string, data: UpdateSolutionMatrixRequest) => {
    update(state => ({ ...state, isSaving: true, error: null }));

    try {
      const matrix = await SolutionMatrixService.update(id, data);

      update(state => ({
        ...state,
        currentMatrix: matrix,
        matrices: state.matrices.map(m => m.id === id ? matrix : m),
        isSaving: false,
        isDirty: false,
        lastSaved: new Date().toISOString()
      }));

      return matrix;
    } catch (error) {
      logger.error("Translation: domains.solutionMatrix.general.erreurLorsDeLaMiseJourDe", error, { matrixId: id, data });
      update(state => ({
        ...state,
        error: "Translation: domains.solutionMatrix.general.erreurLorsDeLaMiseJourDe",
        isSaving: false
      }));
      throw error;
    }
  },

  // Supprimer une matrice
  deleteMatrix: async (id: string) => {
    update(state => ({ ...state, isLoading: true, error: null }));

    try {
      await SolutionMatrixService.delete(id);

      update(state => ({
        ...state,
        matrices: state.matrices.filter(m => m.id !== id),
        currentMatrix: state?.currentMatrix?.id === id ? null : state.currentMatrix,
        isLoading: false
      }));
    } catch (error) {
      logger.error("Translation: domains.solutionMatrix.general.erreurLorsDeLaSuppression_", error, { matrixId: id });
      update(state => ({
        ...state,
        error: "Translation: domains.solutionMatrix.general.erreurLorsDeLaSuppression_",
        isLoading: false
      }));
      throw error;
    }
  },

  // Mettre à jour le contenu d'une cellule
  updateCell: async (matrixId: string, verticalIndex: number, horizontalIndex: number, content: UpdateCellContentRequest) => {
    const currentState = get({ subscribe });
    if (!currentState.currentMatrix) return;

    update(state => ({ ...state, isSaving: true, error: null }));

    try {
      const updatedCell = await SolutionMatrixService.updateCell(matrixId, verticalIndex, horizontalIndex, content);

      update(state => {
        if (!state.currentMatrix) return state;

        // Mettre à jour la cellule dans la matrice locale
        const updatedMatrix = { ...state.currentMatrix };
        if (updatedMatrix.cells[verticalIndex] && updatedMatrix.cells[verticalIndex][horizontalIndex]) {
          updatedMatrix.cells[verticalIndex][horizontalIndex] = updatedCell;
        }

        return {
          ...state,
          currentMatrix: updatedMatrix,
          isSaving: false,
          isDirty: false,
          lastSaved: new Date().toISOString()
        };
      });

      return updatedCell;
    } catch (error) {
      logger.error("Translation: domains.solutionMatrix.general.erreurLorsDeLaMiseJourDe", error, {
        matrixId,
        verticalIndex,
        horizontalIndex,
        content
      });
      update(state => ({
        ...state,
        error: "Translation: domains.solutionMatrix.general.erreurLorsDeLaMiseJourDe",
        isSaving: false
      }));
      throw error;
    }
  },

  // Charger les données liées
  loadLinkedData: async (matrixId: string) => {
    update(state => ({ ...state, isLoadingLinkedData: true, error: null }));

    try {
      const linkedData = await SolutionMatrixService.getLinkedData(matrixId);

      update(state => ({
        ...state,
        linkedData,
        isLoadingLinkedData: false
      }));

      return linkedData;
    } catch (error) {
      logger.error("Translation: domains.solutionMatrix.general.erreurLorsDuChargementDes_", error, { matrixId });
      update(state => ({
        ...state,
        error: "Translation: domains.solutionMatrix.general.erreurLorsDuChargementDes_",
        isLoadingLinkedData: false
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

  // Définir la matrice courante
  setCurrentMatrix: (matrix: SolutionMatrix | null) => {
    update(state => ({ ...state, currentMatrix: matrix, isDirty: false }));
  },

  // Initialiser une nouvelle matrice pour la création
  initializeNewMatrix: () => {
    const newMatrix: SolutionMatrix = {
      id: '',
      version: 1,
      name: 'Nouvelle matrice',
      description: '',
      verticals: ['Vertical Dimension 1', 'Vertical Dimension 2', 'Vertical Dimension 3'],
      horizontals: ['Horizontal Dimension 1', 'Horizontal Dimension 2', 'Horizontal Dimension 3'],
      cells: Array(3).fill(null).map((_, v) =>
        Array(3).fill(null).map((_, h) => ({
          verticalIndex: v,
          horizontalIndex: h,
          content: {
            customTexts: [],
            linkedReferences: [],
            linkedOfferings: [],
            lastUpdated: new Date().toISOString(),
            updatedBy: ''
          }
        }))
      ),
      voting: {
        verticalVotes: [0, 0, 0],
        horizontalVotes: [0, 0, 0]
      },
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: '',
      updatedBy: ''
    };

    update(state => ({
      ...state,
      currentMatrix: newMatrix,
      isDirty: false,
      error: null
    }));
  },

  // Changer de page
  changePage: async (page: number) => {
    const currentState = get({ subscribe });
    await solutionMatrixStore.loadMatrices({
      ...currentState.filters,
      page,
      limit: currentState?.pagination?.limit || 10
    });
  },

  // Changer la limite par page
  changeLimit: async (limit: number) => {
    const currentState = get({ subscribe });
    await solutionMatrixStore.loadMatrices({
      ...currentState.filters,
      page: 1, // Retour à la première page
      limit
    });
  },

  // Actions pour les votes

  // Voter pour une colonne (vertical/industrie)
  voteForVertical: async (matrixId: string, verticalIndex: number) => {
    // Mise à jour optimiste locale d'abord
    update(state => {
      if (!state.currentMatrix) return state;

      const updatedMatrix = { ...state.currentMatrix };
      if (!updatedMatrix.voting) {
        updatedMatrix.voting = {
          verticalVotes: Array(updatedMatrix.verticals.length).fill(0),
          horizontalVotes: Array(updatedMatrix.horizontals.length).fill(0)
        };
      }

      // Incrémenter le vote localement
      updatedMatrix.voting.verticalVotes[verticalIndex] = (updatedMatrix.voting.verticalVotes[verticalIndex] || 0) + 1;

      return {
        ...state,
        currentMatrix: updatedMatrix,
        isSaving: true,
        error: null
      };
    });

    try {
      // Appel API en arrière-plan - on ignore la réponse pour éviter l'écrasement
      SolutionMatrixService.voteForVertical(matrixId, verticalIndex);

      update(state => ({
        ...state,
        isSaving: false,
        lastSaved: new Date().toISOString()
      }));
    } catch (error) {
      logger.error("Translation: domains.solutionMatrix.general.erreurLorsDuVotePourLaCo", error, { matrixId, verticalIndex });

      // Rollback en cas d'erreur
      update(state => {
        if (!state.currentMatrix) return state;

        const rollbackMatrix = { ...state.currentMatrix };
        if (rollbackMatrix.voting) {
          rollbackMatrix.voting.verticalVotes[verticalIndex] = Math.max(0, (rollbackMatrix.voting.verticalVotes[verticalIndex] || 1) - 1);
        }

        return {
          ...state,
          currentMatrix: rollbackMatrix,
          error: "Translation: domains.solutionMatrix.general.erreurLorsDuVote",
          isSaving: false
        };
      });
      throw error;
    }
  },

  // Voter pour une ligne (horizontal/gamme de services)
  voteForHorizontal: async (matrixId: string, horizontalIndex: number) => {
    // Mise à jour optimiste locale d'abord
    update(state => {
      if (!state.currentMatrix) return state;

      const updatedMatrix = { ...state.currentMatrix };
      if (!updatedMatrix.voting) {
        updatedMatrix.voting = {
          verticalVotes: Array(updatedMatrix.verticals.length).fill(0),
          horizontalVotes: Array(updatedMatrix.horizontals.length).fill(0)
        };
      }

      // Incrémenter le vote localement
      updatedMatrix.voting.horizontalVotes[horizontalIndex] = (updatedMatrix.voting.horizontalVotes[horizontalIndex] || 0) + 1;

      return {
        ...state,
        currentMatrix: updatedMatrix,
        isSaving: true,
        error: null
      };
    });

    try {
      // Appel API en arrière-plan - on ignore la réponse pour éviter l'écrasement
      SolutionMatrixService.voteForHorizontal(matrixId, horizontalIndex);

      update(state => ({
        ...state,
        isSaving: false,
        lastSaved: new Date().toISOString()
      }));
    } catch (error) {
      logger.error("Translation: domains.solutionMatrix.general.erreurLorsDuVotePourLaLi", error, { matrixId, horizontalIndex });

      // Rollback en cas d'erreur
      update(state => {
        if (!state.currentMatrix) return state;

        const rollbackMatrix = { ...state.currentMatrix };
        if (rollbackMatrix.voting) {
          rollbackMatrix.voting.horizontalVotes[horizontalIndex] = Math.max(0, (rollbackMatrix.voting.horizontalVotes[horizontalIndex] || 1) - 1);
        }

        return {
          ...state,
          currentMatrix: rollbackMatrix,
          error: "Translation: domains.solutionMatrix.general.erreurLorsDuVote",
          isSaving: false
        };
      });
      throw error;
    }
  },

  // Réinitialiser tous les votes
  resetVotes: async (matrixId: string) => {
    // Mise à jour optimiste locale d'abord
    update(state => {
      if (!state.currentMatrix) return state;

      const updatedMatrix = { ...state.currentMatrix };
      updatedMatrix.voting = {
        verticalVotes: Array(updatedMatrix.verticals.length).fill(0),
        horizontalVotes: Array(updatedMatrix.horizontals.length).fill(0)
      };

      return {
        ...state,
        currentMatrix: updatedMatrix,
        isSaving: true,
        error: null
      };
    });

    try {
      // Appel API en arrière-plan - on ignore la réponse pour éviter l'écrasement
      SolutionMatrixService.resetVotes(matrixId);

      update(state => ({
        ...state,
        isSaving: false,
        lastSaved: new Date().toISOString()
      }));
    } catch (error) {
      logger.error("Translation: domains.solutionMatrix.general.erreurLorsDeLaRInitialisa", error, { matrixId });
      update(state => ({
        ...state,
        error: "Translation: domains.solutionMatrix.general.erreurLorsDeLaRInitialisa",
        isSaving: false
      }));
      throw error;
    }
  },

  // Réinitialiser les votes d'une colonne spécifique
  resetVerticalVotes: async (matrixId: string, verticalIndex: number) => {
    // Mise à jour optimiste locale d'abord
    update(state => {
      if (!state.currentMatrix) return state;

      const updatedMatrix = { ...state.currentMatrix };
      if (!updatedMatrix.voting) {
        updatedMatrix.voting = {
          verticalVotes: Array(updatedMatrix.verticals.length).fill(0),
          horizontalVotes: Array(updatedMatrix.horizontals.length).fill(0)
        };
      }

      // Remettre à zéro le vote de la colonne spécifique
      updatedMatrix.voting.verticalVotes[verticalIndex] = 0;

      return {
        ...state,
        currentMatrix: updatedMatrix,
        isSaving: true,
        error: null
      };
    });

    try {
      // Appel API en arrière-plan - on ignore la réponse pour éviter l'écrasement
      SolutionMatrixService.resetVerticalVotes(matrixId, verticalIndex);

      update(state => ({
        ...state,
        isSaving: false,
        lastSaved: new Date().toISOString()
      }));
    } catch (error) {
      logger.error("Translation: domains.solutionMatrix.general.erreurLorsDeLaRInitialisa", error, { matrixId, verticalIndex });
      update(state => ({
        ...state,
        error: "Translation: domains.solutionMatrix.general.erreurLorsDeLaRInitialisa",
        isSaving: false
      }));
      throw error;
    }
  },

  // Réinitialiser les votes d'une ligne spécifique
  resetHorizontalVotes: async (matrixId: string, horizontalIndex: number) => {
    // Mise à jour optimiste locale d'abord
    update(state => {
      if (!state.currentMatrix) return state;

      const updatedMatrix = { ...state.currentMatrix };
      if (!updatedMatrix.voting) {
        updatedMatrix.voting = {
          verticalVotes: Array(updatedMatrix.verticals.length).fill(0),
          horizontalVotes: Array(updatedMatrix.horizontals.length).fill(0)
        };
      }

      // Remettre à zéro le vote de la ligne spécifique
      updatedMatrix.voting.horizontalVotes[horizontalIndex] = 0;

      return {
        ...state,
        currentMatrix: updatedMatrix,
        isSaving: true,
        error: null
      };
    });

    try {
      // Appel API en arrière-plan - on ignore la réponse pour éviter l'écrasement
      SolutionMatrixService.resetHorizontalVotes(matrixId, horizontalIndex);

      update(state => ({
        ...state,
        isSaving: false,
        lastSaved: new Date().toISOString()
      }));
    } catch (error) {
      logger.error("Translation: domains.solutionMatrix.general.erreurLorsDeLaRInitialisa", error, { matrixId, horizontalIndex });
      update(state => ({
        ...state,
        error: "Translation: domains.solutionMatrix.general.erreurLorsDeLaRInitialisa",
        isSaving: false
      }));
      throw error;
    }
  }
};

// Stores dérivés pour un accès facile aux données
export const currentMatrix = derived(
  { subscribe },
  $store => $store.currentMatrix
);

export const isLoading = derived(
  { subscribe },
  $store => $store.isLoading || $store.isLoadingMatrix || $store.isSaving
);

export const matrices = derived(
  { subscribe },
  $store => $store.matrices
);

export const matrixError = derived(
  { subscribe },
  $store => $store.error
);

export const isDirty = derived(
  { subscribe },
  $store => $store.isDirty
);

export const matrixPagination = derived(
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