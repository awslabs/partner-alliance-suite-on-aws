<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";
  import type {
    WorkingBackwardsAnalysis,
    WorkingBackwardsPostIt,
    WorkingBackwardsQuestion,
    CreateWorkingBackwardsPostItRequest,
    UpdateWorkingBackwardsPostItRequest,
  } from "$lib/types/domains.types";
  import { WORKING_BACKWARDS_QUESTIONS } from "$lib/types/domains.types";
  import {
    workingBackwardsActions,
    workingBackwardsStore,
  } from "$lib/stores/working-backwards";
  import PostItComponent from "./WorkingBackwardsPostIt.svelte";
  import StackMenu from "./StackMenu.svelte";
  import ConnectionLines from "./ConnectionLines.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { logger } from "$lib/utils/logger";
  import { _ } from "$lib/i18n";

  // Props
  export let analysis: WorkingBackwardsAnalysis;
  export let readonly: boolean = false;
  export let isNewAnalysis: boolean = false;

  // Events
  const dispatch = createEventDispatcher<{
    export: { analysis: WorkingBackwardsAnalysis };
    save: { analysis: WorkingBackwardsAnalysis };
  }>();

  // État local - currentStep supprimé car toutes les colonnes sont maintenant visibles
  let selectedPostIt: WorkingBackwardsPostIt | null = null;
  let draggedPostIt: WorkingBackwardsPostIt | null = null;
  let dropTargetPostIt: WorkingBackwardsPostIt | null = null;
  let showAddPostItModal: boolean = false;
  let newPostItQuestion: WorkingBackwardsQuestion = "customer";
  let newPostItContent: string = "";
  let localIsNewAnalysis = isNewAnalysis;

  // État pour le menu contextuel simple
  let showStackMenu: boolean = false;
  let stackMenuParent: WorkingBackwardsPostIt | null = null;
  let stackMenuChildren: WorkingBackwardsPostIt[] = [];
  let stackMenuPosition = { x: 0, y: 0 };

  // États de loading
  let isStacking: boolean = false;
  let isUnstacking: boolean = false;
  let isReordering: boolean = false;

  // États de connexion
  let isConnecting: boolean = false;
  let connectingPostIt: WorkingBackwardsPostIt | null = null;
  let connectionTargets: WorkingBackwardsPostIt[] = [];
  let isCalculatingConnections: boolean = false;
  let boardElement: HTMLElement;
  let connectionLinesComponent: any;

  // Réactivité
  $: store = $workingBackwardsStore;
  $: postIts = store.postIts;
  $: visibleQuestions = getVisibleQuestions();

  // Obtenir les questions visibles selon l'étape actuelle
  function getVisibleQuestions(): (typeof WORKING_BACKWARDS_QUESTIONS)[number][] {
    // Toujours afficher toutes les colonnes
    return WORKING_BACKWARDS_QUESTIONS as any;
  }

  // Obtenir les post-its d'une question (seulement les post-its de niveau racine)
  function getPostItsByQuestion(
    question: WorkingBackwardsQuestion,
  ): WorkingBackwardsPostIt[] {
    return postIts.filter(
      (postIt) => postIt.question === question && !postIt.stackParentId,
    );
  }

  // Obtenir les post-its empilés sous un post-it parent
  function getStackedPostIts(parentId: string): WorkingBackwardsPostIt[] {
    return postIts
      .filter((postIt) => postIt.stackParentId === parentId)
      .sort((a, b) => (a.stackOrder || 0) - (b.stackOrder || 0));
  }

  // Obtenir la question suivante
  function getNextQuestion(
    currentQuestion: WorkingBackwardsQuestion,
  ): WorkingBackwardsQuestion | null {
    const currentIndex = WORKING_BACKWARDS_QUESTIONS.findIndex(
      (q) => q.value === currentQuestion,
    );
    if (
      currentIndex >= 0 &&
      currentIndex < WORKING_BACKWARDS_QUESTIONS.length - 1
    ) {
      return WORKING_BACKWARDS_QUESTIONS[currentIndex + 1]
        .value as WorkingBackwardsQuestion;
    }
    return null;
  }

  // Vérifier si un post-it peut avoir des connecteurs (pas la dernière colonne)
  function canHaveConnectors(question: WorkingBackwardsQuestion): boolean {
    return getNextQuestion(question) !== null;
  }

  // Navigation supprimée - toutes les colonnes sont maintenant toujours visibles

  // Fonction updateAnalysisStep supprimée - plus nécessaire

  // Gestion des post-its
  function openAddPostItModal(question: WorkingBackwardsQuestion): void {
    if (readonly) return;
    newPostItQuestion = question;
    newPostItContent = "";
    showAddPostItModal = true;
  }

  async function createPostIt(): Promise<void> {
    if (!newPostItContent.trim()) return;

    const request: CreateWorkingBackwardsPostItRequest = {
      analysisId: analysis.id,
      content: newPostItContent.trim(),
      question: newPostItQuestion,
      position: {
        x: Math.random() * 200,
        y: Math.random() * 100,
      },
    };

    const postIt = await workingBackwardsActions.createPostIt(request);
    if (postIt) {
      showAddPostItModal = false;
      newPostItContent = "";
      // Marquer l'analyse comme non-nouvelle après le premier post-it
      if (localIsNewAnalysis) {
        localIsNewAnalysis = false;
      }
    }
  }

  async function updatePostIt(
    event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>,
  ): Promise<void> {
    const { postIt } = event.detail;

    logger.debug($_("common.preparationMiseAJourPostIt"), { postIt });

    // Construire la requête avec toutes les propriétés nécessaires
    // IMPORTANT: Forcer l'inclusion de stackParentId même si undefined
    const request: UpdateWorkingBackwardsPostItRequest = {
      id: postIt.id,
      content: postIt.content,
      question: postIt.question,
      votes: postIt.votes,
      position: postIt.position,
      connections: postIt.connections || [],
      connectionsRight: postIt.connectionsRight || [],
      connectionsLeft: postIt.connectionsLeft || [],
      stackChildren: postIt.stackChildren || [],
      stackOrder: postIt.stackOrder || 0,
    };

    // Forcer l'inclusion de stackParentId même si null/undefined
    if (postIt.stackParentId !== undefined && postIt.stackParentId !== null) {
      request.stackParentId = postIt.stackParentId;
    } else {
      // Explicitement inclure null pour déclencher la suppression côté backend
      (request as any).stackParentId = null;
    }

    logger.debug("Debug info");

    logger.debug($_("common.requeteDeMiseAJour"), { request });

    await workingBackwardsActions.updatePostIt(request);
  }

  async function deletePostIt(
    event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>,
  ): Promise<void> {
    const { postIt } = event.detail;

    if (
      confirm(
        `Êtes-vous sûr de vouloir supprimer ce post-it ?\n\n"${postIt.content}"`,
      )
    ) {
      await workingBackwardsActions.deletePostIt(postIt.id);
    }
  }

  async function voteForPostIt(
    event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>,
  ): Promise<void> {
    const { postIt } = event.detail;
    await workingBackwardsActions.voteForPostIt(postIt.id);
  }

  async function unvoteForPostIt(
    event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>,
  ): Promise<void> {
    const { postIt } = event.detail;
    await workingBackwardsActions.unvoteForPostIt(postIt.id);
  }

  function selectPostIt(
    event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>,
  ): void {
    const { postIt } = event.detail;
    selectedPostIt = selectedPostIt?.id === postIt?.id ? null : postIt;
  }

  // Gestion du drag & drop
  function handleDragStart(
    event: CustomEvent<{ postIt: WorkingBackwardsPostIt; event: DragEvent }>,
  ): void {
    draggedPostIt = event.detail.postIt;
    if (event.detail.event.dataTransfer) {
      event.detail.event.dataTransfer.effectAllowed = "move";
    }
  }

  function handleDragEnd(): void {
    draggedPostIt = null;
    dropTargetPostIt = null;
  }

  // Gestion des événements d'empilement
  function handleDragEnterPostIt(
    event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>,
  ): void {
    const { postIt } = event.detail;
    if (
      draggedPostIt &&
      draggedPostIt.id !== postIt.id &&
      draggedPostIt.question === postIt.question
    ) {
      dropTargetPostIt = postIt;
    }
  }

  function handleDragLeavePostIt(
    event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>,
  ): void {
    const { postIt } = event.detail;
    if (dropTargetPostIt?.id === postIt.id) {
      dropTargetPostIt = null;
    }
  }

  function handleDropOnPostItEvent(
    event: CustomEvent<{ event: DragEvent; postIt: WorkingBackwardsPostIt }>,
  ): void {
    handleDropOnPostIt(event.detail.event, event.detail.postIt);
  }

  function handleDrop(
    event: DragEvent,
    targetQuestion: WorkingBackwardsQuestion,
  ): void {
    event.preventDefault();
    dropTargetPostIt = null;

    if (draggedPostIt && draggedPostIt.question !== targetQuestion) {
      // Déplacer le post-it vers une nouvelle question
      updatePostIt({
        detail: {
          postIt: {
            ...draggedPostIt,
            question: targetQuestion,
          },
        },
      } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
    }
  }

  // Nouvelle fonction pour gérer le drop sur un post-it (empilement)
  function handleDropOnPostIt(
    event: DragEvent,
    targetPostIt: WorkingBackwardsPostIt,
  ): void {
    event.preventDefault();
    event.stopPropagation();
    dropTargetPostIt = null;

    if (
      draggedPostIt &&
      draggedPostIt.id !== targetPostIt.id &&
      draggedPostIt.question === targetPostIt.question
    ) {
      // Empiler le post-it glissé sur le post-it cible
      stackPostIt(draggedPostIt, targetPostIt);
    }
  }

  // Fonction pour empiler un post-it sur un autre
  async function stackPostIt(
    postItToStack: WorkingBackwardsPostIt,
    targetPostIt: WorkingBackwardsPostIt,
  ): Promise<void> {
    logger.debug($_("common.debutEmpilement"), {
      postItToStack: postItToStack.id,
      targetPostIt: targetPostIt.id,
      targetIsAlreadyParent:
        targetPostIt.stackChildren && targetPostIt.stackChildren.length > 0,
    });

    isStacking = true;
    try {
      // Vérifier si le post-it cible est déjà un parent (a des enfants)
      const targetIsAlreadyParent =
        targetPostIt.stackChildren && targetPostIt.stackChildren.length > 0;

      if (targetIsAlreadyParent) {
        logger.debug(
          $_("common.ajoutAUnePileExistanteLePostItCibleResteParent"),
        );

        // Le post-it cible reste le parent, on ajoute juste le post-it glissé comme enfant
        const existingChildren = targetPostIt.stackChildren || [];
        const newStackOrder = existingChildren.length; // Nouvel ordre = nombre d'enfants existants

        logger.debug("📋 Enfants existants", { existingChildren });
        logger.debug($_("common.nouvelOrdrePourLePostItAjoute"), {
          newStackOrder,
        });

        // 1. Transformer le post-it glissé en enfant
        const updatedPostItToStack: WorkingBackwardsPostIt = {
          ...postItToStack,
          stackParentId: targetPostIt.id,
          stackOrder: newStackOrder,
          // S'assurer que toutes les propriétés de stacking existent
          stackChildren: postItToStack.stackChildren || [],
          connectionsRight: postItToStack.connectionsRight || [],
          connectionsLeft: postItToStack.connectionsLeft || [],
        };

        await updatePostIt({
          detail: {
            postIt: updatedPostItToStack,
          },
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

        // 2. Mettre à jour le parent avec le nouvel enfant
        const updatedTargetPostIt: WorkingBackwardsPostIt = {
          ...targetPostIt,
          stackChildren: [...existingChildren, postItToStack.id], // Ajouter le nouvel enfant
          // S'assurer que toutes les propriétés de stacking existent
          connectionsRight: targetPostIt.connectionsRight || [],
          connectionsLeft: targetPostIt.connectionsLeft || [],
        };

        await updatePostIt({
          detail: {
            postIt: updatedTargetPostIt,
          },
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

        logger.info("Operation successful");
      } else {
        logger.debug("Debug info");

        // Logique originale : créer une nouvelle pile
        // 1. Transformer le post-it cible en enfant du post-it glissé
        const updatedTargetPostIt: WorkingBackwardsPostIt = {
          ...targetPostIt,
          stackParentId: postItToStack.id,
          stackOrder: 0, // Premier enfant
          // S'assurer que toutes les propriétés de stacking existent
          stackChildren: targetPostIt.stackChildren || [],
          connectionsRight: targetPostIt.connectionsRight || [],
          connectionsLeft: targetPostIt.connectionsLeft || [],
        };

        await updatePostIt({
          detail: {
            postIt: updatedTargetPostIt,
          },
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

        // 2. Transformer le post-it glissé en parent avec le post-it cible comme enfant
        const updatedPostItToStack: WorkingBackwardsPostIt = {
          ...postItToStack,
          stackParentId: null as any, // Le parent n'a pas de parent
          stackOrder: 0,
          stackChildren: [targetPostIt.id], // Le post-it cible devient son enfant
          // S'assurer que toutes les propriétés de stacking existent
          connectionsRight: postItToStack.connectionsRight || [],
          connectionsLeft: postItToStack.connectionsLeft || [],
        };

        await updatePostIt({
          detail: {
            postIt: updatedPostItToStack,
          },
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

        logger.info("Operation successful");
      }
    } catch (error) {
      logger.error("Error occurred");
      throw error;
    } finally {
      isStacking = false;
    }
  }

  // Gestion du modal de stack (clic sur le badge ou bouton détails)
  function handleManageStack(
    event: CustomEvent<{ postIt: WorkingBackwardsPostIt; event?: MouseEvent }>,
  ): void {
    logger.debug($_("common.handlemanagestackAppele"), {
      detail: event.detail,
    });

    const { postIt, event: mouseEvent } = event.detail;

    // Obtenir la position de la souris pour le menu contextuel
    if (mouseEvent) {
      // Utiliser la position de la souris si disponible
      stackMenuPosition = { x: mouseEvent.clientX + 10, y: mouseEvent.clientY };
      logger.debug("📍 Position souris", { stackMenuPosition });
    } else {
      // Position par défaut si pas d'événement souris
      stackMenuPosition = { x: 300, y: 200 };
      logger.debug($_("common.positionParDefaut"), { stackMenuPosition });
    }

    stackMenuParent = postIt;
    stackMenuChildren = getStackedPostIts(postIt.id);
    showStackMenu = true;

    logger.debug($_("domains.workingBackwards.general.menuContextuelOuvert"), {
      parentId: postIt.id,
      childrenCount: stackMenuChildren.length,
      showStackMenu,
    });
  }

  function closeStackMenu(): void {
    showStackMenu = false;
    stackMenuParent = null;
    stackMenuChildren = [];
  }

  // Réorganiser les post-its dans une stack (depuis le menu contextuel)
  async function reorderStackFromMenu(
    event: CustomEvent<{
      parentId: string;
      newOrder: WorkingBackwardsPostIt[];
    }>,
  ): Promise<void> {
    const { parentId, newOrder } = event.detail;

    logger.debug($_("common.reorganisationDeLaStack"), {
      parentId,
      newOrder: newOrder.map((p) => ({
        id: p.id,
        content: p.content,
        stackOrder: p.stackOrder,
        isParent: !p.stackParentId,
      })),
    });

    isReordering = true;
    try {
      // Mettre à jour chaque post-it avec son nouvel ordre
      for (const postIt of newOrder) {
        await updatePostIt({
          detail: { postIt },
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      }

      // Mettre à jour l'état local du menu
      if (stackMenuParent) {
        // Trouver le nouveau parent (celui sans stackParentId)
        const newParent = newOrder.find((p) => !p.stackParentId);
        if (newParent) {
          stackMenuParent = newParent;
          stackMenuChildren = newOrder
            .filter((p) => p.stackParentId === newParent.id)
            .sort((a, b) => (a.stackOrder || 0) - (b.stackOrder || 0));
        }
      }

      // Recharger les données pour refléter les changements
      await workingBackwardsActions.loadPostItsByAnalysisId(analysis.id);

      logger.info("Operation successful");
    } catch (error) {
      logger.error("Error occurred", error);
    } finally {
      isReordering = false;
    }
  }

  // Dépiler un post-it spécifique (utilisé par le menu)
  async function unstackPostIt(
    event: CustomEvent<{ postItId: string }>,
  ): Promise<void> {
    logger.debug($_("common.workingbackwardsboardUnstackpostitRecu"), {
      detail: event.detail,
    });
    const { postItId } = event.detail;

    isUnstacking = true;
    try {
      const postItToUnstack = postIts.find((p) => p.id === postItId);
      if (!postItToUnstack) return;

      logger.debug($_("common.depilagePostIt"), { postItId });

      // Retirer le post-it de la pile
      const updatedPostIt: WorkingBackwardsPostIt = {
        ...postItToUnstack,
        stackParentId: null as any, // Utiliser null au lieu de undefined pour JSON
        stackOrder: 0,
        position: {
          x: (postItToUnstack?.position.x || 0) + 50,
          y: (postItToUnstack?.position.y || 0) + 50,
        },
      };

      await updatePostIt({
        detail: { postIt: updatedPostIt },
      } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

      // Trouver le parent - d'abord chercher dans la liste des post-its
      let parentPostIt: WorkingBackwardsPostIt | null = null;

      if (postItToUnstack?.stackParentId) {
        // Le post-it à dépiler a un parent, le chercher
        parentPostIt =
          postIts.find((p) => p.id === postItToUnstack.stackParentId) || null;
      } else {
        // Fallback: chercher dans les variables locales (stackMenuParent)
        parentPostIt = stackMenuParent;
      }

      logger.debug("Debug info");

      if (parentPostIt) {
        const remainingChildren = (parentPostIt.stackChildren || []).filter(
          (id) => id !== postItId,
        );

        logger.debug("Debug info");

        // Si plus d'enfants, transformer le parent en post-it simple
        if (remainingChildren.length === 0) {
          logger.debug("Debug info");

          // Fermer les interfaces de gestion
          closeStackMenu();

          // Transformer le parent en post-it simple
          const simpleParent: WorkingBackwardsPostIt = {
            ...parentPostIt,
            stackChildren: [],
            stackOrder: 0,
          };

          try {
            logger.debug($_("common.transformationDuParentEnPostItSimple"), {
              id: simpleParent.id,
            });
            await updatePostIt({
              detail: { postIt: simpleParent },
            } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
            logger.info("Operation successful");

            // Forcer le rechargement des données pour mettre à jour l'interface
            await workingBackwardsActions.loadPostItsByAnalysisId(analysis.id);
            logger.debug("Operation in progress");

            // Debug: vérifier l'état du post-it après rechargement
            const updatedPostItAfterReload = postIts.find(
              (p) => p.id === simpleParent.id,
            );
            logger.debug("Debug info");
          } catch (error) {
            logger.error("Error occurred", error);
          }
        } else {
          // Mettre à jour le parent avec la nouvelle liste d'enfants
          const updatedParent: WorkingBackwardsPostIt = {
            ...parentPostIt,
            stackChildren: remainingChildren,
          };

          await updatePostIt({
            detail: { postIt: updatedParent },
          } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

          // Mettre à jour l'état local
          if (stackMenuParent) {
            stackMenuParent = updatedParent;
            stackMenuChildren = getStackedPostIts(stackMenuParent.id);
          }
        }
      } else {
        logger.debug($_("common.parentNonTrouvePourLePostIt"), { postItId });
      }

      // IMPORTANT: Recharger les données depuis le store pour forcer la mise à jour de l'interface
      await workingBackwardsActions.loadPostItsByAnalysisId(analysis.id);

      logger.info("Operation successful");
    } catch (error) {
      logger.error("Error occurred", error);
    } finally {
      isUnstacking = false;
    }
  }

  // Dépiler tous les post-its d'une stack (utilisé par le menu ET le modal)
  async function unstackAll(
    event: CustomEvent<{ parentId: string }>,
  ): Promise<void> {
    logger.debug($_("common.workingbackwardsboardUnstackallRecu"), {
      detail: event.detail,
    });
    const { parentId } = event.detail;

    isUnstacking = true;
    try {
      logger.debug($_("common.depilageCompletPourParent"), { parentId });

      const stackedPostIts = getStackedPostIts(parentId);
      logger.debug($_("common.postItsADepiler"), {
        count: stackedPostIts.length,
      });

      // Dépiler chaque post-it
      for (let i: number = 0; i < stackedPostIts.length; i++) {
        const postIt = stackedPostIts[i];
        const updatedPostIt: WorkingBackwardsPostIt = {
          ...postIt,
          stackParentId: null as any, // Utiliser null au lieu de undefined pour JSON
          stackOrder: 0,
          position: {
            x: (postIt?.position.x || 0) + (i + 1) * 30,
            y: (postIt?.position.y || 0) + (i + 1) * 30,
          },
        };

        await updatePostIt({
          detail: { postIt: updatedPostIt },
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      }

      // Mettre à jour le parent et le transformer en post-it simple
      const parentPostIt = postIts.find((p) => p.id === parentId);
      if (parentPostIt) {
        const simpleParent: WorkingBackwardsPostIt = {
          ...parentPostIt,
          stackChildren: [],
          stackOrder: 0,
        };

        logger.debug(
          $_("common.transformationDuParentEnPostItSimpleApresDepilageComplet"),
          { id: simpleParent.id },
        );
        await updatePostIt({
          detail: { postIt: simpleParent },
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

        // Fermer les interfaces car il n'y a plus de stack
        closeStackMenu();
        logger.info("Operation successful");
      }

      // IMPORTANT: Recharger les données depuis le store pour forcer la mise à jour de l'interface
      await workingBackwardsActions.loadPostItsByAnalysisId(analysis.id);

      logger.info("Operation successful");
    } catch (error) {
      logger.error("Error occurred", error);
    } finally {
      isUnstacking = false;
    }
  }

  // Gestion des connexions
  function handleStartConnection(
    event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>,
  ): void {
    const { postIt } = event.detail;
    logger.debug($_("common.debutDeConnexionDepuis"), {
      content: postIt.content,
    });

    isConnecting = true;
    connectingPostIt = postIt;

    // Trouver les post-its de la colonne suivante comme cibles potentielles
    const nextQuestion = getNextQuestion(postIt.question);
    if (nextQuestion) {
      connectionTargets = getPostItsByQuestion(nextQuestion);
    }
  }

  async function handleConnect(
    event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>,
  ): Promise<void> {
    const { postIt: targetPostIt } = event.detail;

    if (!connectingPostIt) return;

    logger.debug("🔗 Connexion", {
      source: connectingPostIt.content,
      target: targetPostIt.content,
      sourceId: connectingPostIt.id,
      targetId: targetPostIt.id,
    });

    // Vérifier si la connexion existe déjà pour éviter les doublons
    const existingRightConnections = connectingPostIt.connectionsRight || [];
    const existingLeftConnections = targetPostIt.connectionsLeft || [];

    if (existingRightConnections.includes(targetPostIt.id)) {
      logger.debug($_("common.connexionDejaExistanteAnnulation"));

      // Afficher un feedback utilisateur
      const notification = document.createElement("div");
      notification.className =
        "fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-warning text-warning-content px-4 py-2 rounded-lg shadow-lg";
      notification.innerHTML = `
        <div class="flex items-center gap-2">
          <Icon name="error" className="w-5 h-5" />
          <span>${$_("common.cetteConnexionExisteDeja")}</span>
        </div>
      `;
      document.body.appendChild(notification);

      // Supprimer la notification après 3 secondes
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 3000);

      isConnecting = false;
      connectingPostIt = null;
      connectionTargets = [];
      return;
    }

    // Activer le loader
    isCalculatingConnections = true;

    try {
      // Ajouter la connexion au post-it source
      const updatedSourcePostIt: WorkingBackwardsPostIt = {
        ...connectingPostIt,
        connectionsRight: [...existingRightConnections, targetPostIt.id],
      };

      // Ajouter la connexion inverse au post-it cible
      const updatedTargetPostIt: WorkingBackwardsPostIt = {
        ...targetPostIt,
        connectionsLeft: [...existingLeftConnections, connectingPostIt.id],
      };

      logger.debug($_("common.sourceMisAJour"), {
        connectionsRight: updatedSourcePostIt.connectionsRight,
      });
      logger.debug($_("common.targetMisAJour"), {
        connectionsLeft: updatedTargetPostIt.connectionsLeft,
      });

      // Sauvegarder les deux post-its
      await updatePostIt({
        detail: { postIt: updatedSourcePostIt },
      } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      await updatePostIt({
        detail: { postIt: updatedTargetPostIt },
      } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

      logger.debug($_("states.connexionTermineeAvecSucces"));
    } catch (error) {
      logger.error("Error occurred", error);
    } finally {
      // Reset de l'état de connexion
      isConnecting = false;
      connectingPostIt = null;
      connectionTargets = [];
      isCalculatingConnections = false;
    }
  }

  function cancelConnection(): void {
    isConnecting = false;
    connectingPostIt = null;
    connectionTargets = [];
  }

  // Supprimer une connexion
  async function handleRemoveConnection(
    event: CustomEvent<{ sourceId: string; targetId: string }>,
  ): Promise<void> {
    const { sourceId, targetId } = event.detail;

    logger.debug($_("domains.workingBackwards.general.suppressionDeConnexion"), { sourceId, targetId });

    // Activer le loader
    isCalculatingConnections = true;

    try {
      // Trouver les post-its source et cible
      const sourcePostIt = postIts.find((p) => p.id === sourceId);
      const targetPostIt = postIts.find((p) => p.id === targetId);

      if (!sourcePostIt || !targetPostIt) {
        logger.error("Error occurred");
        return;
      }

      // Retirer la connexion du post-it source
      const updatedSourcePostIt: WorkingBackwardsPostIt = {
        ...sourcePostIt,
        connectionsRight: (sourcePostIt.connectionsRight || []).filter(
          (id) => id !== targetId,
        ),
      };

      // Retirer la connexion inverse du post-it cible
      const updatedTargetPostIt: WorkingBackwardsPostIt = {
        ...targetPostIt,
        connectionsLeft: (targetPostIt.connectionsLeft || []).filter(
          (id) => id !== sourceId,
        ),
      };

      logger.debug($_("common.sourceApresSuppression"), {
        connectionsRight: updatedSourcePostIt.connectionsRight,
      });
      logger.debug($_("common.targetApresSuppression"), {
        connectionsLeft: updatedTargetPostIt.connectionsLeft,
      });

      // Sauvegarder les deux post-its
      await updatePostIt({
        detail: { postIt: updatedSourcePostIt },
      } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      await updatePostIt({
        detail: { postIt: updatedTargetPostIt },
      } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

      logger.info("Operation successful");

      // Forcer le recalcul des connexions après suppression
      setTimeout(() => {
        if (connectionLinesComponent && connectionLinesComponent.forceRefresh) {
          logger.debug("Operation in progress");
          connectionLinesComponent.forceRefresh();
        }
      }, 100);
    } catch (error) {
      logger.error("Error occurred", error);
    } finally {
      isCalculatingConnections = false;
    }
  }

  function handleDragOver(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
  }

  // Export
  function handleExport(): void {
    dispatch("export", { analysis });
  }

  onMount(() => {
    // Charger les post-its si pas déjà fait
    if (postIts.length === 0) {
      workingBackwardsActions.loadPostItsByAnalysisId(analysis.id);
    }
  });

  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;
  let actions: any[] = [];
  export const className: string = "";
</script>

<div class="w-full h-full bg-gray-50 p-6 min-h-[600px]">
  <!-- Header avec navigation -->
  <div class="mb-8">
    <div class="flex justify-between items-center mb-4">
      <div>
        <!-- Titre et description supprimés car remontés dans la CVP -->
      </div>

      <div class="flex items-center gap-3">
        {#if !readonly}
          <!-- Espace réservé pour d'autres actions futures si nécessaire -->
        {/if}
      </div>
    </div>
  </div>

  <!-- Board avec colonnes -->
  <div
    class="flex gap-6 overflow-x-auto pb-4 relative"
    bind:this={boardElement}
  >
    {#each visibleQuestions as question}
      <div
        class="flex-shrink-0 w-80 bg-white rounded-lg shadow-sm border p-4"
        role="region"
        aria-label={$_("common.zoneDeDepotPourQuestionLabel")}
        on:drop={(e: any) => handleDrop(e, question.value)}
        on:dragover={handleDragOver}
      >
        <!-- Header de la colonne -->
        <div class="mb-4">
          <div class="flex justify-between items-start mb-2">
            <h3 class="font-semibold text-gray-900 text-sm leading-tight">
              {question.label}
            </h3>
            {#if !readonly}
              <button
                aria-label={$_("domains.workingBackwards.general.ajouterUnPostIt")}
                class="btn btn-sm btn-ghost btn-circle"
                on:click={() => openAddPostItModal(question.value)}
                title={$_("domains.workingBackwards.general.ajouterUnPostIt")}
              >
                <Icon name="plus" size="sm" />
              </button>
            {/if}
          </div>
          <p class="text-xs text-gray-500">{question.description}</p>
        </div>

        <!-- Post-its de la colonne -->
        <div class="space-y-3 min-h-[400px] relative">
          {#each getPostItsByQuestion(question.value) as postIt (postIt.id)}
            <PostItComponent
              {postIt}
              {readonly}
              selected={selectedPostIt?.id === postIt.id}
              isDropTarget={dropTargetPostIt?.id === postIt.id}
              draggable={!readonly && !isStacking}
              showConnectors={!readonly &&
                canHaveConnectors(question.value) &&
                !isConnecting}
              {isConnecting}
              isConnectionTarget={connectionTargets.some(
                (target) => target.id === postIt.id,
              )}
              on:edit={updatePostIt}
              on:delete={deletePostIt}
              on:vote={voteForPostIt}
              on:unvote={unvoteForPostIt}
              on:select={selectPostIt}
              on:dragstart={handleDragStart}
              on:dragend={handleDragEnd}
              on:dragenterpostit={handleDragEnterPostIt}
              on:dragleavepostit={handleDragLeavePostIt}
              on:droponpostit={handleDropOnPostItEvent}
              on:managestack={handleManageStack}
              on:startconnection={handleStartConnection}
              on:connect={handleConnect}
            />
          {/each}

          {#if getPostItsByQuestion(question.value).length === 0}
            <div class="text-center text-gray-400 py-8">
              <p class="text-sm">Aucune idée pour l'instant</p>
              {#if !readonly}
                <button
                  aria-label={$_("domains.workingBackwards.general.ajouterUneIdE")}
                  class="btn btn-sm btn-ghost mt-2"
                  on:click={() => openAddPostItModal(question.value)}
                >
                  Ajouter une idée
                </button>
              {/if}
            </div>
          {/if}

          <!-- Loader pour l'empilement -->
          {#if isStacking}
            <div
              class="absolute inset-0 bg-white bg-opacity-75 flex-items-center justify-center-rounded-lg"
            >
              <div class="flex flex-col items-center gap-2">
                <span class="loading loading-spinner loading-md text-primary"
                ></span>
                <span class="text-sm text-gray-600">Empilement en cours...</span
                >
              </div>
            </div>
          {/if}
        </div>
      </div>
    {/each}

    <!-- Lignes de connexion -->
    <ConnectionLines
      bind:this={connectionLinesComponent}
      {postIts}
      containerElement={boardElement}
      {readonly}
      on:removeConnection={handleRemoveConnection}
    />
  </div>

  <!-- Loader pour les connexions - Version simplifiée -->
  {#if isCalculatingConnections}
    <div class="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
      <div
        class="flex items-center gap-2 bg-white rounded-full px-4 py-2 shadow-lg border"
      >
        <span class="loading loading-spinner loading-sm text-primary"></span>
        <span class="text-sm text-gray-700"
          >{$_("common.states.connecting")}</span
        >
      </div>
    </div>
  {/if}

  <!-- Bouton d'annulation de connexion -->
  {#if isConnecting}
    <div class="fixed top-4 right-4 z-50">
      <button
        aria-label={$_("domains.workingBackwards.general.annulerLaConnexion")}
        class="btn btn-error btn-sm"
        on:click={cancelConnection}
      >
        <Icon name="x-mark" size="sm" />
        Annuler la connexion
      </button>
    </div>
  {/if}
</div>

<!-- Modal d'ajout de post-it -->
{#if showAddPostItModal}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">Ajouter une idée</h3>

      <div class="mb-4">
        <div class="label">
          <span class="label-text">Question :</span>
        </div>
        <p class="text-sm text-gray-600 bg-gray-50 p-3 rounded">
          {WORKING_BACKWARDS_QUESTIONS.find(
            (q) => q.value === newPostItQuestion,
          )?.label}
        </p>
      </div>

      <div class="mb-6">
        <label class="label" for="new-postit-content">
          <span class="label-text">Votre idée :</span>
        </label>
        <textarea
          id="new-postit-content"
          bind:value={newPostItContent}
          class="textarea textarea-bordered w-full h-24"
          placeholder={$_("common.decrivezVotreIdee")}
        ></textarea>
      </div>

      <div class="modal-action">
        <button
          aria-label={$_("domains.workingBackwards.general.annulerLAjout")}
          class="btn btn-outline"
          on:click={() => (showAddPostItModal = false)}
        >
          Annuler
        </button>
        <button
          aria-label={$_("domains.workingBackwards.general.ajouterLIdE")}
          class="btn btn-primary"
          disabled={!newPostItContent.trim()}
          on:click={createPostIt}
        >
          <Icon name="plus" size="sm" />
          Ajouter
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- Menu contextuel simple pour les stacks -->
{#if showStackMenu && stackMenuParent}
  <StackMenu
    isOpen={showStackMenu}
    stackParent={stackMenuParent}
    stackChildren={stackMenuChildren}
    position={stackMenuPosition}
    {isUnstacking}
    {isReordering}
    on:close={closeStackMenu}
    on:unstack={unstackPostIt}
    on:unstackAll={unstackAll}
    on:reorder={reorderStackFromMenu}
  />
{/if}
