import { describe, it, expect, vi } from 'vitest';
import { t } from '$lib/utils/temp-i18n';
import {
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

describe('Action Contexts', () => {
	describe('createListActions', () => {
		it('should create correct actions for list context', () => {
			const onBack = vi.fn();
			const onCreate = vi.fn();

			const actions = createListActions(onBack, onCreate);

			expect(actions).toHaveLength(2);
			expect(actions[0]).toMatchObject({
				type: 'back',
				tooltip: t('common.actions.back'),
				testId: 'list-back-action'
			});
			expect(actions[1]).toMatchObject({
				type: 'create',
				tooltip: t('common.actions.create'),
				testId: 'list-create-action'
			});
		});

		it('should call handlers when actions are triggered', () => {
			const onBack = vi.fn();
			const onCreate = vi.fn();

			const actions = createListActions(onBack, onCreate);

			actions[0].onClick();
			actions[1].onClick();

			expect(onBack).toHaveBeenCalledOnce();
			expect(onCreate).toHaveBeenCalledOnce();
		});
	});

	describe('createDetailActions', () => {
		it('should create correct actions for detail context', () => {
			const onBack = vi.fn();
			const onEdit = vi.fn();
			const onDelete = vi.fn();

			const actions = createDetailActions(onBack, onEdit, onDelete);

			expect(actions).toHaveLength(3);
			expect(actions[0].type).toBe('delete');
			expect(actions[1].type).toBe('edit');
			expect(actions[2].type).toBe('back');
		});

		it('should handle loading states correctly', () => {
			const onBack = vi.fn();
			const onEdit = vi.fn();
			const onDelete = vi.fn();

			const actions = createDetailActions(onBack, onEdit, onDelete, {
				deleteLoading: true,
				editDisabled: true
			});

			expect(actions[0].loading).toBe(true);
			expect(actions[1].disabled).toBe(true);
		});
	});

	describe('createEditActions', () => {
		it('should create correct actions for edit context', () => {
			const onCancel = vi.fn();
			const onSave = vi.fn();

			const actions = createEditActions(onCancel, onSave);

			expect(actions).toHaveLength(2);
			expect(actions[0].type).toBe('cancel');
			expect(actions[1].type).toBe('save');
		});

		it('should handle save loading state', () => {
			const onCancel = vi.fn();
			const onSave = vi.fn();

			const actions = createEditActions(onCancel, onSave, {
				saveLoading: true
			});

			expect(actions[1].loading).toBe(true);
		});
	});

	describe('createAdvancedEditActions', () => {
		it('should create only back action for advanced edit context', () => {
			const onBack = vi.fn();

			const actions = createAdvancedEditActions(onBack);

			expect(actions).toHaveLength(1);
			expect(actions[0].type).toBe('back');
			expect(actions[0].ariaLabel).toContain('sauvegarde automatique');
		});
	});

	describe(t('domains.createnarrativeactions'), () => {
		it('should create correct actions for narrative context', () => {
			const onDelete = vi.fn();
			const onViewPrompt = vi.fn();
			const onDownload = vi.fn();
			const onEdit = vi.fn();

			const actions = createNarrativeActions(
				onDelete,
				onViewPrompt,
				onDownload,
				onEdit
			);

			expect(actions).toHaveLength(4);
			expect(actions[0].type).toBe('delete');
			expect(actions[1].type).toBe('info');
			expect(actions[2].type).toBe('download');
			expect(actions[3].type).toBe('edit');
		});

		it('should handle all loading states', () => {
			const onDelete = vi.fn();
			const onViewPrompt = vi.fn();
			const onDownload = vi.fn();
			const onEdit = vi.fn();

			const actions = createNarrativeActions(
				onDelete,
				onViewPrompt,
				onDownload,
				onEdit,
				{
					deleting: true,
					loadingPrompt: true,
					downloading: true,
					editDisabled: true
				}
			);

			expect(actions[0].loading).toBe(true); // delete
			expect(actions[1].loading).toBe(true); // info
			expect(actions[2].loading).toBe(true); // download
			expect(actions[3].disabled).toBe(true); // edit
		});
	});

	describe('createCustomerReferenceActions', () => {
		it('should create list actions for list context', () => {
			const handlers = {
				onBack: vi.fn(),
				onCreate: vi.fn()
			};

			const actions = createCustomerReferenceActions('list', handlers);

			expect(actions).toHaveLength(2);
			expect(actions[0].type).toBe('back');
			expect(actions[1].type).toBe('create');
		});

		it('should create detail actions for detail context', () => {
			const handlers = {
				onBack: vi.fn(),
				onEdit: vi.fn(),
				onDelete: vi.fn()
			};

			const actions = createCustomerReferenceActions('detail', handlers);

			expect(actions).toHaveLength(3);
			expect(actions[0].type).toBe('delete');
			expect(actions[1].type).toBe('edit');
			expect(actions[2].type).toBe('back');
		});

		it('should create edit actions for edit context', () => {
			const handlers = {
				onCancel: vi.fn(),
				onSave: vi.fn()
			};

			const actions = createCustomerReferenceActions('edit', handlers);

			expect(actions).toHaveLength(2);
			expect(actions[0].type).toBe('cancel');
			expect(actions[1].type).toBe('save');
		});
	});

	describe('createMatrixActions', () => {
		it('should create advanced edit actions for advanced-edit context', () => {
			const handlers = {
				onBack: vi.fn()
			};

			const actions = createMatrixActions('advanced-edit', handlers);

			expect(actions).toHaveLength(1);
			expect(actions[0].type).toBe('back');
		});
	});

	describe(t('domains.createroadmapactions'), () => {
		it('should handle create context same as edit', () => {
			const handlers = {
				onCancel: vi.fn(),
				onSave: vi.fn()
			};

			const actions = createRoadmapActions('create', handlers);

			expect(actions).toHaveLength(2);
			expect(actions[0].type).toBe('cancel');
			expect(actions[1].type).toBe('save');
		});
	});

	describe('createSwotActions', () => {
		it('should create edit actions for edit context', () => {
			const handlers = {
				onCancel: vi.fn(),
				onSave: vi.fn()
			};

			const actions = createSwotActions('edit', handlers);

			expect(actions).toHaveLength(2);
			expect(actions[0].type).toBe('cancel');
			expect(actions[1].type).toBe('save');
		});

		it('should create advanced edit actions for advanced-edit context', () => {
			const handlers = {
				onBack: vi.fn()
			};

			const actions = createSwotActions('advanced-edit', handlers);

			expect(actions).toHaveLength(1);
			expect(actions[0].type).toBe('back');
		});
	});
});