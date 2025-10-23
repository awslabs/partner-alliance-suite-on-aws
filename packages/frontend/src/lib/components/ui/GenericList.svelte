<script lang="ts" generics="T extends { id: string }">
    import { createEventDispatcher } from "svelte";
    import Icon from "./Icon.svelte";
    import ActionBar from "./ActionBar/ActionBar.svelte";
    import Pagination from "./Pagination.svelte";
    import type { ActionConfig } from "./ActionBar/types";
    import { t, _ } from "$lib/i18n";

    // Types génériques
    interface ListItem {
        id: string;
        [key: string]: any;
    }

    interface PaginationData {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasNext: boolean;
        hasPrevious: boolean;
    }

    // Props
    export let items: T[] = [];
    export let loading: boolean = false;
    export let error: string | null = null;
    export let pagination: PaginationData = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrevious: false,
    };
    export let title: string;
    export let createButtonText = $t("common.actions.create");
    export let createPath: string;
    export let editPath: (item: T) => string;
    export let viewPath: (item: T) => string;
    export let deleteConfirmMessage: (item: T) => string;
    export let emptyMessage = $_("common.messages.noItems");
    export let actions: ActionConfig[] = [];

    // Events
    const dispatch = createEventDispatcher<{
        refresh: void;
        delete: { id: string };
        pageChange: { page: number };
        limitChange: { limit: number };
        create: void;
        edit: { item: T };
        view: { item: T };
    }>();

    // État local
    let selectedItems: Set<string> = new Set();

    // Gestion de la sélection
    const handleSelectAll = (event: Event) => {
        const target = event.target as HTMLInputElement;
        if (target.checked) {
            selectedItems = new Set(items.map((item: any) => item.id));
        } else {
            selectedItems = new Set();
        }
    };

    const handleSelectItem = (id: string) => {
        if (selectedItems.has(id)) {
            selectedItems.delete(id);
        } else {
            selectedItems.add(id);
        }
        selectedItems = selectedItems; // Trigger reactivity
    };

    // Actions
    const handleCreate = () => {
        if (createPath) {
            window.location.href = createPath;
        } else {
            dispatch("create");
        }
    };

    const handleView = (item: T) => {
        if (viewPath) {
            window.location.href = viewPath(item);
        } else {
            dispatch("view", { item });
        }
    };

    const handleEdit = (item: T) => {
        if (editPath) {
            window.location.href = editPath(item);
        } else {
            dispatch("edit", { item });
        }
    };

    const handleDelete = (item: T) => {
        const confirmed = confirm(deleteConfirmMessage(item));
        if (confirmed) {
            dispatch("delete", { id: item.id });
        }
    };

    const handleRefresh = () => {
        dispatch("refresh");
    };

    // Actions de la barre d'actions
    const defaultActions: ActionConfig[] = [
        {
            type: "create",
            tooltip: createButtonText,
            onClick: handleCreate,
        },
    ];

    $: allActions = [...actions, ...defaultActions];

    // Auto-generated variable declarations to fix TypeScript errors
    export const className: string = "";
</script>

