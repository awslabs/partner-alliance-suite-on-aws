<script lang="ts">
  import { onMount } from "svelte";
  import { marked } from "marked";
  import DOMPurify from "dompurify";
  import type {
    Narrative,
    NarrativeMetadata,
    NarrativeSource,
    NarrativeResponse,
  } from "$lib/types";
  import { narrativeService } from "../../services/narrative.service";
  import {
    bedrockService,
    type BedrockModel,
  } from "../../services/bedrock.service";
  import { currentUser } from "../../stores/auth";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { logger } from "$lib/utils/logger";
  import { PerformanceMonitor } from "$lib/utils/performance-monitor";
  import PerformanceAlert from "$lib/components/ui/PerformanceAlert.svelte";
  import ActionBar from "$lib/components/ui/ActionBar/ActionBar.svelte";
  import { createNarrativeActions } from "$lib/components/ui/ActionBar/contexts.js";
  import { locale, t, _ } from "$lib/i18n";

  // Variables pour le prompt (supprimées - fonctionnalité retirée)

  // Props du composant
  export let sourceType: "solution-matrix" | "cvp" | "swot" | "business-plan"; // Type de source
  export let sourceId: string; // ID de la source
  export let sourceName: string; // Nom de la source pour l'affichage (sera mis à jour par le service)

  // Variable locale pour le titre dynamique (remplace la prop sourceName)
  let displaySourceName: string = sourceName;

  // Callbacks optionnels
  export let onNarrativeGenerated:
    | ((narrative: Narrative) => void)
    | undefined = undefined;
  export const onNarrativeUpdated:
    | ((narrative: Narrative) => void)
    | undefined = undefined;
  export let onNarrativeDeleted: (() => void) | undefined = undefined;
  export let onError: ((error: string) => void) | undefined = undefined;
  export let onActionsChange: ((actions: any[]) => void) | undefined =
    undefined;

  // État local
  let loading: boolean = false;
  let error: string | null = null;
  let generating: boolean = false;
  let narrativeResponse: NarrativeResponse | null = null;
  let currentNarrative: Narrative | null = null;
  let versions: NarrativeMetadata[] = [];
  let selectedVersionIndex: number = 0;

  // Sélection de langue pour la génération
  let selectedLanguage: string = $locale || "fr";

  // Variables pour la gestion des modèles Bedrock
  let availableModels: BedrockModel[] = [];
  let organizedModels: { [provider: string]: BedrockModel[] } = {};
  let selectedModel: BedrockModel | null = null;
  let loadingModels: boolean = false;

  // Fonction pour charger les modèles disponibles
  async function loadAvailableModels(): Promise<void> {
    loadingModels = true;
    error = null; // Reset error state
    
    try {
      availableModels = await bedrockService.getAvailableModels();
      organizedModels =
        bedrockService.organizeModelsByProvider(availableModels);

      // Sélectionner le meilleur modèle par défaut (Claude 4.1 Opus si disponible)
      if (!selectedModel && availableModels.length > 0) {
        selectedModel = bedrockService.findDefaultModel(availableModels);
      }
      
      logger.debug("Modèles chargés avec succès", {
        modelsCount: availableModels.length,
        selectedModel: selectedModel?.name
      });
    } catch (err) {
      logger.error(
        "Erreur critique: impossible de charger les modèles",
        err,
      );
      
      // Améliorer le message d'erreur
      let errorMessage = "Impossible de charger les modèles";
      
      if (err instanceof Error) {
        errorMessage += `: ${err.message}`;
      } else if (typeof err === 'string') {
        errorMessage += `: ${err}`;
      } else if (err && typeof err === 'object') {
        // Gérer les erreurs d'API avec plus de détails
        const apiError = err as any;
        if (apiError.statusCode) {
          errorMessage += `: Erreur ${apiError.statusCode}`;
        }
        if (apiError.message) {
          errorMessage += ` - ${apiError.message}`;
        }
      } else {
        errorMessage += ": Erreur inconnue";
      }
      
      error = errorMessage;
      
      // Fournir des modèles de fallback pour permettre à l'utilisateur de continuer
      availableModels = [
        {
          id: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
          name: 'Claude 3.5 Sonnet',
          provider: 'Anthropic',
          description: 'Modèle équilibré pour la génération de texte',
          maxTokens: 200000,
          supportsStreaming: true
        },
        {
          id: 'anthropic.claude-3-haiku-20240307-v1:0',
          name: 'Claude 3 Haiku',
          provider: 'Anthropic',
          description: 'Modèle rapide et efficace',
          maxTokens: 200000,
          supportsStreaming: true
        }
      ];
      
      organizedModels = bedrockService.organizeModelsByProvider(availableModels);
      
      // Sélectionner le premier modèle comme fallback
      if (!selectedModel && availableModels.length > 0) {
        selectedModel = availableModels[0];
      }
      
      logger.info("Modèles de fallback chargés", {
        modelsCount: availableModels.length,
        selectedModel: selectedModel?.name
      });
    } finally {
      loadingModels = false;
    }
  }

  // Fonction pour charger les narratives avec optimisations de performance
  async function loadNarratives(): Promise<void> {
    const measurementId = PerformanceMonitor.startMeasurement("loadNarratives");
    loading = true;
    error = null;

    try {
      logger.debug($t("states.debutChargementNarratives"), {
        sourceType,
        sourceId,
      });

      const response = await narrativeService.getNarrativesBySourceType(
        sourceType,
        sourceId,
      );

      // Mettre à jour le titre avec la valeur du service
      if (response.sourceName) {
        displaySourceName = response.sourceName;
      } else {
        // Ne pas changer displaySourceName si le service ne peut pas fournir de titre
      }

      versions = response.narratives;

      if (versions.length > 0) {
        // Trier les versions par numéro décroissant pour s'assurer que la plus récente est en premier
        versions.sort((a, b) => b.version - a.version);

        // Charger la version la plus récente (index 0 après tri)
        await loadNarrativeVersion(versions[0].id, versions[0].version);
        selectedVersionIndex = 0;

        const loadTime = PerformanceMonitor.endMeasurement(measurementId);
        logger.debug("Narratives chargées avec succès", {
          sourceType,
          sourceId,
          versionsCount: versions.length,
          loadTime: `${loadTime.toFixed(2)}ms`,
        });
      } else {
        currentNarrative = null;
        narrativeResponse = null;
        logger.debug($t("domains.aucunNarrativeTrouve"), {
          sourceType,
          sourceId,
        });
      }
    } catch (err) {
      const loadTime = PerformanceMonitor.endMeasurement(measurementId);
      logger.error("Erreur lors du chargement des narratives", err, {
        sourceType,
        sourceId,
        loadTime: `${loadTime.toFixed(2)}ms`,
      });

      const errorMessage = $t(
        "domains.impossibleDeChargerLesNarrativesVeuillezReessayer",
      );
      error = errorMessage;
      currentNarrative = null;
      narrativeResponse = null;

      // Notifier le parent de l'erreur
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      loading = false;
    }
  }

  // Fonction pour charger une version spécifique d'un narrative avec optimisations
  async function loadNarrativeVersion(
    id: string,
    version: number,
  ): Promise<void> {
    const startTime = performance.now();
    loading = true;
    error = null;

    try {
      logger.debug($t("states.chargementVersionNarrative"), { id, version });

      narrativeResponse = await narrativeService.getNarrativeVersion(
        id,
        version,
      );
      currentNarrative = narrativeResponse.narrative;
      versions = narrativeResponse.versions;

      // Mettre à jour le titre avec la valeur retournée par le service
      if (narrativeResponse.sourceName) {
        displaySourceName = narrativeResponse.sourceName;
      } else {
        // Ne pas changer displaySourceName si le service ne peut pas fournir de titre
      }

      const loadTime = performance.now() - startTime;
      logger.debug($t("domains.versionNarrativeChargee"), {
        id,
        version,
        contentLength: currentNarrative?.content?.length || 0,
        loadTime: `${loadTime.toFixed(2)}ms`,
      });
    } catch (err) {
      const loadTime = performance.now() - startTime;
      logger.error(
        $t("states.erreurLorsDuChargementDeLaVersionDuNarrative"),
        err,
        {
          id,
          version,
          loadTime: `${loadTime.toFixed(2)}ms`,
        },
      );

      const errorMessage = $t(
        "domains.impossibleDeChargerCetteVersionDuNarrativeVeuillezReessayer",
      );
      error = errorMessage;

      // Notifier le parent de l'erreur
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      loading = false;
    }
  }

  // Fonction pour générer un nouveau narrative avec optimisations et monitoring
  async function generateNarrative(): Promise<void> {
    if (!selectedModel) {
      const errorMessage = $t(
        "common.veuillezSelectionnerUnModeleIaAvantDeGenerer",
      );
      error = errorMessage;
      if (onError) onError(errorMessage);
      return;
    }

    const startTime = performance.now();
    generating = true;
    error = null;

    try {
      logger.debug($t("domains.debutGenerationNarrative"), {
        sourceType,
        sourceId,
        modelId: selectedModel.id,
        modelName: selectedModel.name,
      });

      const request = {
        userId: "current-user", // À remplacer par l'ID de l'utilisateur actuel
        language: selectedLanguage, // Utiliser la langue sélectionnée par l'utilisateur
        modelId: selectedModel.id,
        ...(sourceType === "solution-matrix"
          ? { solutionMatrixId: sourceId }
          : sourceType === "cvp"
            ? { cvpId: sourceId }
            : sourceType === "swot"
              ? { swotId: sourceId }
              : { businessPlanId: sourceId }),
      };

      narrativeResponse = await narrativeService.generateNarrative(request);

      if (narrativeResponse.narrative) {
        currentNarrative = narrativeResponse.narrative;
        versions = narrativeResponse.versions || [];

        // Mettre à jour le titre avec la valeur retournée par la génération
        if (narrativeResponse.sourceName) {
          displaySourceName = narrativeResponse.sourceName;
        }

        logger.debug($t("forms.versionsAvantTri"), {
          versionsCount: versions.length,
          versions: versions.map((v) => v.version),
        });

        // Trier les versions par numéro décroissant
        versions.sort((a, b) => b.version - a.version);
        selectedVersionIndex = 0; // La nouvelle version est maintenant en première position

        const generationTime = performance.now() - startTime;
        logger.info($t("states.narrativeGenereAvecSucces"), {
          sourceType,
          sourceId,
          narrativeId: currentNarrative.id,
          version: currentNarrative.version,
          modelUsed: selectedModel.name,
          contentLength: currentNarrative?.content.length || 0,
          generationTime: `${generationTime.toFixed(2)}ms`,
          totalVersions: versions.length,
        });

        if (onNarrativeGenerated && currentNarrative) {
          onNarrativeGenerated(currentNarrative);
        }
      }
    } catch (err) {
      const generationTime = performance.now() - startTime;
      logger.error($t("states.erreurLorsDeLaGenerationDuNarrative"), err, {
        sourceType,
        sourceId,
        modelUsed: selectedModel.name,
        generationTime: `${generationTime.toFixed(2)}ms`,
      });

      const errorMessage = `Impossible de générer le narrative avec ${selectedModel.name}. Veuillez vérifier que toutes les données requises sont complètes.`;
      error = errorMessage;

      // Notifier le parent de l'erreur
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      generating = false;
    }
  }

  // État pour la suppression
  let deletingNarrative: boolean = false;

  // Fonction pour supprimer un narrative avec gestion d'erreur améliorée
  async function deleteNarrative(): Promise<void> {
    if (!currentNarrative) return;

    // Confirmation native du navigateur
    if (
      !confirm(
        $t(
          "actions.etesVousSurDeVouloirSupprimerCeNarrativeEtToutesSesVersionsCetteActionEstIrreversible",
        ),
      )
    ) {
      return;
    }

    const startTime = performance.now();
    deletingNarrative = true;
    error = null;

    try {
      logger.debug($t("domains.debutSuppressionNarrative"), {
        narrativeId: currentNarrative.id,
        version: currentNarrative.version,
      });

      await narrativeService.deleteNarrative(currentNarrative.id);

      const deleteTime = performance.now() - startTime;
      logger.info($t("states.narrativeSupprimeAvecSucces"), {
        narrativeId: currentNarrative.id,
        deleteTime: `${deleteTime.toFixed(2)}ms`,
      });

      currentNarrative = null;
      narrativeResponse = null;
      versions = [];

      if (onNarrativeDeleted) {
        onNarrativeDeleted();
      }
    } catch (err) {
      const deleteTime = performance.now() - startTime;
      logger.error($t("states.erreurLorsDeLaSuppressionDuNarrative"), err, {
        narrativeId: currentNarrative?.id,
        deleteTime: `${deleteTime.toFixed(2)}ms`,
      });

      const errorMessage = $t(
        "actions.impossibleDeSupprimerLeNarrativeVeuillezReessayer",
      );
      error = errorMessage;

      // Notifier le parent de l'erreur
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      deletingNarrative = false;
    }
  }

  // État pour le téléchargement DOCX
  let downloadingDocx: boolean = false;

  // Fonction pour télécharger le narrative au format DOCX avec monitoring
  async function downloadDocx(): Promise<void> {
    if (!currentNarrative) return;

    const startTime = performance.now();
    downloadingDocx = true;
    error = null;

    try {
      logger.debug($t("states.debutTelechargementDocx"), {
        narrativeId: currentNarrative.id,
        contentLength: currentNarrative?.content.length || 0,
      });

      await narrativeService.downloadDocx(currentNarrative, displaySourceName);

      const downloadTime = performance.now() - startTime;
      logger.info($t("states.docxTelechargeAvecSucces"), {
        narrativeId: currentNarrative.id,
        sourceName: displaySourceName,
        downloadTime: `${downloadTime.toFixed(2)}ms`,
      });
    } catch (err) {
      const downloadTime = performance.now() - startTime;
      logger.error($t("states.erreurLorsDuTelechargementDuDocx"), err, {
        narrativeId: currentNarrative?.id,
        downloadTime: `${downloadTime.toFixed(2)}ms`,
      });

      const errorMessage = $t(
        "common.impossibleDeTelechargerLeDocumentDocxVeuillezReessayer",
      );
      error = errorMessage;

      // Notifier le parent de l'erreur
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      downloadingDocx = false;
    }
  }

  // Fonction pour naviguer vers la page d'édition
  function navigateToEdit(): void {
    if (!currentNarrative) return;

    // Utiliser la navigation SvelteKit pour aller à la page d'édition
    // Cette implémentation dépendra de la structure de routage de l'application
    const editUrl = `/dashboard/narrative/edit/${currentNarrative.id}`;
    window.location.href = editUrl;
  }

  // Fonction pour changer de version
  function handleVersionChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const index = parseInt(select.value);
    selectedVersionIndex = index;

    if (versions[index]) {
      const version = versions[index];
      loadNarrativeVersion(version.id, version.version);
    }
  }

  // Fonction pour naviguer vers la version précédente
  function goToPreviousVersion(): void {
    if (selectedVersionIndex < versions.length - 1) {
      selectedVersionIndex += 1;
      const version = versions[selectedVersionIndex];
      loadNarrativeVersion(version.id, version.version);
    }
  }

  // Fonction pour naviguer vers la version suivante
  function goToNextVersion(): void {
    if (selectedVersionIndex > 0) {
      selectedVersionIndex -= 1;
      const version = versions[selectedVersionIndex];
      loadNarrativeVersion(version.id, version.version);
    }
  }

  // Fonction pour rendre le Markdown en HTML sécurisé
  function renderMarkdown(markdown: string): string {
    if (!markdown) return "";
    const html = marked.parse(markdown) as string;
    return DOMPurify.sanitize(html);
  }

  // Gestionnaire d'événements clavier pour les raccourcis
  function handleKeydown(event: KeyboardEvent): void {
    // Ne pas traiter les événements si un élément de formulaire a le focus
    if (
      ["INPUT", "TEXTAREA", "SELECT"].includes(
        (event.target as HTMLElement).tagName,
      )
    ) {
      return;
    }

    // Raccourcis clavier
    if (currentNarrative) {
      // Alt+E pour modifier
      if (event.altKey && event.key === "e") {
        event.preventDefault();
        navigateToEdit();
      }

      // Alt+D pour télécharger DOCX
      if (event.altKey && event.key === "d") {
        event.preventDefault();
        downloadDocx();
      }
    }
  }

  // Fonction pour recharger les narratives (utile après modification)
  export function reloadNarratives(): void {
    loadNarratives();
  }

  // Variables pour l'affichage optimisé du contenu
  let hoveredLine: number | null = null;
  let narrativeLines: any[] = [];
  let pageContainer: HTMLElement | null = null;
  let showLineNumbers: boolean = false; // Désactivé par défaut pour les performances

  // Configuration simplifiée - affichage simple uniquement

  // Variables pour l'alerte de performance
  let showPerformanceAlert: boolean = false;
  let performanceMessage: string = "";

  // Fonction optimisée pour l'affichage simple du contenu
  function prepareSimpleContent(content: string): string {
    if (!content) return "";

    // Convertir le markdown en HTML sécurisé
    return renderMarkdown(content);
  }

  // Fonction pour calculer les vraies lignes comme dans Word (désactivée)
  function calculateWordLines(content: string): any[] {
    return []; // Toujours retourner un tableau vide

    // Version optimisée avec cache et debouncing
    const cacheKey = `${content.length}-${displaySourceName}`;
    if (lineCalculationCache.has(cacheKey)) {
      return lineCalculationCache.get(cacheKey);
    }

    const startTime = performance.now();

    // Créer un élément de mesure réutilisable
    if (!measureElement) {
      measureElement = document.createElement("div");
    }
    
    // Utiliser l'assertion non-null car nous venons de créer l'élément
    const element = measureElement!;
    element.style.position = "absolute";
    element.style.visibility = "hidden";
    element.style.whiteSpace = "nowrap";
    element.style.fontFamily = 'Calibri, "Segoe UI", sans-serif';
    element.style.fontSize = "10pt";
    element.style.lineHeight = "1.2";
    element.style.width = "auto";
    
    if (!element.parentNode) {
      document.body.appendChild(element);
    }

    const lines = [];
    let lineNumber = 1;

    // Traitement simplifié pour de meilleures performances
    const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim());

    for (const paragraph of paragraphs) {
      const words = paragraph.split(/\s+/).filter((word) => word.trim());
      let currentLine = "";

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;

        // Estimation rapide de la largeur (approximation)
        const estimatedWidth = testLine.length * 6; // ~6px par caractère

        if (estimatedWidth <= 600 || currentLine === "") {
          currentLine = testLine;
        } else {
          if (currentLine) {
            lines.push({
              id: lineNumber++,
              content: currentLine.trim(),
              isContent: true,
            });
          }
          currentLine = word;
        }
      }

      if (currentLine) {
        lines.push({
          id: lineNumber++,
          content: currentLine.trim(),
          isContent: true,
        });
      }
    }

    const calcTime = performance.now() - startTime;

    // Afficher une alerte si le calcul prend trop de temps
    if (calcTime > 500) {
      showPerformanceAlert = true;
      performanceMessage = `Le calcul des lignes a pris ${calcTime.toFixed(0)}ms. Considérez utiliser le mode rapide pour de meilleures performances.`;
    }

    logger.debug("Lignes calculées (mode optimisé)", {
      linesCount: lines.length,
      calcTime: `${calcTime.toFixed(2)}ms`,
    });

    // Mettre en cache le résultat
    lineCalculationCache.set(cacheKey, lines);

    return lines;
  }

  // Cache et élément de mesure réutilisables
  const lineCalculationCache = new Map();
  let measureElement: HTMLElement | null = null;

  // Réactif optimisé : désactivé pour simplifier
  $: if (false) {
    // Désactivé
    // Debouncer les recalculs avec un délai plus long
    if (recalculateTimeout) {
      clearTimeout(recalculateTimeout as NodeJS.Timeout);
    }

    recalculateTimeout = setTimeout(() => {
      const startTime = performance.now();
      narrativeLines = calculateWordLines(currentNarrative!.content);
      const calcTime = performance.now() - startTime;
      logger.debug("Lignes recalculées", {
        linesCount: narrativeLines.length,
        contentLength: currentNarrative!.content.length,
        calcTime: `${calcTime.toFixed(2)}ms`,
      });
      recalculateTimeout = null;
    }, 300); // Délai plus long pour éviter les recalculs fréquents
  }

  // Contenu HTML préparé pour l'affichage simple
  $: simpleHtmlContent = currentNarrative?.content
    ? prepareSimpleContent(currentNarrative.content)
    : "";

  // Fonction pour copier le lien vers une ligne spécifique
  function copyLineLink(lineNumber: number): void {
    const currentUrl = window.location.href.split("#")[0];
    const lineUrl = `${currentUrl}#line-${lineNumber}`;

    navigator.clipboard
      .writeText(lineUrl)
      .then(() => {
        // Afficher une notification temporaire
        showNotification(`Lien vers la ligne ${lineNumber} copié !`);
      })
      .catch((err) => {
        logger.error($t("states.erreurLorsDeLaCopieDuLien"), err);
      });
  }

  // Variables pour les notifications
  let notificationMessage: string = "";
  let showNotificationFlag: boolean = false;

  function showNotification(message: string): void {
    notificationMessage = message;
    showNotificationFlag = true;
    setTimeout(() => {
      showNotificationFlag = false;
    }, 2000);
  }

  // Fonction pour naviguer vers une ligne spécifique (si l'URL contient #line-X)
  function scrollToLineFromUrl(): void {
    const hash = window.location.hash;
    if (hash.startsWith("#line-")) {
      const lineNumber = parseInt(hash.replace("#line-", ""));
      const lineElement = document.getElementById(`line-${lineNumber}`);
      if (lineElement) {
        lineElement.scrollIntoView({ behavior: "smooth", block: "center" });
        // Surligner temporairement la ligne
        lineElement.classList.add("highlighted-line");
        setTimeout(() => {
          lineElement.classList.remove("highlighted-line");
        }, 3000);
      }
    }
  }

  // Fonction pour recalculer les lignes avec debouncing optimisé
  let recalculateTimeout: ReturnType<typeof setTimeout> | null = null;

  function recalculateLines(): void {
    // Fonction désactivée pour simplifier
    return;

    if (recalculateTimeout) {
      clearTimeout(recalculateTimeout as NodeJS.Timeout);
    }

    recalculateTimeout = setTimeout(() => {
      if (currentNarrative?.content && pageContainer) {
        const startTime = performance.now();
        narrativeLines = calculateWordLines(currentNarrative!.content);
        const calcTime = performance.now() - startTime;
        logger.debug("Lignes recalculées", {
          linesCount: narrativeLines.length,
          calcTime: `${calcTime.toFixed(2)}ms`,
        });
      }
      recalculateTimeout = null;
    }, 500); // Délai plus long pour de meilleures performances
  }

  // Fonction supprimée - mode d'affichage simplifié uniquement

  // Exposer les actions pour le parent
  $: narrativeActions = createNarrativeActions(
    deleteNarrative,
    () => {}, // Fonction vide pour onViewPrompt (supprimée)
    downloadDocx,
    navigateToEdit,
    {
      deleting: deletingNarrative,
      loadingPrompt: false,
      downloading: downloadingDocx,
      editDisabled: !currentNarrative,
      deleteDisabled: !currentNarrative,
    },
  );

  // Notifier le parent quand les actions changent
  $: if (onActionsChange && narrativeActions) {
    onActionsChange(narrativeActions);
  }

  // Fonction pour optimiser automatiquement (simplifiée)
  function handleOptimize(): void {
    showPerformanceAlert = false;
  }

  // Fonction pour fermer l'alerte
  function handleDismissAlert(): void {
    showPerformanceAlert = false;
  }

  // Charger les narratives au montage du composant
  onMount(() => {
    logger.debug("Montage du composant NarrativeBlock", {
      sourceType,
      sourceId,
      sourceName
    });

    // Charger les narratives et modèles en parallèle
    Promise.all([
      loadNarratives(),
      loadAvailableModels()
    ]).catch(err => {
      logger.error("Erreur lors du chargement initial", err);
      error = `Erreur lors du chargement: ${err instanceof Error ? err.message : 'Erreur inconnue'}`;
    });

    // Ajouter l'écouteur d'événements clavier
    window.addEventListener("keydown", handleKeydown);

    // Recalculer les lignes lors du redimensionnement (seulement si nécessaire)
    window.addEventListener("resize", recalculateLines);

    // Vérifier s'il y a un lien vers une ligne spécifique dans l'URL
    setTimeout(() => {
      scrollToLineFromUrl();
    }, 1000); // Attendre que le contenu soit chargé

    // Écouter les changements d'URL (navigation)
    window.addEventListener("hashchange", scrollToLineFromUrl);

    // Nettoyer les écouteurs et timeouts lors du démontage
    return () => {
      logger.debug($t("domains.demontageDuComposantNarrativeblock"), {
        sourceType,
        sourceId,
      });

      // Nettoyer les timeouts
      if (recalculateTimeout) {
        clearTimeout(recalculateTimeout);
        recalculateTimeout = null;
      }

      // Nettoyer les écouteurs d'événements
      window.removeEventListener("keydown", handleKeydown);
      window.removeEventListener("resize", recalculateLines);
      window.removeEventListener("hashchange", scrollToLineFromUrl);

      // Nettoyer l'élément de mesure
      if (measureElement?.parentNode) {
        measureElement.parentNode.removeChild(measureElement);
        measureElement = null;
      }

      // Vider le cache
      lineCalculationCache.clear();
    };
  });
  // Fonction fetchAndShowPrompt supprimée - fonctionnalité retirée
