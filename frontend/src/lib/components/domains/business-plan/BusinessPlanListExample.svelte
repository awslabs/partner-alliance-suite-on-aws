<script lang="ts">
  import { onMount } from 'svelte';
  import BusinessPlanList from './BusinessPlanList.svelte';
  import type { BusinessPlanWithRelations } from '$lib/types/business-plan';
  import type { BusinessPlanWithCompletion } from '../../../shared-types';
  import { completionService } from '$lib/services/completion.service';

  // État local
  let businessPlans: BusinessPlanWithRelations[] = [];
  let businessPlansWithCompletion: BusinessPlanWithCompletion[] = [];
  let showCompletion = true;
  let loading = false;
  let error: string | null = null;

  // Pagination
  let pagination = {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false
  };

  /**
   * Charge les Business Plans avec ou sans completion
   */
  async function loadBusinessPlans() {
    try {
      loading = true;
      error = null;

      if (showCompletion) {
        businessPlansWithCompletion = await completionService.getBusinessPlansWithCompletion();
        businessPlans = []; // Vider l'autre liste
      } else {
        businessPlans = await completionService.getBusinessPlansWithoutCompletion();
        businessPlansWithCompletion = []; // Vider l'autre liste
      }

      // Mettre à jour la pagination (exemple)
      pagination = {
        ...pagination,
        total: showCompletion ? businessPlansWithCompletion.length : businessPlans.length
      };

      console.log(`✅ ${showCompletion ? businessPlansWithCompletion.length : businessPlans.length} Business Plans chargés`);
    } catch (err) {
      console.error('❌ Erreur lors du chargement des Business Plans:', err);
      error = err instanceof Error ? err.message : 'Erreur inconnue';
    } finally {
      loading = false;
    }
  }

  /**
   * Gère l'actualisation des données
   */
  function handleRefresh() {
    loadBusinessPlans();
  }

  /**
   * Gère la suppression d'un Business Plan
   */
  function handleDelete(event: CustomEvent<{ id: string }>) {
    const { id } = event.detail;
    console.log(`🗑️ Suppression du Business Plan: ${id}`);
    // Ici, vous appelleriez votre service de suppression
    // Puis rechargeriez les données
    loadBusinessPlans();
  }

  /**
   * Gère le changement de page
   */
  function handlePageChange(event: CustomEvent<{ page: number }>) {
    pagination.page = event.detail.page;
    loadBusinessPlans();
  }

  /**
   * Gère le changement de limite par page
   */
  function handleLimitChange(event: CustomEvent<{ limit: number }>) {
    pagination.limit = event.detail.limit;
    pagination.page = 1; // Retour à la première page
    loadBusinessPlans();
  }

  /**
   * Gère la recherche
   */
  function handleSearch(event: CustomEvent<{ query: string }>) {
    const { query } = event.detail;
    console.log(`🔍 Recherche: ${query}`);
    // Ici, vous filtreriez les données ou appelleriez l'API avec le terme de recherche
    loadBusinessPlans();
  }

  /**
   * Gère la création d'un nouveau Business Plan
   */
  function handleCreate() {
    console.log('➕ Création d\'un nouveau Business Plan');
    // Ici, vous ouvririez un modal ou navigueriez vers la page de création
  }

  /**
   * Gère l'activation/désactivation du tri par completion
   */
  function handleSortByCompletion(event: CustomEvent<{ enabled: boolean }>) {
    const { enabled } = event.detail;
    console.log(`📊 Tri par completion: ${enabled ? 'activé' : 'désactivé'}`);
    // Le tri est géré automatiquement par le composant BusinessPlanList
  }

  /**
   * Gère l'activation/désactivation de l'affichage de completion
   */
  function handleToggleCompletion(event: CustomEvent<{ enabled: boolean }>) {
    const { enabled } = event.detail;
    showCompletion = enabled;
    console.log(`🎯 Affichage completion: ${enabled ? 'activé' : 'désactivé'}`);
    
    // Recharger les données avec ou sans completion
    loadBusinessPlans();
  }

  // Chargement initial
  onMount(() => {
    loadBusinessPlans();
  });
</script>

<div class="business-plan-list-example">
  <div class="mb-6">
    <h1 class="text-3xl font-bold">Business Plans</h1>
    <p class="text-base-content/70 mt-2">
      Gérez vos Business Plans avec indicateurs de completion intégrés
    </p>
  </div>

  <BusinessPlanList
    {businessPlans}
    {businessPlansWithCompletion}
    {showCompletion}
    {loading}
    {error}
    {pagination}
    on:refresh={handleRefresh}
    on:delete={handleDelete}
    on:pageChange={handlePageChange}
    on:limitChange={handleLimitChange}
    on:search={handleSearch}
    on:create={handleCreate}
    on:sortByCompletion={handleSortByCompletion}
    on:toggleCompletion={handleToggleCompletion}
  />
</div>

<style>
  .business-plan-list-example {
    max-width: 1200px;
    margin: 0 auto;
    padding: 2rem;
  }
</style>