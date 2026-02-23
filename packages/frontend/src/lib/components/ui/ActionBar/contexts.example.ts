/**
 * Exemples d'utilisation des fonctions utilitaires de contextes d'actions
 */

import { get } from 'svelte/store';
import { _, t } from '$lib/i18n';;
import {
	createListActions,
	createDetailActions,
	createEditActions,
	createAdvancedEditActions,
	createNarrativeActions,
	createCustomerReferenceActions,
	createMatrixActions,
	createRoadmapActions,
	createSwotActions

} from './contexts';

// Exemple 1: Page de liste des business plans
export function getBusinessPlanListActions(...args: any[]): any {
	return createListActions(
		() => {
			// Retour au dashboard
			window.history.back();
		},
		() => {
			// Créer un nouveau business plan
			window.location.href = '/dashboard/business-plan/create';
		}
	);
}

// Exemple 2: Page de détails d'un business plan
export function getBusinessPlanDetailActions(businessPlanId: string, deleteLoading: boolean = false): any {
	return createDetailActions(
		() => {
			// Retour à la liste
			window.location.href = '/dashboard/business-plan';
		},
		() => {
			// Modifier le business plan
			window.location.href = `/dashboard/business-plan/${businessPlanId}/edit`;
		},
		async () => {
			// Supprimer le business plan avec confirmation
			if (confirm(get(t)('actions.etesVousSurDeVouloirSupprimerCeBusinessPlan'))) {
				// Logique de suppression
			}
		},
		{
			deleteLoading
		}
	);
}

// Exemple 3: Page d'édition simple d'une référence client
export function getCustomerReferenceEditActions(hasUnsavedChanges: boolean, saveLoading: boolean = false): any {
	return createEditActions(
		() => {
			// Annuler avec vérification des modifications
			if (hasUnsavedChanges) {
				if (confirm(get(t)('actions.vousAvezDesModificationsNonSauvegardeesVoulezVousVraimentAnnuler'))) {
					window.history.back();
				}
			} else {
				window.history.back();
			}
		},
		async () => {
			// Sauvegarder les modifications
			// Logique de sauvegarde
		},
		{
			saveLoading,
			saveDisabled: !hasUnsavedChanges
		}
	);
}

// Exemple 4: Page d'édition avancée d'une matrice (avec sauvegarde automatique)
export function getMatrixAdvancedEditActions(...args: any[]): any {
	return createAdvancedEditActions(() => {
		// Retour avec sauvegarde automatique
		window.history.back();
	});
}

// Exemple 5: Actions pour un composant NarrativeBlock
export function getNarrativeBlockActions(states: any = {}): any {
	return createNarrativeActions(
		async () => {
			// Supprimer le narrative
			if (confirm(get(t)('actions.supprimerCeNarrativeEtToutesSesVersions'))) {
			}
		},
		() => {
			// Afficher/masquer le prompt
		},
		async () => {
			// Télécharger au format Word
		},
		() => {
			// Modifier le narrative
		},
		states
	);
}

// Exemple 6: Actions contextuelles pour les références clients
export function getCustomerReferenceContextActions(context: 'list' | 'detail' | 'edit', referenceId: string, states: any = {}): any {
	const handlers = {
		onBack: () => window.history.back(),
		onCreate: () => window.location.href = '/dashboard/customer-references/create',
		onEdit: () => window.location.href = `/dashboard/customer-references/${referenceId}/edit`,
		onDelete: async () => {
			if (confirm(get(t)('actions.supprimerCetteReferenceClient'))) {
			}
		},
		onSave: async () => {
		},
		onCancel: () => {
			if (confirm(get(t)('actions.annulerLesModifications'))) {
				window.history.back();
			}
		}
	};

	return createCustomerReferenceActions(context, handlers, states || {});
}

// Exemple 7: Actions pour les roadmaps avec gestion des contextes create/edit
export function getRoadmapActions(context: 'list' | 'detail' | 'edit' | 'create', matrixId: string, roadmapId?: string): any {
	const handlers = {
		onBack: () => {
			if (context === 'create' || context === 'edit') {
				window.location.href = `/dashboard/matrix/${matrixId}/roadmap`;
			} else {
				window.location.href = `/dashboard/matrix/${matrixId}`;
			}
		},
		onCreate: () => window.location.href = `/dashboard/matrix/${matrixId}/roadmap/create`,
		onEdit: () => window.location.href = `/dashboard/matrix/${matrixId}/roadmap/${roadmapId}/edit`,
		onDelete: async () => {
			if (confirm(get(t)('actions.supprimerCetteRoadmap'))) {
			}
		},
		onSave: async () => {
		},
		onCancel: () => {
			if (confirm(get(t)('actions.annulerLesModifications'))) {
				window.history.back();
			}
		}
	};

	return createRoadmapActions(context, handlers);
}

// Exemple 8: Actions SWOT avec différents contextes
export function getSwotActions(context: 'edit' | 'advanced-edit', businessPlanId?: string, saveLoading: boolean = false): any {
	const handlers = {
		onBack: () => {
			if (businessPlanId) {
				window.location.href = `/dashboard/business-plan/${businessPlanId}`;
			} else {
				window.location.href = '/dashboard/swot';
			}
		},
		onSave: async () => {
		},
		onCancel: () => {
			if (confirm(get(t)('actions.annulerLesModificationsDuSwot'))) {
				window.history.back();
			}
		}
	};

	return createSwotActions(context, handlers, {
		saveLoading,
		saveDisabled: false
	});
}

// Exemple 9: Utilisation avec des états réactifs (pour Svelte)
export function createReactiveActions(loadingStates: any = {}, disabledStates: any = {}): any {
	// Exemple d'utilisation avec des stores Svelte
	return createDetailActions(
		() => { /* Back action */ },
		() => { /* Edit action */ },
		() => console.log('Delete'),
		{
			deleteLoading: loadingStates.delete || false,
			editDisabled: disabledStates.edit || false,
			deleteDisabled: disabledStates.delete || false
		}
	);
}

// Exemple 10: Actions avec gestion d'erreurs
export function createActionsWithErrorHandling(...args: any[]): any {
	return createEditActions(
		() => {
			try {
				window.history.back();
			} catch (error) {
				console.error('Erreur lors de l\'annulation:', error);
			}
		},
		async () => {
			try {
				// Logique de sauvegarde
			} catch (error) {
				console.error('Erreur lors de la sauvegarde:', error);
				alert("Translation: domains.common.actions.erreurLorsDeLaSauvegardeV");
			}
		}
	);
}