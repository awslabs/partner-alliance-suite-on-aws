<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { SolutionMatrixService, NavigationContextService } from '$lib/services';
  import { logger } from '$lib/utils/logger';
  import { requireEnterprise } from '$lib/utils/enterprise-guard';
  import type { CreateSolutionMatrixRequest } from '$lib/types/solution-matrix';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { _, translate, t } from '$lib/i18n';

  // Paramètres
  $: returnContext = NavigationContextService.parseReturnContext($page.url.toString());

  // État
  let isCreating: boolean = false;
  let error: string | null = null;

  // Données du formulaire
  let formData: CreateSolutionMatrixRequest = {
    name: '',
    description: '',
    verticals: [
      $_('domains.solutionMatrix.form.defaultColumn').replace('{number}', '1'),
      $_('domains.solutionMatrix.form.defaultColumn').replace('{number}', '2'),
      $_('domains.solutionMatrix.form.defaultColumn').replace('{number}', '3')
    ],
    horizontals: [
      $_('domains.solutionMatrix.form.defaultRow').replace('{number}', '1'),
      $_('domains.solutionMatrix.form.defaultRow').replace('{number}', '2'),
      $_('domains.solutionMatrix.form.defaultRow').replace('{number}', '3')
    ],
    businessPlanId: returnContext?.businessPlanId
  };

  // Créer la matrice
  const handleCreate = async () => {
    if (!formData.name.trim()) {
      error = $_('domains.solutionMatrix.form.nameRequired') || 'Le nom de la matrice est requis';
      return;
    }

    isCreating = true;
    error = null;

    try {
      const newMatrix = await SolutionMatrixService.create(formData);
      logger.info(translate('domains.matriceCreee'), { matrixId: newMatrix.id });
      
      // Retourner au contexte précédent ou à la nouvelle matrice
      if (returnContext) {
        await NavigationContextService.handleReturn(returnContext);
      } else {
        await goto(`/dashboard/matrix/${newMatrix.id}`);
      }
    } catch (err) {
      logger.error(translate('states.erreurLorsDeLaCreation'), err);
      error = $_('domains.solutionMatrix.form.createError') || translate('actions.impossibleDeCreerLaMatrice');
    } finally {
      isCreating = false;
    }
  };

  // Annuler la création
  const handleCancel = async () => {
    if (returnContext) {
      await NavigationContextService.handleReturn(returnContext);
    } else {
      await goto('/dashboard/matrix');
    }
  };

  // Ajouter/supprimer des lignes et colonnes
  const addVertical = () => {
    formData.verticals = [...formData.verticals, $_('domains.solutionMatrix.form.defaultColumn').replace('{number}', (formData.verticals.length + 1).toString())];
  };

  const removeVertical = (index: number) => {
    if (formData.verticals.length > 1) {
      formData.verticals = formData.verticals.filter((_: string, i: number) => i !== index);
    }
  };

  const addHorizontal = () => {
    formData.horizontals = [...formData.horizontals, $_('domains.solutionMatrix.form.defaultRow').replace('{number}', (formData.horizontals.length + 1).toString())];
  };

  const removeHorizontal = (index: number) => {
    if (formData.horizontals.length > 1) {
      formData.horizontals = formData.horizontals.filter((_: string, i: number) => i !== index);
    }
  };

  onMount(async () => {
    // Vérifier que l'entreprise est configurée
    const hasEnterprise = await requireEnterprise(
      '/dashboard/matrix/create',
      $_('domains.solutionMatrix.form.configureEnterprise') || translate('actions.configurezVotreEntreprisePourCreerUneSolutionMatrix')
    );

    if (!hasEnterprise) {
      // L'utilisateur sera redirigé automatiquement
      return;
    }
  });



  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let actions: any[] = [];
</script>

<svelte:head>
  <title>{$_('domains.solutionMatrix.form.newMatrix')} - Dashboard</title>
</svelte:head>

