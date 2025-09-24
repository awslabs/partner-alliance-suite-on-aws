<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import {
    SolutionMatrixService,
    NavigationContextService,
  } from "$lib/services";
  import { logger } from "$lib/utils/logger";
  import type { SolutionMatrix } from "$lib/types/solution-matrix";
  import LoadingSpinner from "$lib/components/ui/LoadingSpinner.svelte";
  import ErrorMessage from "$lib/components/ui/ErrorMessage.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createRoadmapActions } from "$lib/components/ui/ActionBar/contexts.js";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _, translate } from "$lib/i18n";

  // Paramètres
  $: matrixId = $page.params.id;
  $: returnContext = NavigationContextService.parseReturnContext(
    $page.url.toString(),
  );

  // État
  let matrix: SolutionMatrix | null = null;
  let isLoading: boolean = false;
  let error: string | null = null;
  let isCreating: boolean = false;

  // Données du formulaire
  let formData = {
    startQuarter: $_("domains.dashboard.general.q1_2024"),
    endQuarter: $_("domains.dashboard.general.q4_2024"),
  };

  // Charger la matrice
  const loadMatrix = async () => {
    if (!matrixId) return;

    isLoading = true;
    error = null;

    try {
      matrix = await SolutionMatrixService.getById(matrixId);
      logger.info($_("domains.matriceChargeePourCreationRoadmap"), {
        matrixId,
      });
    } catch (err) {
      logger.error($_("states.erreurLorsDuChargementDeLaMatrice"), err, {
        matrixId,
      });
      error = $_("domains.impossibleDeChargerLaMatrice");
    } finally {
      isLoading = false;
    }
  };

  // Créer la roadmap
  const handleCreate = async () => {
    if (!matrix) return;

    isCreating = true;
    error = null;

    try {
      await SolutionMatrixService.createRoadmap(matrix.id, {
        startQuarter: formData.startQuarter,
        endQuarter: formData.endQuarter,
      });

      logger.info($_("domains.roadmapCreee"), { matrixId: matrix.id });

      // Retourner au contexte précédent ou à la roadmap
      if (returnContext) {
        await NavigationContextService.handleReturn(returnContext);
      } else {
        await goto(`/dashboard/matrix/${matrix.id}/roadmap`);
      }
    } catch (err) {
      logger.error($_("states.erreurLorsDeLaCreation"), err, {
        matrixId: matrix.id,
      });
      error = $_("actions.impossibleDeCreerLaRoadmap");
    } finally {
      isCreating = false;
    }
  };

  // Annuler la création
  const handleCancel = async () => {
    if (returnContext) {
      await NavigationContextService.handleReturn(returnContext);
    } else {
      await goto(`/dashboard/matrix/${matrixId}/roadmap`);
    }
  };

  // Declare variables first
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // Actions pour la barre d'actions
  $: actions = createRoadmapActions(
    "create",
    {
      onCancel: handleCancel,
      onSave: handleCreate,
    },
    {
      saveLoading: isCreating,
    },
  );

  // Breadcrumb items
  $: breadcrumbItems = [
    { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
    { label: $_("domains.matricesDeSolutions"), href: "/dashboard/matrix" },
    {
      label: matrix?.name || $_("navigation.plan.matrix"),
      href: `/dashboard/matrix/${matrixId}`,
    },
    {
      label: $_("domains.roadmap"),
      href: `/dashboard/matrix/${matrixId}/roadmap`,
    },
    { label: "Nouvelle" },
  ];

  onMount(() => {
    loadMatrix();
  });

  // Auto-generated variable declarations to fix TypeScript errors
</script>

<svelte:head>
  <title
    >Nouvelle Roadmap - {matrix?.name || $_("domains.matrice")} - Dashboard</title
  >
</svelte:head>

<div class="container mx-auto px-4 py-8">
  {#if isLoading}
    <LoadingSpinner
      size="lg"
      text={translate("states.chargementDeLaMatrice")}
    />
  {:else if error}
    <ErrorMessage message={error} />
    <div class="flex gap-2 mt-4">
      <button
        class="btn btn-outline"
        on:click={loadMatrix}
        aria-label={$_("domains.dashboard.general.rechargerLaMatrice")}
      >
        <Icon name="arrow-clockwise" size="sm" />
        Réessayer
      </button>
      <button
        class="btn btn-ghost"
        on:click={handleCancel}
        aria-label={$_("domains.dashboard.general.annuler")}
      >
        <Icon name="arrow-left" size="sm" />
        Retour
      </button>
    </div>
  {:else if matrix}
    <PageHeader
      title={$_("domains.dashboard.general.nouvelleRoadmap")}
      subtitle={matrix.name}
      {actions}
      {breadcrumbItems}
    />

    <div class="card bg-base-100 shadow-xl">
      <div class="card-body">
        <h2 class="card-title">Configuration de la roadmap</h2>
        <div class="grid gap-4">
          <div class="grid grid-cols-2 gap-4">
            <div class="form-control">
              <label class="label" for="startQuarter">
                <span class="label-text">Trimestre de début</span>
              </label>
              <input
                id="startQuarter"
                type="text"
                class="input input-bordered"
                bind:value={formData.startQuarter}
                placeholder={$_("domains.dashboard.general.q1_2024")}
              />
            </div>
            <div class="form-control">
              <label class="label" for="endQuarter">
                <span class="label-text">Trimestre de fin</span>
              </label>
              <input
                id="endQuarter"
                type="text"
                class="input input-bordered"
                bind:value={formData.endQuarter}
                placeholder={$_("domains.dashboard.general.q4_2024")}
              />
            </div>
          </div>

          <div class="alert alert-info">
            <Icon name="info" className="w-5 h-5" />
            <span
              >Une fois la roadmap créée, vous pourrez ajouter des chantiers,
              activités et jalons.</span
            >
          </div>
        </div>
      </div>
    </div>
  {:else}
    <div class="text-center py-12">
      <Icon name="grid" className="w-16 h-16 mx-auto text-gray-400 mb-4" />
      <h3 class="text-lg font-medium text-gray-900 mb-2">
        Matrice non trouvée
      </h3>
      <p class="text-gray-500 mb-4">
        La matrice demandée n'existe pas ou a été supprimée
      </p>
      <div class="mt-4">
        <button
          class="btn btn-outline"
          on:click={() => goto("/dashboard/matrix")}
          aria-label="Action"
        >
          <Icon name="arrow-left" size="sm" />
          Retour aux matrices
        </button>
      </div>
    </div>
  {/if}
</div>
