<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import type { CVP, WorkingBackwardsAnalysis } from '$lib/types/domains.types';
  import { cvpActions } from '$lib/stores/cvp';
  import { workingBackwardsActions, workingBackwardsStore } from '$lib/stores/working-backwards';
  import WorkingBackwards from '$lib/components/domains/working-backwards/WorkingBackwards.svelte';
  import { logger } from '$lib/utils/logger';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Paramètres de la route
  $: cvpId = $page.params.id;

  // État local
  let cvp: CVP | null = null;
  let analysis: WorkingBackwardsAnalysis | null = null;
  let loading = true;
  let error: string | null = null;
  let isNewAnalysis = false;

  // Réactivité
  $: store = $workingBackwardsStore;

  // Charger les données
  onMount(async () => {
    await loadData();
  });

  async function loadData() {
    loading = true;
    error = null;

    try {
      // Charger la CVP
      const cvpResponse = await cvpActions.loadCVP(cvpId);
      if (!cvpResponse) {
        error = 'CVP non trouvée';
        return;
      }
      cvp = cvpResponse;

      // Charger l'analyse Working Backwards
      await workingBackwardsActions.loadAnalysisByCvpId(cvpId);
      analysis = store.currentAnalysis;

      // Si pas d'analyse, en créer une automatiquement
      if (!analysis) {
        await createAnalysis();
        // Vérifier si l'analyse a été créée avec succès
        analysis = store.currentAnalysis;
        if (analysis) {
          isNewAnalysis = true;
        } else {
          // Si la création échoue, afficher un message d'information
          logger.debug('Impossible de créer l\'analyse automatiquement, affichage en mode lecture seule', { cvpId });
        }
      }
    } catch (err) {
      logger.error('Erreur lors du chargement working backwards', err, { cvpId });
      error = err instanceof Error ? err.message : 'Erreur inconnue';
    } finally {
      loading = false;
    }
  }

  // Créer une nouvelle analyse
  async function createAnalysis() {
    try {
      const newAnalysis = await workingBackwardsActions.createAnalysis({
        cvpId: cvpId,
        title: `Analyse Working Backwards - ${cvp?.title || 'CVP'}`,
        description: undefined
      });

      if (newAnalysis) {
        analysis = newAnalysis;
      }
    } catch (err) {
      logger.error('Erreur lors de la création de l\'analyse', err, { cvpId });
      error = err instanceof Error ? err.message : 'Erreur lors de la création';
    }
  }

  // Gérer l'export PPTX
  async function handleExport(event: CustomEvent<{ analysis: WorkingBackwardsAnalysis }>) {
    const { analysis } = event.detail;
    
    try {
      // TODO: Implémenter l'export PPTX
      logger.debug('Export PPTX de l\'analyse', { analysisId: analysis.id, cvpId });
      alert('Export PPTX - Fonctionnalité à implémenter');
    } catch (err) {
      logger.error('Erreur lors de l\'export', err, { analysisId: analysis.id, cvpId });
      error = err instanceof Error ? err.message : 'Erreur lors de l\'export';
    }
  }

  // Gérer la sauvegarde
  function handleSave(event: CustomEvent<{ analysis: WorkingBackwardsAnalysis }>) {
    const { analysis } = event.detail;
    logger.info('Analyse sauvegardée', { analysisId: analysis.id, cvpId });
    // Rediriger vers la page de détail de la CVP
    goto(`/dashboard/cvp/${cvpId}`);
  }

  // Retour à la CVP
  function goBackToCVP() {
    goto(`/dashboard/cvp/${cvpId}`);
  }
</script>

<svelte:head>
  <title>Working Backwards - {cvp?.title || 'CVP'} - Churros Machine</title>
</svelte:head>

<!-- Header -->
<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="flex items-center justify-between">
      <div>
        <div class="breadcrumbs text-sm">
          <ul>
            <li><a href="/dashboard">Dashboard</a></li>
            <li><a href="/dashboard/cvp">CVP</a></li>
            <li><a href="/dashboard/cvp/{cvpId}">{cvp?.title || 'CVP'}</a></li>
            <li>Working Backwards</li>
          </ul>
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-gray-900">
          Analyse Working Backwards
        </h1>
        {#if cvp}
          <p class="text-lg text-gray-600 mt-1">
            {cvp.title}
          </p>
        {/if}
      </div>

      <div class="flex items-center gap-3">
        <button class="btn btn-outline" on:click={goBackToCVP}>
          <Icon name="back" size="sm" />
          Retour à la CVP
        </button>
      </div>
    </div>
  </div>
</header>

<!-- Contenu principal -->
<main class="flex-1 overflow-hidden">
  {#if loading}
    <!-- État de chargement -->
    <div class="flex flex-col items-center justify-center h-96">
      <span class="loading loading-spinner loading-lg"></span>
      <p class="mt-4 text-base-content/70">Chargement de l'analyse Working Backwards...</p>
    </div>
  {:else if error}
    <!-- État d'erreur -->
    <div class="flex flex-col items-center justify-center h-96">
      <div class="alert alert-error max-w-md">
        <Icon name="exclamation-triangle" size="lg" />
        <div>
          <h3 class="font-bold">Erreur de chargement</h3>
          <div class="text-xs">{error}</div>
          {#if error.includes('temporairement indisponible')}
            <div class="text-xs mt-2 opacity-75">
              L'API Working Backwards n'est pas encore déployée. Veuillez réessayer plus tard.
            </div>
          {/if}
        </div>
        <button class="btn btn-sm btn-outline" on:click={loadData}>
          Réessayer
        </button>
      </div>
    </div>
  {:else if analysis}
    <!-- Board Working Backwards -->
    <div class="h-full">
      <WorkingBackwards
        {cvpId}
        {analysis}
        {isNewAnalysis}
        readonly={false}
        showTitle={false}
        showActions={false}
        on:export={handleExport}
        on:save={handleSave}
      />
    </div>
  {/if}
</main>


<style>
  main {
    height: calc(100vh - 140px); /* Ajuster selon la hauteur du header */
  }
</style>