<script lang="ts">
  import { onMount } from "svelte";
  // Navigation function
  const goto = (url: string) => {
    if (typeof window !== "undefined") {
      window.location.href = url;
    }
  };
  import type { BusinessPlanWithCompletion } from "$lib/types";
  import { completionService } from "$lib/services/completion.service";
  import CompletionIndicator from "./CompletionIndicator.svelte";
  import LoadingSpinner from "$lib/components/ui/LoadingSpinner.svelte";
  import { _ } from "$lib/i18n";

  // Props
  export let showCompletion: boolean = true;
  export let sortByCompletion: boolean = false;
  export let filterLevel: "all" | "complete" | "good" | "started" | "empty" =
    "all";

  // État local
  let businessPlans: BusinessPlanWithCompletion[] = [];
  let loading: boolean = true;
  let error: string | null = null;
  let statistics: any = null;

  // Données filtrées et triées
  $: filteredBusinessPlans = getFilteredAndSortedBusinessPlans(
    businessPlans,
    filterLevel,
    sortByCompletion,
  );

  /**
   * Charge les Business Plans avec ou sans completion selon la configuration
   */
  async function loadBusinessPlans(): Promise<void> {
    try {
      loading = true;
      error = null;

      if (showCompletion) {
        businessPlans =
          await completionService.getBusinessPlansWithCompletion();
        statistics = completionService.getCompletionStatistics(businessPlans);
      } else {
        const plansWithoutCompletion =
          await completionService.getBusinessPlansWithoutCompletion();
        // Ajouter un statut de completion par défaut pour l'affichage
        businessPlans = plansWithoutCompletion.map((bp) => ({
          ...bp,
          completionStatus: completionService.getDefaultCompletionStatus(),
        }));
      }
    } catch (err) {
      error =
        err instanceof Error ? err.message : $_("domains.common.messages.unknownError");
    } finally {
      loading = false;
    }
  }

  /**
   * Filtre et trie les Business Plans selon les critères
   */
  function getFilteredAndSortedBusinessPlans(
    plans: BusinessPlanWithCompletion[],
    level: string,
    sortByCompletion: boolean,
  ): BusinessPlanWithCompletion[] {
    let filtered = [...plans];

    // Filtrage par niveau de completion
    if (level !== "all") {
      filtered = completionService.filterByCompletionLevel(
        filtered,
        level as any,
      );
    }

    // Tri par completion si demandé
    if (sortByCompletion) {
      filtered = completionService.sortByCompletionLevel(filtered);
    } else {
      // Tri par date de mise à jour par défaut
      filtered.sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
    }

    return filtered;
  }

  /**
   * Gère le clic sur un composant de completion
   */
  function handleCompletionClick(event: CustomEvent): void {
    const { component, businessPlanId } = event.detail;

    // Navigation vers l'onglet approprié du Business Plan
    switch (component) {
      case "swot":
        goto(`/dashboard/business-plan/${businessPlanId}/swot`);
        break;
      case "matrix":
        goto(`/dashboard/business-plan/${businessPlanId}/matrix`);
        break;
      case "roadmap":
        goto(`/dashboard/business-plan/${businessPlanId}/roadmap`);
        break;
      case "narrative":
        goto(`/dashboard/business-plan/${businessPlanId}/narratives`);
        break;
    }
  }

  /**
   * Gère le clic sur une ligne de Business Plan
   */
  function handleBusinessPlanClick(
    businessPlan: BusinessPlanWithCompletion,
  ): void {
    goto(`/business-plans/${businessPlan.id}`);
  }

  /**
   * Formate une date pour l'affichage
   */
  function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  /**
   * Obtient la classe CSS pour le niveau de completion
   */
  function getCompletionLevelClass(
    businessPlan: BusinessPlanWithCompletion,
  ): string {
    const color = completionService.getCompletionLevelColor(
      businessPlan.completionStatus,
    );

    switch (color) {
      case "green":
        return "border-l-green-500 bg-green-50";
      case "orange":
        return "border-l-orange-500 bg-orange-50";
      case "red":
        return "border-l-red-500 bg-red-50";
      default:
        return "border-l-gray-300 bg-white";
    }
  }

  // Chargement initial
  onMount(() => {
    loadBusinessPlans();
  });
</script>

