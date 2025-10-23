<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/stores";
  import { marked } from "marked";
  import DOMPurify from "dompurify";
  import type { Narrative, NarrativeResponse } from "$lib/types";
  import { narrativeService } from "$lib/services/narrative.service";
  import { logger } from "$lib/utils/logger";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _, translate } from "$lib/i18n";

  // État local
  let loading: boolean = true;
  let saving: boolean = false;
  let error: string | null = null;
  let narrative: Narrative | null = null;
  let narrativeResponse: NarrativeResponse | null = null;
  let content: string = "";
  let originalContent: string = "";
  let previewMode: boolean = false;
  let sourceType: "solution-matrix" | "cvp" | "business-plan" =
    "solution-matrix";
  let sourceId: string = "";
  let sourceName: string = "";
  let hasUnsavedChanges: boolean = false;
  let autoSaveTimeout: NodeJS.Timeout | null = null;
  let lastSavedAt: Date | null = null;
  let editorElement: HTMLTextAreaElement;
  let previewElement: HTMLDivElement;

  // Variables pour le prompt
  let promptContent: string = "";
  let showPrompt: boolean = false;
  let loadingPrompt: boolean = false;

  // Récupérer l'ID du narrative depuis l'URL
  const narrativeId = $page.params.id;

  // Fonction pour charger le narrative
  async function loadNarrative(): Promise<void> {
    if (!narrativeId) {
      error = $_("domains.idDuNarrativeNonSpecifie");
      loading = false;
      return;
    }

    loading = true;
    error = null;

    try {
      // Récupérer la dernière version du narrative (version = 1)
      const response = await narrativeService.getNarrativeVersion(
        narrativeId,
        1,
      );
      narrativeResponse = response;
      narrative = response.narrative;
      if (narrative) {
        content = narrative.content;
        originalContent = narrative.content;
      }
      sourceType = response.sourceType;
      sourceId =
        sourceType === "solution-matrix"
          ? narrative?.solutionMatrixId || "unknown"
          : sourceType === "business-plan"
            ? narrative?.businessPlanId || "unknown"
            : narrative?.cvpId || "unknown";

      sourceName = response.sourceName || "Source inconnue";
    } catch (err) {
      logger.error($_("states.erreurLorsDuChargementDuNarrative"), err, {
        narrativeId,
      });
      error = $_("domains.impossibleDeChargerLeNarrativeVeuillezReessayer");
    } finally {
      loading = false;
    }
  }

  // Fonction pour sauvegarder les modifications
  async function saveNarrative(): Promise<void> {
    if (!narrative) return;

    saving = true;
    error = null;

    try {
      const request = {
        id: narrative.id,
        content: content,
        userId: "current-user", // À remplacer par l'ID de l'utilisateur actuel
      };

      const response = await narrativeService.updateNarrative(request);
      narrativeResponse = response;
      if (response.narrative) {
        narrative = response.narrative;
      }
      originalContent = content;
      hasUnsavedChanges = false;
      lastSavedAt = new Date();

      // Afficher un message de succès temporaire
      const successMessage = document.getElementById("success-message");
      if (successMessage) {
        successMessage.classList.remove("hidden");
        setTimeout(() => {
          successMessage.classList.add("hidden");
        }, 3000);
      }
    } catch (err) {
      logger.error($_("states.erreurLorsDeLaSauvegardeDuNarrative"), err, {
        narrativeId: narrative.id,
      });
      error = $_("actions.impossibleDeSauvegarderLeNarrativeVeuillezReessayer");
    } finally {
      saving = false;
    }
  }

  // Fonction pour annuler les modifications et revenir à la page précédente
  function cancelEdit(...args: any[]): any {
    // Demander confirmation si le contenu a été modifié
    if (hasUnsavedChanges) {
      const confirmMessage = `Vous avez des modifications non sauvegardées.\n\nContenu modifié: ${Math.abs(content.length - originalContent.length)} caractères de différence.\n\nÊtes-vous sûr de vouloir quitter sans sauvegarder ?`;
      if (!confirm(confirmMessage)) {
        return;
      }
    }

    // Nettoyer les timeouts
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout);
    }

    // Retourner à la page appropriée
    if (sourceType === "solution-matrix") {
      // Rediriger vers les business plans car les matrices sont maintenant intégrées
      goto(`/dashboard/business-plan`);
    } else {
      goto(`/dashboard/cvp/${sourceId}`);
    }
  }

  // Fonction pour réinitialiser le contenu
  function resetContent(...args: any[]): any {
    if (hasUnsavedChanges) {
      if (
        confirm(
          $_(
            "actions.etesVousSurDeVouloirAnnulerToutesLesModificationsEtRevenirALaVersionSauvegardee",
          ),
        )
      ) {
        content = originalContent;
        hasUnsavedChanges = false;
        if (autoSaveTimeout) {
          clearTimeout(autoSaveTimeout);
        }
      }
    }
  }

  // Fonction pour détecter les changements
  function handleContentChange(...args: any[]): any {
    hasUnsavedChanges = content !== originalContent;

    // Auto-save après 3 secondes d'inactivité
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout);
    }

    autoSaveTimeout = setTimeout(() => {
      if (hasUnsavedChanges && !saving && content.trim() !== "") {
        autoSave();
      }
    }, 3000);
  }

  // Fonction pour obtenir le statut de validation du contenu
  function getContentValidation(...args: any[]): any {
    const length = content.length;
    const maxLength = 3500; // NarrativeValidation.content.maxLength

    return {
      isValid: length <= maxLength,
      length,
      maxLength,
      percentage: Math.round((length / maxLength) * 100),
      remaining: maxLength - length,
    };
  }

  // Fonction d'auto-sauvegarde
  async function autoSave(): Promise<void> {
    if (!narrative || !hasUnsavedChanges || saving) return;

    const validation = getContentValidation();
    if (!validation.isValid) {
      logger.warn($_("common.autoSauvegardeAnnuleeContenuTropLong"), {
        contentLength: validation.length,
        maxLength: validation.maxLength,
      });
      return;
    }

    try {
      await saveNarrative();
      logger.debug($_("common.autoSauvegardeReussie"), {
        narrativeId: narrative?.id,
      });
    } catch (error) {
      logger.warn(translate("common.echecDeLAutoSauvegarde"), {
        error,
        narrativeId: narrative?.id,
      });
    }
  }

  // Fonction pour récupérer et afficher le prompt
  async function fetchAndShowPrompt(): Promise<void> {
    if (loadingPrompt) return;

    loadingPrompt = true;
    showPrompt = !showPrompt;

    if (showPrompt && !promptContent && narrative) {
      try {
        promptContent = await narrativeService.getLastPrompt(narrative.id);
      } catch (err) {
        logger.error($_("domains.narratives.form.erreurLorsDeLaRCupRation"), err, {
          narrativeId: narrative.id,
        });
        promptContent = $_(
          "states.erreurLorsDeLaRecuperationDuPromptVeuillezReessayer",
        );
      }
    }

    loadingPrompt = false;
  }

  // Fonction pour rendre le Markdown en HTML sécurisé
  function renderMarkdown(markdown: string): string {
    if (!markdown) return "";
    try {
      marked.setOptions({
        breaks: true,
        gfm: true,
      });

      const html = marked.parse(markdown) as string;

      return DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [
          "h1",
          "h2",
          "h3",
          "h4",
          "h5",
          "h6",
          "p",
          "br",
          "strong",
          "em",
          "u",
          "ul",
          "ol",
          "li",
          "blockquote",
          "code",
          "pre",
          "a",
          "table",
          "thead",
          "tbody",
          "tr",
          "th",
          "td",
          "hr",
          "img",
        ],
        ALLOWED_ATTR: ["href", "src", "alt", "title", "class"],
      });
    } catch (error) {
      logger.error($_("states.erreurLorsDuRenduMarkdown"), error, {
        markdownLength: markdown.length,
      });
      return `<p class="text-red-500">Erreur de rendu Markdown: ${error instanceof Error ? error.message : $_("common.messages.unknownError")}</p>`;
    }
  }

  // Réactivité pour détecter les changements de contenu
  $: if (content !== undefined && originalContent !== undefined) {
    hasUnsavedChanges = content !== originalContent;
  }

  // Charger le narrative au montage du composant
  onMount(() => {
    loadNarrative();

    // Prévenir la fermeture accidentelle avec des changements non sauvegardés
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = $_(
          "messages.vousAvezDesModificationsNonSauvegardeesEtesVousSurDeVouloirQuitter",
        );
        return e.returnValue;
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  });

  // Nettoyage au démontage
  onDestroy(() => {
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout);
    }
  });

  // Raccourcis clavier
  function handleKeydown(event: KeyboardEvent): void {
    // Ctrl+S ou Cmd+S pour sauvegarder
    if ((event.ctrlKey || event.metaKey) && event.key === "s") {
      event.preventDefault();
      saveNarrative();
    }

    // Échap pour annuler l'édition
    if (event.key === "Escape") {
      event.preventDefault();
      cancelEdit();
    }
  }

  // Auto-generated variable declarations to fix TypeScript errors
  let actions: any[] = [];
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="bg-gray-50 min-h-screen">
  <div class="container mx-auto px-4 py-6">
    <!-- Header avec titre et actions principales -->
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-3xl font-bold">Édition du Narrative</h1>
        {#if narrative}
          <p class="text-gray-600 mt-1">
            {sourceType === "solution-matrix"
              ? $_("domains.matriceDeSolutions")
              : sourceType === "business-plan"
                ? $_("domains.businessPlan")
                : $_("navigation.plan.cvp")} - Version {narrative.version}
          </p>
          {#if lastSavedAt}
            <p class="text-sm text-gray-500 mt-1">
              Dernière sauvegarde: {lastSavedAt.toLocaleTimeString()}
            </p>
          {/if}
        {/if}
      </div>

      <!-- Actions Bar -->
      <div class="join">
        <!-- Bouton pour afficher/masquer le prompt -->
        <div
          class="tooltip tooltip-bottom"
          data-tip={showPrompt ? $_("domains.narratives.form.masquerLePrompt") : $_("domains.narratives.form.voirLePrompt")}
        >
          <button
            class="btn btn-ghost join-item hover:bg-blue-50 hover:text-blue-600 shadow-none transition-all duration-200"
            on:click={fetchAndShowPrompt}
            disabled={loadingPrompt}
            aria-label={$_("domains.narratives.form.voirLePromptUtilis")}
          >
            {#if loadingPrompt}
              <span class="loading loading-spinner loading-xs"></span>
            {:else}
              <Icon name="info-circle" size="sm" className="text-blue-500" />
            {/if}
          </button>
        </div>

        {#if hasUnsavedChanges}
          <div
            class="tooltip tooltip-bottom"
            data-tip={translate("common.actions.reset")}
          >
            <button
              class="btn btn-ghost join-item hover:bg-orange-50 hover:text-orange-600 shadow-none transition-all duration-200"
              on:click={resetContent}
              aria-label={$_("domains.narratives.form.rInitialiserLeContenu")}
            >
              <Icon
                name="arrow-clockwise"
                size="sm"
                className="text-orange-500"
              />
            </button>
          </div>
        {/if}

        <div class="tooltip tooltip-bottom" data-tip={$_("domains.narratives.form.quitter")}>
          <button
            class="btn btn-ghost join-item hover:bg-gray-100 hover:text-gray-700 shadow-none transition-all duration-200"
            on:click={cancelEdit}
            aria-label={$_("domains.narratives.form.quitter")}
          >
            <Icon name="x" size="sm" className="text-gray-600" />
          </button>
        </div>

        <div class="tooltip tooltip-bottom" data-tip={$_("domains.narratives.form.sauvegarder")}>
          <button
            class="btn btn-ghost join-item hover:bg-green-50 hover:text-green-600 shadow-none transition-all duration-200"
            on:click={saveNarrative}
            disabled={saving || !narrative || !getContentValidation().isValid}
            aria-label={$_("domains.narratives.form.sauvegarder")}
          >
            {#if saving}
              <span class="loading loading-spinner loading-sm"></span>
            {:else}
              <Icon name="check" size="sm" className="text-green-500" />
            {/if}
          </button>
        </div>
      </div>
    </div>

    <!-- Barre de statut -->
    {#if narrative}
      {@const validation = getContentValidation()}
      <div class="bg-white rounded-lg shadow-sm border p-4 mb-4">
        <div
          class="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-3"
        >
          <!-- Informations de base -->
          <div class="flex flex-wrap items-center gap-4 text-sm">
            <div class="flex items-center gap-2">
              <span class="text-gray-600">Caractères:</span>
              <span
                class="font-medium {validation?.isValid
                  ? 'text-gray-900'
                  : 'text-red-600'}"
              >
                {validation.length.toLocaleString()}
              </span>
              <span class="text-gray-400"
                >/ {validation.maxLength.toLocaleString()}</span
              >
            </div>

            <div class="flex items-center gap-2">
              <span class="text-gray-600">Mots:</span>
              <span class="font-medium text-gray-900">
                {content.trim()
                  ? content.trim().split(/\s+/).length.toLocaleString()
                  : 0}
              </span>
            </div>
          </div>

          <!-- Statut et barre de progression -->
          <div class="flex flex-col sm:flex-row sm:items-center gap-3">
            <div class="flex items-center gap-2">
              {#if hasUnsavedChanges}
                <span class="badge badge-warning badge-sm animate-pulse">
                  <Icon
                    name="exclamation-triangle"
                    size="xs"
                    className="mr-1"
                  />
                  Non sauvegardé
                </span>
              {:else}
                <span class="badge badge-success badge-sm">
                  <Icon name="check-circle-fill" size="xs" className="mr-1" />
                  Sauvegardé
                </span>
              {/if}

              {#if saving}
                <span class="badge badge-info badge-sm">
                  <span class="loading loading-spinner loading-xs mr-1"></span>
                  Sauvegarde...
                </span>
              {/if}
            </div>

            <div class="flex items-center gap-3">
              <div class="w-32 bg-gray-200 rounded-full h-2.5">
                <div
                  class="h-2.5 rounded-full transition-all duration-300 {validation?.isValid
                    ? validation.percentage > 90
                      ? 'bg-orange-500'
                      : 'bg-blue-500'
                    : 'bg-red-500'}"
                  style="width: {Math.min(validation.percentage, 100)}%"
                ></div>
              </div>

              <div class="text-right min-w-0">
                {#if !validation.isValid}
                  <div class="text-red-500 text-sm font-medium">
                    +{Math.abs(validation.remaining).toLocaleString()}
                  </div>
                  <div class="text-xs text-red-400">dépassement</div>
                {:else if validation.percentage > 90}
                  <div class="text-orange-500 text-sm font-medium">
                    {validation.remaining.toLocaleString()}
                  </div>
                  <div class="text-xs text-orange-400">restants</div>
                {:else}
                  <div class="text-blue-500 text-sm font-medium">
                    {validation.percentage}%
                  </div>
                  <div class="text-xs text-blue-400">utilisé</div>
                {/if}
              </div>
            </div>
          </div>
        </div>
      </div>
    {/if}

    <!-- Messages -->
    <div id="success-message" class="alert alert-success mb-4 hidden">
      <Icon
        name="check-circle"
        size="lg"
        className="stroke-current shrink-0 h-6 w-6"
      />
      <span>Narrative sauvegardé avec succès!</span>
    </div>

    {#if error}
      <div class="alert alert-error mb-4">
        <Icon name="x-circle" size="lg" className="stroke-current shrink-0" />
        <span>{error}</span>
      </div>
    {/if}

    <!-- Affichage du prompt -->
    {#if showPrompt}
      <div class="bg-white rounded-lg shadow-sm border p-4 mb-4">
        <h3 class="text-lg font-semibold mb-3">
          Prompt utilisé pour la génération
        </h3>
        <div
          class="bg-gray-50 rounded p-3 text-sm font-mono whitespace-pre-wrap max-h-64 overflow-y-auto"
        >
          {promptContent || $_("states.chargementDuPrompt")}
        </div>
      </div>
    {/if}

    {#if loading}
      <div class="flex justify-center items-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
      </div>
    {:else if narrative}
      <div class="bg-white rounded-lg shadow-md overflow-hidden">
        <div class="grid grid-cols-1 lg:grid-cols-2 h-[600px]">
          <!-- Éditeur -->
          <div class="border-r border-gray-200">
            <div class="p-4 border-b border-gray-200 bg-gray-50">
              <h3 class="font-semibold">Éditeur</h3>
            </div>
            <textarea
              bind:this={editorElement}
              bind:value={content}
              on:input={handleContentChange}
              class="w-full h-full p-4 resize-none border-none focus:outline-none font-mono text-sm"
              placeholder={$_("domains.commencezAEcrireVotreNarrative")}
            ></textarea>
          </div>

          <!-- Aperçu -->
          <div>
            <div class="p-4 border-b border-gray-200 bg-gray-50">
              <h3 class="font-semibold">Titre</h3>
            </div>
            <div
              bind:this={previewElement}
              class="p-4 h-full-overflow-y-auto prose-max-w-none"
            >
              {@html renderMarkdown(content)}
            </div>
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>
