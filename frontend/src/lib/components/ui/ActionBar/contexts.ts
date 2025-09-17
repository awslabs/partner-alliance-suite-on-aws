import type { ActionConfig } from './types';
import { get } from 'svelte/store';
import { _ } from '$lib/i18n';
  import { t } from '$lib/utils/temp-i18n';

/**
 * Crée les actions pour le contexte de liste d'éléments
 * @param onBack - Fonction de retour en arrière
 * @param onCreate - Fonction de création d'un nouvel élément
 * @returns Configuration des actions pour le contexte liste
 */
export function createListActions(
	onBack: () => void,
	onCreate: () => void
): ActionConfig[] {
	return [
		{
			type: 'back',
			tooltip: get(_)('common.actions.back'),
			onClick: onBack,
			ariaLabel: get(_)('common.actions.back'),
			testId: 'list-back-action'
		},
		{
			type: 'create',
			tooltip: get(_)('common.actions.create'),
			onClick: onCreate,
			ariaLabel: get(_)('common.actions.create'),
			testId: 'list-create-action'
		}
	];
}

/**
 * Crée les actions pour le contexte de détails d'un élément
 * @param onBack - Fonction de retour en arrière
 * @param onEdit - Fonction de modification
 * @param onDelete - Fonction de suppression
 * @param options - Options pour les états de chargement
 * @returns Configuration des actions pour le contexte détails
 */
export function createDetailActions(
	onBack: () => void,
	onEdit: () => void,
	onDelete: () => void,
	options: {
		deleteLoading?: boolean;
		editDisabled?: boolean;
		deleteDisabled?: boolean;
	} = {}
): ActionConfig[] {
	const { deleteLoading = false, editDisabled = false, deleteDisabled = false } = options;

	return [
		{
			type: 'delete',
			tooltip: get(_)('common.actions.delete'),
			onClick: onDelete,
			loading: deleteLoading,
			disabled: deleteDisabled,
			ariaLabel: get(_)('common.actions.delete'),
			testId: 'detail-delete-action'
		},
		{
			type: 'edit',
			tooltip: get(_)('common.actions.edit'),
			onClick: onEdit,
			disabled: editDisabled,
			ariaLabel: get(_)('common.actions.edit'),
			testId: 'detail-edit-action'
		},
		{
			type: 'back',
			tooltip: get(_)('common.actions.back'),
			onClick: onBack,
			ariaLabel: get(_)('common.actions.back'),
			testId: 'detail-back-action'
		}
	];
}

/**
 * Crée les actions pour le contexte d'édition simple avec sauvegarde manuelle
 * @param onCancel - Fonction d'annulation
 * @param onSave - Fonction de sauvegarde
 * @param options - Options pour les états de chargement
 * @returns Configuration des actions pour le contexte édition simple
 */
export function createEditActions(
	onCancel: () => void,
	onSave: () => void,
	options: {
		saveLoading?: boolean;
		saveDisabled?: boolean;
		cancelDisabled?: boolean;
	} = {}
): ActionConfig[] {
	const { saveLoading = false, saveDisabled = false, cancelDisabled = false } = options;

	return [
		{
			type: 'cancel',
			tooltip: get(_)('common.actions.cancel'),
			onClick: onCancel,
			disabled: cancelDisabled,
			ariaLabel: get(_)('common.actions.cancel'),
			testId: 'edit-cancel-action'
		},
		{
			type: 'save',
			tooltip: get(_)('common.actions.save'),
			onClick: onSave,
			loading: saveLoading,
			disabled: saveDisabled,
			ariaLabel: get(_)('common.actions.save'),
			testId: 'edit-save-action'
		}
	];
}

/**
 * Crée les actions pour le contexte d'édition avancée avec sauvegarde automatique
 * @param onBack - Fonction de retour en arrière
 * @param options - Options pour les états
 * @returns Configuration des actions pour le contexte édition avancée
 */
export function createAdvancedEditActions(
	onBack: () => void,
	options: {
		backDisabled?: boolean;
	} = {}
): ActionConfig[] {
	const { backDisabled = false } = options;

	return [
		{
			type: 'back',
			tooltip: get(_)('common.actions.back'),
			onClick: onBack,
			disabled: backDisabled,
			ariaLabel: get(_)('common.actions.back'),
			testId: 'advanced-edit-back-action'
		}
	];
}