<div class="space-y-6">
    <!-- Header avec titre et actions -->
    <div class="flex items-center justify-between">
        <h1 class="text-3xl font-bold">{title}</h1>
        <ActionBar actions={allActions} />
    </div>

    <!-- État de chargement -->
    {#if loading}
        <div class="flex justify-center items-center py-12">
            <div class="loading loading-spinner loading-lg"></div>
            <span class="ml-3 text-lg">{$t("common.states.loading")}</span>
        </div>
    {:else if error}
        <!-- État d'erreur -->
        <div class="alert alert-error">
            <Icon name="exclamation-triangle" size="sm" />
            <span>{error}</span>
            <button
                class="btn btn-sm btn-outline"
                on:click={handleRefresh}
                aria-label={$_("domains.common.list.rEssayer")}
            >
                <Icon name="arrow-clockwise" size="sm" />
                Réessayer
            </button>
        </div>
    {:else if items.length === 0}
        <!-- État vide -->
        <div class="text-center py-12">
            <Icon name="inbox" size="2xl" className="text-gray-400 mb-4" />
            <p class="text-xl text-gray-600 mb-4">{emptyMessage}</p>
            <button
                class="btn btn-primary"
                on:click={handleCreate}
                aria-label={$_("domains.common.list.crErUnNouvelLMent")}
            >
                <Icon name="plus" size="sm" />
                {createButtonText}
            </button>
        </div>
    {:else}
        <!-- Liste des éléments -->
        <div class="bg-white rounded-lg shadow overflow-hidden">
            <!-- Header du tableau avec sélection -->
            <div class="px-6 py-4 border-b border-gray-200 bg-gray-50">
                <div class="flex items-center">
                    <input
                        type="checkbox"
                        class="checkbox checkbox-sm"
                        checked={selectedItems.size === items.length &&
                            items.length > 0}
                        indeterminate={selectedItems.size > 0 &&
                            selectedItems.size < items.length}
                        on:change={handleSelectAll}
                    />
                    <span class="ml-3 text-sm text-gray-700">
                        {selectedItems.size > 0
                            ? `${selectedItems.size} sélectionné(s)`
                            : $t("common.actions.selectAll")}
                    </span>
                </div>
            </div>

            <!-- Contenu de la liste (slot pour personnalisation) -->
            <div class="divide-y divide-gray-200">
                {#each items as item (item.id)}
                    <div class="px-6 py-4 hover:bg-gray-50 transition-colors">
                        <div class="flex items-center">
                            <!-- Checkbox de sélection -->
                            <input
                                type="checkbox"
                                class="checkbox checkbox-sm"
                                checked={selectedItems.has(item.id)}
                                on:change={() => handleSelectItem(item.id)}
                            />

                            <!-- Contenu personnalisé via slot -->
                            <div class="ml-4 flex-1">
                                <slot
                                    name="item"
                                    {item}
                                    {handleView}
                                    {handleEdit}
                                    {handleDelete}
                                >
                                    <!-- Contenu par défaut si pas de slot -->
                                    <div
                                        class="flex items-center justify-between"
                                    >
                                        <div>
                                            <h3
                                                class="text-lg font-medium text-gray-900"
                                            >
                                                {(item as any).name ||
                                                    (item as any).title ||
                                                    item.id}
                                            </h3>
                                            {#if (item as any).description}
                                                <p
                                                    class="text-sm text-gray-600"
                                                >
                                                    {(item as any).description}
                                                </p>
                                            {/if}
                                        </div>
                                        <div
                                            class="flex items-center space-x-2"
                                        >
                                            <button
                                                class="btn btn-sm btn-ghost"
                                                on:click={() =>
                                                    handleView(item)}
                                                aria-label={$_("domains.common.list.voirLesDTails")}
                                                title={$_("domains.common.list.voir")}
                                            >
                                                <Icon name="eye" size="sm" />
                                            </button>
                                            <button
                                                class="btn btn-sm btn-ghost"
                                                on:click={() =>
                                                    handleEdit(item)}
                                                aria-label={$_("domains.common.list.modifierLLMent")}
                                                title={$t("common.actions.edit")}
                                            >
                                                <Icon name="pencil" size="sm" />
                                            </button>
                                            <button
                                                class="btn btn-sm btn-ghost text-error hover:bg-error hover:text-error-content"
                                                on:click={() =>
                                                    handleDelete(item)}
                                                aria-label={$_("domains.common.list.supprimerLLMent")}
                                                title={$t(
                                                    "common.actions.delete",
                                                )}
                                            >
                                                <Icon name="trash" size="sm" />
                                            </button>
                                        </div>
                                    </div>
                                </slot>
                            </div>
                        </div>
                    </div>
                {/each}
            </div>
        </div>

        <!-- Pagination -->
        {#if pagination.totalPages > 1}
            <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                hasNext={pagination.hasNext}
                hasPrevious={pagination.hasPrevious}
                on:pageChange={(e: any) =>
                    dispatch("pageChange", { page: e.detail.page })}
                on:limitChange={(e: any) =>
                    dispatch("limitChange", { limit: e.detail.limit })}
            />
        {/if}
    {/if}
</div>
