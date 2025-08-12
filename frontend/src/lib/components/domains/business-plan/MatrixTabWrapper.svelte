<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { SolutionMatrix } from '$lib/types/solution-matrix';
  import type { EnrichedError } from '$lib/services/error-handler.service';
  import MatrixGrid from '$lib/components/solution-matrix/MatrixGrid.svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import EnhancedErrorAlert from '$lib/components/common/EnhancedErrorAlert.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Props
  export let businessPlanId: string;
  export let matrix: SolutionMatrix | null = null;
  export let loading: boolean = false;
  export let error: EnrichedError | string | undefined = undefined;

  // Events
  const dispatch = createEventDispatcher<{
    edit: { matrixId: string };
    create: void;
    refresh: void;
    retry: void;
    delete: { matrixId: string };
  }>();

  const handleEdit = () => {
    if (matrix) {
      dispatch('edit', { matrixId: matrix.id });
    }
  };

  const handleCreate = () => {
    dispatch('create');
  };

  const handleRefresh = () => {
    dispatch('refresh');
  };

  const handleDelete = () => {
    if (matrix && confirm(`Êtes-vous sûr de vouloir supprimer la matrice "${matrix.name}" ?`)) {
      dispatch('delete', { matrixId: matrix.id });
    }
  };

  const handleRetry = () => {
    dispatch('retry');
  };

  const handleErrorAction = (event: CustomEvent<{ actionType: string }>) => {
    const { actionType } = event.detail;
    if (actionType === 'créer') {
      handleCreate();
    }
  };

  // Convertir l'erreur string en EnrichedError si nécessaire
  $: enrichedError = typeof error === 'string' 
    ? {
        type: 'UNKNOWN_ERROR' as const,
        message: error,
        originalError: new Error(error),
        context: { businessPlanId, tabType: 'matrix' as const },
        timestamp: new Date(),
        canRetry: true,
        userMessage: error,
        actionLabel: 'Réessayer'
      }
    : error;

  // Debug logs (commented out for production)
  // $: console.log(`MatrixTabWrapper props:`, { businessPlanId, matrix, loading, error });
</script>

{#if loading}
  <div class="flex justify-center items-center min-h-64">
    <div class="text-center py-8 text-base-content/70">
      <div class="loading loading-spinner loading-lg mb-4"></div>
      <p>Chargement de la matrice...</p>
    </div>
  </div>
{:else if enrichedError}
  <EnhancedErrorAlert 
    error={enrichedError}
    title="Erreur de chargement de la matrice"
    showDetails={true}
    on:retry={handleRetry}
    on:action={handleErrorAction}
    on:dismiss={() => error = undefined}
  />
{:else if matrix}
  <div class="w-full">
    <div class="flex justify-between items-center mb-4">
      <div>
        <h4 class="text-lg font-semibold">{matrix.name}</h4>
        {#if matrix.description}
          <p class="text-sm text-base-content/70">{matrix.description}</p>
        {/if}
      </div>
      <div class="flex gap-2">
        <button class="btn btn-error btn-outline btn-sm shadow-none" on:click={handleDelete}>
          <Icon name="trash" size="sm" />
          Supprimer
        </button>
        <button class="btn btn-outline btn-sm shadow-none" on:click={handleEdit}>
          <Icon name="pencil" size="sm" />
          Modifier
        </button>
      </div>
    </div>
    
    <MatrixGrid
      {matrix}
      readonly={true}
    />
  </div>
{:else}
  <div class="hero min-h-64">
    <div class="hero-content text-center">
      <div class="max-w-md">
        <Icon name="squares-2x2" size="xl" className="mx-auto text-base-content/30 mb-4" />
        <h4 class="text-lg font-bold">Aucune matrice</h4>
        <p class="py-4 text-base-content/70 text-sm">
          Créez votre matrice des solutions pour croiser vos gammes de services avec vos groupes de clients.
        </p>
        <button class="btn btn-primary shadow-none" on:click={handleCreate}>
          <Icon name="plus" size="sm" />
          Créer une matrice
        </button>
      </div>
    </div>
  </div>
{/if}

