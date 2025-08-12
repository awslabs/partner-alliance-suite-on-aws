<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import MatrixEditor from '$lib/components/solution-matrix/MatrixEditor.svelte';
  import { solutionMatrixStore, currentMatrix, isLoading, matrixError } from '$lib/stores/solution-matrix';
  import { NavigationContextService, type NavigationContext } from '$lib/services/navigation-context.service';
  import { SolutionMatrixService } from '$lib/services/solution-matrix.service';
  import { BusinessPlanService } from '$lib/services/business-plan.service';
  import type { SolutionMatrix } from '$lib/types/solution-matrix';
    import Icon from '$lib/components/ui/Icon.svelte';

  $: matrixId = $page.params.id;
  $: currentUrl = $page.url.href;

  let loading = false;
  let error: string | null = null;
  let returnContext: NavigationContext | null = null;
  let businessPlanName: string = 'Business Plan'; // Valeur par défaut

  onMount(() => {
    if (matrixId) {
      solutionMatrixStore.loadMatrix(matrixId);
    }
    
    // Parse navigation context from URL parameters
    returnContext = NavigationContextService.parseReturnContext(currentUrl);
    
    if (returnContext) {
      console.log('Navigation context detected:', returnContext);
      // Charger le nom du Business Plan
      loadBusinessPlanName(returnContext.businessPlanId);
    }
  });

  async function handleSave() {
    if (!$currentMatrix) return;
    
    loading = true;
    error = null;

    try {
      const savedMatrix = await solutionMatrixStore.updateMatrix($currentMatrix.id, $currentMatrix);
      console.log('Matrice sauvegardée:', savedMatrix);
      
      // If we have a return context, handle Business Plan association and redirect
      if (returnContext) {
        try {
          // Ensure the matrix is associated with the Business Plan
          await SolutionMatrixService.updateBusinessPlanAssociation(
            savedMatrix.id, 
            returnContext.businessPlanId
          );
          console.log('Matrix associated with Business Plan:', returnContext.businessPlanId);
          
          // Redirect back to Business Plan with the correct tab
          await NavigationContextService.handleReturn(returnContext);
        } catch (associationError: any) {
          console.error('Failed to associate matrix with Business Plan:', associationError);
          // Still redirect back even if association fails
          await NavigationContextService.handleReturn(returnContext);
        }
      } else {
        // Default behavior: redirect to matrix view
        goto(`/dashboard/matrix/${savedMatrix.id}`);
      }
    } catch (err: any) {
      error = err.message || 'Erreur lors de la sauvegarde de la matrice';
    } finally {
      loading = false;
    }
  }

  function handleMatrixCancel() {
    // If we have a return context, go back to Business Plan
    if (returnContext) {
      NavigationContextService.handleReturn(returnContext);
    } else {
      // Default behavior: return to matrix view or list
      if ($currentMatrix) {
        goto(`/dashboard/matrix/${$currentMatrix.id}`);
      } else {
        goto('/dashboard/matrix');
      }
    }
  }

  async function loadBusinessPlanName(businessPlanId: string) {
    try {
      console.log('Loading business plan name for ID:', businessPlanId);
      const businessPlan = await BusinessPlanService.getById(businessPlanId);
      console.log('Business plan loaded:', businessPlan);
      businessPlanName = businessPlan.title || businessPlan.name || 'Business Plan';
    } catch (err) {
      console.error('Erreur lors du chargement du Business Plan:', err);
      // Forcer une valeur par défaut
      businessPlanName = 'Business Plan';
    }
  }
</script>

