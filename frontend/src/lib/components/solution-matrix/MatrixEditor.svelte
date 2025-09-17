<script lang="ts">
  import { onMount } from "svelte";
  import {
    solutionMatrixStore,
    currentMatrix,
    isLoading,
    matrixError,
  } from "$lib/stores/solution-matrix";
  import type { SolutionMatrix, CellContent } from "$lib/types/solution-matrix";
  import MatrixGrid from "./MatrixGrid.svelte";
  import LoadingSpinner from "../ui/LoadingSpinner.svelte";
  import { _, translate } from '$lib/i18n';
    import { t } from "svelte-i18n";
    import { t } from "svelte-i18n";
    import { t } from "svelte-i18n";
    import { t } from "svelte-i18n";
    import { t } from "svelte-i18n";
    import { t } from "svelte-i18n";
    import { t } from "svelte-i18n";
    import { t } from "svelte-i18n";

  // Props
  export let matrixId: string | null = null;
  export let mode: "view" | "edit" | "create" = "view";
  export let readonly = false;

  // Réactivité
  $: matrix = $currentMatrix;

  // Initialiser les votes si nécessaire
  $: if (matrix && !matrix.voting) {
    const newVoting = {
      verticalVotes: Array(matrix.verticals.length).fill(0),
      horizontalVotes: Array(matrix.horizontals.length).fill(0),
    };

    // Mettre à jour via le store
    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      voting: newVoting,
    });
  }

  // Charger la matrice au montage
  onMount(async () => {
    if (matrixId && mode !== "create") {
      try {
        await solutionMatrixStore.loadMatrix(matrixId);
      } catch (error) {
        console.error("Erreur lors du chargement de la matrice:", error);
      }
    } else if (mode === "create") {
      // Initialiser une nouvelle matrice 3x3
      const newMatrix: SolutionMatrix = {
        id: "",
        version: 1,
        name: $t('domains.nouvelleMatrice'),
        description: "",
        verticals: [$t('common.clientGroup1'), $t('common.clientGroup2'), $t('common.clientGroup3')],
        horizontals: [$t('common.serviceRange1'), $t('common.serviceRange2'), $t('common.serviceRange3')],
        cells: Array(3)
          .fill(null)
          .map((_, h) =>
            Array(3)
              .fill(null)
              .map((_, v) => ({
                verticalIndex: v,
                horizontalIndex: h,
                content: {
                  customTexts: [
                    {
                      id: crypto.randomUUID(),
                      text: "",
                      createdAt: new Date().toISOString(),
                      createdBy: "system",
                    },
                  ],
                  linkedReferences: [],
                  linkedOfferings: [],
                  lastUpdated: new Date().toISOString(),
                  updatedBy: "",
                },
              })),
          ),
        voting: {
          verticalVotes: [0, 0, 0],
          horizontalVotes: [0, 0, 0],
        },
        status: "draft",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: "",
        updatedBy: "",
      };
      solutionMatrixStore.setCurrentMatrix(newMatrix);
    }
  });

  // Gestion des cellules
  function handleCellUpdate(
    event: CustomEvent<{
      verticalIndex: number;
      horizontalIndex: number;
      content: CellContent;
    }>,
  ) {
    if (!matrix) return;

    const { verticalIndex, horizontalIndex, content } = event.detail;
    // Créer une nouvelle copie pour éviter les mutations directes
    if (
      matrix.cells[horizontalIndex] &&
      matrix.cells[horizontalIndex][verticalIndex]
    ) {
      const newCells = matrix.cells.map((row, h) =>
        row.map((cell, v) => {
          if (h === horizontalIndex && v === verticalIndex) {
            return { ...cell, content };
          }
          return cell;
        }),
      );

      // Mettre à jour via le store
      solutionMatrixStore.setCurrentMatrix({
        ...matrix,
        cells: newCells,
      });
      solutionMatrixStore.markAsDirty();
    }
  }

  // Gestion des en-têtes
  function handleUpdateVerticalHeader(
    event: CustomEvent<{ index: number; value: string }>,
  ) {
    if (!matrix) return;

    const { index, value } = event.detail;
    // Créer une nouvelle copie pour éviter les mutations directes
    const newVerticals = [...matrix.verticals];
    newVerticals[index] = value;

    // Mettre à jour via le store
    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      verticals: newVerticals,
    });
    solutionMatrixStore.markAsDirty();
  }

  function handleUpdateHorizontalHeader(
    event: CustomEvent<{ index: number; value: string }>,
  ) {
    if (!matrix) return;

    const { index, value } = event.detail;
    // Créer une nouvelle copie pour éviter les mutations directes
    const newHorizontals = [...matrix.horizontals];
    newHorizontals[index] = value;

    // Mettre à jour via le store
    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      horizontals: newHorizontals,
    });
    solutionMatrixStore.markAsDirty();
  }

  // Suppression de lignes/colonnes
  function handleRemoveVertical(event: CustomEvent<{ index: number }>) {
    if (!matrix || matrix.verticals.length <= 1) return;

    const { index } = event.detail;
    const newVerticals = matrix.verticals.filter((_, i) => i !== index);
    // Supprimer la colonne (verticalIndex) de chaque ligne
    const newCells = matrix.cells.map((row) =>
      row.filter((_, i) => i !== index),
    );

    // Mettre à jour les votes pour supprimer la colonne
    const newVoting = matrix.voting
      ? {
          ...matrix.voting,
          verticalVotes: matrix.voting.verticalVotes.filter(
            (_, i) => i !== index,
          ),
        }
      : {
          verticalVotes: Array(newVerticals.length).fill(0),
          horizontalVotes: Array(matrix.horizontals.length).fill(0),
        };

    // Mettre à jour via le store
    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      verticals: newVerticals,
      cells: newCells,
      voting: newVoting,
    });
    solutionMatrixStore.markAsDirty();
  }

  function handleRemoveHorizontal(event: CustomEvent<{ index: number }>) {
    if (!matrix || matrix.horizontals.length <= 1) return;

    const { index } = event.detail;
    const newHorizontals = matrix.horizontals.filter((_, i) => i !== index);
    // Supprimer la ligne (horizontalIndex)
    const newCells = matrix.cells.filter((_, i) => i !== index);

    // Mettre à jour les votes pour supprimer la ligne
    const newVoting = matrix.voting
      ? {
          ...matrix.voting,
          horizontalVotes: matrix.voting.horizontalVotes.filter(
            (_, i) => i !== index,
          ),
        }
      : {
          verticalVotes: Array(matrix.verticals.length).fill(0),
          horizontalVotes: Array(newHorizontals.length).fill(0),
        };

    // Mettre à jour via le store
    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      horizontals: newHorizontals,
      cells: newCells,
      voting: newVoting,
    });
    solutionMatrixStore.markAsDirty();
  }

  // Ajout de lignes/colonnes à la fin
  function handleAddVertical() {
    if (!matrix) return;

    const newVerticals = [
      ...matrix.verticals,
      `Client Group ${matrix.verticals.length + 1}`,
    ];
    // Ajouter une nouvelle colonne à chaque ligne existante
    const newCells = matrix.cells.map((row, h) => {
      const newRow = [...row];
      newRow.push({
        verticalIndex: matrix.verticals.length,
        horizontalIndex: h,
        content: {
          customTexts: [
            {
              id: crypto.randomUUID(),
              text: "",
              createdAt: new Date().toISOString(),
              createdBy: "system",
            },
          ],
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: new Date().toISOString(),
          updatedBy: "",
        },
      });
      return newRow;
    });

    // Mettre à jour les votes pour inclure la nouvelle colonne
    const newVoting = matrix.voting
      ? {
          ...matrix.voting,
          verticalVotes: [...matrix.voting.verticalVotes, 0],
        }
      : {
          verticalVotes: Array(newVerticals.length).fill(0),
          horizontalVotes: Array(matrix.horizontals.length).fill(0),
        };

    // Mettre à jour via le store
    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      verticals: newVerticals,
      cells: newCells,
      voting: newVoting,
    });
    solutionMatrixStore.markAsDirty();
  }

  function handleAddHorizontal() {
    if (!matrix) return;

    const newHorizontals = [
      ...matrix.horizontals,
      `Service Range ${matrix.horizontals.length + 1}`,
    ];
    const newCells = [...matrix.cells];

    // Ajouter une nouvelle ligne à la fin
    const newRow = [];
    for (let v = 0; v < matrix.verticals.length; v++) {
      newRow.push({
        verticalIndex: v,
        horizontalIndex: matrix.horizontals.length,
        content: {
          customTexts: [
            {
              id: crypto.randomUUID(),
              text: "",
              createdAt: new Date().toISOString(),
              createdBy: "system",
            },
          ],
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: new Date().toISOString(),
          updatedBy: "",
        },
      });
    }
    newCells.push(newRow);

    // Mettre à jour les votes pour inclure la nouvelle ligne
    const newVoting = matrix.voting
      ? {
          ...matrix.voting,
          horizontalVotes: [...matrix.voting.horizontalVotes, 0],
        }
      : {
          verticalVotes: Array(matrix.verticals.length).fill(0),
          horizontalVotes: Array(newHorizontals.length).fill(0),
        };

    // Mettre à jour via le store
    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      horizontals: newHorizontals,
      cells: newCells,
      voting: newVoting,
    });
    solutionMatrixStore.markAsDirty();
  }

  // Gestion des votes
  function handleVoteVertical(event: CustomEvent<{ index: number }>) {
    if (!matrix || readonly) return;

    const { index } = event.detail;
    // Appel non-bloquant - la mise à jour optimiste se fait dans le store
    solutionMatrixStore.voteForVertical(matrix.id, index).catch((error) => {
      console.error("Erreur lors du vote pour la colonne:", error);
    });
  }

  function handleVoteHorizontal(event: CustomEvent<{ index: number }>) {
    if (!matrix || readonly) return;

    const { index } = event.detail;
    // Appel non-bloquant - la mise à jour optimiste se fait dans le store
    solutionMatrixStore.voteForHorizontal(matrix.id, index).catch((error) => {
      console.error("Erreur lors du vote pour la ligne:", error);
    });
  }

  function handleResetVotes() {
    if (!matrix || readonly) return;

    // Appel non-bloquant - la mise à jour optimiste se fait dans le store
    solutionMatrixStore.resetVotes(matrix.id).catch((error) => {
      console.error("Erreur lors de la réinitialisation des votes:", error);
    });
  }

  // Gestion des reset individuels
  function handleResetVerticalVotes(event: CustomEvent<{ index: number }>) {
    if (!matrix || readonly) return;

    const { index } = event.detail;
    // Appel non-bloquant - la mise à jour optimiste se fait dans le store
    solutionMatrixStore.resetVerticalVotes(matrix.id, index).catch((error) => {
      console.error(
        "Erreur lors de la réinitialisation des votes de la colonne:",
        error,
      );
    });
  }

  function handleResetHorizontalVotes(event: CustomEvent<{ index: number }>) {
    if (!matrix || readonly) return;

    const { index } = event.detail;
    // Appel non-bloquant - la mise à jour optimiste se fait dans le store
    solutionMatrixStore
      .resetHorizontalVotes(matrix.id, index)
      .catch((error) => {
        console.error(
          "Erreur lors de la réinitialisation des votes de la ligne:",
          error,
        );
      });
  }