<div class="container mx-auto px-4 py-8">
  <div class="flex justify-between items-center mb-6">
    <div>
      <h1 class="text-3xl font-bold text-gray-900">{$_('domains.solutionMatrix.form.newMatrix')}</h1>
      <p class="text-gray-600 mt-2">{$_('domains.solutionMatrix.form.createDescription')}</p>
    </div>
    <div class="flex gap-2">
      <button 
        class="btn btn-ghost" 
        on:click={handleCancel}
        disabled={isCreating}
        aria-label={$_('domains.solutionMatrix.form.cancel')}
      >
        {$_('domains.solutionMatrix.form.cancel')}
      </button>
      <button 
        class="btn btn-primary" 
        on:click={handleCreate}
        disabled={isCreating || !formData.name.trim()}
        aria-label={$_('domains.solutionMatrix.form.create')}
      >
        {#if isCreating}
          <span class="loading loading-spinner loading-sm mr-2"></span>
        {:else}
          <Icon name="plus" className="w-4 h-4 mr-2" />
        {/if}
        {$_('domains.solutionMatrix.form.create')}
      </button>
    </div>
  </div>

  {#if error}
    <div class="alert alert-error mb-6">
      <Icon name="alert-circle" className="w-5 h-5" />
      <span>{error}</span>
    </div>
  {/if}

  <div class="grid gap-6">
    <!-- Informations générales -->
    <div class="card bg-base-100 shadow-xl">
      <div class="card-body">
        <h2 class="card-title">{$_('domains.solutionMatrix.form.generalInfo')}</h2>
        <div class="grid gap-4">
          <div class="form-control">
            <label class="label" for="name">
              <span class="label-text">{$_('domains.solutionMatrix.form.matrixName')} *</span>
            </label>
            <input
              id="name"
              type="text"
              class="input input-bordered"
              bind:value={formData.name}
              placeholder={$_('domains.solutionMatrix.form.matrixNamePlaceholder')}
              required
            />
          </div>
          <div class="form-control">
            <label class="label" for="description">
              <span class="label-text">{$_('domains.solutionMatrix.form.description')}</span>
            </label>
            <textarea
              id="description"
              class="textarea textarea-bordered"
              bind:value={formData.description}
              placeholder={$_('domains.solutionMatrix.form.descriptionPlaceholder')}
              rows="3"
            ></textarea>
          </div>
        </div>
      </div>
    </div>

    <!-- Configuration des axes -->
    <div class="grid md:grid-cols-2 gap-6">
      <!-- Colonnes (Verticales) -->
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <div class="flex justify-between items-center mb-4">
            <h2 class="card-title">{$_('domains.solutionMatrix.form.columns')}</h2>
            <button class="btn btn-sm btn-outline" on:click={addVertical} aria-label="Ajouter une colonne">
              <Icon name="plus" className="w-4 h-4" />
            </button>
          </div>
          <div class="space-y-2">
            {#each formData.verticals as vertical, index}
              <div class="flex gap-2">
                <input
                  type="text"
                  class="input input-bordered input-sm flex-1"
                  bind:value={formData.verticals[index]}
                  placeholder={$_('domains.solutionMatrix.form.columnPlaceholder')}
                />
                <button 
                  class="btn btn-sm btn-ghost text-red-500"
                  on:click={() => removeVertical(index)} 
                  disabled={formData.verticals.length <= 1}
                  aria-label={$_("domains.dashboard.general.supprimerLaColonne")}
                >
                  <Icon name="trash" className="w-4 h-4" />
                </button>
              </div>
            {/each}
          </div>
        </div>
      </div>

      <!-- Lignes (Horizontales) -->
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <div class="flex justify-between items-center mb-4">
            <h2 class="card-title">{$_('domains.solutionMatrix.form.rows')}</h2>
            <button class="btn btn-sm btn-outline" on:click={addHorizontal} aria-label="Ajouter une ligne">
              <Icon name="plus" className="w-4 h-4" />
            </button>
          </div>
          <div class="space-y-2">
            {#each formData.horizontals as horizontal, index}
              <div class="flex gap-2">
                <input
                  type="text"
                  class="input input-bordered input-sm flex-1"
                  bind:value={formData.horizontals[index]}
                  placeholder={$_('domains.solutionMatrix.form.rowPlaceholder')}
                />
                <button 
                  class="btn btn-sm btn-ghost text-red-500"
                  on:click={() => removeHorizontal(index)} 
                  disabled={formData.horizontals.length <= 1}
                  aria-label={$_("domains.dashboard.general.supprimerLaLigne")}
                >
                  <Icon name="trash" className="w-4 h-4" />
                </button>
              </div>
            {/each}
          </div>
        </div>
      </div>
    </div>

    <!-- Aperçu de la matrice -->
    <div class="card bg-base-100 shadow-xl">
      <div class="card-body">
        <h2 class="card-title">{$_('domains.solutionMatrix.form.matrixPreview')}</h2>
        <div class="overflow-x-auto">
          <table class="table table-bordered">
            <thead>
              <tr>
                <th class="w-32"></th>
                {#each formData.verticals as vertical}
                  <th class="text-center">{vertical}</th>
                {/each}
              </tr>
            </thead>
            <tbody>
              {#each formData.horizontals as horizontal}
                <tr>
                  <th>{horizontal}</th>
                  {#each formData.verticals as _}
                    <td class="text-center text-gray-400">
                      <Icon name="grid" className="w-6 h-6 mx-auto" />
                    </td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <div class="text-sm text-gray-500 mt-2">
          {$_('domains.solutionMatrix.form.matrixSize')
            .replace('{rows}', formData.horizontals.length.toString())
            .replace('{columns}', formData.verticals.length.toString())
            .replace('{total}', (formData.horizontals.length * formData.verticals.length).toString())}
        </div>
      </div>
    </div>
  </div>
</div>