<svelte:head>
  <title>
    {$currentMatrix ? `Modifier ${$currentMatrix.name}` : 'Modifier matrice'} - Churros Machine
  </title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        {#if returnContext}
          <li><a href="/dashboard/business-plan">Business Plans</a></li>
          <li><a href="/dashboard/business-plan/{returnContext.businessPlanId}">{businessPlanName}</a></li>
          <li><a href="/dashboard/business-plan/{returnContext.businessPlanId}?tab=matrix">Matrice</a></li>
        {:else}
          <li><a href="/dashboard/matrix">Matrices de Solutions</a></li>
          {#if $currentMatrix}
            <li><a href="/dashboard/matrix/{$currentMatrix.id}">{$currentMatrix.name}</a></li>
          {/if}
        {/if}
        <li>Modifier</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      {returnContext ? 'Modifier la matrice du Business Plan' : 'Modifier la matrice de solutions'}
    </h1>
    {#if returnContext}
      <p class="mt-2 text-sm text-gray-600">
        Modification dans le contexte du Business Plan
      </p>
    {/if}
    <div class="flex justify-end gap-2">
      <button
        class="btn btn-outline"
        on:click={handleMatrixCancel}
        disabled={loading}
      >
        <Icon name="back" />
        Annuler
      </button>
      {#if $currentMatrix}
        <button
          class="btn btn-primary shadow-none"
          on:click={handleSave}
          disabled={loading}
        >
          {#if loading}
            <span class="loading loading-spinner loading-sm"></span>
          {:else}
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
          {/if}
          Sauvegarder
        </button>
      {/if}
    </div>
  </div>
</header>

<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    {#if $isLoading && !$currentMatrix}
      <div class="flex flex-col items-center justify-center py-16 gap-4">
        <div class="loading loading-spinner loading-lg"></div>
        <p class="text-lg text-gray-600">Chargement de la matrice...</p>
      </div>
    {:else if $matrixError}
      <div class="max-w-2xl mx-auto text-center">
        <div class="alert alert-error">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <div>
            <h3 class="font-bold">Erreur de chargement</h3>
            <p>{$matrixError}</p>
          </div>
        </div>
        <div class="flex justify-center gap-4 mt-6">
          <button class="btn btn-outline" on:click={() => goto('/dashboard/matrix')}>
            Retour à la liste
          </button>
          <button class="btn btn-primary" on:click={() => solutionMatrixStore.loadMatrix(matrixId)}>
            Réessayer
          </button>
        </div>
      </div>
    {:else if $currentMatrix}
      <div class="space-y-6">
        {#if error}
          <div class="alert alert-error">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <div>
              <h3 class="font-bold">Erreur</h3>
              <p>{error}</p>
            </div>
          </div>
        {/if}

        <!-- Formulaire d'édition des informations de base -->
        <div class="card bg-base-100">
          <div class="card-body">
            <h2 class="card-title text-xl mb-6">Informations générales</h2>
            
            <div class="space-y-6">
              <div class="form-control">
                <label class="label" for="matrix-name">
                  <span class="label-text font-medium">Nom de la matrice</span>
                </label>
                <input
                  id="matrix-name"
                  type="text"
                  bind:value={$currentMatrix.name}
                  class="input input-bordered w-full"
                  placeholder="Nom de la matrice"
                  on:input={() => solutionMatrixStore.markAsDirty()}
                />
              </div>

              <div class="form-control">
                <label class="label" for="matrix-description">
                  <span class="label-text font-medium">Description</span>
                </label>
                <textarea
                  id="matrix-description"
                  bind:value={$currentMatrix.description}
                  class="textarea textarea-bordered w-full"
                  placeholder="Description de la matrice"
                  rows="3"
                  on:input={() => solutionMatrixStore.markAsDirty()}
                ></textarea>
              </div>

              <div class="form-control">
                <label class="label" for="matrix-status">
                  <span class="label-text font-medium">Statut</span>
                </label>
                <select
                  id="matrix-status"
                  bind:value={$currentMatrix.status}
                  class="select select-bordered w-full"
                  on:change={() => solutionMatrixStore.markAsDirty()}
                >
                  <option value="draft">Brouillon</option>
                  <option value="published">Publié</option>
                  <option value="archived">Archivé</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <MatrixEditor
          {matrixId}
          mode="edit"
        />
      </div>
    {:else}
      <div class="flex items-center justify-center min-h-96">
        <div class="text-center max-w-md">
          <div class="w-16 h-16 mx-auto mb-4 text-gray-400">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 class="text-xl font-semibold text-gray-900 mb-2">Matrice non trouvée</h3>
          <p class="text-gray-600 mb-6">La matrice de solutions que vous tentez de modifier n'existe pas ou a été supprimée.</p>
          <button class="btn btn-primary" on:click={() => goto('/dashboard/matrix')}>
            Retour à la liste
          </button>
        </div>
      </div>
    {/if}
  </div>
</main>