</script>

<div class="matrix-editor">
  {#if $isLoading}
    <div class="loading-container">
      <LoadingSpinner size="lg" text={translate('states.chargementDeLaMatrice')} />
    </div>
  {:else if $matrixError}
    <div class="alert alert-error">
      <span>{$matrixError}</span>
      <button
        class="btn btn-sm"
        on:click={() => solutionMatrixStore.clearError()}
      >
        Fermer
      </button>
    </div>
  {:else if matrix}
    <!-- Grille de la matrice -->
    <div class="card bg-base-100 shadow">
      <div class="card-body p-4">
        <MatrixGrid
          {matrix}
          {readonly}
          on:cellUpdate={handleCellUpdate}
          on:updateVerticalHeader={handleUpdateVerticalHeader}
          on:updateHorizontalHeader={handleUpdateHorizontalHeader}
          on:removeVertical={handleRemoveVertical}
          on:removeHorizontal={handleRemoveHorizontal}
          on:addVertical={handleAddVertical}
          on:addHorizontal={handleAddHorizontal}
          on:voteVertical={handleVoteVertical}
          on:voteHorizontal={handleVoteHorizontal}
          on:resetVotes={handleResetVotes}
          on:resetVerticalVotes={handleResetVerticalVotes}
          on:resetHorizontalVotes={handleResetHorizontalVotes}
        />
      </div>
    </div>
  {:else}
    <div
      class="flex flex-col items-center justify-center h-72 text-center text-gray-500"
    >
      <div class="text-5xl text-gray-400 mb-4">📊</div>
      <h3 class="text-lg font-medium text-gray-700 mb-2">
        Aucune matrice sélectionnée
      </h3>
      <p class="text-gray-600">
        Sélectionnez une matrice existante ou créez-en une nouvelle.
      </p>
    </div>
  {/if}
</div>

<style>
  .matrix-editor {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .loading-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 200px;
    gap: 1rem;
  }
</style>
