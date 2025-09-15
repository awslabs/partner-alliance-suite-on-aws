<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { MatrixEditor } from '$lib/components/solution-matrix';
  import { solutionMatrixStore, currentMatrix, isLoading, matrixError } from '$lib/stores/solution-matrix';
  import { NavigationContextService, type NavigationContext } from '$lib/services/navigation-context.service';
  import { SolutionMatrixService } from '$lib/services/solution-matrix.service';
  import { BusinessPlanService } from '$lib/services/business-plan.service';
  import type { SolutionMatrix } from '$lib/types/solution-matrix';
  import Icon from '$lib/components/ui/Icon.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { ActionConfig } from '$lib/components/ui/ActionBar/types';

  $: matrixId = $page.params.id;
  $: currentUrl = $page.url.href;

  let loading = false;
  let error: string | null = null;
  let returnContext: NavigationContext | null = null;
  let businessPlanName: string = 'Business Plan'; // Valeur par défaut
  
  // Variables locales pour l'édition
  let localName: string = '';
  let localDescription: string = '';
  let localStatus: 'draft' | 'published' | 'archived' = 'draft';
  let isInitialized = false;

  // Synchroniser les champs locaux avec le store une seule fois au chargement
  $: if ($currentMatrix && !isInitialized) {
    localName = $currentMatrix.name || '';
    localDescription = $currentMatrix.description || '';
    localStatus = ($currentMatrix.status as 'draft' | 'published' | 'archived') || 'draft';
    isInitialized = true;
  }

  onMount(() => {
    if (matrixId) {
      solutionMatrixStore.loadMatrix(matrixId);
    }

    // Parse navigation context from URL parameters
    returnContext = NavigationContextService.parseReturnContext(currentUrl);

    if (returnContext) {
      // Charger le nom du Business Plan
      loadBusinessPlanName(returnContext.businessPlanId);
    }
  });

  async function handleSave() {
    if (!$currentMatrix) return;

    loading = true;
    error = null;

    try {
      // Mettre à jour tous les champs avec les valeurs locales
      const matrixToSave = {
        ...$currentMatrix,
        name: localName,
        description: localDescription,
        status: localStatus
      };
      
      const savedMatrix = await solutionMatrixStore.updateMatrix($currentMatrix.id, matrixToSave);

      // If we have a return context, handle Business Plan association and redirect
      if (returnContext) {
        try {
          // Ensure the matrix is associated with the Business Plan
          await SolutionMatrixService.updateBusinessPlanAssociation(
            savedMatrix.id,
            returnContext.businessPlanId
          );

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
      const businessPlan = await BusinessPlanService.getById(businessPlanId);
      businessPlanName = businessPlan.title || 'Business Plan';
    } catch (err) {
      console.error('Erreur lors du chargement du Business Plan:', err);
      // Forcer une valeur par défaut
      businessPlanName = 'Business Plan';
    }
  }

  // Actions pour la barre d'actions (édition avec bouton sauvegarder)
  $: actions = [
    {
      type: 'cancel' as const,
      tooltip: 'Annuler',
      onClick: handleMatrixCancel,
      disabled: loading,
      ariaLabel: 'Annuler les modifications',
      testId: 'matrix-cancel-action'
    },
    {
      type: 'save' as const,
      tooltip: 'Sauvegarder',
      onClick: handleSave,
      disabled: false,
      loading: loading,
      ariaLabel: 'Sauvegarder la matrice',
      testId: 'matrix-save-action'
    }
  ] as ActionConfig[];
</script>

<svelte:head>
  <title>
    {$currentMatrix ? `Modifier ${$currentMatrix.name}` : 'Modifier matrice'} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

{#if $currentMatrix}
  <PageHeader 
    title={returnContext ? 'Modifier la matrice du Business Plan' : `Modifier ${$currentMatrix.name}`}
    subtitle={returnContext ? 'Modification dans le contexte du Business Plan' : 'Édition avec sauvegarde manuelle'}
    {actions}
    breadcrumbItems={returnContext ? [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Business Plans', href: '/dashboard/business-plan' },
      { label: businessPlanName, href: `/dashboard/business-plan/${returnContext.businessPlanId}` },
      { label: 'Matrice', href: `/dashboard/business-plan/${returnContext.businessPlanId}?tab=matrix` },
      { label: 'Modifier' }
    ] : [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Matrices de Solutions', href: '/dashboard/matrix' },
      { label: $currentMatrix.name, href: `/dashboard/matrix/${$currentMatrix.id}` },
      { label: 'Modifier' }
    ]}
  />
{/if}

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
          <Icon name="exclamation-triangle" size="md" />
          <div>
            <h3 class="font-bold">Erreur de chargement</h3>
            <p>{$matrixError}</p>
          </div>
        </div>
        <div class="flex justify-center gap-4 mt-6">
          <button class="btn btn-outline" on:click={() => goto('/dashboard/matrix')}>
            <Icon name="arrow-left" size="sm" />
            Retour à la liste
          </button>
          <button class="btn btn-outline" on:click={() => solutionMatrixStore.loadMatrix(matrixId)}>
            <Icon name="arrow-clockwise" size="sm" />
            Réessayer
          </button>
        </div>
      </div>
    {:else if $currentMatrix}
      <div class="space-y-6">
        {#if error}
          <div class="alert alert-error">
            <Icon name="exclamation-triangle" size="md" />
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
                  bind:value={localName}
                  class="input input-bordered w-full"
                  placeholder="Nom de la matrice"
                  on:input={() => {
                    solutionMatrixStore.markAsDirty();
                  }}
                />
              </div>

              <div class="form-control">
                <label class="label" for="matrix-description">
                  <span class="label-text font-medium">Description</span>
                </label>
                <textarea
                  id="matrix-description"
                  bind:value={localDescription}
                  class="textarea textarea-bordered w-full"
                  placeholder="Description de la matrice"
                  rows="3"
                  on:input={() => {
                    solutionMatrixStore.markAsDirty();
                  }}
                ></textarea>
              </div>

              <div class="form-control">
                <label class="label" for="matrix-status">
                  <span class="label-text font-medium">Statut</span>
                </label>
                <select
                  id="matrix-status"
                  bind:value={localStatus}
                  class="select select-bordered w-full"
                  on:change={() => {
                    solutionMatrixStore.markAsDirty();
                  }}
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
          <Icon name="grid" size="2xl" className="mx-auto text-gray-400 mb-4" />
          <h3 class="text-xl font-semibold text-gray-900 mb-2">Matrice non trouvée</h3>
          <p class="text-gray-600 mb-6">La matrice de solutions que vous tentez de modifier n'existe pas ou a été supprimée.</p>
          <div class="mt-4">
            <button class="btn btn-outline" on:click={() => goto('/dashboard/matrix')}>
              <Icon name="arrow-left" size="sm" />
              Retour à la liste
            </button>
          </div>
        </div>
      </div>
    {/if}
  </div>
</main>