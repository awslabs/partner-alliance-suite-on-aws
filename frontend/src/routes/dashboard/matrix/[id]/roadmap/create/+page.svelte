<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { solutionMatrixStore, currentMatrix, isLoading, matrixError } from '$lib/stores/solution-matrix';
  import { SolutionMatrixService } from '$lib/services/solution-matrix.service';
  import Icon from '$lib/components/ui/Icon.svelte';

  $: matrixId = $page.params.id;

  let startQuarter = 'Q1 2026';
  let endQuarter = 'Q4 2027';
  let isCreating = false;
  let createError = '';

  // Générer les options de trimestres
  const generateQuarterOptions = () => {
    const options = [];
    const currentYear = new Date().getFullYear();
    for (let year = currentYear; year <= currentYear + 10; year++) {
      for (let quarter = 1; quarter <= 4; quarter++) {
        options.push(`Q${quarter} ${year}`);
      }
    }
    return options;
  };

  const quarterOptions = generateQuarterOptions();

  onMount(() => {
    if (matrixId) {
      solutionMatrixStore.loadMatrix(matrixId);
    }
  });

  const handleBack = () => {
    goto(`/dashboard/matrix/${matrixId}`);
  };

  const handleSubmit = async () => {
    if (!matrixId) return;

    // Validation
    if (!startQuarter || !endQuarter) {
      createError = 'Veuillez sélectionner les trimestres de début et de fin.';
      return;
    }

    // Vérifier que la date de fin est après la date de début
    const startYear = parseInt(startQuarter.split(' ')[1]);
    const startQ = parseInt(startQuarter.split(' ')[0].substring(1));
    const endYear = parseInt(endQuarter.split(' ')[1]);
    const endQ = parseInt(endQuarter.split(' ')[0].substring(1));

    if (endYear < startYear || (endYear === startYear && endQ <= startQ)) {
      createError = 'Le trimestre de fin doit être postérieur au trimestre de début.';
      return;
    }

    isCreating = true;
    createError = '';

    try {
      const roadmap = await SolutionMatrixService.createRoadmap(matrixId, {
        startQuarter,
        endQuarter
      });

      // Créer les chantiers par défaut
      const defaultWorkstreams = [
        { name: 'BUILD', color: '#3B82F6' },
        { name: 'SALE', color: '#10B981' },
        { name: 'SCALE', color: '#8B5CF6' },
        { name: 'APN', color: '#F59E0B' }
      ];

      // Créer chaque chantier par défaut
      for (let i = 0; i < defaultWorkstreams.length; i++) {
        const workstream = defaultWorkstreams[i];
        await SolutionMatrixService.createWorkstream(matrixId, {
          name: workstream.name,
          color: workstream.color
        });
      }

      // Recharger la matrice pour avoir les données de roadmap complètes
      await solutionMatrixStore.loadMatrix(matrixId);
      
      // Rediriger vers la page de roadmap
      goto(`/dashboard/matrix/${matrixId}/roadmap`);
    } catch (error) {
      console.error('Erreur lors de la création de la roadmap:', error);
      createError = 'Erreur lors de la création de la roadmap. Veuillez réessayer.';
    } finally {
      isCreating = false;
    }
  };
</script>

<svelte:head>
  <title>
    Créer une roadmap - {$currentMatrix?.name || 'Matrice'} - Churros Machine
  </title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/matrix">Matrices de Solutions</a></li>
        <li><a href="/dashboard/matrix/{matrixId}">{$currentMatrix?.name || 'Matrice'}</a></li>
        <li>Créer une roadmap</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Créer une roadmap
    </h1>
    <div class="flex justify-end gap-2">
      <button class="btn btn-outline" on:click={handleBack}>
        <Icon name="back" />
        Retour
      </button>
    </div>
  </div>
</header>

<main class="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
  {#if $isLoading}
    <div class="flex flex-col items-center justify-center py-16 gap-4">
      <div class="loading loading-spinner loading-lg"></div>
      <p class="text-lg text-gray-600">Chargement...</p>
    </div>
  {:else if $matrixError}
    <div class="alert alert-error">
      <div>
        <h3 class="font-bold">Erreur</h3>
        <p>{$matrixError}</p>
      </div>
    </div>
  {:else if $currentMatrix}
    <div class="card bg-base-100 shadow-xl">
      <div class="card-body">
        <h2 class="card-title text-2xl mb-6">Configuration de la roadmap</h2>
        
        <p class="text-gray-600 mb-8">
          Définissez la période de votre roadmap en sélectionnant les trimestres de début et de fin.
          La roadmap sera initialisée avec les chantiers par défaut : BUILD, SALE, SCALE et APN.
        </p>

        <form on:submit|preventDefault={handleSubmit} class="space-y-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <!-- Trimestre de début -->
            <div class="form-control">
              <label class="label" for="startQuarter">
                <span class="label-text font-medium">Trimestre de début</span>
              </label>
              <select 
                id="startQuarter"
                class="select select-bordered w-full"
                bind:value={startQuarter}
                required
              >
                <option value="">Sélectionner un trimestre</option>
                {#each quarterOptions as option}
                  <option value={option}>{option}</option>
                {/each}
              </select>
            </div>

            <!-- Trimestre de fin -->
            <div class="form-control">
              <label class="label" for="endQuarter">
                <span class="label-text font-medium">Trimestre de fin</span>
              </label>
              <select 
                id="endQuarter"
                class="select select-bordered w-full"
                bind:value={endQuarter}
                required
              >
                <option value="">Sélectionner un trimestre</option>
                {#each quarterOptions as option}
                  <option value={option}>{option}</option>
                {/each}
              </select>
            </div>
          </div>

          {#if createError}
            <div class="alert alert-error">
              <div>
                <Icon name="error" />
                <span>{createError}</span>
              </div>
            </div>
          {/if}

          <!-- Aperçu des chantiers par défaut -->
          <div class="bg-base-200 rounded-lg p-4">
            <h3 class="font-semibold mb-3">Chantiers par défaut qui seront créés :</h3>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div class="flex items-center gap-2">
                <div class="w-4 h-4 bg-blue-500 rounded"></div>
                <span class="text-sm">BUILD</span>
              </div>
              <div class="flex items-center gap-2">
                <div class="w-4 h-4 bg-green-500 rounded"></div>
                <span class="text-sm">SALE</span>
              </div>
              <div class="flex items-center gap-2">
                <div class="w-4 h-4 bg-purple-500 rounded"></div>
                <span class="text-sm">SCALE</span>
              </div>
              <div class="flex items-center gap-2">
                <div class="w-4 h-4 bg-orange-500 rounded"></div>
                <span class="text-sm">APN</span>
              </div>
            </div>
          </div>

          <div class="card-actions justify-end">
            <button 
              type="button" 
              class="btn btn-outline" 
              on:click={handleBack}
              disabled={isCreating}
            >
              Annuler
            </button>
            <button 
              type="submit" 
              class="btn btn-primary"
              disabled={isCreating}
            >
              {#if isCreating}
                <span class="loading loading-spinner loading-sm"></span>
                Création...
              {:else}
                <Icon name="plus" />
                Créer la roadmap
              {/if}
            </button>
          </div>
        </form>
      </div>
    </div>
  {/if}
</main>