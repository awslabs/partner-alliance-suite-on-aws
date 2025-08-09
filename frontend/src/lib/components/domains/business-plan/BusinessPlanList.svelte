<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { goto } from "$app/navigation";
  import type { BusinessPlanWithRelations } from "$lib/types/business-plan";
  import type { BusinessPlanWithCompletion, CompletionStatus } from "../../../shared-types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import Pagination from "$lib/components/ui/Pagination.svelte";
  import SearchAndFilter from "$lib/components/ui/SearchAndFilter.svelte";
  import CompletionIndicator from "./CompletionIndicator.svelte";
  import { completionService } from "$lib/services/completion.service";

  // Props
  export let businessPlans: BusinessPlanWithRelations[] = [];
  export let businessPlansWithCompletion: BusinessPlanWithCompletion[] = [];
  export let showCompletion: boolean = true;
  export let loading = false;
  export let error: string | null = null;
  export let pagination = {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false
  };

  // Events
  const dispatch = createEventDispatcher<{
    refresh: void;
    delete: { id: string };
    pageChange: { page: number };
    limitChange: { limit: number };
    search: { query: string };
    create: void;
    sortByCompletion: { enabled: boolean };
    toggleCompletion: { enabled: boolean };
  }>();

  let selectedItems: Set<string> = new Set();
  let showDeleteConfirm = false;
  let itemToDelete: BusinessPlanWithRelations | null = null;
  let searchQuery = '';
  let sortByCompletion = false;

  // Données combinées pour l'affichage
  $: displayBusinessPlans = showCompletion ? businessPlansWithCompletion : businessPlans;
  
  // Tri par completion si activé
  $: sortedBusinessPlans = sortByCompletion && showCompletion 
    ? completionService.sortByCompletionLevel(businessPlansWithCompletion)
    : displayBusinessPlans;

  const handleSelectAll = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.checked) {
      selectedItems = new Set(sortedBusinessPlans.map((bp) => bp.id));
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
    selectedItems = selectedItems;
  };

  const handleDelete = (item: BusinessPlanWithRelations | BusinessPlanWithCompletion) => {
    itemToDelete = item;
    showDeleteConfirm = true;
  };

  const confirmDelete = () => {
    if (itemToDelete) {
      dispatch("delete", { id: itemToDelete.id });
      showDeleteConfirm = false;
      itemToDelete = null;
    }
  };

  const cancelDelete = () => {
    showDeleteConfirm = false;
    itemToDelete = null;
  };

  const handleSearch = (event: CustomEvent<{ query: string }>) => {
    searchQuery = event.detail.query;
    dispatch("search", { query: searchQuery });
  };

  const handleCreateNew = () => {
    dispatch("create");
  };

  const handleSortByCompletion = () => {
    sortByCompletion = !sortByCompletion;
    dispatch("sortByCompletion", { enabled: sortByCompletion });
  };

  const handleToggleCompletion = () => {
    showCompletion = !showCompletion;
    dispatch("toggleCompletion", { enabled: showCompletion });
  };

  const handleCompletionClick = (event: CustomEvent<{ component: string; businessPlanId: string }>) => {
    const { component, businessPlanId } = event.detail;
    
    // Navigation vers l'onglet approprié du Business Plan
    switch (component) {
      case 'swot':
        goto(`/dashboard/business-plan/${businessPlanId}?tab=swot`);
        break;
      case 'matrix':
        goto(`/dashboard/business-plan/${businessPlanId}?tab=matrix`);
        break;
      case 'roadmap':
        goto(`/dashboard/business-plan/${businessPlanId}?tab=roadmap`);
        break;
      case 'narrative':
        goto(`/dashboard/business-plan/${businessPlanId}?tab=narrative`);
        break;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR");
  };

  const getRelationsBadges = (businessPlan: BusinessPlanWithRelations) => {
    const badges = [];
    if (businessPlan.hasSwot) badges.push({ label: 'SWOT', class: 'badge-primary' });
    if (businessPlan.hasMatrix) badges.push({ label: 'Matrice', class: 'badge-secondary' });
    if (businessPlan.hasRoadmap) badges.push({ label: 'Roadmap', class: 'badge-accent' });
    if (businessPlan.hasNarrative) badges.push({ label: 'Narrative', class: 'badge-info' });
    return badges;
  };

  const hasCompletionStatus = (bp: any): bp is BusinessPlanWithCompletion => {
    return bp.completionStatus !== undefined;
  };
</script>

<div class="card bg-base-100 shadow">
  <div class="card-body">
    <!-- Header avec actions -->
    <div class="flex justify-between items-center mb-6">
      <div>
        <p class="text-sm text-base-content/70">
          {pagination.total || 0} Business Plan{(pagination.total || 0) !== 1 ? "s" : ""} au total
          {#if sortedBusinessPlans?.length > 0}
            <span class="text-xs opacity-60">
              ({sortedBusinessPlans.length} affiché{sortedBusinessPlans.length !== 1 ? "s" : ""})
            </span>
          {/if}
        </p>
      </div>
      <div class="flex gap-3">
        <button
          class="btn btn-outline"
          on:click={() => dispatch("refresh")}
          disabled={loading}
        >
          <Icon name="refresh" size="sm" />
          Actualiser
        </button>
        <button class="btn btn-primary" on:click={handleCreateNew}>
          <Icon name="plus" size="sm" />
          Nouveau Business Plan
        </button>
      </div>
    </div>

    <!-- Contrôles de tri et affichage -->
    <div class="flex gap-4 items-center mb-4">
      <div class="form-control">
        <label class="label cursor-pointer">
          <span class="label-text mr-2">Afficher la completion</span>
          <input 
            type="checkbox" 
            class="toggle toggle-primary" 
            bind:checked={showCompletion}
            on:change={handleToggleCompletion}
          />
        </label>
      </div>
      
      {#if showCompletion}
        <div class="form-control">
          <label class="label cursor-pointer">
            <span class="label-text mr-2">Trier par completion</span>
            <input 
              type="checkbox" 
              class="toggle toggle-secondary" 
              bind:checked={sortByCompletion}
              on:change={handleSortByCompletion}
            />
          </label>
        </div>
      {/if}
    </div>

    <!-- Recherche et filtres -->
    <div class="mb-6">
      <SearchAndFilter
        searchPlaceholder="Rechercher un Business Plan..."
        on:search={handleSearch}
      />
    </div>

    <!-- État de chargement -->
    {#if loading}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">Chargement des Business Plans...</p>
      </div>
    {:else if error}
      <div class="alert alert-error">
        <Icon name="exclamation-triangle" size="lg" />
        <div>
          <h3 class="font-bold">Erreur de chargement</h3>
          <div class="text-xs">{error}</div>
        </div>
        <button class="btn btn-sm btn-outline" on:click={() => dispatch("refresh")}>
          Réessayer
        </button>
      </div>
    {:else if !sortedBusinessPlans || sortedBusinessPlans.length === 0}
      <div class="hero min-h-96">
        <div class="hero-content text-center">
          <div class="max-w-md">
            <Icon name="document-text" size="xl" className="mx-auto text-base-content/30" />
            <h1 class="text-2xl font-bold">Aucun Business Plan</h1>
            <p class="py-6 text-base-content/70">
              Commencez par créer votre premier Business Plan pour organiser votre analyse stratégique.
            </p>
            <button class="btn btn-primary" on:click={handleCreateNew}>
              <Icon name="plus" size="sm" />
              Créer un Business Plan
            </button>
          </div>
        </div>
      </div>
    {:else}
      <!-- Table des Business Plans -->
      <div class="overflow-x-auto">
        <table class="table table-zebra">
          <thead>
            <tr>
              <th>
                <label>
                  <input
                    type="checkbox"
                    class="checkbox"
                    on:change={handleSelectAll}
                    checked={selectedItems.size === (sortedBusinessPlans?.length || 0) && (sortedBusinessPlans?.length || 0) > 0}
                  />
                </label>
              </th>
              <th>Titre</th>
              <th>Date</th>
              {#if showCompletion}
                <th>
                  <div class="flex items-center gap-2">
                    État de Completion
                    {#if sortByCompletion}
                      <Icon name="arrow-down" size="xs" class="text-primary" />
                    {/if}
                  </div>
                </th>
              {:else}
                <th>Éléments</th>
              {/if}
              <th>Date de création</th>
              <th>Dernière modification</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {#each sortedBusinessPlans as businessPlan}
              <tr class="hover:bg-base-200" class:bg-primary={selectedItems.has(businessPlan.id)} class:bg-opacity-10={selectedItems.has(businessPlan.id)}>
                <th>
                  <label>
                    <input
                      type="checkbox"
                      class="checkbox"
                      checked={selectedItems.has(businessPlan.id)}
                      on:change={() => handleSelectItem(businessPlan.id)}
                    />
                  </label>
                </th>
                <td>
                  <div class="font-bold">{businessPlan.title}</div>
                </td>
                <td>
                  <div class="text-sm">{formatDate(businessPlan.date)}</div>
                </td>
                <td>
                  {#if showCompletion && hasCompletionStatus(businessPlan)}
                    <div class="flex justify-center" on:click|stopPropagation>
                      <CompletionIndicator 
                        status={businessPlan.completionStatus}
                        businessPlanId={businessPlan.id}
                        size="sm"
                        on:componentClick={handleCompletionClick}
                      />
                    </div>
                  {:else}
                    <div class="flex flex-wrap gap-1">
                      {#each getRelationsBadges(businessPlan) as badge}
                        <div class="badge {badge.class} badge-sm">
                          {badge.label}
                        </div>
                      {/each}
                      {#if getRelationsBadges(businessPlan).length === 0}
                        <div class="text-sm opacity-50">Aucun élément</div>
                      {/if}
                    </div>
                  {/if}
                </td>
                <td class="text-sm opacity-70">{formatDate(businessPlan.createdAt)}</td>
                <td class="text-sm opacity-70">{formatDate(businessPlan.updatedAt)}</td>
                <td>
                  <div class="flex gap-2">
                    <a
                      href="/dashboard/business-plan/{businessPlan.id}"
                      class="btn btn-ghost btn-xs"
                      title="Voir"
                    >
                      <Icon name="eye" size="sm" />
                    </a>
                    <a
                      href="/dashboard/business-plan/{businessPlan.id}/edit"
                      class="btn btn-ghost btn-xs"
                      title="Modifier"
                    >
                      <Icon name="pencil" size="sm" />
                    </a>
                    <button
                      class="btn btn-ghost btn-xs text-error"
                      on:click={() => handleDelete(businessPlan)}
                      title="Supprimer"
                    >
                      <Icon name="trash" size="sm" />
                    </button>
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="mt-6 border-t pt-4">
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          hasNext={pagination.hasNext}
          hasPrevious={pagination.hasPrevious}
          {loading}
          on:pageChange={(e) => dispatch('pageChange', e.detail)}
          on:limitChange={(e) => dispatch('limitChange', e.detail)}
        />
      </div>
    {/if}
  </div>
</div>

<!-- Modal de confirmation de suppression -->
{#if showDeleteConfirm && itemToDelete}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg">Confirmer la suppression</h3>
      <p class="py-4">
        Êtes-vous sûr de vouloir supprimer le Business Plan <strong>{itemToDelete.title}</strong> ?
      </p>
      <p class="text-error text-sm">Cette action supprimera également tous les éléments associés (SWOT, matrices, roadmaps, narratives).</p>
      <div class="modal-action">
        <button class="btn btn-outline" on:click={cancelDelete}>Annuler</button>
        <button class="btn btn-error" on:click={confirmDelete}>Supprimer</button>
      </div>
    </div>
  </div>
{/if}