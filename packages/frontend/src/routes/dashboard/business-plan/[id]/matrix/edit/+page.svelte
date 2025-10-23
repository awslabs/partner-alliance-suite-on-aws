<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import MatrixEditor from "$lib/components/solution-matrix/MatrixEditor.svelte";
  import {
    solutionMatrixStore,
    currentMatrix,
    isLoading,
    matrixError,
  } from "$lib/stores/solution-matrix";
  import { BusinessPlanService } from "$lib/services/business-plan.service";
  import { SolutionMatrixService } from "$lib/services/solution-matrix.service";
  import { tabDataManager } from "$lib/services/tab-data-manager.service";
  import type { SolutionMatrix } from "$lib/types/solution-matrix";
  import Icon from "$lib/components/ui/Icon.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import type { ActionConfig } from "$lib/components/ui/ActionBar/types";
  import { _ } from "$lib/i18n";

  $: businessPlanId = $page.params.id;

  let loading: boolean = false;
  let error: string | null = null;
  let businessPlanName: string = "Business Plan";
  let matrixId: string | null = null;

  // Variables locales pour l'édition
  let localName: string = "";
  let localDescription: string = "";
  let localStatus: "draft" | "published" | "archived" = "draft";
  let isInitialized: boolean = false;

  // Synchroniser les champs locaux avec le store une seule fois au chargement
  $: if ($currentMatrix && !isInitialized) {
    localName = $currentMatrix.name || "";
    localDescription = $currentMatrix.description || "";
    localStatus =
      ($currentMatrix.status as "draft" | "published" | "archived") || "draft";
    isInitialized = true;
  }

  onMount(async () => {
    if (businessPlanId) {
      await loadBusinessPlanAndMatrix();
    }
  });

  async function loadBusinessPlanAndMatrix(): Promise<void> {
    try {
      // Charger le business plan pour obtenir son nom
      const businessPlan = await BusinessPlanService.getById(businessPlanId);
      businessPlanName = businessPlan.title || "Business Plan";

      // Utiliser le tabDataManager pour récupérer la matrice associée
      const matrix = await tabDataManager.getMatrixData(businessPlanId);

      if (matrix) {
        matrixId = matrix.id;
        await solutionMatrixStore.loadMatrix(matrixId);
      } else {
        // Pas de matrice existante, créer une nouvelle matrice
        await createNewMatrix();
      }
    } catch (err) {
      console.error("Erreur lors du chargement:", err);
      error = "Erreur lors du chargement du business plan";
    }
  }

  async function createNewMatrix(): Promise<void> {
    try {
      const newMatrix: Partial<SolutionMatrix> = {
        name: `Matrice - ${businessPlanName}`,
        description: `Matrice de solutions pour ${businessPlanName}`,
        status: "draft",
        verticals: ["Vertical 1", "Vertical 2", "Vertical 3"],
        horizontals: ["Horizontal 1", "Horizontal 2", "Horizontal 3"],
        cells: Array(3)
          .fill(null)
          .map((_, horizontalIndex) =>
            Array(3)
              .fill(null)
              .map((_, verticalIndex) => ({
                verticalIndex,
                horizontalIndex,
                content: {
                  customTexts: [],
                  linkedReferences: [],
                  linkedOfferings: [],
                  lastUpdated: new Date().toISOString(),
                  updatedBy: "system",
                },
              })),
          ),
        businessPlanId: businessPlanId,
      };

      const createdMatrix = await SolutionMatrixService.create(
        newMatrix as SolutionMatrix,
      );
      matrixId = createdMatrix.id;

      // Associer la matrice au business plan
      await SolutionMatrixService.updateBusinessPlanAssociation(
        createdMatrix.id,
        businessPlanId,
      );

      // Charger la matrice dans le store
      await solutionMatrixStore.loadMatrix(createdMatrix.id);

      // Invalider le cache pour s'assurer que les nouvelles données seront chargées
      tabDataManager.invalidateCache(businessPlanId, "matrix");
    } catch (err) {
      console.error("Erreur lors de la création de la matrice:", err);
      error = "Erreur lors de la création de la matrice";
    }
  }

  async function handleSave(): Promise<void> {
    if (!$currentMatrix) return;

    loading = true;
    error = null;

    try {
      // Mettre à jour tous les champs avec les valeurs locales
      const matrixToSave = {
        ...$currentMatrix,
        name: localName,
        description: localDescription,
        status: localStatus,
      };

      await solutionMatrixStore.updateMatrix($currentMatrix.id, matrixToSave);

      // IMPORTANT: Invalider le cache du tabDataManager pour forcer le rechargement
      tabDataManager.invalidateCache(businessPlanId, "matrix");

      // Rediriger vers la page matrix du business plan
      goto(`/dashboard/business-plan/${businessPlanId}/matrix`);
    } catch (err: any) {
      error = err.message || "Erreur lors de la sauvegarde de la matrice";
    } finally {
      loading = false;
    }
  }

  function handleCancel(): void {
    // Retourner à la page matrix du business plan
    goto(`/dashboard/business-plan/${businessPlanId}/matrix`);
  }

  // Actions pour la barre d'actions
  $: actions = [
    {
      type: "cancel" as const,
      tooltip: $_("common.actions.cancel"),
      onClick: handleCancel,
      disabled: loading,
    },
    {
      type: "save" as const,
      tooltip: $_("common.actions.save"),
      onClick: handleSave,
      disabled: false,
      loading: loading,
    },
  ] as ActionConfig[];
</script>

<svelte:head>
  <title
    >Modifier la Matrice - {businessPlanName} - Partner Alliance Suite on AWS</title
  >
</svelte:head>

{#if $currentMatrix}
  <PageHeader
    title="Modifier la Matrice de Solutions"
    subtitle="Modification dans le contexte du Business Plan"
    {actions}
    breadcrumbItems={[
      { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
      {
        label: $_("navigation.plan.businessPlans"),
        href: "/dashboard/business-plan",
      },
      {
        label: businessPlanName,
        href: `/dashboard/business-plan/${businessPlanId}`,
      },
      {
        label: $_("navigation.plan.matrix"),
        href: `/dashboard/business-plan/${businessPlanId}/matrix`,
      },
      { label: $_("common.actions.edit") },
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
    {:else if $matrixError || error}
      <div class="max-w-2xl mx-auto text-center">
        <div class="alert alert-error">
          <Icon name="exclamation-triangle" size="md" />
          <div>
            <h3 class="font-bold">Erreur de chargement</h3>
            <p>{$matrixError || error}</p>
          </div>
        </div>
        <div class="flex justify-center gap-4 mt-6">
          <button class="btn btn-outline" on:click={handleCancel}>
            <Icon name="arrow-left" size="sm" />
            Retour
          </button>
          <button class="btn btn-outline" on:click={loadBusinessPlanAndMatrix}>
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
                  <span class="label-text font-medium">Nom</span>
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

        {#if matrixId}
          <MatrixEditor {matrixId} mode="edit" />
        {/if}
      </div>
    {:else}
      <div class="flex items-center justify-center min-h-96">
        <div class="text-center max-w-md">
          <Icon name="grid" size="2xl" className="mx-auto text-gray-400 mb-4" />
          <h3 class="text-xl font-semibold text-gray-900 mb-2">
            Matrice non trouvée
          </h3>
          <p class="text-gray-600 mb-6">
            Impossible de charger la matrice de solutions.
          </p>
          <div class="mt-4">
            <button class="btn btn-outline" on:click={handleCancel}>
              <Icon name="arrow-left" size="sm" />
              Retour
            </button>
          </div>
        </div>
      </div>
    {/if}
  </div>
</main>
