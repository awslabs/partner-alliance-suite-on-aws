<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { SolutionMatrixService } from "$lib/services/solution-matrix.service";
  import type { SolutionMatrix } from "$lib/types/solution-matrix";
  import type { ExportOptions } from "$lib/types/export.types";
  import { logger } from "$lib/utils/logger";
  import { _, translate } from "$lib/i18n";
  import { t } from "$lib/i18n";

  export let matrix: SolutionMatrix;
  export let disabled: boolean = false;

  const dispatch = createEventDispatcher<{
    exportStart: void;
    exportSuccess: { fileName: string };
    exportError: { error: string };
  }>();

  let isExporting: boolean = false;
  let showOptions: boolean = false;
  let exportOptions: ExportOptions = {
    includeMatrix: true,
    includeRoadmap: !!matrix.roadmap,
    customTitle: "",
  };

  const handleExport = async () => {
    if (isExporting || disabled) return;

    // Validation des options
    if (!exportOptions.includeMatrix && !exportOptions.includeRoadmap) {
      alert(
        "Veuillez sélectionner au moins une option d'export (matrice ou roadmap).",
      );
      return;
    }

    if (exportOptions.includeRoadmap && !matrix.roadmap) {
      alert($_("domains.common.actions.cetteMatriceNAPasDeRoadm"));
      return;
    }

    isExporting = true;
    dispatch("exportStart");

    try {
      logger.info("Début export PPTX matrice", {
        matrixId: matrix.id,
        options: exportOptions,
      });

      const blob = await SolutionMatrixService.exportToPptx(
        matrix.id,
        exportOptions,
      );

      // Générer le nom du fichier
      const timestamp = new Date().toISOString().split("T")[0];
      const sanitizedName = matrix.name.replace(/[^a-zA-Z0-9\-_]/g, "_");

      let suffix: string = "";
      if (exportOptions.includeMatrix && exportOptions.includeRoadmap) {
        suffix = "_complet";
      } else if (exportOptions.includeMatrix) {
        suffix = "_matrice";
      } else if (exportOptions.includeRoadmap) {
        suffix = "_roadmap";
      }

      const fileName = `${sanitizedName}${suffix}_${timestamp}.pptx`;

      // Télécharger le fichier
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      logger.info(translate("domains.exportPptxMatriceReussi"), {
        matrixId: matrix.id,
        fileName,
        fileSize: blob.size,
      });

      dispatch("exportSuccess", { fileName });
      showOptions = false;
    } catch (error: any) {
      logger.error("Erreur export PPTX matrice", error, {
        matrixId: matrix.id,
        options: exportOptions,
      });

      const errorMessage = error.message || "Erreur lors de l'export PPTX";
      alert(`Erreur lors de l'export : ${errorMessage}`);
      dispatch("exportError", { error: errorMessage });
    } finally {
      isExporting = false;
    }
  };

  const toggleOptions = () => {
    if (disabled || isExporting) return;
    showOptions = !showOptions;
  };

  const closeOptions = () => {
    showOptions = false;
  };

  // Fermer les options si on clique ailleurs
  const handleClickOutside = (event: MouseEvent) => {
    const target = event.target as Element;
    if (!target.closest(".export-dropdown")) {
      showOptions = false;
    }
  };

  $: if (showOptions) {
    document.addEventListener("click", handleClickOutside);
  } else {
    document.removeEventListener("click", handleClickOutside);
  }

  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let actions: any[] = [];
  export const className: string = "";
</script>

<div class="export-dropdown relative">
  <!-- Bouton principal -->
  <div class="tooltip tooltip-bottom" data-tip={$_("domains.common.actions.exporterPptx")}>
    <button
      aria-label={$_("domains.common.actions.exporterPptx")}
      class="btn btn-ghost join-item hover:bg-blue-50 hover:text-blue-600 shadow-none transition-all duration-200"
      class:loading={isExporting}
      {disabled}
      on:click={toggleOptions}
    >
      {#if isExporting}
        <span class="loading loading-spinner loading-xs"></span>
      {:else}
        <Icon
          name="download"
          size="sm"
          className="text-blue-500 hover:text-white"
        />
      {/if}
    </button>
  </div>

  <!-- Options d'export -->
  {#if showOptions}
    <div
      class="absolute right-0 top-full mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-50"
    >
      <div class="p-4">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-semibold text-gray-900">Export PowerPoint</h3>
          <button
            class="btn btn-ghost btn-xs"
            on:click={closeOptions}
            aria-label={$_("common.actions.close")}
          >
            <Icon name="x" size="sm" />
          </button>
        </div>

        <div class="space-y-4">
          <!-- Options d'export -->
          <div class="space-y-3">
            <label class="flex items-center space-x-3">
              <input
                type="checkbox"
                class="checkbox checkbox-primary checkbox-sm"
                bind:checked={exportOptions.includeMatrix}
              />
              <span class="text-sm">Inclure la matrice</span>
            </label>

            <label class="flex items-center space-x-3">
              <input
                type="checkbox"
                class="checkbox checkbox-primary checkbox-sm"
                bind:checked={exportOptions.includeRoadmap}
                disabled={!matrix.roadmap}
              />
              <span class="text-sm" class:text-gray-400={!matrix.roadmap}>
                Inclure la roadmap
                {#if !matrix.roadmap}
                  <span class="text-xs">(non disponible)</span>
                {/if}
              </span>
            </label>
          </div>

          <!-- Titre personnalisé -->
          <div>
            <label
              for="matrix-export-title"
              class="block text-sm font-medium text-gray-700 mb-2"
            >
              Titre personnalisé (optionnel)
            </label>
            <input
              id="matrix-export-title"
              type="text"
              class="input input-bordered input-sm w-full"
              placeholder={`Matrice de Solutions - ${matrix.name}`}
              bind:value={exportOptions.customTitle}
            />
          </div>

          <!-- Aperçu du nom de fichier -->
          <div class="text-xs text-gray-500">
            <strong>Nom du fichier :</strong>
            {matrix.name.replace(
              /[^a-zA-Z0-9\-_]/g,
              "_",
            )}{exportOptions.includeMatrix && exportOptions?.includeRoadmap
              ? "_complet"
              : exportOptions?.includeMatrix
                ? "_matrice"
                : "_roadmap"}_{new Date().toISOString().split("T")[0]}.pptx
          </div>

          <!-- Boutons d'action -->
          <div class="flex justify-end space-x-2 pt-2 border-t">
            <button
              aria-label={$_("domains.common.actions.annulerLExport")}
              class="btn btn-ghost btn-sm"
              on:click={closeOptions}
            >
              Annuler
            </button>
            <button
              aria-label={$_("domains.common.actions.lancerLExport")}
              class="btn btn-primary btn-sm"
              class:loading={isExporting}
              disabled={isExporting ||
                (!exportOptions.includeMatrix && !exportOptions.includeRoadmap)}
              on:click={handleExport}
            >
              {#if isExporting}
                Export en cours...
              {:else}
                <Icon name="download" size="sm" />
                Exporter
              {/if}
            </button>
          </div>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .export-dropdown {
    /* Assurer que le dropdown reste au-dessus des autres éléments */
    z-index: 1000;
  }
</style>
