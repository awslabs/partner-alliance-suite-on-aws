<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import type {
    WorkingBackwardsAnalysis,
    WorkingBackwardsPostIt,
    WorkingBackwardsQuestion,
    CreateWorkingBackwardsPostItRequest,
    UpdateWorkingBackwardsPostItRequest
  } from '$lib/types/domains.types';
  import { WORKING_BACKWARDS_QUESTIONS } from '$lib/types/domains.types';
  import { workingBackwardsActions, workingBackwardsStore } from '$lib/stores/working-backwards';
  import { workingBackwardsService } from '$lib/services/working-backwards.service';
  import { WorkingBackwardsExportService } from '$lib/services/working-backwards-export.service';
  import PostItComponent from './WorkingBackwardsPostIt.svelte';
  import StackMenu from './StackMenu.svelte';
  import ConnectionLines from './ConnectionLines.svelte';
  import WorkingBackwardsExportModal from './WorkingBackwardsExportModal.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { logger } from "$lib/utils/logger";

  // Props
  export let cvpId: string;
  export let analysis: WorkingBackwardsAnalysis | null = null;
  export let readonly = true;
  export let isNewAnalysis = false;
  export let showTitle = true;
  export let showActions = true;

  // Events
  const dispatch = createEventDispatcher<{
    export: { analysis: WorkingBackwardsAnalysis };
    save: { analysis: WorkingBackwardsAnalysis };
  }>();

  // État local
  let isLoading = true;
  let deleting = false;
  let currentStep: WorkingBackwardsQuestion = isNewAnalysis ? 'customer' : (analysis?.currentStep || 'customer');
  let selectedPostIt: WorkingBackwardsPostIt | null = null;
  let draggedPostIt: WorkingBackwardsPostIt | null = null;
  let dropTargetPostIt: WorkingBackwardsPostIt | null = null;
  let showAddPostItModal = false;
  let newPostItQuestion: WorkingBackwardsQuestion = 'customer';
  let newPostItContent = '';
  let localIsNewAnalysis = isNewAnalysis;
  
  // État pour le menu contextuel simple
  let showStackMenu = false;
  let stackMenuParent: WorkingBackwardsPostIt | null = null;
  let stackMenuChildren: WorkingBackwardsPostIt[] = [];
  let stackMenuPosition = { x: 0, y: 0 };
  
  // États de loading
  let isStacking = false;
  let isUnstacking = false;
  let isReordering = false;
  
  // États de connexion
  let isConnecting = false;
  let connectingPostIt: WorkingBackwardsPostIt | null = null;
  let connectionTargets: WorkingBackwardsPostIt[] = [];
  let isCalculatingConnections = false;
  let boardElement: HTMLElement;
  let connectionLinesComponent: any;
  
  // États d'export
  let isExporting = false;
  let showExportModal = false;

  // Réactivité
  $: store = $workingBackwardsStore;
  $: postIts = store.postIts;
  $: currentAnalysis = analysis || store.currentAnalysis;
  $: error = store.error;
  $: visibleQuestions = getVisibleQuestions(currentStep, localIsNewAnalysis);
  
  // Réactivité pour mettre à jour currentStep quand l'analyse change
  $: if (currentAnalysis && !analysis) {
    currentStep = currentAnalysis.currentStep;
  }
  
  // Debug réactif
  $: if (currentAnalysis) {
    console.log('🔗 FRONTEND: ===== DONNÉES WORKING BACKWARDS =====');
    console.log('🔗 FRONTEND: Analysis:', currentAnalysis);
    console.log('🔗 FRONTEND: Nombre de post-its dans le store:', postIts.length);
    
    // Log détaillé de tous les post-its
    postIts.forEach((postIt, index) => {
      console.log(`🔗 FRONTEND: Post-it ${index + 1}:`);
      console.log(`  - ID: ${postIt.id}`);
      console.log(`  - Content: "${postIt.content}"`);
      console.log(`  - Question: ${postIt.question}`);
      console.log(`  - connectionsRight: ${JSON.stringify(postIt.connectionsRight || [])}`);
      console.log(`  - connectionsLeft: ${JSON.stringify(postIt.connectionsLeft || [])}`);
      console.log(`  - stackParentId: ${postIt.stackParentId || 'null'}`);
      console.log(`  - stackChildren: ${JSON.stringify(postIt.stackChildren || [])}`);
      console.log('  ---');
    });
    
    // Compter les connexions
    let totalRightConnections = 0;
    let totalLeftConnections = 0;
    
    postIts.forEach(postIt => {
      totalRightConnections += (postIt.connectionsRight || []).length;
      totalLeftConnections += (postIt.connectionsLeft || []).length;
    });
    
    console.log(`🔗 FRONTEND: Total connectionsRight dans le store: ${totalRightConnections}`);
    console.log(`🔗 FRONTEND: Total connectionsLeft dans le store: ${totalLeftConnections}`);
    console.log(`🔗 FRONTEND: Total connexions brutes dans le store: ${totalRightConnections + totalLeftConnections}`);
    console.log('🔗 FRONTEND: ===== FIN DONNÉES WORKING BACKWARDS =====');
  }



  // Obtenir les questions visibles selon l'étape actuelle
  function getVisibleQuestions(step: WorkingBackwardsQuestion, isNew: boolean): typeof WORKING_BACKWARDS_QUESTIONS[number][] {
    // En mode lecture seule, afficher toutes les questions qui ont des post-its
    if (readonly) {
      // Si on a des post-its, essayer de filtrer par questions avec contenu
      if (postIts && postIts.length > 0) {
        const questionsWithPostIts = new Set<string>();
        postIts.forEach(postIt => {
          questionsWithPostIts.add(postIt.question);
          // Ajouter aussi les questions des post-its connectés
          if (postIt.connectionsRight && postIt.connectionsRight.length > 0) {
            postIt.connectionsRight.forEach(targetId => {
              const targetPostIt = postIts.find(p => p.id === targetId);
              if (targetPostIt) {
                questionsWithPostIts.add(targetPostIt.question);
              }
            });
          }
          if (postIt.connectionsLeft && postIt.connectionsLeft.length > 0) {
            postIt.connectionsLeft.forEach(sourceId => {
              const sourcePostIt = postIts.find(p => p.id === sourceId);
              if (sourcePostIt) {
                questionsWithPostIts.add(sourcePostIt.question);
              }
            });
          }
        });
        
        const questionsWithContent = WORKING_BACKWARDS_QUESTIONS.filter(q => questionsWithPostIts.has(q.value));
        // Si on trouve des questions avec du contenu, les retourner, sinon retourner toutes les questions
        return questionsWithContent.length > 0 ? questionsWithContent : [...WORKING_BACKWARDS_QUESTIONS];
      } else {
        // Si pas de post-its, afficher toutes les questions
        return [...WORKING_BACKWARDS_QUESTIONS];
      }
    }
    
    // Si c'est une nouvelle analyse, afficher seulement la première colonne
    if (isNew) {
      return WORKING_BACKWARDS_QUESTIONS.slice(0, 1);
    }
    
    // Afficher toutes les colonnes jusqu'à l'étape actuelle
    const stepIndex = WORKING_BACKWARDS_QUESTIONS.findIndex(q => q.value === step);
    let visibleQuestions = WORKING_BACKWARDS_QUESTIONS.slice(0, stepIndex + 1);
    
    // S'assurer que toutes les colonnes avec des connexions sont visibles
    const allConnectedQuestions = new Set<string>();
    
    postIts.forEach(postIt => {
      allConnectedQuestions.add(postIt.question);
      if (postIt.connectionsRight && postIt.connectionsRight.length > 0) {
        postIt.connectionsRight.forEach(targetId => {
          const targetPostIt = postIts.find(p => p.id === targetId);
          if (targetPostIt) {
            allConnectedQuestions.add(targetPostIt.question);
          }
        });
      }
      if (postIt.connectionsLeft && postIt.connectionsLeft.length > 0) {
        postIt.connectionsLeft.forEach(sourceId => {
          const sourcePostIt = postIts.find(p => p.id === sourceId);
          if (sourcePostIt) {
            allConnectedQuestions.add(sourcePostIt.question);
          }
        });
      }
    });
    
    WORKING_BACKWARDS_QUESTIONS.forEach(question => {
      if (allConnectedQuestions.has(question.value) && !visibleQuestions.some(vq => vq.value === question.value)) {
        visibleQuestions.push(question);
      }
    });
    
    visibleQuestions.sort((a, b) => {
      const indexA = WORKING_BACKWARDS_QUESTIONS.findIndex(q => q.value === a.value);
      const indexB = WORKING_BACKWARDS_QUESTIONS.findIndex(q => q.value === b.value);
      return indexA - indexB;
    });
    
    return visibleQuestions;
  }

  // Obtenir les post-its d'une question (seulement les post-its de niveau racine)
  function getPostItsByQuestion(question: WorkingBackwardsQuestion): WorkingBackwardsPostIt[] {
    return postIts.filter(postIt =>
      postIt.question === question && !postIt.stackParentId
    );
  }

  // Obtenir les post-its empilés sous un post-it parent
  function getStackedPostIts(parentId: string): WorkingBackwardsPostIt[] {
    return postIts.filter(postIt => postIt.stackParentId === parentId)
      .sort((a, b) => (a.stackOrder || 0) - (b.stackOrder || 0));
  }

  // Obtenir la question suivante
  function getNextQuestion(currentQuestion: WorkingBackwardsQuestion): WorkingBackwardsQuestion | null {
    const currentIndex = WORKING_BACKWARDS_QUESTIONS.findIndex(q => q.value === currentQuestion);
    if (currentIndex >= 0 && currentIndex < WORKING_BACKWARDS_QUESTIONS.length - 1) {
      return WORKING_BACKWARDS_QUESTIONS[currentIndex + 1].value as WorkingBackwardsQuestion;
    }
    return null;
  }

  // Vérifier si un post-it peut avoir des connecteurs (pas la dernière colonne)
  function canHaveConnectors(question: WorkingBackwardsQuestion): boolean {
    return getNextQuestion(question) !== null;
  }

  // Charger les données au montage
  onMount(async () => {
    try {
      if (analysis) {
        // Si une analyse est fournie, charger ses post-its
        await workingBackwardsActions.loadPostItsByAnalysisId(analysis.id);
        currentStep = analysis.currentStep;
      } else {
        // Sinon, charger par CVP ID
        logger.debug("Chargement analyse Working Backwards pour CVP", { cvpId });
        await workingBackwardsActions.loadAnalysisByCvpId(cvpId);
        
        // Vérifier si une analyse a été trouvée
        const loadedAnalysis = store.currentAnalysis;
        if (loadedAnalysis) {
          logger.debug("Analyse trouvée", { title: loadedAnalysis.title });
          // Charger les post-its de l'analyse
          await workingBackwardsActions.loadPostItsByAnalysisId(loadedAnalysis.id);
        } else {
          logger.info("Aucune analyse trouvée pour cette CVP");
        }
      }
    } catch (error) {
      logger.error("Error occurred", error);
    } finally {
      isLoading = false;
    }
  });

  // Navigation par étapes supprimée - toutes les colonnes sont maintenant visibles

  function goToStep(step: WorkingBackwardsQuestion) {
    if (readonly) return;
    currentStep = step;
    updateAnalysisStep();
  }

  // Mettre à jour l'étape de l'analyse
  async function updateAnalysisStep() {
    if (readonly || !currentAnalysis) return;
    
    try {
      await workingBackwardsActions.updateAnalysis({
        id: currentAnalysis.id,
        currentStep: currentStep
      });
    } catch (error) {
      logger.error("Error occurred");
    }
  }

  // Supprimer l'analyse (mode lecture uniquement)
  async function handleDelete() {
    if (!readonly || !currentAnalysis) return;
    
    const confirmMessage = `Êtes-vous sûr de vouloir supprimer l'analyse Working Backwards "${currentAnalysis.title}" ?\n\nCette action supprimera définitivement :\n• Toutes les idées (post-its)\n• Toutes les connexions\n• L'analyse complète\n\nCette action est irréversible.`;
    
    if (!confirm(confirmMessage)) return;
    
    try {
      deleting = true;
      const response = await workingBackwardsService.deleteAnalysis(currentAnalysis.id);
      
      if (response.success) {
        workingBackwardsActions.resetForNewCvp();
      } else {
        throw new Error('Erreur lors de la suppression');
      }
    } catch (error) {
      logger.error("Error occurred");
      alert('Erreur lors de la suppression de l\'analyse. Veuillez réessayer.');
    } finally {
      deleting = false;
    }
  }

  // Gestion des post-its (mode édition uniquement)
  function openAddPostItModal(question: WorkingBackwardsQuestion) {
    if (readonly) return;
    newPostItQuestion = question;
    newPostItContent = '';
    showAddPostItModal = true;
  }

  async function createPostIt() {
    if (!newPostItContent.trim() || !currentAnalysis) return;

    const request: CreateWorkingBackwardsPostItRequest = {
      analysisId: currentAnalysis.id,
      content: newPostItContent.trim(),
      question: newPostItQuestion,
      position: {
        x: Math.random() * 200,
        y: Math.random() * 100
      }
    };

    const postIt = await workingBackwardsActions.createPostIt(request);
    if (postIt) {
      showAddPostItModal = false;
      newPostItContent = '';
      if (localIsNewAnalysis) {
        localIsNewAnalysis = false;
      }
    }
  }

  async function updatePostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    if (readonly) return;
    const { postIt } = event.detail;
    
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
      stackOrder: postIt.stackOrder || 0
    };
    
    if (postIt.stackParentId !== undefined && postIt.stackParentId !== null) {
      request.stackParentId = postIt.stackParentId;
    } else {
      (request as any).stackParentId = null;
    }
    
    await workingBackwardsActions.updatePostIt(request);
  }

  async function deletePostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    if (readonly) return;
    const { postIt } = event.detail;
    
    if (confirm(`Êtes-vous sûr de vouloir supprimer ce post-it ?\n\n"${postIt.content}"`)) {
      await workingBackwardsActions.deletePostIt(postIt.id);
    }
  }

  async function voteForPostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    if (readonly) return;
    const { postIt } = event.detail;
    await workingBackwardsActions.voteForPostIt(postIt.id);
  }

  async function unvoteForPostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    if (readonly) return;
    const { postIt } = event.detail;
    await workingBackwardsActions.unvoteForPostIt(postIt.id);
  }

  function selectPostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    if (readonly) return;
    const { postIt } = event.detail;
    selectedPostIt = selectedPostIt?.id === postIt.id ? null : postIt;
  }

  // Gestion du drag & drop (mode édition uniquement)
  function handleDragStart(event: CustomEvent<{ postIt: WorkingBackwardsPostIt; event: DragEvent }>) {
    if (readonly) return;
    draggedPostIt = event.detail.postIt;
    if (event.detail.event.dataTransfer) {
      event.detail.event.dataTransfer.effectAllowed = 'move';
    }
  }

  function handleDragEnd() {
    draggedPostIt = null;
    dropTargetPostIt = null;
  }

  function handleDragEnterPostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    if (readonly) return;
    const { postIt } = event.detail;
    if (draggedPostIt && draggedPostIt.id !== postIt.id && draggedPostIt.question === postIt.question) {
      dropTargetPostIt = postIt;
    }
  }

  function handleDragLeavePostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    if (readonly) return;
    const { postIt } = event.detail;
    if (dropTargetPostIt?.id === postIt.id) {
      dropTargetPostIt = null;
    }
  }

  function handleDropOnPostItEvent(event: CustomEvent<{ postIt: WorkingBackwardsPostIt; event: DragEvent }>) {
    if (readonly) return;
    handleDropOnPostIt(event.detail.event, event.detail.postIt);
  }

  function handleDrop(event: DragEvent, targetQuestion: WorkingBackwardsQuestion) {
    if (readonly) return;
    event.preventDefault();
    dropTargetPostIt = null;
    
    if (draggedPostIt && draggedPostIt.question !== targetQuestion) {
      updatePostIt({
        detail: {
          postIt: {
            ...draggedPostIt,
            question: targetQuestion
          }
        }
      } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
    }
  }

  function handleDropOnPostIt(event: DragEvent, targetPostIt: WorkingBackwardsPostIt) {
    if (readonly) return;
    event.preventDefault();
    event.stopPropagation();
    dropTargetPostIt = null;
    
    if (draggedPostIt && draggedPostIt.id !== targetPostIt.id && draggedPostIt.question === targetPostIt.question) {
      stackPostIt(draggedPostIt, targetPostIt);
    }
  }

  // Fonction pour empiler un post-it sur un autre (mode édition uniquement)
  async function stackPostIt(postItToStack: WorkingBackwardsPostIt, targetPostIt: WorkingBackwardsPostIt) {
    if (readonly) return;
    
    isStacking = true;
    try {
      const targetIsAlreadyParent = targetPostIt.stackChildren && targetPostIt.stackChildren.length > 0;
      
      if (targetIsAlreadyParent) {
        const existingChildren = targetPostIt.stackChildren || [];
        const newStackOrder = existingChildren.length;
        
        const updatedPostItToStack: WorkingBackwardsPostIt = {
          ...postItToStack,
          stackParentId: targetPostIt.id,
          stackOrder: newStackOrder,
          stackChildren: postItToStack.stackChildren || [],
          connectionsRight: postItToStack.connectionsRight || [],
          connectionsLeft: postItToStack.connectionsLeft || []
        };

        await updatePostIt({
          detail: { postIt: updatedPostItToStack }
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

        const updatedTargetPostIt: WorkingBackwardsPostIt = {
          ...targetPostIt,
          stackChildren: [...existingChildren, postItToStack.id],
          connectionsRight: targetPostIt.connectionsRight || [],
          connectionsLeft: targetPostIt.connectionsLeft || []
        };

        await updatePostIt({
          detail: { postIt: updatedTargetPostIt }
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      } else {
        const updatedTargetPostIt: WorkingBackwardsPostIt = {
          ...targetPostIt,
          stackParentId: postItToStack.id,
          stackOrder: 0,
          stackChildren: targetPostIt.stackChildren || [],
          connectionsRight: targetPostIt.connectionsRight || [],
          connectionsLeft: targetPostIt.connectionsLeft || []
        };

        await updatePostIt({
          detail: { postIt: updatedTargetPostIt }
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

        const updatedPostItToStack: WorkingBackwardsPostIt = {
          ...postItToStack,
          stackParentId: null as any,
          stackOrder: 0,
          stackChildren: [targetPostIt.id],
          connectionsRight: postItToStack.connectionsRight || [],
          connectionsLeft: postItToStack.connectionsLeft || []
        };

        await updatePostIt({
          detail: { postIt: updatedPostItToStack }
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      }
    } catch (error) {
      logger.error("Error occurred");
    } finally {
      isStacking = false;
    }
  }

  // Gestion des connexions (mode édition uniquement)
  function handleStartConnection(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    if (readonly) return;
    const { postIt } = event.detail;
    isConnecting = true;
    connectingPostIt = postIt;
    
    const nextQuestion = getNextQuestion(postIt.question);
    if (nextQuestion) {
      connectionTargets = getPostItsByQuestion(nextQuestion);
    }
  }

  async function handleConnect(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    if (readonly) return;
    const { postIt: targetPostIt } = event.detail;
    
    if (!connectingPostIt) return;
    
    const existingRightConnections = connectingPostIt.connectionsRight || [];
    const existingLeftConnections = targetPostIt.connectionsLeft || [];
    
    if (existingRightConnections.includes(targetPostIt.id)) {
      const notification = document.createElement('div');
      notification.className = 'fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-warning text-warning-content px-4 py-2 rounded-lg shadow-lg';
      notification.innerHTML = `
        <div class="flex items-center gap-2">
          <Icon name="error" className="w-5 h-5" />
          <span>Cette connexion existe déjà</span>
        </div>
      `;
      document.body.appendChild(notification);
      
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
    
    isCalculatingConnections = true;
    
    try {
      const updatedSourcePostIt: WorkingBackwardsPostIt = {
        ...connectingPostIt,
        connectionsRight: [...existingRightConnections, targetPostIt.id]
      };
      
      const updatedTargetPostIt: WorkingBackwardsPostIt = {
        ...targetPostIt,
        connectionsLeft: [...existingLeftConnections, connectingPostIt.id]
      };
      
      await updatePostIt({ detail: { postIt: updatedSourcePostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      await updatePostIt({ detail: { postIt: updatedTargetPostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
    } catch (error) {
      logger.error("Error occurred", error);
    } finally {
      isConnecting = false;
      connectingPostIt = null;
      connectionTargets = [];
      isCalculatingConnections = false;
    }
  }

  function cancelConnection() {
    isConnecting = false;
    connectingPostIt = null;
    connectionTargets = [];
  }

  // Supprimer une connexion
  async function handleRemoveConnection(event: CustomEvent<{ sourceId: string; targetId: string }>) {
    if (readonly) return;
    const { sourceId, targetId } = event.detail;
    
    isCalculatingConnections = true;
    
    try {
      const sourcePostIt = postIts.find(p => p.id === sourceId);
      const targetPostIt = postIts.find(p => p.id === targetId);
      
      if (!sourcePostIt || !targetPostIt) return;
      
      const updatedSourcePostIt: WorkingBackwardsPostIt = {
        ...sourcePostIt,
        connectionsRight: (sourcePostIt.connectionsRight || []).filter(id => id !== targetId)
      };
      
      const updatedTargetPostIt: WorkingBackwardsPostIt = {
        ...targetPostIt,
        connectionsLeft: (targetPostIt.connectionsLeft || []).filter(id => id !== sourceId)
      };
      
      await updatePostIt({ detail: { postIt: updatedSourcePostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      await updatePostIt({ detail: { postIt: updatedTargetPostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
    } catch (error) {
      logger.error("Error occurred", error);
    } finally {
      isCalculatingConnections = false;
    }
  }

  // Gestion du menu contextuel de stack
  function handleManageStack(event: CustomEvent<{ postIt: WorkingBackwardsPostIt; event?: MouseEvent }>) {
    if (readonly) return;
    
    const { postIt, event: mouseEvent } = event.detail;
    
    if (mouseEvent) {
      stackMenuPosition = { x: mouseEvent.clientX + 10, y: mouseEvent.clientY };
    } else {
      stackMenuPosition = { x: 300, y: 200 };
    }
    
    stackMenuParent = postIt;
    stackMenuChildren = getStackedPostIts(postIt.id);
    showStackMenu = true;
  }

  function closeStackMenu() {
    showStackMenu = false;
    stackMenuParent = null;
    stackMenuChildren = [];
  }

  // Dépiler un post-it spécifique
  async function unstackPostIt(event: CustomEvent<{ postItId: string }>) {
    if (readonly) return;
    const { postItId } = event.detail;
    
    isUnstacking = true;
    try {
      const postItToUnstack = postIts.find(p => p.id === postItId);
      if (!postItToUnstack) return;

      const updatedPostIt: WorkingBackwardsPostIt = {
        ...postItToUnstack,
        stackParentId: null as any,
        stackOrder: 0,
        position: {
          x: (postItToUnstack.position?.x || 0) + 50,
          y: (postItToUnstack.position?.y || 0) + 50
        }
      };

      await updatePostIt({ detail: { postIt: updatedPostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      
      const parentPostIt = postIts.find(p => p.id === postItToUnstack.stackParentId);
      if (parentPostIt) {
        const remainingChildren = (parentPostIt.stackChildren || []).filter(id => id !== postItId);
        
        if (remainingChildren.length === 0) {
          closeStackMenu();
          const simpleParent: WorkingBackwardsPostIt = {
            ...parentPostIt,
            stackChildren: [],
            stackOrder: 0
          };
          await updatePostIt({ detail: { postIt: simpleParent } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
          await workingBackwardsActions.loadPostItsByAnalysisId(currentAnalysis!.id);
        } else {
          const updatedParent: WorkingBackwardsPostIt = {
            ...parentPostIt,
            stackChildren: remainingChildren
          };
          await updatePostIt({ detail: { postIt: updatedParent } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
        }
      }

      await workingBackwardsActions.loadPostItsByAnalysisId(currentAnalysis!.id);
    } catch (error) {
      logger.error("Error occurred", error);
    } finally {
      isUnstacking = false;
    }
  }

  // Dépiler tous les post-its d'une stack
  async function unstackAll(event: CustomEvent<{ parentId: string }>) {
    if (readonly) return;
    const { parentId } = event.detail;
    
    isUnstacking = true;
    try {
      const stackedPostIts = getStackedPostIts(parentId);
      
      for (let i = 0; i < stackedPostIts.length; i++) {
        const postIt = stackedPostIts[i];
        const updatedPostIt: WorkingBackwardsPostIt = {
          ...postIt,
          stackParentId: null as any,
          stackOrder: 0,
          position: {
            x: (postIt.position?.x || 0) + (i + 1) * 30,
            y: (postIt.position?.y || 0) + (i + 1) * 30
          }
        };

        await updatePostIt({ detail: { postIt: updatedPostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      }

      const parentPostIt = postIts.find(p => p.id === parentId);
      if (parentPostIt) {
        const simpleParent: WorkingBackwardsPostIt = {
          ...parentPostIt,
          stackChildren: [],
          stackOrder: 0
        };

        await updatePostIt({ detail: { postIt: simpleParent } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
        closeStackMenu();
      }

      await workingBackwardsActions.loadPostItsByAnalysisId(currentAnalysis!.id);
    } catch (error) {
      logger.error("Error occurred", error);
    } finally {
      isUnstacking = false;
    }
  }

  // Réorganiser les post-its dans une stack
  async function reorderStackFromMenu(event: CustomEvent<{ parentId: string; newOrder: WorkingBackwardsPostIt[] }>) {
    if (readonly) return;
    const { parentId, newOrder } = event.detail;
    
    isReordering = true;
    try {
      for (const postIt of newOrder) {
        await updatePostIt({ detail: { postIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      }
      
      if (stackMenuParent) {
        const newParent = newOrder.find(p => !p.stackParentId);
        if (newParent) {
          stackMenuParent = newParent;
          stackMenuChildren = newOrder.filter(p => p.stackParentId === newParent.id)
            .sort((a, b) => (a.stackOrder || 0) - (b.stackOrder || 0));
        }
      }
      
      await workingBackwardsActions.loadPostItsByAnalysisId(currentAnalysis!.id);
    } catch (error) {
      logger.error("Error occurred", error);
    } finally {
      isReordering = false;
    }
  }

  function handleDragOver(event: DragEvent) {
    if (readonly) return;
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  // Export
  function handleExport() {
    if (currentAnalysis) {
      dispatch('export', { analysis: currentAnalysis });
    }
  }

  // Export PPTX
  function handleExportPptx() {
    if (!currentAnalysis) return;
    showExportModal = true;
  }

  // Gérer la fermeture du modal d'export
  function handleExportModalClose() {
    showExportModal = false;
  }

  // Gérer la confirmation d'export
  function handleExportSuccess(event: CustomEvent<{ fileName: string }>) {
    const { fileName } = event.detail;
    logger.info('Export PPTX réussi', { fileName });
    
    // Optionnel: afficher une notification de succès
    const notification = document.createElement('div');
    notification.className = 'fixed top-4 right-4 z-50 bg-success text-success-content px-4 py-3 rounded-lg shadow-lg';
    notification.innerHTML = `
      <div class="flex items-center gap-2">
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
        </svg>
        <span>Fichier PPTX téléchargé avec succès</span>
      </div>
    `;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 5000);
  }
</script>

<!-- BOARD LAYOUT - Design basé sur WorkingBackwardsBoard -->
<div class="w-full h-full bg-gray-50 p-6 min-h-[600px]">


  {#if isLoading}
    <!-- État de chargement -->
    <div class="flex flex-col items-center justify-center h-96">
      <span class="loading loading-spinner loading-lg"></span>
      <p class="mt-4 text-base-content/70">Chargement de l'analyse Working Backwards...</p>
    </div>
  {:else if error}
    <!-- État d'erreur -->
    <div class="flex flex-col items-center justify-center h-96">
      <div class="alert alert-error max-w-md">
        <Icon name="error" size="lg" />
        <div>
          <h3 class="font-bold">Erreur de chargement</h3>
          <div class="text-xs">{error}</div>
        </div>
      </div>
    </div>
  {:else if currentAnalysis}
    <!-- Header avec titre et actions -->
    {#if showTitle && readonly}
      <div class="mb-8">
        <div class="flex justify-between items-start">
          <div class="flex-1">
            <h2 class="text-xl font-semibold text-gray-900 mb-2">
              Analyse Working Backwards
            </h2>
            <p class="text-gray-600 text-sm mb-4">
              Structurez votre réflexion avec la méthodologie Working Backwards pour définir clairement votre proposition de valeur.
            </p>
          </div>
          
          {#if showActions}
            <div class="flex items-center gap-2 ml-4">
              <button
                class="btn btn-sm btn-primary"
                on:click={handleExportPptx}
                disabled={!currentAnalysis}
                title="Exporter en PowerPoint"
              >
                <Icon name="download" size="sm" />
                Exporter PPTX
              </button>
              <a
                href="/dashboard/cvp/{cvpId}/working-backwards"
                class="btn btn-sm btn-outline"
              >
                <Icon name="edit" size="sm" />
                Modifier
              </a>
              <button
                class="btn btn-sm btn-error"
                on:click={handleDelete}
                disabled={deleting}
              >
                {#if deleting}
                  <span class="loading loading-spinner loading-xs"></span>
                {:else}
                  <Icon name="trash" size="sm" />
                {/if}
                Supprimer
              </button>
            </div>
          {/if}
        </div>
        
        <div>
          {#if currentAnalysis.description}
            <p class="text-sm text-gray-600 mb-2">{currentAnalysis.description}</p>
          {/if}
          <div>
            <span class="text-xs text-gray-500">
              Dernière modification : {new Date(currentAnalysis.updatedAt).toLocaleDateString('fr-FR')}
            </span>
          </div>
        </div>
      </div>
    {/if}

    <!-- Header avec navigation (mode édition) -->
    {#if !readonly}
      <div class="mb-8">
        <div class="flex justify-between items-center mb-4">
          <div>
            <!-- Titre et description supprimés car remontés dans la CVP -->
          </div>
          
          <div class="flex items-center gap-3">
            <!-- Navigation supprimée - toutes les colonnes sont maintenant visibles -->
          </div>
        </div>
      </div>
    {/if}

    <!-- Board avec colonnes -->
    <div class="flex gap-6 overflow-x-auto pb-4 relative" bind:this={boardElement}>
      {#each visibleQuestions as question}
        <div
          class="flex-shrink-0 w-80 bg-white rounded-lg shadow-sm border p-4"
          role="region"
          aria-label="Zone de dépôt pour {question.label}"
          on:drop={(e) => handleDrop(e, question.value)}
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
                  class="btn btn-sm btn-ghost btn-circle"
                  on:click={() => openAddPostItModal(question.value)}
                  title="Ajouter un post-it"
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
                showConnectors={!readonly && canHaveConnectors(question.value) && !isConnecting}
                {isConnecting}
                isConnectionTarget={connectionTargets.some(target => target.id === postIt.id)}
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
              <div class="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center rounded-lg">
                <div class="flex flex-col items-center gap-2">
                  <span class="loading loading-spinner loading-md text-primary"></span>
                  <span class="text-sm text-gray-600">Empilement en cours...</span>
                </div>
              </div>
            {/if}
          </div>
        </div>
      {/each}
      
      <!-- Lignes de connexion -->
      <ConnectionLines
        bind:this={connectionLinesComponent}
        postIts={postIts}
        containerElement={boardElement}
        {readonly}
        on:removeConnection={handleRemoveConnection}
      />
    </div>

    <!-- Loader pour les connexions -->
    {#if isCalculatingConnections}
      <div class="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
        <div class="flex items-center gap-2 bg-white rounded-full px-4 py-2 shadow-lg border">
          <span class="loading loading-spinner loading-sm text-primary"></span>
          <span class="text-sm text-gray-700">Connexion...</span>
        </div>
      </div>
    {/if}

    <!-- Bouton d'annulation de connexion -->
    {#if isConnecting}
      <div class="fixed top-4 right-4 z-50">
        <button
          class="btn btn-error btn-sm"
          on:click={cancelConnection}
        >
          <Icon name="x-mark" size="sm" />
          Annuler la connexion
        </button>
      </div>
    {/if}
  {:else}
    <!-- AUCUNE ANALYSE -->
    <div class="space-y-6">
      {#if showTitle}
        <div>
          <h2 class="text-xl font-semibold text-gray-900 mb-2">
            Analyse Working Backwards
          </h2>
          <p class="text-gray-600 text-sm mb-4">
            Structurez votre réflexion avec la méthodologie Working Backwards pour définir clairement votre proposition de valeur.
          </p>
        </div>
      {/if}
      
      <div class="text-center py-12">
        <Icon name="lightbulb" size="xl" className="mx-auto text-gray-300 mb-4" />
        <h3 class="text-lg font-medium text-gray-900 mb-2">
          Aucune analyse Working Backwards
        </h3>
        <p class="text-gray-600 mb-6">
          Créez une analyse Working Backwards pour structurer votre réflexion sur cette CVP.
        </p>
        <a
          href="/dashboard/cvp/{cvpId}/working-backwards"
          class="btn btn-primary shadow-none"
        >
          <Icon name="plus" size="sm" />
          Créer une analyse
        </a>
      </div>
    </div>
  {/if}
</div>

<!-- Modal d'ajout de post-it -->
{#if showAddPostItModal && !readonly}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">
        Ajouter une idée
      </h3>
      
      <div class="mb-4">
        <div class="label">
          <span class="label-text">Question :</span>
        </div>
        <p class="text-sm text-gray-600 bg-gray-50 p-3 rounded">
          {WORKING_BACKWARDS_QUESTIONS.find(q => q.value === newPostItQuestion)?.label}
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
          placeholder="Décrivez votre idée..."
        ></textarea>
      </div>

      <div class="modal-action">
        <button class="btn btn-outline" on:click={() => showAddPostItModal = false}>
          Annuler
        </button>
        <button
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
{#if showStackMenu && stackMenuParent && !readonly}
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

<!-- Modal d'export PPTX -->
<WorkingBackwardsExportModal
  isOpen={showExportModal}
  analysis={currentAnalysis}
  postIts={postIts}
  {cvpId}
  on:close={handleExportModalClose}
  on:exported={handleExportSuccess}
/>