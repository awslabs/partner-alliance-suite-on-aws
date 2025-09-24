<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import type { CVP, WorkingBackwardsAnalysis } from '$lib/types/domains.types';
  import { cvpActions } from '$lib/stores/cvp';
  import { workingBackwardsActions, workingBackwardsStore } from '$lib/stores/working-backwards';
  import WorkingBackwards from '$lib/components/domains/working-backwards/WorkingBackwards.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createAdvancedEditActions } from '$lib/components/ui/ActionBar/contexts';
  import { logger } from '$lib/utils/logger';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { _ } from '$lib/i18n';

  // Paramètres de la route
  $: cvpId = $page.params.id;

  // État local
  let cvp: CVP | null = null;
  let analysis: WorkingBackwardsAnalysis | null = null;
  let loading: boolean = true;
  let error: string | null = null;
  let isNewAnalysis: boolean = false;

  // Réactivité
  $: store = $workingBackwardsStore;

  // Charger les données
  onMount(async () => {
    await loadData();
  });

  async function loadData(): Promise<void> {
    loading = true;
    error = null;

    try {
      // Charger la CVP
      const cvpResponse = await cvpActions.loadCVP(cvpId);
      if (!cvpResponse) {
        error = $_('domains.cvp.messages.notFound');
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
          logger.debug($_("domains.workingBackwards.general.impossibleDeCrErLAnalyse_"), { cvpId });
        }
      }
    } catch (err) {
      logger.error($_("domains.workingBackwards.general.erreurLorsDuChargementWork"), err, { cvpId });
      error = err instanceof Error ? err.message : $_('common.messages.serverError');
    } finally {
      loading = false;
    }
  }

  // Créer une nouvelle analyse
  async function createAnalysis(): Promise<void> {
    try {
      const newAnalysis = await workingBackwardsActions.createAnalysis({
        cvpId: cvpId,
        title: `${$_('domains.cvp.workingBackwards.title')} - ${cvp?.title || $_('navigation.plan.cvp')}`,
        description: undefined
      });

      if (newAnalysis) {
        analysis = newAnalysis;
      }
    } catch (err) {
      logger.error($_("domains.workingBackwards.general.erreurLorsDeLaCrAtionDe_"), err, { cvpId });
      error = err instanceof Error ? err.message : $_('domains.cvp.workingBackwards.createError') || 'Erreur lors de la création';
    }
  }

  // Gérer l'export PPTX
  async function handleExport(event: CustomEvent): Promise<void> {
    const { analysis } = event.detail;
    
    try {
      // TODO: Implémenter l'export PPTX
      logger.debug($_("domains.workingBackwards.general.exportPptxDeLAnalyse"), { analysisId: analysis.id, cvpId });
      alert('Export PPTX - Fonctionnalité à implémenter');
    } catch (err) {
      logger.error($_("domains.workingBackwards.general.erreurLorsDeLExport"), err, { analysisId: analysis.id, cvpId });
      error = err instanceof Error ? err.message : $_('domains.cvp.workingBackwards.exportError');
    }
  }

  // Gérer la sauvegarde
  function handleSave(event: CustomEvent): void {
    const { analysis } = event.detail;
    logger.info('Analyse sauvegardée', { analysisId: analysis.id, cvpId });
    // Rediriger vers la page de détail de la CVP
    goto(`/dashboard/cvp/${cvpId}`);
  }

  // Retour à la CVP
  function goBackToCVP(): void {
    goto(`/dashboard/cvp/${cvpId}`);
  }

  // Declare variables first
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // Configuration des actions pour l'ActionBar - contexte édition avancée (sauvegarde automatique)
  $: actions = createAdvancedEditActions(goBackToCVP);

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
    { label: $_('navigation.plan.cvp'), href: '/dashboard/cvp' },
    { label: cvp?.title || $_('navigation.plan.cvp'), href: `/dashboard/cvp/${cvpId}` },
    { label: $_('domains.cvp.workingBackwards.title') }
  ];




</script>

<svelte:head>
  <title>{$_('domains.cvp.workingBackwards.title')} - {cvp?.title || $_('navigation.plan.cvp')} - Partner Alliance Suite on AWS</title>
</svelte:head>

<!-- Header -->
<PageHeader 
  title={$_('domains.cvp.workingBackwards.title')}
  subtitle={cvp?.title}
  {actions}
  {breadcrumbItems}
/>

<!-- Contenu principal -->
<main class="flex-1 overflow-hidden">
  {#if loading}
    <!-- État de chargement -->
    <div class="flex flex-col items-center justify-center h-96">
      <span class="loading loading-spinner loading-lg"></span>
      <p class="mt-4 text-base-content/70">{$_('domains.cvp.workingBackwards.loading')}</p>
    </div>
  {:else if error}
    <!-- État d'erreur -->
    <div class="flex flex-col items-center justify-center h-96">
      <div class="alert alert-error max-w-md">
        <Icon name="error" size="lg" />
        <div>
          <h3 class="font-bold">{$_('domains.cvp.workingBackwards.loadingError')}</h3>
          <div class="text-xs">{error}</div>
          {#if error.includes('temporairement indisponible')}
            <div class="text-xs mt-2 opacity-75">
              {$_('domains.cvp.workingBackwards.serviceUnavailable')}
            </div>
          {/if}
        </div>
        <button class="btn btn-sm btn-outline" on:click={loadData} aria-label={$_('domains.cvp.workingBackwards.retry')}>
          <Icon name="arrow-clockwise" size="sm" />
          {$_('domains.cvp.workingBackwards.retry')}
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