/**
 * Crée les actions pour les sous-composants narratifs
 * @param onDelete - Fonction de suppression du narrative
 * @param onViewPrompt - Fonction d'affichage/masquage du prompt
 * @param onDownload - Fonction de téléchargement
 * @param onEdit - Fonction de modification
 * @param states - États de chargement pour chaque action
 * @returns Configuration des actions pour les composants narratifs
 */
export function createNarrativeActions(
	onDelete: () => void,
	onViewPrompt: () => void,
	onDownload: () => void,
	onEdit: () => void,
	states: {
		deleting?: boolean;
		loadingPrompt?: boolean;
		downloading?: boolean;
		editDisabled?: boolean;
		deleteDisabled?: boolean;
	} = {}
): ActionConfig[] {
	const {
		deleting = false,
		loadingPrompt = false,
		downloading = false,
		editDisabled = false,
		deleteDisabled = false
	} = states;

	return [
		{
			type: 'delete',
			tooltip: get(_)('common.actions.delete'),
			onClick: onDelete,
			loading: deleting,
			disabled: deleteDisabled,
			ariaLabel: get(_)('common.actions.delete'),
			testId: 'narrative-delete-action'
		},
		{
			type: 'info',
			tooltip: get(_)('common.actions.info'),
			onClick: onViewPrompt,
			loading: loadingPrompt,
			ariaLabel: get(_)('common.actions.info'),
			testId: 'narrative-prompt-action'
		},
		{
			type: 'download',
			tooltip: get(_)('common.actions.download'),
			onClick: onDownload,
			loading: downloading,
			ariaLabel: get(_)('common.actions.download'),
			testId: 'narrative-download-action'
		},
		{
			type: 'edit',
			tooltip: get(_)('common.actions.edit'),
			onClick: onEdit,
			disabled: editDisabled,
			ariaLabel: get(_)('common.actions.edit'),
			testId: 'narrative-edit-action'
		}
	];
}

/**
 * Crée les actions pour les contextes de références clients
 * @param context - Type de contexte (list, detail, edit)
 * @param handlers - Fonctions de gestion des actions
 * @param states - États de chargement et désactivation
 * @returns Configuration des actions appropriées au contexte
 */
export function createCustomerReferenceActions(
	context: 'list' | 'detail' | 'edit',
	handlers: {
		onBack?: () => void;
		onCreate?: () => void;
		onEdit?: () => void;
		onDelete?: () => void;
		onSave?: () => void;
		onCancel?: () => void;
	},
	states: {
		saveLoading?: boolean;
		deleteLoading?: boolean;
		saveDisabled?: boolean;
		editDisabled?: boolean;
		deleteDisabled?: boolean;
	} = {}
): ActionConfig[] {
	switch (context) {
		case 'list':
			return createListActions(
				handlers.onBack || (() => {}),
				handlers.onCreate || (() => {})
			);

		case 'detail':
			return createDetailActions(
				handlers.onBack || (() => {}),
				handlers.onEdit || (() => {}),
				handlers.onDelete || (() => {}),
				{
					deleteLoading: states.deleteLoading,
					editDisabled: states.editDisabled,
					deleteDisabled: states.deleteDisabled
				}
			);

		case 'edit':
			return createEditActions(
				handlers.onCancel || (() => {}),
				handlers.onSave || (() => {}),
				{
					saveLoading: states.saveLoading,
					saveDisabled: states.saveDisabled
				}
			);

		default:
			return [];
	}
}

/**
 * Crée les actions pour les contextes d'offres packagées
 * @param context - Type de contexte (list, detail, edit)
 * @param handlers - Fonctions de gestion des actions
 * @param states - États de chargement et désactivation
 * @returns Configuration des actions appropriées au contexte
 */
export function createPackagedOfferingActions(
	context: 'list' | 'detail' | 'edit',
	handlers: {
		onBack?: () => void;
		onCreate?: () => void;
		onEdit?: () => void;
		onDelete?: () => void;
		onSave?: () => void;
		onCancel?: () => void;
	},
	states: {
		saveLoading?: boolean;
		deleteLoading?: boolean;
		saveDisabled?: boolean;
		editDisabled?: boolean;
		deleteDisabled?: boolean;
	} = {}
): ActionConfig[] {
	return createCustomerReferenceActions(context, handlers, states);
}

