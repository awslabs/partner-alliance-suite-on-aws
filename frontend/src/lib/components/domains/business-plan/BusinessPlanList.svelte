<script lang="ts">
  import { createEventDispatcher } from "svelte";
  // Navigation function
  const goto = (url: string) => {
    if (typeof window !== "undefined") {
      window.location.href = url;
    }
  };
  import type { BusinessPlanWithRelations } from "$lib/types/business-plan";
  import type {
    BusinessPlanWithCompletion,
    CompletionStatus,
  } from "$lib/types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import Pagination from "$lib/components/ui/Pagination.svelte";
  import CompletionIndicator from "./CompletionIndicator.svelte";
  import { _ } from "$lib/i18n";

  // Props
  export let businessPlans: BusinessPlanWithRelations[] = [];
  export let businessPlansWithCompletion: BusinessPlanWithCompletion[] = [];
  export let showCompletion: boolean = true;
  export let loading: boolean = false;
  export let error: string | null = null;
  export let pagination = {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false,
  };

  // Events
  const dispatch = createEventDispatcher<{
    refresh: void;
    delete: { id: string };
    pageChange: { page: number };
    limitChange: { limit: number };
  }>();

  let selectedItems: Set<string> = new Set();
  let showDeleteConfirm: boolean = false;
  let itemToDelete: BusinessPlanWithRelations | null = null;

  // Données combinées pour l'affichage
  $: displayBusinessPlans = showCompletion
    ? businessPlansWithCompletion
    : businessPlans;

  const handleSelectAll = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.checked) {
      selectedItems = new Set(displayBusinessPlans.map((bp: any) => bp.id));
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

  const handleDelete = (
    item: BusinessPlanWithRelations | BusinessPlanWithCompletion,
  ) => {
    itemToDelete = item as BusinessPlanWithRelations;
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

  const handleCompletionClick = (
    event: CustomEvent<{ component: string; businessPlanId: string }>,
  ) => {
    const { component, businessPlanId } = event.detail;

    // Navigation vers l'onglet approprié du Business Plan
    switch (component) {
      case "swot":
        goto(`/dashboard/business-plan/${businessPlanId}?tab=swot`);
        break;
      case "matrix":
        goto(`/dashboard/business-plan/${businessPlanId}?tab=matrix`);
        break;
      case "roadmap":
        goto(`/dashboard/business-plan/${businessPlanId}?tab=roadmap`);
        break;
      case "narrative":
        goto(`/dashboard/business-plan/${businessPlanId}?tab=narrative`);
        break;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR");
  };

  const getRelationsBadges = (businessPlan: BusinessPlanWithRelations) => {
    const badges = [];
    if (businessPlan.hasSwot)
      badges.push({ label: $_("domains.swot.title"), class: "badge-primary" });
    if (businessPlan.hasMatrix)
      badges.push({
        label: $_("domains.solutionMatrix.title"),
        class: "badge-secondary",
      });
    if (businessPlan.hasRoadmap)
      badges.push({ label: $_("domains.solutionMatrix.detail.roadmap"), class: "badge-accent" });
    if (businessPlan.hasNarrative)
      badges.push({ label: $_("domains.narratives.title"), class: "badge-info" });
    return badges;
  };

  const hasCompletionStatus = (bp: any): bp is BusinessPlanWithCompletion => {
    return bp.completionStatus !== undefined;
  };
</script>

<div class="card bg-base-100 shadow">
  <div class="card-body">
    <!-- État de chargement -->
    {#if loading}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">
          {$_("domains.businessPlan.messages.loadingPlans")}
        </p>
      </div>
    {:else if error}
      <div class="alert alert-error">
        <Icon name="error" size="lg" />
        <div>
          <h3 class="font-bold">{$_("common.messages.serverError")}</h3>
          <div class="text-xs">{error}</div>
        </div>
        <button
          class="btn btn-sm btn-outline"
          on:click={() => dispatch("refresh")}
        >
          {$_("common.messages.tryAgain")}
        </button>
      </div>
    {:else if !displayBusinessPlans || displayBusinessPlans.length === 0}
      <div class="hero min-h-96">
        <div class="hero-content text-center">
          <div class="max-w-md">
            <Icon
              name="document"
              size="xl"
              className="mx-auto text-base-content/30"
            />
            <h1 class="text-2xl font-bold">
              {$_("domains.businessPlan.messages.noPlans")}
            </h1>
            <p class="py-6 text-base-content/70">
              Commencez par créer votre premier Business Plan pour organiser
              votre analyse stratégique.
            </p>
          </div>
        </div>
      </div>
    {:else}
      <!-- Table des Business Plans -->
      <div class="overflow-x-auto">
        <table class="table table-zebra">
          <thead>
            <tr>
              <th>{$_("domains.businessPlan.fields.title")}</th>
              <th>{$_("common.time.date")}</th>
              {#if showCompletion}
                <th>Completion</th>
              {:else}
                <th>Éléments</th>
              {/if}
              <th>{$_("domains.businessPlan.fields.createdAt")}</th>
              <th>{$_("domains.businessPlan.fields.updatedAt")}</th>
              <th>{$_("common.actions.availableActions")}</th>
            </tr>
          </thead>
          <tbody>
            {#each displayBusinessPlans as businessPlan}
              <tr class="hover:bg-base-200">
                <td>
                  <a
                    href="/dashboard/business-plan/{businessPlan.id}"
                    class="font-bold text-primary hover:text-primary-focus hover:underline"
                  >
                    {businessPlan.title}
                  </a>
                </td>
                <td>
                  <div class="text-sm">{formatDate(businessPlan.date)}</div>
                </td>
                <td>
                  {#if showCompletion && hasCompletionStatus(businessPlan)}
                    <button
                      class="flex justify-center bg-transparent border-none p-0 cursor-pointer"
                      on:click|stopPropagation
                      aria-label={$_("domains.common.messages.viewCompletionDetails")}
                    >
                      <CompletionIndicator
                        status={businessPlan.completionStatus}
                        businessPlanId={businessPlan.id}
                        size="sm"
                        on:componentClick={handleCompletionClick}
                      />
                    </button>
                  {:else}
                    <div class="flex flex-wrap gap-1">
                      {#each getRelationsBadges(businessPlan as BusinessPlanWithRelations) as badge}
                        <div class="badge {badge.class} badge-sm">
                          {badge.label}
                        </div>
                      {/each}
                      {#if getRelationsBadges(businessPlan as BusinessPlanWithRelations).length === 0}
                        <div class="text-sm opacity-50">
                          {$_("common.states.empty")}
                        </div>
                      {/if}
                    </div>
                  {/if}
                </td>
                <td class="text-sm opacity-70"
                  >{formatDate(businessPlan.createdAt)}</td
                >
                <td class="text-sm opacity-70"
                  >{formatDate(businessPlan.updatedAt)}</td
                >
                <td>
                  <div class="flex gap-2">
                    <a
                      href="/dashboard/business-plan/{businessPlan.id}/edit"
                      class="btn btn-ghost btn-xs"
                      title={$_("common.actions.edit")}
                    >
                      <Icon name="edit" size="sm" />
                    </a>
                    <button
                      class="btn btn-ghost btn-xs text-error"
                      on:click={() => handleDelete(businessPlan)}
                      title={$_("common.actions.delete")}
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
          on:pageChange={(e: any) => dispatch("pageChange", e.detail)}
          on:limitChange={(e: any) => dispatch("limitChange", e.detail)}
        />
      </div>
    {/if}
  </div>
</div>

<!-- Modal de confirmation de suppression -->
{#if showDeleteConfirm && itemToDelete}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg">
        {$_("domains.businessPlan.messages.deleteConfirm")}
      </h3>
      <p class="py-4">
        Êtes-vous sûr de vouloir supprimer le Business Plan <strong
          >{itemToDelete.title}</strong
        > ?
      </p>
      <p class="text-error text-sm">
        Cette action supprimera également tous les éléments associés (SWOT,
        matrices, roadmaps, narratives).
      </p>
      <div class="modal-action">
        <button class="btn btn-outline" on:click={cancelDelete}
          >{$_("common.actions.cancel")}</button
        >
        <button class="btn btn-error" on:click={confirmDelete}
          >{$_("common.actions.delete")}</button
        >
      </div>
    </div>
  </div>
{/if}
