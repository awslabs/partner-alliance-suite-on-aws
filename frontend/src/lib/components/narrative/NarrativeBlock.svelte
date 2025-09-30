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
  import ActionBar from "$lib/components/ui/ActionBar/ActionBar.svelte";
  import { createNarrativeActions } from "$lib/components/ui/ActionBar/contexts.js";
  import { locale, t, _ } from "$lib/i18n";

  // Variables pour le prompt
  let promptContent: string = "";
  let showPrompt: boolean = false;
  let loadingPrompt: boolean = false;

  // Props du composant
  export let sourceType: "solution-matrix" | "cvp" | "swot" | "business-plan"; // Type de source
  export let sourceId: string; // ID de la source
  export let sourceName: string; // Nom de la source pour l'affichage (sera mis à jour par le service)
  export let roadmapData: any = null; // Données de la roadmap pour calculer les dates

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

  // État local
  let loading: boolean = false;
  let error: string | null = null;
  let generating: boolean = false;
  let narrativeResponse: NarrativeResponse | null = null;
  let currentNarrative: Narrative | null = null;
  let versions: NarrativeMetadata[] = [];
  let selectedVersionIndex: number = 0;

  // Variables pour la gestion des modèles Bedrock
  let availableModels: BedrockModel[] = [];
  let organizedModels: { [provider: string]: BedrockModel[] } = {};
  let selectedModel: BedrockModel | null = null;
  let loadingModels: boolean = false;

  // Fonction pour charger les modèles disponibles
  async function loadAvailableModels(): Promise<void> {
    loadingModels = true;
    try {
      availableModels = await bedrockService.getAvailableModels();
      organizedModels =
        bedrockService.organizeModelsByProvider(availableModels);

      // Sélectionner le meilleur modèle par défaut (Claude 4.1 Opus si disponible)
      if (!selectedModel && availableModels.length > 0) {
        selectedModel = bedrockService.findDefaultModel(availableModels);
      }
    } catch (err) {
      logger.error(
        $t("states.erreurCritiqueImpossibleDeChargerLesModeles"),
        err,
      );
      // Pas de fallback - laisser l'erreur visible
      error = `Impossible de charger les modèles: ${err instanceof Error ? err.message : $t("common.messages.unknownError")}`;
      availableModels = [];
      organizedModels = {};
    } finally {
      loadingModels = false;
    }
  }

  // Fonction pour charger les narratives avec optimisations de performance
  async function loadNarratives(): Promise<void> {
    const startTime = performance.now();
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

        const loadTime = performance.now() - startTime;
        logger.debug($t("states.narrativesChargesAvecSucces"), {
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
      const loadTime = performance.now() - startTime;
      logger.error($t("states.erreurLorsDuChargementDesNarratives"), err, {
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
        language: $locale || "fr", // Utiliser la langue courante de l'utilisateur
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

  // Fonctions pour calculer les dates de la roadmap
  function extractRoadmapStartDate(roadmap: any): string {
    if (!roadmap?.workstreams.length) {
      return new Date().toLocaleDateString("fr-FR", {
        month: "long",
        year: "numeric",
      });
    }

    const startDates = roadmap.workstreams
      .flatMap((ws: any) => ws.activities || [])
      .map((act: any) => act.startDate)
      .filter((date: string) => !!date)
      .sort();

    if (startDates.length > 0) {
      return new Date(startDates[0]).toLocaleDateString("fr-FR", {
        month: "long",
        year: "numeric",
      });
    }
    return new Date().toLocaleDateString("fr-FR", {
      month: "long",
      year: "numeric",
    });
  }

  function extractRoadmapEndDate(roadmap: any): string {
    if (!roadmap?.milestones.length) {
      const endDate = new Date();
      endDate.setFullYear(endDate.getFullYear() + 2);
      return endDate.toLocaleDateString("fr-FR", {
        month: "long",
        year: "numeric",
      });
    }

    const endDates = roadmap.milestones
      .map((ms: any) => ms.targetDate)
      .filter((date: string) => !!date)
      .sort()
      .reverse();

    if (endDates.length > 0) {
      return new Date(endDates[0]).toLocaleDateString("fr-FR", {
        month: "long",
        year: "numeric",
      });
    }

    const endDate = new Date();
    endDate.setFullYear(endDate.getFullYear() + 2);
    return endDate.toLocaleDateString("fr-FR", {
      month: "long",
      year: "numeric",
    });
  }

  // Calculer les dates pour l'affichage
  $: businessPlanStartDate = roadmapData
    ? extractRoadmapStartDate(roadmapData)
    : new Date().toLocaleDateString("fr-FR", {
        month: "long",
        year: "numeric",
      });
  $: businessPlanEndDate = roadmapData
    ? extractRoadmapEndDate(roadmapData)
    : new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000).toLocaleDateString(
        "fr-FR",
        { month: "long", year: "numeric" },
      );

  // Variables pour la numérotation des lignes (vraies lignes Word)
  let hoveredLine: number | null = null;
  let narrativeLines: any[] = [];
  let pageContainer: HTMLElement | null = null;

  // Configuration de la page A4 (en pixels à 96 DPI)
  const A4_WIDTH_MM = 210;
  const A4_HEIGHT_MM = 297;
  const MM_TO_PX = 3.7795275591; // Conversion mm vers px à 96 DPI
  const PAGE_WIDTH_PX = A4_WIDTH_MM * MM_TO_PX; // ~794px
  const PAGE_HEIGHT_PX = A4_HEIGHT_MM * MM_TO_PX; // ~1123px

  // Marges étroites (en mm puis converties en px)
  const MARGIN_TOP_MM = 12.7;
  const MARGIN_BOTTOM_MM = 12.7;
  const MARGIN_LEFT_MM = 12.7;
  const MARGIN_RIGHT_MM = 12.7;
  const GUTTER_WIDTH_PX = 60; // Largeur de la gouttière pour les numéros

  const MARGIN_TOP_PX = MARGIN_TOP_MM * MM_TO_PX;
  const MARGIN_BOTTOM_PX = MARGIN_BOTTOM_MM * MM_TO_PX;
  const MARGIN_LEFT_PX = MARGIN_LEFT_MM * MM_TO_PX;
  const MARGIN_RIGHT_PX = MARGIN_RIGHT_MM * MM_TO_PX;

  // Largeur disponible pour le texte
  const TEXT_WIDTH_PX =
    PAGE_WIDTH_PX - MARGIN_LEFT_PX - MARGIN_RIGHT_PX - GUTTER_WIDTH_PX;

  // Fonction pour calculer les vraies lignes comme dans Word (avec titre et auteur)
  function calculateWordLines(content: string): any[] {
    if (!content || !pageContainer) return [];

    // Créer un élément de mesure invisible avec les mêmes styles
    const measureElement = document.createElement("div");
    measureElement.style.position = "absolute";
    measureElement.style.visibility = "hidden";
    measureElement.style.whiteSpace = "nowrap";
    measureElement.style.fontFamily = 'Calibri, "Segoe UI", sans-serif';
    measureElement.style.fontSize = "10pt";
    measureElement.style.lineHeight = "1.2";
    measureElement.style.width = "auto";
    document.body.appendChild(measureElement);

    const lines = [];
    let lineNumber = 1;

    // 1. Ajouter le titre (centré, en gras)
    const title = displaySourceName;
    lines.push({
      id: lineNumber++,
      content: title,
      isTitle: true,
      style: "text-align: center; font-weight: bold;",
    });

    // 2. Ajouter l'auteur (centré)
    const author = `par ${($currentUser as any)?.name || $currentUser?.email || "Alliance Lead"}`;
    lines.push({
      id: lineNumber++,
      content: author,
      isAuthor: true,
      style: "text-align: center;",
    });

    // 3. Ligne vide après l'auteur
    lines.push({
      id: lineNumber++,
      content: "",
      isEmpty: true,
    });

    // 4. Convertir le markdown en HTML puis extraire les paragraphes
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = renderMarkdown(content);

    // 5. Extraire les paragraphes en préservant la structure
    const paragraphs = [];
    const paragraphElements = tempDiv.querySelectorAll(
      "p, h1, h2, h3, h4, h5, h6, ul, ol, blockquote",
    );

    if (paragraphElements.length > 0) {
      // Si on a des éléments structurés, les traiter séparément
      paragraphElements.forEach((element) => {
        const text = element.textContent || (element as any).innerText || "";
        if (text.trim()) {
          paragraphs.push(text.trim());
        }
      });
    } else {
      // Sinon, diviser par double saut de ligne (paragraphes simples)
      const textContent = tempDiv.textContent || tempDiv.innerText || "";
      const rawParagraphs = textContent
        .split(/\n\s*\n/)
        .filter((p) => p.trim().length > 0);
      paragraphs.push(...rawParagraphs.map((p) => p.trim()));
    }

    // 6. Traiter chaque paragraphe séparément
    for (
      let paragraphIndex: number = 0;
      paragraphIndex < paragraphs.length;
      paragraphIndex++
    ) {
      const paragraph = paragraphs[paragraphIndex];
      const words = paragraph
        .split(/\s+/)
        .filter((word) => word.trim().length > 0);
      let currentLine: string = "";

      // Traiter les mots du paragraphe
      for (let i: number = 0; i < words.length; i++) {
        const word = words[i];
        const testLine = currentLine ? `${currentLine} ${word}` : word;

        // Mesurer la largeur du texte
        measureElement.textContent = testLine;
        const lineWidth = measureElement.offsetWidth;

        if (lineWidth <= TEXT_WIDTH_PX || currentLine === "") {
          // Le mot tient sur la ligne
          currentLine = testLine;
        } else {
          // Le mot ne tient pas, on termine la ligne actuelle
          if (currentLine) {
            lines.push({
              id: lineNumber++,
              content: currentLine.trim(),
              isContent: true,
              isParagraphStart: i === 0 && currentLine === word,
            });
          }
          currentLine = word;
        }
      }

      // Ajouter la dernière ligne du paragraphe
      if (currentLine) {
        lines.push({
          id: lineNumber++,
          content: currentLine.trim(),
          isContent: true,
          isParagraphEnd: true,
        });
      }

      // Ajouter une ligne vide après chaque paragraphe (sauf le dernier)
      if (paragraphIndex < paragraphs.length - 1) {
        lines.push({
          id: lineNumber++,
          content: "",
          isEmpty: true,
          isParagraphBreak: true,
        });
      }
    }

    // Nettoyer l'élément de mesure
    document.body.removeChild(measureElement);

    return lines;
  }

  // Réactif : recalculer les lignes quand le contenu change avec optimisation
  $: if (currentNarrative?.content && pageContainer) {
    // Utiliser un timeout pour s'assurer que le DOM est rendu et debouncer les recalculs
    if (recalculateTimeout) {
      clearTimeout(recalculateTimeout);
    }

    recalculateTimeout = setTimeout(() => {
      const startTime = performance.now();
      narrativeLines = calculateWordLines(currentNarrative!.content);
      const calcTime = performance.now() - startTime;
      logger.debug($t("common.lignesCalculeesContenuChange"), {
        linesCount: narrativeLines.length,
        contentLength: currentNarrative!.content.length,
        calcTime: `${calcTime.toFixed(2)}ms`,
      });
      recalculateTimeout = null;
    }, 100);
  }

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

  // Fonction pour recalculer les lignes avec debouncing pour optimiser les performances
  let recalculateTimeout: ReturnType<typeof setTimeout> | null = null;

  function recalculateLines(): void {
    // Debouncer les recalculs pour éviter les appels trop fréquents
    if (recalculateTimeout) {
      clearTimeout(recalculateTimeout);
    }

    recalculateTimeout = setTimeout(() => {
      if (currentNarrative?.content && pageContainer) {
        const startTime = performance.now();
        narrativeLines = calculateWordLines(currentNarrative!.content);
        const calcTime = performance.now() - startTime;
        logger.debug($t("common.lignesRecalculees"), {
          linesCount: narrativeLines.length,
          calcTime: `${calcTime.toFixed(2)}ms`,
        });
      }
      recalculateTimeout = null;
    }, 150); // Attendre 150ms après le dernier événement
  }

  // Charger les narratives au montage du composant
  onMount(() => {
    logger.debug($t("domains.montageDuComposantNarrativeblock"), {
      sourceType,
      sourceId,
    });

    loadNarratives();
    loadAvailableModels();

    // Ajouter l'écouteur d'événements clavier
    window.addEventListener("keydown", handleKeydown);

    // Recalculer les lignes lors du redimensionnement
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
    };
  });
  // Fonction pour récupérer et afficher le prompt
  async function fetchAndShowPrompt(): Promise<void> {
    if (loadingPrompt || !currentNarrative) return;

    loadingPrompt = true;
    showPrompt = !showPrompt;

    if (showPrompt && !promptContent) {
      try {
        // Passer l'ID du narrative pour récupérer le prompt spécifique
        promptContent = await narrativeService.getLastPrompt(
          currentNarrative.id,
        );
      } catch (err) {
        logger.error($t("states.erreurLorsDeLaRecuperationDuPrompt"), err);
        promptContent = $t(
          "states.erreurLorsDeLaRecuperationDuPromptVeuillezReessayer",
        );
      }
    }

    loadingPrompt = false;
  }

  // Auto-generated variable declarations to fix TypeScript errors
  let actions: any[] = [];
  export const className: string = "";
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
          >Modèle IA:</label
        >
        <select
          id="model-select"
          bind:value={selectedModel}
          class="select select-bordered-select-sm w-full-max-w-xs"
          disabled={loadingModels || generating}
          title={$t("common.selectionnerLeModeleIaPourLaGeneration")}
        >
          {#if loadingModels}
            <option>Chargement des modèles...</option>
          {:else}
            {#each Object.entries(organizedModels) as [provider, models]}
              <optgroup label={$t("states.providerModelsLengthModeles")}>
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

      <button
        aria-label={versions.length > 0
          ? $t("common.regenerer")
          : $t("common.generer")}
        class="btn btn-primary shadow-none"
        on:click={generateNarrative}
        disabled={generating || !selectedModel}
      >
        {#if generating}
          <span class="loading loading-spinner loading-sm"></span>
        {:else}
          <Icon name="lightbulb" size="sm" className="mr-1" />
        {/if}
        {versions.length > 0 ? $t("common.regenerer") : $t("common.generer")}
      </button>
    </div>
  </div>

  {#if error}
    <div class="alert alert-error mb-4">
      <Icon
        name="x-circle"
        size="lg"
        className="stroke-current shrink-0 h-6 w-6"
      />
      <span>{error}</span>
    </div>
  {/if}

  {#if loading}
    <div class="flex justify-center items-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
    </div>
  {:else if currentNarrative}
    <div class="mb-4 flex justify-between items-center">
      <div class="flex items-center version-selector">
        <span class="mr-2 text-sm text-gray-600">Version:</span>
        <div class="version-navigation flex items-center">
          <button
            class="btn btn-sm-btn-circle btn-ghost-shadow-none"
            on:click={goToPreviousVersion}
            disabled={selectedVersionIndex >= versions.length - 1}
            aria-label={$t("forms.versionPrecedente")}
          >
            <Icon name="chevron-left" size="sm" className="h-4 w-4" />
          </button>

          <div class="relative mx-1">
            <select
              class="select select-bordered select-sm bg-white"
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
            class="btn btn-sm-btn-circle btn-ghost-shadow-none"
            on:click={goToNextVersion}
            disabled={selectedVersionIndex <= 0}
            title={$t("forms.versionSuivante")}
            aria-label={$t("forms.versionSuivante")}
          >
            <Icon name="chevron-right" size="sm" className="h-4 w-4" />
          </button>
        </div>
      </div>

      <ActionBar
        actions={createNarrativeActions(
          deleteNarrative,
          fetchAndShowPrompt,
          downloadDocx,
          navigateToEdit,
          {
            deleting: deletingNarrative,
            loadingPrompt: loadingPrompt,
            downloading: downloadingDocx,
            editDisabled: !currentNarrative,
            deleteDisabled: !currentNarrative,
          },
        )}
        size="sm"
      />
    </div>

    <!-- One-pager display with enhanced styling -->
    <div
      class="bg-white rounded-lg shadow-sm p-6 mt-4 font-['Calibri','Segoe_UI',sans-serif] text-[10pt] leading-6 text-gray-800 max-w-full overflow-x-hidden"
    >
      <!-- Page A4 avec marges et numérotation des lignes -->
      <div
        class="flex justify-center bg-gray-100 p-5 min-h-[400px]"
        bind:this={pageContainer}
      >
        <div
          class="w-[794px] min-h-[1123px] bg-white-shadow-lg relative-mx-auto"
        >
          <div
            class="pt-12 pb-12 pl-[108px] pr-12 font-['Calibri','Segoe_UI',sans-serif] text-[10pt] leading-[1.2] text-gray-800 relative"
          >
            {#each narrativeLines as line (line.id)}
              <div
                class="flex relative min-h-[14.4px] mb-0 hover:bg-blue-50/50 group"
                class:font-bold={line.isTitle}
                class:text-center={line.isTitle || line.isAuthor}
                class:h-[14.4px]={line.isEmpty}
                class:text-justify={line.isContent}
                id="line-{line.id}"
                role="button"
                tabindex="0"
                on:mouseenter={() => (hoveredLine = line.id)}
                on:mouseleave={() => (hoveredLine = null)}
              >
                <div
                  class="absolute -left-[60px] w-[50px] h-full flex items-center justify-end pr-2 border-r border-gray-200 bg-gray-50/80"
                >
                  <button
                    aria-label={$_("domains.narratives.general.copierLeLienVersLaLigneL")}
                    class="bg-transparent border-none text-gray-500 text-[8pt] cursor-pointer px-1 py-0.5 rounded-sm transition-all duration-200 font-mono hover:bg-blue-500 hover:text-white hover:scale-110"
                    on:click={() => copyLineLink(line.id)}
                    title={$_("domains.narratives.general.copierLeLienVersLaLigneL")}
                  >
                    {line.id}
                  </button>
                </div>
                <div
                  class="flex-1 break-words whitespace-normal leading-[1.2] text-justify"
                  style={line.style || ""}
                >
                  {line.content}
                </div>
              </div>
            {/each}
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

      <!-- Section pour afficher le prompt -->
      {#if showPrompt}
        <div class="mt-8 border-t pt-6">
          <div class="flex justify-between items-center mb-4">
            <h3 class="text-lg font-semibold text-gray-800">
              Prompt utilisé pour la génération
            </h3>
          </div>

          {#if loadingPrompt}
            <div class="flex justify-center items-center py-12">
              <span class="loading loading-spinner loading-lg"></span>
            </div>
          {:else if promptContent.includes($t("common.states.error"))}
            <div class="alert alert-warning">
              <Icon
                name="error"
                size="lg"
                className="stroke-current shrink-0 h-6 w-6"
              />
              <span
                >Impossible de récupérer le prompt. Veuillez réessayer plus
                tard.</span
              >
            </div>
          {:else}
            <div class="bg-gray-50 p-4 rounded-md border border-gray-200">
              <pre
                class="whitespace-pre-wrap font-mono text-sm overflow-x-auto">{promptContent}</pre>
            </div>

            <div class="mt-4 text-sm text-gray-600">
              <p>
                Ce prompt est utilisé par le modèle Bedrock pour générer le
                narrative. Il contient les instructions de formatage et les
                règles de génération.
              </p>
              <p class="mt-2">
                Les modifications apportées au prompt sont reflétées dans les
                narratives générés.
              </p>
            </div>
          {/if}
        </div>
      {/if}
    </div>
  {:else}
    <div class="py-8 text-center text-gray-500">
      <p class="mb-4">
        Aucun narrative n'a encore été généré pour {displaySourceName}.
      </p>
      <p>
        Cliquez sur {$t("common.generer")} pour créer un narrative basé sur les données
        actuelles.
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

  /* Note: Markdown content styling removed since we now generate plain text narratives */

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