</script>

<div
  class="narrative-one-pager bg-white rounded-lg shadow-md p-6 my-4 border border-gray-200"
>
  <div class="flex justify-between items-center mb-4">
    <h3 class="text-xl font-semibold text-gray-800">Narratives</h3>

    <div class="flex items-center space-x-3">
      <!-- Sélection du modèle IA -->
      <div class="flex items-center gap-3">
        <label
          for="model-select"
          class="text-sm text-gray-600 whitespace-nowrap min-w-[80px]"
          >{$_("domains.narratives.modelSelection.label")}:</label
        >
        <select
          id="model-select"
          bind:value={selectedModel}
          class="select select-bordered select-sm w-full max-w-xs"
          disabled={loadingModels || generating}
          title="Sélectionner le modèle IA pour la génération"
        >
          {#if loadingModels}
            <option>{$_("domains.narratives.modelSelection.loading")}</option>
          {:else}
            {#each Object.entries(organizedModels) as [provider, models]}
              <optgroup
                label="{provider} ({models.length} {$_(
                  'domains.narratives.modelSelection.modelsCount',
                )})"
              >
                {#each models as model}
                  <option value={model}>
                    {model.name}
                    {#if model.id.includes("v1:0")}
                      (v1.0)
                    {:else if model.id.includes("v2:0")}
                      (v2.0)
                    {:else if model.id.includes("20241022")}
                      (Oct 2024)
                    {:else if model.id.includes("20240620")}
                      (Jun 2024)
                    {:else if model.id.includes("20240307")}
                      (Mar 2024)
                    {:else if model.id.includes("20240229")}
                      (Feb 2024)
                    {/if}
                  </option>
                {/each}
              </optgroup>
            {/each}
          {/if}
        </select>
      </div>

      <!-- Sélection de la langue -->
      <div class="flex items-center gap-3">
        <label
          for="language-select"
          class="text-sm text-gray-600 whitespace-nowrap"
          >{$_("domains.narratives.languageSelector.label")}:</label
        >
        <select
          id="language-select"
          bind:value={selectedLanguage}
          class="select select-bordered select-sm w-32"
          disabled={generating}
          title="Sélectionner la langue de génération"
        >
          <option value="fr"
            >{$_("domains.narratives.languageSelector.french")}</option
          >
          <option value="en"
            >{$_("domains.narratives.languageSelector.english")}</option
          >
        </select>
      </div>

      <button
        aria-label={versions.length > 0
          ? $_("common.regenerer")
          : $_("domains.narratives.actions.generate")}
        class="btn btn-primary shadow-none"
        on:click={generateNarrative}
        disabled={generating || !selectedModel}
      >
        {#if generating}
          <span class="loading loading-spinner loading-sm"></span>
        {:else}
          <Icon name="lightbulb" size="sm" className="mr-1" />
        {/if}
        {versions.length > 0
          ? $_("common.regenerer")
          : $_("domains.narratives.actions.generate")}
      </button>
    </div>
  </div>

  {#if error}
    <div class="alert alert-warning mb-4">
      <Icon
        name="exclamation-triangle"
        size="lg"
        className="stroke-current shrink-0 h-6 w-6"
      />
      <div>
        <h4 class="font-bold">Attention</h4>
        <p class="text-sm">{error}</p>
        {#if availableModels.length > 0}
          <p class="text-xs mt-1 opacity-70">Des modèles de fallback ont été chargés. Vous pouvez continuer à utiliser la génération de narratives.</p>
        {/if}
      </div>
    </div>
  {/if}

  <!-- Alerte de performance -->
  <PerformanceAlert
    show={showPerformanceAlert}
    message={performanceMessage}
    onOptimize={handleOptimize}
    onDismiss={handleDismissAlert}
  />

  {#if loading}
    <div class="flex justify-center items-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
    </div>
  {:else if currentNarrative}
    <div class="mb-4 flex justify-between items-center">
      <div class="flex items-center version-selector">
        <span class="mr-2 text-sm text-gray-600"
          >{$_("domains.narratives.versionSelector.label")}:</span
        >
        <div class="version-navigation flex items-center gap-1">
          <button
            class="btn btn-sm btn-circle btn-ghost shadow-none {selectedVersionIndex >=
            versions.length - 1
              ? 'btn-disabled opacity-30'
              : ''}"
            on:click={goToPreviousVersion}
            disabled={selectedVersionIndex >= versions.length - 1}
            aria-label={$t("forms.versionPrecedente")}
          >
            <Icon name="chevron-left" size="sm" className="h-4 w-4" />
          </button>

          <div class="relative">
            <select
              class="select select-bordered select-sm bg-white min-w-[200px]"
              value={selectedVersionIndex}
              on:change={handleVersionChange}
              aria-label={$t("forms.selectionnerUneVersion")}
            >
              {#each versions as version, i}
                <option value={i}>
                  v{version.version} - {new Date(
                    version.createdAt,
                  ).toLocaleDateString()} à {new Date(
                    version.createdAt,
                  ).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {version?.isGenerated ? " (IA)" : " (Manuel)"}
                </option>
              {/each}
            </select>
            <div
              class="version-count absolute -top-2 -right-2 bg-primary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center"
            >
              {versions.length}
            </div>
          </div>

          <button
            class="btn btn-sm btn-circle btn-ghost shadow-none {selectedVersionIndex <=
            0
              ? 'btn-disabled opacity-30'
              : ''}"
            on:click={goToNextVersion}
            disabled={selectedVersionIndex <= 0}
            title={$t("forms.versionSuivante")}
            aria-label={$t("forms.versionSuivante")}
          >
            <Icon name="chevron-right" size="sm" className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>

    <!-- One-pager display with enhanced styling -->
    <div
      class="bg-white rounded-lg shadow-sm p-6 mt-4 font-['Calibri','Segoe_UI',sans-serif] text-[10pt] leading-6 text-gray-800 max-w-full overflow-x-hidden"
    >
      <!-- Affichage optimisé du contenu -->
      <div
        class="flex justify-center bg-gray-100 p-5 min-h-[400px]"
        bind:this={pageContainer}
      >
        <!-- Affichage simple et performant -->
        <div class="bg-white shadow-lg rounded-lg p-8 mx-auto max-w-4xl w-full">
          <div class="prose prose-lg max-w-none">
            <h1 class="text-center font-bold text-2xl mb-2">
              {displaySourceName}
            </h1>
            <p class="text-center text-gray-600 mb-8">
              par {$currentUser?.email || "Alliance Lead"}
            </p>
            <div class="narrative-content-html text-justify leading-relaxed">
              {@html simpleHtmlContent}
            </div>
          </div>
        </div>
      </div>

      <div class="narrative-footer">
        <div class="narrative-info">
          {currentNarrative?.isGenerated
            ? $t("common.genereAutomatiquement")
            : $t("common.modifieManuellement")}
          le {new Date(currentNarrative.createdAt).toLocaleDateString()}
          à {new Date(currentNarrative.createdAt).toLocaleTimeString()}
        </div>
      </div>

      <!-- Section d'affichage du prompt supprimée -->
    </div>
  {:else}
    <div class="py-8 text-center text-gray-500">
      <p class="mb-4">
        {$t("domains.narratives.messages.noNarrativeGenerated", {
          values: { sourceName: displaySourceName },
        })}
      </p>
      <p>
        {$t("common.actions.clickOn")}
        {$t("common.generer")}
        {$t("domains.narratives.messages.clickToGenerate")}
      </p>
    </div>
  {/if}

  <!-- Notification pour les liens copiés -->
  {#if showNotificationFlag}
    <div class="toast toast-top toast-end">
      <div class="alert alert-success">
        <span>{notificationMessage}</span>
      </div>
    </div>
  {/if}
</div>

<style>
  /* Border géré par Tailwind dans le template */

  /* Version selector styling */
  .version-selector {
    position: relative;
  }

  .version-selector select {
    min-width: 200px;
    cursor: pointer;
  }

  .version-count {
    font-size: 0.65rem;
    font-weight: 600;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  }

  .version-navigation {
    display: flex;
    align-items: center;
    background-color: #f9fafb;
    border-radius: 0.375rem;
    padding: 0.125rem;
  }

  .version-navigation button {
    color: #4b5563;
    transition:
      color 0.2s ease,
      background-color 0.2s ease;
  }

  .version-navigation button:hover:not(:disabled) {
    color: #1f2937;
    background-color: #e5e7eb;
  }

  .version-navigation button:disabled {
    color: #d1d5db;
    cursor: not-allowed;
  }

  /* One-pager styling - remplacé par Tailwind dans le template */

  .narrative-footer {
    margin-top: 2rem;
    padding-top: 1rem;
    border-top: 1px solid #e5e7eb;
    font-size: 0.75rem;
    color: #6b7280;
    text-align: right;
  }

  /* Styles pour l'affichage optimisé du contenu */
  :global(.narrative-content-html) {
    line-height: 1.7;
  }

  :global(.narrative-content-html h1),
  :global(.narrative-content-html h2),
  :global(.narrative-content-html h3) {
    margin-top: 2rem;
    margin-bottom: 1rem;
    font-weight: 600;
  }

  :global(.narrative-content-html p) {
    margin-bottom: 1rem;
    text-align: justify;
  }

  :global(.narrative-content-html ul),
  :global(.narrative-content-html ol) {
    margin-bottom: 1rem;
    padding-left: 1.5rem;
  }

  :global(.narrative-content-html li) {
    margin-bottom: 0.5rem;
  }

  /* Optimisation pour les performances */
  :global(.narrative-content-html *) {
    will-change: auto; /* Éviter les optimisations GPU inutiles */
  }

  /* Print-friendly styles */
  @media print {
    .narrative-one-pager {
      box-shadow: none;
      padding: 0;
    }

    /* Hide action bar when printing */
    :global([data-test-id="action-bar"]) {
      display: none;
    }
  }
</style>
