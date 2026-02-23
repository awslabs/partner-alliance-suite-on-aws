/**
 * Point d'entrée principal pour le système ActionBar
 * Exporte tous les composants, types et utilitaires nécessaires
 */

// Composants principaux
export { default as ActionBar } from './ActionBar.svelte';

// Types et interfaces
export type {
	ActionType,
	ActionConfig,
	ActionBarProps,
	ActionMapping,
	ActionStates,
	ActionContext,
	CreateActionsProps,
	SubComponentActionConfig,
	NarrativeActionStates
} from './types';

// Fonctions utilitaires de contextes
export {
	createListActions,
	createDetailActions,
	createEditActions,
	createAdvancedEditActions,
	createNarrativeActions,
	createCustomerReferenceActions,
	createPackagedOfferingActions,
	createMatrixActions,
	createRoadmapActions,
	createSwotActions
} from './contexts';