/**
 * Crée les actions pour les contextes de matrices de solutions
 * @param context - Type de contexte (list, detail, advanced-edit)
 * @param handlers - Fonctions de gestion des actions
 * @param states - États de chargement et désactivation
 * @returns Configuration des actions appropriées au contexte
 */
export function createMatrixActions(
	context: 'list' | 'detail' | 'advanced-edit',
	handlers: {
		onBack?: () => void;
		onCreate?: () => void;
		onEdit?: () => void;
		onDelete?: () => void;
	},
	states: {
		deleteLoading?: boolean;
		editDisabled?: boolean;
		deleteDisabled?: boolean;
		backDisabled?: boolean;
	} = {}
): ActionConfig[] {
	switch (context) {
		case 'list':
			return createListActions(
				handlers.onBack || (() => {}),
				handlers.onCreate || (() => {})
			);

		case 'detail':
			return createDetailActions(
				handlers.onBack || (() => {}),
				handlers.onEdit || (() => {}),
				handlers.onDelete || (() => {}),
				{
					deleteLoading: states.deleteLoading,
					editDisabled: states.editDisabled,
					deleteDisabled: states.deleteDisabled
				}
			);

		case 'advanced-edit':
			return createAdvancedEditActions(handlers.onBack || (() => {}), {
				backDisabled: states.backDisabled
			});

		default:
			return [];
	}
}

/**
 * Crée les actions pour les contextes de roadmaps
 * @param context - Type de contexte (list, detail, edit, create)
 * @param handlers - Fonctions de gestion des actions
 * @param states - États de chargement et désactivation
 * @returns Configuration des actions appropriées au contexte
 */
export function createRoadmapActions(
	context: 'list' | 'detail' | 'edit' | 'create',
	handlers: {
		onBack?: () => void;
		onCreate?: () => void;
		onEdit?: () => void;
		onDelete?: () => void;
		onSave?: () => void;
		onCancel?: () => void;
	},
	states: {
		saveLoading?: boolean;
		deleteLoading?: boolean;
		saveDisabled?: boolean;
		editDisabled?: boolean;
		deleteDisabled?: boolean;
	} = {}
): ActionConfig[] {
	switch (context) {
		case 'list':
			return createListActions(
				handlers.onBack || (() => {}),
				handlers.onCreate || (() => {})
			);

		case 'detail':
			return createDetailActions(
				handlers.onBack || (() => {}),
				handlers.onEdit || (() => {}),
				handlers.onDelete || (() => {}),
				{
					deleteLoading: states.deleteLoading,
					editDisabled: states.editDisabled,
					deleteDisabled: states.deleteDisabled
				}
			);

		case 'edit':
		case 'create':
			return createEditActions(
				handlers.onCancel || (() => {}),
				handlers.onSave || (() => {}),
				{
					saveLoading: states.saveLoading,
					saveDisabled: states.saveDisabled
				}
			);

		default:
			return [];
	}
}

/**
 * Crée les actions pour les contextes SWOT
 * @param context - Type de contexte (edit, advanced-edit)
 * @param handlers - Fonctions de gestion des actions
 * @param states - États de chargement et désactivation
 * @returns Configuration des actions appropriées au contexte
 */
export function createSwotActions(
	context: 'edit' | 'advanced-edit',
	handlers: {
		onBack?: () => void;
		onSave?: () => void;
		onCancel?: () => void;
	},
	states: {
		saveLoading?: boolean;
		saveDisabled?: boolean;
		backDisabled?: boolean;
	} = {}
): ActionConfig[] {
	switch (context) {
		case 'edit':
			return createEditActions(
				handlers.onCancel || (() => {}),
				handlers.onSave || (() => {}),
				{
					saveLoading: states.saveLoading,
					saveDisabled: states.saveDisabled
				}
			);

		case 'advanced-edit':
			return createAdvancedEditActions(handlers.onBack || (() => {}), {
				backDisabled: states.backDisabled
			});

		default:
			return [];
	}
}