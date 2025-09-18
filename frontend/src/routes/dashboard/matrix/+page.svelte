<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { SolutionMatrixService } from '$lib/services';
  import { logger } from '$lib/utils/logger';
  import type { SolutionMatrix } from '$lib/types/solution-matrix';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import ErrorMessage from '$lib/components/ui/ErrorMessage.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createMatrixActions } from '$lib/components/ui/ActionBar/contexts.js';
  import { _, translate } from '$lib/i18n';
  import { t } from '$lib/utils/temp-i18n';

  // État
  let matrices: SolutionMatrix[] = [];
  let isLoading: boolean = false;
  let error: string | null = null;
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // Charger les matrices
  const loadMatrices = async () => {
    isLoading = true;
    error = null;

    try {
      const response = await SolutionMatrixService.list();
      matrices = response.data;
      logger.info(translate('domains.matricesChargees'), { count: matrices.length });
    } catch (err) {
      logger.error(translate('states.erreurLorsDuChargementDesMatrices'), err);
      error = $_('domains.solutionMatrix.messages.loadingError') || translate('domains.impossibleDeChargerLesMatrices');
    } finally {
      isLoading = false;
    }
  };

  // Navigation vers l'édition
  const handleEdit = (matrixId: string) => {
    goto(`/dashboard/matrix/${matrixId}/edit`);
  };

  // Navigation vers la création
  const handleCreate = () => {
    goto('/dashboard/matrix/create');
  };

  // Navigation de retour
  const handleBack = () => {
    goto('/dashboard');
  };

  // Actions pour la barre d'actions
  $: actions = createMatrixActions('list', {
    onBack: handleBack,
    onCreate: handleCreate
  });

  onMount(() => {
    loadMatrices();
  });




</script>

<svelte:head>
  <title>{$_('domains.solutionMatrix.title')} - Dashboard</title>
</svelte:head>

<PageHeader 
  title={$_('domains.solutionMatrix.title')}
  {actions}
  breadcrumbItems={[
    { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
    { label: $_('domains.solutionMatrix.title') }
  ]}
/>

<div class="container mx-auto px-4 py-8">

  {#if isLoading}
    <LoadingSpinner size="lg" text={$_('domains.solutionMatrix.messages.loading')} />
  {:else if error}
    <ErrorMessage message={error} />
    <div class="mt-4">
      <button class="btn btn-outline" on:click={loadMatrices} aria-label={$_('domains.solutionMatrix.messages.retry')}>
        <Icon name="arrow-clockwise" size="sm" />
        {$_('domains.solutionMatrix.messages.retry')}
      </button>
    </div>
  {:else if matrices.length === 0}
    <div class="text-center py-12">
      <Icon name="grid" className="w-16 h-16 mx-auto text-gray-400 mb-4" />
      <h3 class="text-lg font-medium text-gray-900 mb-2">{$_('domains.solutionMatrix.messages.noMatricesFound')}</h3>
      <p class="text-gray-500 mb-4">{$_('domains.solutionMatrix.messages.createFirstMatrix')}</p>
      <div class="mt-4">
        <button class="btn btn-primary" on:click={handleCreate} aria-label={$_('domains.solutionMatrix.messages.createMatrix')}>
          <Icon name="plus" size="sm" />
          {$_('domains.solutionMatrix.messages.createMatrix')}
        </button>
      </div>
    </div>
  {:else}
    <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {#each matrices as matrix}
        <div class="card bg-base-100 shadow-xl">
          <div class="card-body">
            <h2 class="card-title">{matrix.name}</h2>
            <p class="text-sm text-gray-600">{matrix.description}</p>
            
            <div class="flex items-center gap-2 mt-2">
              <span class="badge badge-outline">{matrix.status}</span>
              <span class="text-xs text-gray-500">v{matrix.version}</span>
            </div>

            <div class="card-actions justify-end mt-4">
              <button 
                class="btn btn-sm btn-outline"
                on:click={() => handleEdit(matrix.id)} 
                aria-label="Modifier la matrice"
              >
                <Icon name="pencil" size="sm" />
                {$_('domains.solutionMatrix.messages.modify')}
              </button>
            </div>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>