<div class="business-plan-list-with-completion">
  <!-- En-tête avec statistiques -->
  {#if showCompletion && statistics}
    <div class="mb-6 bg-white rounded-lg shadow-sm border p-4">
      <h3 class="text-lg font-semibold mb-3">Statistiques de Completion</h3>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="text-center">
          <div class="text-2xl font-bold text-green-600">
            {statistics.complete}
          </div>
          <div class="text-sm text-gray-600">
            Complets ({statistics.percentages.complete}%)
          </div>
        </div>
        <div class="text-center">
          <div class="text-2xl font-bold text-orange-600">
            {statistics.good}
          </div>
          <div class="text-sm text-gray-600">
            Bons ({statistics.percentages.good}%)
          </div>
        </div>
        <div class="text-center">
          <div class="text-2xl font-bold text-blue-600">
            {statistics.started}
          </div>
          <div class="text-sm text-gray-600">
            Démarrés ({statistics.percentages.started}%)
          </div>
        </div>
        <div class="text-center">
          <div class="text-2xl font-bold text-gray-600">{statistics.empty}</div>
          <div class="text-sm text-gray-600">
            Vides ({statistics.percentages.empty}%)
          </div>
        </div>
      </div>
    </div>
  {/if}

  <!-- Contrôles de filtrage et tri -->
  <div class="mb-4 flex flex-wrap gap-4 items-center">
    <div class="flex items-center gap-2">
      <label for="filter-level" class="text-sm font-medium text-gray-700"
        >Filtrer:</label
      >
      <select
        id="filter-level"
        bind:value={filterLevel}
        class="border border-gray-300 rounded-md px-3 py-1 text-sm"
      >
        <option value="all">Tous</option>
        <option value="complete">Complets</option>
        <option value="good">Bons</option>
        <option value="started">Démarrés</option>
        <option value="empty">Vides</option>
      </select>
    </div>

    <div class="flex items-center gap-2">
      <input
        type="checkbox"
        id="sort-completion"
        bind:checked={sortByCompletion}
        class="rounded border-gray-300"
      />
      <label for="sort-completion" class="text-sm font-medium text-gray-700">
        Trier par completion
      </label>
    </div>

    <div class="flex items-center gap-2">
      <input
        type="checkbox"
        id="show-completion"
        bind:checked={showCompletion}
        on:change={loadBusinessPlans}
        class="rounded border-gray-300"
      />
      <label for="show-completion" class="text-sm font-medium text-gray-700">
        Afficher la completion
      </label>
    </div>
  </div>

  <!-- État de chargement -->
  {#if loading}
    <div class="flex justify-center items-center py-12">
      <LoadingSpinner size="lg" />
      <span class="ml-3 text-gray-600">Chargement des Business Plans...</span>
    </div>
  {:else if error}
    <!-- État d'erreur -->
    <div class="bg-red-50 border border-red-200 rounded-lg p-4">
      <div class="flex items-center">
        <div class="text-red-600 mr-3">⚠️</div>
        <div>
          <h3 class="text-red-800 font-medium">Erreur de chargement</h3>
          <p class="text-red-700 text-sm mt-1">{error}</p>
        </div>
      </div>
      <button
        on:click={loadBusinessPlans}
        class="mt-3 bg-red-600 text-white px-4 py-2 rounded-md text-sm hover:bg-red-700"
      >
        Réessayer
      </button>
    </div>
  {:else if filteredBusinessPlans.length === 0}
    <!-- État vide -->
    <div class="text-center py-12">
      <div class="text-gray-400 text-6xl mb-4">📋</div>
      <h3 class="text-lg font-medium text-gray-900 mb-2">
        Aucun Business Plan trouvé
      </h3>
      <p class="text-gray-600">
        {filterLevel === "all"
          ? $_("domains.businessPlan.suggestions.createFirstPlan")
          : `Aucun Business Plan ne correspond au filtre "${filterLevel}".`}
      </p>
    </div>
  {:else}
    <!-- Liste des Business Plans -->
    <div class="space-y-3">
      {#each filteredBusinessPlans as businessPlan (businessPlan.id)}
        <div
          class="business-plan-card border-l-4 {getCompletionLevelClass(
            businessPlan,
          )} 
                 rounded-lg shadow-sm border border-gray-200 p-4 cursor-pointer
                 hover:shadow-md transition-shadow"
          on:click={() => handleBusinessPlanClick(businessPlan)}
          role="button"
          tabindex="0"
          on:keydown={(e: any) =>
            e.key === "Enter" && handleBusinessPlanClick(businessPlan)}
        >
          <div class="flex items-center justify-between">
            <!-- Informations du Business Plan -->
            <div class="flex-1">
              <h3 class="text-lg font-semibold text-gray-900 mb-1">
                {businessPlan.title}
              </h3>
              <div class="flex items-center gap-4 text-sm text-gray-600">
                <span>📅 {formatDate(businessPlan.date)}</span>
                <span>🔄 Modifié le {formatDate(businessPlan.updatedAt)}</span>
                {#if showCompletion}
                  <span class="font-medium">
                    {completionService.getCompletionLevelDescription(
                      businessPlan.completionStatus,
                    )}
                  </span>
                {/if}
              </div>
            </div>

            <!-- Indicateur de completion -->
            {#if showCompletion}
              <button
                class="ml-4 bg-transparent border-none p-0 cursor-pointer"
                on:click|stopPropagation
                aria-label={$_("domains.common.messages.viewCompletionDetails")}
              >
                <CompletionIndicator
                  status={businessPlan.completionStatus}
                  businessPlanId={businessPlan.id}
                  size="md"
                  on:componentClick={handleCompletionClick}
                />
              </button>
            {/if}
          </div>
        </div>
      {/each}
    </div>

    <!-- Résumé en bas -->
    <div class="mt-6 text-center text-sm text-gray-600">
      Affichage de {filteredBusinessPlans.length} Business Plan{filteredBusinessPlans.length >
      1
        ? "s"
        : ""}
      {filterLevel !== "all" ? ` (filtrés sur "${filterLevel}")` : ""}
      sur {businessPlans.length} au total
    </div>
  {/if}
</div>

<style>
  .business-plan-card {
    transition: all 0.2s ease-in-out;
  }

  .business-plan-card:hover {
    transform: translateY(-1px);
  }

  .business-plan-card:active {
    transform: translateY(0);
  }
</style>
