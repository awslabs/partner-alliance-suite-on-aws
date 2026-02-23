<script lang="ts">
  import { onMount } from "svelte";
  import {
    solutionMatrixStore,
    currentMatrix,
    isLoading,
    matrixError,
  } from "$lib/stores/solution-matrix";
  import type { CellContent } from "$lib/types/solution-matrix";
  import MatrixGrid from "./MatrixGrid.svelte";
  import LoadingSpinner from "../ui/LoadingSpinner.svelte";
  import { _, t } from "$lib/i18n";

  // Props
  export let matrixId: string | null = null;
  export let mode: "view" | "edit" | "create" = "view";
  export let readonly: boolean = false;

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
    }
  });

  // Gestion des mises à jour de cellules
  function handleCellUpdate(
    event: CustomEvent<{
      verticalIndex: number;
      horizontalIndex: number;
      content: CellContent;
    }>,
  ): void {
    const { verticalIndex, horizontalIndex, content } = event.detail;

    if (!matrix) return;

    const newCells = [...matrix.cells];
    if (!newCells[horizontalIndex]) {
      newCells[horizontalIndex] = [];
    }
    if (!newCells[horizontalIndex][verticalIndex]) {
      newCells[horizontalIndex][verticalIndex] = {
        verticalIndex,
        horizontalIndex,
        content: {
          customTexts: [],
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: new Date().toISOString(),
          updatedBy: "",
        },
      };
    }

    newCells[horizontalIndex][verticalIndex].content = content;

    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      cells: newCells,
    });
    solutionMatrixStore.markAsDirty();
  }

  // Gestion des en-têtes
  function handleUpdateVerticalHeader(
    event: CustomEvent<{ index: number; value: string }>,
  ): void {
    const { index, value } = event.detail;
    if (!matrix) return;

    const newVerticals = [...matrix.verticals];
    newVerticals[index] = value;

    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      verticals: newVerticals,
    });
    solutionMatrixStore.markAsDirty();
  }

  function handleUpdateHorizontalHeader(
    event: CustomEvent<{ index: number; value: string }>,
  ): void {
    const { index, value } = event.detail;
    if (!matrix) return;

    const newHorizontals = [...matrix.horizontals];
    newHorizontals[index] = value;

    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      horizontals: newHorizontals,
    });
    solutionMatrixStore.markAsDirty();
  }

  // Suppression de lignes/colonnes
  function handleRemoveVertical(event: CustomEvent<{ index: number }>): void {
    if (!matrix || matrix.verticals.length <= 1) return;

    const { index } = event.detail;
    const newVerticals = matrix.verticals.filter(
      (_: string, i: number) => i !== index,
    );

    // Supprimer la colonne de chaque ligne
    const newCells = matrix.cells.map((row: any[]) =>
      row.filter((_: any, i: number) => i !== index),
    );

    // Mettre à jour les votes
    const newVoting = matrix?.voting
      ? {
          ...matrix.voting,
          verticalVotes: matrix.voting.verticalVotes.filter(
            (_: number, i: number) => i !== index,
          ),
        }
      : {
          verticalVotes: Array(newVerticals.length).fill(0),
          horizontalVotes: Array(matrix.horizontals.length).fill(0),
        };

    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      verticals: newVerticals,
      cells: newCells,
      voting: newVoting,
    });
    solutionMatrixStore.markAsDirty();
  }

  function handleRemoveHorizontal(event: CustomEvent<{ index: number }>): void {
    if (!matrix || matrix.horizontals.length <= 1) return;

    const { index } = event.detail;
    const newHorizontals = matrix.horizontals.filter(
      (_: string, i: number) => i !== index,
    );
    const newCells = matrix.cells.filter((_: any, i: number) => i !== index);

    // Mettre à jour les votes
    const newVoting = matrix?.voting
      ? {
          ...matrix.voting,
          horizontalVotes: matrix.voting.horizontalVotes.filter(
            (_: number, i: number) => i !== index,
          ),
        }
      : {
          verticalVotes: Array(matrix.verticals.length).fill(0),
          horizontalVotes: Array(newHorizontals.length).fill(0),
        };

    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      horizontals: newHorizontals,
      cells: newCells,
      voting: newVoting,
    });
    solutionMatrixStore.markAsDirty();
  }

  // Ajout de lignes/colonnes
  function handleAddVertical(): void {
    if (!matrix) return;

    const newVerticals = [
      ...matrix.verticals,
      `${$_('domains.solutionMatrix.defaults.clientGroup')} ${matrix.verticals.length + 1}`,
    ];

    // Ajouter une nouvelle colonne à chaque ligne existante
    const newCells = matrix.cells.map((row: any[], h: number) => {
      const newRow = [...row];
      newRow.push({
        verticalIndex: matrix.verticals.length,
        horizontalIndex: h,
        content: {
          customTexts: [],
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: new Date().toISOString(),
          updatedBy: "",
        },
      });
      return newRow;
    });

    // Mettre à jour les votes
    const newVoting = matrix?.voting
      ? {
          ...matrix.voting,
          verticalVotes: [...matrix.voting.verticalVotes, 0],
        }
      : {
          verticalVotes: Array(newVerticals.length).fill(0),
          horizontalVotes: Array(matrix.horizontals.length).fill(0),
        };

    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      verticals: newVerticals,
      cells: newCells,
      voting: newVoting,
    });
    solutionMatrixStore.markAsDirty();
  }

  function handleAddHorizontal(): void {
    if (!matrix) return;

    const newHorizontals = [
      ...matrix.horizontals,
      `${$_('domains.solutionMatrix.defaults.serviceRange')} ${matrix.horizontals.length + 1}`,
    ];
    const newCells = [...matrix.cells];

    // Ajouter une nouvelle ligne
    const newRow = [];
    for (let v = 0; v < matrix.verticals.length; v++) {
      newRow.push({
        verticalIndex: v,
        horizontalIndex: matrix.horizontals.length,
        content: {
          customTexts: [],
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: new Date().toISOString(),
          updatedBy: "",
        },
      });
    }
    newCells.push(newRow);

    // Mettre à jour les votes
    const newVoting = matrix?.voting
      ? {
          ...matrix.voting,
          horizontalVotes: [...matrix.voting.horizontalVotes, 0],
        }
      : {
          verticalVotes: Array(matrix.verticals.length).fill(0),
          horizontalVotes: Array(newHorizontals.length).fill(0),
        };

    solutionMatrixStore.setCurrentMatrix({
      ...matrix,
      horizontals: newHorizontals,
      cells: newCells,
      voting: newVoting,
    });
    solutionMatrixStore.markAsDirty();
  }

  // Gestion des votes
  function handleVoteVertical(event: CustomEvent<{ index: number }>): void {
    if (!matrix || readonly) return;

    const { index } = event.detail;
    solutionMatrixStore
      .voteForVertical(matrix.id, index)
      .catch((error: any) => {
        console.error("Erreur lors du vote pour la colonne:", error);
        // Afficher une notification d'erreur à l'utilisateur
        alert("Erreur lors du vote. Veuillez réessayer plus tard.");
      });
  }

  function handleVoteHorizontal(event: CustomEvent<{ index: number }>): void {
    if (!matrix || readonly) return;

    const { index } = event.detail;
    solutionMatrixStore
      .voteForHorizontal(matrix.id, index)
      .catch((error: any) => {
        console.error("Erreur lors du vote pour la ligne:", error);
        // Afficher une notification d'erreur à l'utilisateur
        alert("Erreur lors du vote. Veuillez réessayer plus tard.");
      });
  }

  function handleResetVotes(): void {
    if (!matrix || readonly) return;

    solutionMatrixStore.resetVotes(matrix.id).catch((error: any) => {
      console.error("Erreur lors de la réinitialisation des votes:", error);
    });
  }

  function handleResetVerticalVotes(
    event: CustomEvent<{ index: number }>,
  ): void {
    if (!matrix || readonly) return;

    const { index } = event.detail;
    solutionMatrixStore
      .resetVerticalVotes(matrix.id, index)
      .catch((error: any) => {
        console.error(
          $_("domains.solutionMatrix.form.erreurLorsDeLaRInitialisa"),
          error,
        );
      });
  }

  function handleResetHorizontalVotes(
    event: CustomEvent<{ index: number }>,
  ): void {
    if (!matrix || readonly) return;

    const { index } = event.detail;
    solutionMatrixStore
      .resetHorizontalVotes(matrix.id, index)
      .catch((error: any) => {
        console.error(
          $_("domains.solutionMatrix.form.erreurLorsDeLaRInitialisa"),
          error,
        );
      });
  }
</script>

<div class="matrix-editor">
  {#if $isLoading}
    <div class="loading-container">
      <LoadingSpinner size="lg" text={$t("common.states.loading")} />
    </div>
  {:else if $matrixError}
    <div class="alert alert-error">
      <span>{$matrixError}</span>
      <button
        class="btn btn-sm btn-outline"
        on:click={() => solutionMatrixStore.clearError()}
      >
        {$t("common.actions.retry")}
      </button>
    </div>
  {:else if matrix}
    <!-- Grille de la matrice -->
    <div class="matrix-container">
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
  {:else}
    <div class="empty-state">
      <p>{$t("domains.solutionMatrix.messages.noMatrixData")}</p>
    </div>
  {/if}
</div>

<style>
  .matrix-editor {
    width: 100%;
    height: 100%;
  }

  .loading-container {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 400px;
  }

  .matrix-container {
    width: 100%;
    overflow: auto;
  }

  .empty-state {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 400px;
    color: #6b7280;
  }
</style>
