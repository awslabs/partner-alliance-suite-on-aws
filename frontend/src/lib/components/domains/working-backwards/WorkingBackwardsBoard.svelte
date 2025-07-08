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
  import PostItComponent from './WorkingBackwardsPostIt.svelte';
  import StackModal from './StackModal.svelte';
  import StackMenu from './StackMenu.svelte';
  import ConnectionLines from './ConnectionLines.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Props
  export let analysis: WorkingBackwardsAnalysis;
  export let readonly = false;
  export let isNewAnalysis = false;

  // Events
  const dispatch = createEventDispatcher<{
    export: { analysis: WorkingBackwardsAnalysis };
    save: { analysis: WorkingBackwardsAnalysis };
  }>();

  // État local
  let currentStep: WorkingBackwardsQuestion = isNewAnalysis ? 'customer' : analysis.currentStep;
  let selectedPostIt: WorkingBackwardsPostIt | null = null;
  let draggedPostIt: WorkingBackwardsPostIt | null = null;
  let dropTargetPostIt: WorkingBackwardsPostIt | null = null;
  let showAddPostItModal = false;
  let newPostItQuestion: WorkingBackwardsQuestion = 'customer';
  let newPostItContent = '';
  let localIsNewAnalysis = isNewAnalysis;
  
  // État pour le modal de gestion des stacks
  let showStackModal = false;
  let stackModalParent: WorkingBackwardsPostIt | null = null;
  let stackModalChildren: WorkingBackwardsPostIt[] = [];
  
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

  // Réactivité
  $: store = $workingBackwardsStore;
  $: postIts = store.postIts;
  $: visibleQuestions = getVisibleQuestions(currentStep, localIsNewAnalysis);

  // Obtenir les questions visibles selon l'étape actuelle
  function getVisibleQuestions(step: WorkingBackwardsQuestion, isNew: boolean): typeof WORKING_BACKWARDS_QUESTIONS[number][] {
    // Si c'est une nouvelle analyse, afficher seulement la première colonne
    if (isNew) {
      return WORKING_BACKWARDS_QUESTIONS.slice(0, 1);
    }
    
    // Afficher toutes les colonnes jusqu'à l'étape actuelle
    const stepIndex = WORKING_BACKWARDS_QUESTIONS.findIndex(q => q.value === step);
    let visibleQuestions = WORKING_BACKWARDS_QUESTIONS.slice(0, stepIndex + 1);
    
    // S'assurer que toutes les colonnes avec des connexions sont visibles
    // Parcourir tous les post-its pour trouver les connexions
    const allConnectedQuestions = new Set<string>();
    
    postIts.forEach(postIt => {
      // Ajouter la question du post-it actuel
      allConnectedQuestions.add(postIt.question);
      
      // Si le post-it a des connexions vers la droite, ajouter les questions des post-its connectés
      if (postIt.connectionsRight && postIt.connectionsRight.length > 0) {
        postIt.connectionsRight.forEach(targetId => {
          const targetPostIt = postIts.find(p => p.id === targetId);
          if (targetPostIt) {
            allConnectedQuestions.add(targetPostIt.question);
          }
        });
      }
      
      // Si le post-it a des connexions vers la gauche, ajouter les questions des post-its connectés
      if (postIt.connectionsLeft && postIt.connectionsLeft.length > 0) {
        postIt.connectionsLeft.forEach(sourceId => {
          const sourcePostIt = postIts.find(p => p.id === sourceId);
          if (sourcePostIt) {
            allConnectedQuestions.add(sourcePostIt.question);
          }
        });
      }
    });
    
    // Ajouter toutes les questions connectées à la liste des questions visibles
    WORKING_BACKWARDS_QUESTIONS.forEach(question => {
      if (allConnectedQuestions.has(question.value) && !visibleQuestions.some(vq => vq.value === question.value)) {
        visibleQuestions.push(question);
      }
    });
    
    // Trier les questions visibles selon leur ordre original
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

  // Navigation entre les étapes
  function goToNextStep() {
    const currentIndex = WORKING_BACKWARDS_QUESTIONS.findIndex(q => q.value === currentStep);
    if (currentIndex < WORKING_BACKWARDS_QUESTIONS.length - 1) {
      currentStep = WORKING_BACKWARDS_QUESTIONS[currentIndex + 1].value as WorkingBackwardsQuestion;
      updateAnalysisStep();
    }
  }

  function goToPreviousStep() {
    const currentIndex = WORKING_BACKWARDS_QUESTIONS.findIndex(q => q.value === currentStep);
    if (currentIndex > 0) {
      currentStep = WORKING_BACKWARDS_QUESTIONS[currentIndex - 1].value as WorkingBackwardsQuestion;
      updateAnalysisStep();
    }
  }

  function goToStep(step: WorkingBackwardsQuestion) {
    currentStep = step;
    updateAnalysisStep();
  }

  // Mettre à jour l'étape de l'analyse
  async function updateAnalysisStep() {
    if (readonly) return;
    
    try {
      await workingBackwardsActions.updateAnalysis({
        id: analysis.id,
        currentStep: currentStep
      });
    } catch (error) {
      console.error('Erreur lors de la mise à jour de l\'étape:', error);
    }
  }

  // Gestion des post-its
  function openAddPostItModal(question: WorkingBackwardsQuestion) {
    if (readonly) return;
    newPostItQuestion = question;
    newPostItContent = '';
    showAddPostItModal = true;
  }

  async function createPostIt() {
    if (!newPostItContent.trim()) return;

    const request: CreateWorkingBackwardsPostItRequest = {
      analysisId: analysis.id,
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
      // Marquer l'analyse comme non-nouvelle après le premier post-it
      if (localIsNewAnalysis) {
        localIsNewAnalysis = false;
      }
    }
  }

  async function updatePostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    
    console.log('🔄 Préparation mise à jour post-it:', postIt);
    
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
      stackOrder: postIt.stackOrder || 0
    };
    
    // Forcer l'inclusion de stackParentId même si null/undefined
    if (postIt.stackParentId !== undefined && postIt.stackParentId !== null) {
      request.stackParentId = postIt.stackParentId;
    } else {
      // Explicitement inclure null pour déclencher la suppression côté backend
      (request as any).stackParentId = null;
    }
    
    console.log('🔍 Détail stackParentId dans la requête:', {
      stackParentId: request.stackParentId,
      stackParentIdType: typeof request.stackParentId,
      stackParentIdIsNull: request.stackParentId === null,
      hasStackParentIdProperty: 'stackParentId' in request
    });

    console.log('📤 Requête de mise à jour:', request);
    
    await workingBackwardsActions.updatePostIt(request);
  }

  async function deletePostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    
    if (confirm(`Êtes-vous sûr de vouloir supprimer ce post-it ?\n\n"${postIt.content}"`)) {
      await workingBackwardsActions.deletePostIt(postIt.id);
    }
  }

  async function voteForPostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    await workingBackwardsActions.voteForPostIt(postIt.id);
  }

  async function unvoteForPostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    await workingBackwardsActions.unvoteForPostIt(postIt.id);
  }

  function selectPostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    selectedPostIt = selectedPostIt?.id === postIt.id ? null : postIt;
  }

  // Gestion du drag & drop
  function handleDragStart(event: CustomEvent<{ postIt: WorkingBackwardsPostIt; event: DragEvent }>) {
    draggedPostIt = event.detail.postIt;
    if (event.detail.event.dataTransfer) {
      event.detail.event.dataTransfer.effectAllowed = 'move';
    }
  }

  function handleDragEnd() {
    draggedPostIt = null;
    dropTargetPostIt = null;
  }

  // Gestion des événements d'empilement
  function handleDragEnterPostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    if (draggedPostIt && draggedPostIt.id !== postIt.id && draggedPostIt.question === postIt.question) {
      dropTargetPostIt = postIt;
    }
  }

  function handleDragLeavePostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    if (dropTargetPostIt?.id === postIt.id) {
      dropTargetPostIt = null;
    }
  }

  function handleDropOnPostItEvent(event: CustomEvent<{ postIt: WorkingBackwardsPostIt; event: DragEvent }>) {
    handleDropOnPostIt(event.detail.event, event.detail.postIt);
  }

  function handleDrop(event: DragEvent, targetQuestion: WorkingBackwardsQuestion) {
    event.preventDefault();
    dropTargetPostIt = null;
    
    if (draggedPostIt && draggedPostIt.question !== targetQuestion) {
      // Déplacer le post-it vers une nouvelle question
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

  // Nouvelle fonction pour gérer le drop sur un post-it (empilement)
  function handleDropOnPostIt(event: DragEvent, targetPostIt: WorkingBackwardsPostIt) {
    event.preventDefault();
    event.stopPropagation();
    dropTargetPostIt = null;
    
    if (draggedPostIt && draggedPostIt.id !== targetPostIt.id && draggedPostIt.question === targetPostIt.question) {
      // Empiler le post-it glissé sur le post-it cible
      stackPostIt(draggedPostIt, targetPostIt);
    }
  }

  // Fonction pour empiler un post-it sur un autre
  async function stackPostIt(postItToStack: WorkingBackwardsPostIt, targetPostIt: WorkingBackwardsPostIt) {
    console.log('🔄 Début empilement:', {
      postItToStack: postItToStack.id,
      targetPostIt: targetPostIt.id,
      targetIsAlreadyParent: targetPostIt.stackChildren && targetPostIt.stackChildren.length > 0
    });

    isStacking = true;
    try {
      // Vérifier si le post-it cible est déjà un parent (a des enfants)
      const targetIsAlreadyParent = targetPostIt.stackChildren && targetPostIt.stackChildren.length > 0;
      
      if (targetIsAlreadyParent) {
        console.log('📚 Ajout à une pile existante - le post-it cible reste parent');
        
        // Le post-it cible reste le parent, on ajoute juste le post-it glissé comme enfant
        const existingChildren = targetPostIt.stackChildren || [];
        const newStackOrder = existingChildren.length; // Nouvel ordre = nombre d'enfants existants
        
        console.log('📋 Enfants existants:', existingChildren);
        console.log('🔢 Nouvel ordre pour le post-it ajouté:', newStackOrder);
        
        // 1. Transformer le post-it glissé en enfant
        const updatedPostItToStack: WorkingBackwardsPostIt = {
          ...postItToStack,
          stackParentId: targetPostIt.id,
          stackOrder: newStackOrder,
          // S'assurer que toutes les propriétés de stacking existent
          stackChildren: postItToStack.stackChildren || [],
          connectionsRight: postItToStack.connectionsRight || [],
          connectionsLeft: postItToStack.connectionsLeft || []
        };

        await updatePostIt({
          detail: {
            postIt: updatedPostItToStack
          }
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

        // 2. Mettre à jour le parent avec le nouvel enfant
        const updatedTargetPostIt: WorkingBackwardsPostIt = {
          ...targetPostIt,
          stackChildren: [...existingChildren, postItToStack.id], // Ajouter le nouvel enfant
          // S'assurer que toutes les propriétés de stacking existent
          connectionsRight: targetPostIt.connectionsRight || [],
          connectionsLeft: targetPostIt.connectionsLeft || []
        };

        await updatePostIt({
          detail: {
            postIt: updatedTargetPostIt
          }
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

        console.log('✅ Post-it ajouté à la pile existante avec succès');
      } else {
        console.log('📊 Création d\'une nouvelle pile - le post-it glissé devient parent');

        // Logique originale : créer une nouvelle pile
        // 1. Transformer le post-it cible en enfant du post-it glissé
        const updatedTargetPostIt: WorkingBackwardsPostIt = {
          ...targetPostIt,
          stackParentId: postItToStack.id,
          stackOrder: 0, // Premier enfant
          // S'assurer que toutes les propriétés de stacking existent
          stackChildren: targetPostIt.stackChildren || [],
          connectionsRight: targetPostIt.connectionsRight || [],
          connectionsLeft: targetPostIt.connectionsLeft || []
        };

        await updatePostIt({
          detail: {
            postIt: updatedTargetPostIt
          }
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

        // 2. Transformer le post-it glissé en parent avec le post-it cible comme enfant
        const updatedPostItToStack: WorkingBackwardsPostIt = {
          ...postItToStack,
          stackParentId: null as any, // Le parent n'a pas de parent
          stackOrder: 0,
          stackChildren: [targetPostIt.id], // Le post-it cible devient son enfant
          // S'assurer que toutes les propriétés de stacking existent
          connectionsRight: postItToStack.connectionsRight || [],
          connectionsLeft: postItToStack.connectionsLeft || []
        };

        await updatePostIt({
          detail: {
            postIt: updatedPostItToStack
          }
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

        console.log('✅ Nouvelle pile créée avec succès - le post-it glissé est maintenant le parent');
      }
    } catch (error) {
      console.error('❌ Erreur lors de l\'empilement:', error);
      throw error;
    } finally {
      isStacking = false;
    }
  }

  // Gestion du modal de stack (clic sur le badge ou bouton détails)
  function handleManageStack(event: CustomEvent<{ postIt: WorkingBackwardsPostIt; event?: MouseEvent }>) {
    console.log('🎯 handleManageStack appelé !', event.detail);
    
    const { postIt, event: mouseEvent } = event.detail;
    
    // Obtenir la position de la souris pour le menu contextuel
    if (mouseEvent) {
      // Utiliser la position de la souris si disponible
      stackMenuPosition = { x: mouseEvent.clientX + 10, y: mouseEvent.clientY };
      console.log('📍 Position souris:', stackMenuPosition);
    } else {
      // Position par défaut si pas d'événement souris
      stackMenuPosition = { x: 300, y: 200 };
      console.log('📍 Position par défaut:', stackMenuPosition);
    }
    
    stackMenuParent = postIt;
    stackMenuChildren = getStackedPostIts(postIt.id);
    showStackMenu = true;
    
    console.log('✅ Menu contextuel ouvert !', {
      parentId: postIt.id,
      childrenCount: stackMenuChildren.length,
      showStackMenu
    });
  }

  function closeStackModal() {
    showStackModal = false;
    stackModalParent = null;
    stackModalChildren = [];
  }

  function closeStackMenu() {
    showStackMenu = false;
    stackMenuParent = null;
    stackMenuChildren = [];
  }

  // Ouvrir le modal détaillé depuis le menu
  function expandStackView(event: CustomEvent<{ parentId: string }>) {
    const { parentId } = event.detail;
    const parent = postIts.find(p => p.id === parentId);
    if (parent) {
      stackModalParent = parent;
      stackModalChildren = getStackedPostIts(parentId);
      showStackModal = true;
      closeStackMenu();
    }
  }

  // Réorganiser les post-its dans une stack (depuis le menu contextuel)
  async function reorderStackFromMenu(event: CustomEvent<{ parentId: string; newOrder: WorkingBackwardsPostIt[] }>) {
    const { parentId, newOrder } = event.detail;
    
    console.log('🔄 Réorganisation depuis le menu contextuel:', {
      parentId,
      newOrder: newOrder.map(p => ({ id: p.id, content: p.content, stackOrder: p.stackOrder, isParent: !p.stackParentId }))
    });
    
    isReordering = true;
    try {
      // Mettre à jour chaque post-it avec son nouvel ordre
      for (const postIt of newOrder) {
        await updatePostIt({
          detail: { postIt }
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      }
      
      // Mettre à jour l'état local du menu
      if (stackMenuParent) {
        // Trouver le nouveau parent (celui sans stackParentId)
        const newParent = newOrder.find(p => !p.stackParentId);
        if (newParent) {
          stackMenuParent = newParent;
          stackMenuChildren = newOrder.filter(p => p.stackParentId === newParent.id)
            .sort((a, b) => (a.stackOrder || 0) - (b.stackOrder || 0));
        }
      }
      
      // Recharger les données pour refléter les changements
      await workingBackwardsActions.loadPostItsByAnalysisId(analysis.id);
      
      console.log('✅ Réorganisation terminée avec succès');
    } catch (error) {
      console.error('❌ Erreur lors de la réorganisation:', error);
    } finally {
      isReordering = false;
    }
  }

  // Réorganiser les post-its dans une stack (depuis le modal)
  async function reorderStack(event: CustomEvent<{ parentId: string; newOrder: WorkingBackwardsPostIt[] }>) {
    const { parentId, newOrder } = event.detail;
    
    isReordering = true;
    try {
      // Mettre à jour chaque post-it avec son nouvel ordre
      for (const postIt of newOrder) {
        await updatePostIt({
          detail: { postIt }
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      }
      
      // Recharger les données pour refléter les changements
      stackModalChildren = getStackedPostIts(parentId);
    } catch (error) {
      console.error('Erreur lors de la réorganisation:', error);
    } finally {
      isReordering = false;
    }
  }

  // Dépiler un post-it spécifique (utilisé par le menu ET le modal)
  async function unstackPostIt(event: CustomEvent<{ postItId: string }>) {
    console.log('🔥 WorkingBackwardsBoard: unstackPostIt reçu !', event.detail);
    const { postItId } = event.detail;
    
    isUnstacking = true;
    try {
      const postItToUnstack = postIts.find(p => p.id === postItId);
      if (!postItToUnstack) return;

      console.log('🔄 Dépilage post-it:', postItId);

      // Retirer le post-it de la pile
      const updatedPostIt: WorkingBackwardsPostIt = {
        ...postItToUnstack,
        stackParentId: null as any, // Utiliser null au lieu de undefined pour JSON
        stackOrder: 0,
        position: {
          x: (postItToUnstack.position?.x || 0) + 50,
          y: (postItToUnstack.position?.y || 0) + 50
        }
      };

      await updatePostIt({
        detail: { postIt: updatedPostIt }
      } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

      // Trouver le parent - d'abord chercher dans la liste des post-its
      let parentPostIt: WorkingBackwardsPostIt | null = null;
      
      if (postItToUnstack?.stackParentId) {
        // Le post-it à dépiler a un parent, le chercher
        parentPostIt = postIts.find(p => p.id === postItToUnstack.stackParentId) || null;
      } else {
        // Fallback: chercher dans les variables locales (stackModalParent ou stackMenuParent)
        parentPostIt = stackModalParent || stackMenuParent;
      }
      
      console.log('🔍 Parent trouvé:', {
        parentId: parentPostIt?.id,
        parentContent: parentPostIt?.content,
        currentStackChildren: parentPostIt?.stackChildren,
        stackChildrenCount: parentPostIt?.stackChildren?.length
      });
      
      if (parentPostIt) {
        const remainingChildren = (parentPostIt.stackChildren || []).filter(id => id !== postItId);
        
        console.log('🔍 Après filtrage:', {
          remainingChildren,
          remainingChildrenLength: remainingChildren.length
        });
        
        // Si plus d'enfants, transformer le parent en post-it simple
        if (remainingChildren.length === 0) {
          console.log('🧹 Plus d\'enfants dans la pile, transformation en post-it simple');
          
          // Fermer les interfaces de gestion
          closeStackModal();
          closeStackMenu();
          
          // Transformer le parent en post-it simple
          const simpleParent: WorkingBackwardsPostIt = {
            ...parentPostIt,
            stackChildren: [],
            stackOrder: 0
          };
          
          try {
            console.log('🔄 Transformation du parent en post-it simple:', simpleParent.id);
            await updatePostIt({
              detail: { postIt: simpleParent }
            } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
            console.log('✅ Parent transformé en post-it simple');
            
            // Forcer le rechargement des données pour mettre à jour l'interface
            await workingBackwardsActions.loadPostItsByAnalysisId(analysis.id);
            console.log('🔄 Données rechargées après transformation du parent');
            
            // Debug: vérifier l'état du post-it après rechargement
            const updatedPostItAfterReload = postIts.find(p => p.id === simpleParent.id);
            console.log('🔍 État du post-it après rechargement:', {
              id: updatedPostItAfterReload?.id,
              content: updatedPostItAfterReload?.content,
              stackChildren: updatedPostItAfterReload?.stackChildren,
              stackChildrenLength: updatedPostItAfterReload?.stackChildren?.length,
              shouldShowBadge: updatedPostItAfterReload?.stackChildren && updatedPostItAfterReload?.stackChildren.length > 0
            });
          } catch (error) {
            console.error('❌ Erreur lors de la transformation du parent:', error);
          }
        } else {
          // Mettre à jour le parent avec la nouvelle liste d'enfants
          const updatedParent: WorkingBackwardsPostIt = {
            ...parentPostIt,
            stackChildren: remainingChildren
          };

          await updatePostIt({
            detail: { postIt: updatedParent }
          } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
          
          // Mettre à jour l'état local
          if (stackModalParent) {
            stackModalParent = updatedParent;
            stackModalChildren = getStackedPostIts(stackModalParent.id);
          }
          if (stackMenuParent) {
            stackMenuParent = updatedParent;
            stackMenuChildren = getStackedPostIts(stackMenuParent.id);
          }
        }
      } else {
        console.log('❌ Parent non trouvé pour le post-it:', postItId);
      }

      // IMPORTANT: Recharger les données depuis le store pour forcer la mise à jour de l'interface
      await workingBackwardsActions.loadPostItsByAnalysisId(analysis.id);

      console.log('✅ Post-it dépilé avec succès');
    } catch (error) {
      console.error('❌ Erreur lors du dépilage:', error);
    } finally {
      isUnstacking = false;
    }
  }

  // Dépiler tous les post-its d'une stack (utilisé par le menu ET le modal)
  async function unstackAll(event: CustomEvent<{ parentId: string }>) {
    console.log('🔥 WorkingBackwardsBoard: unstackAll reçu !', event.detail);
    const { parentId } = event.detail;
    
    isUnstacking = true;
    try {
      console.log('🔄 Dépilage complet pour parent:', parentId);
      
      const stackedPostIts = getStackedPostIts(parentId);
      console.log('📋 Post-its à dépiler:', stackedPostIts.length);
      
      // Dépiler chaque post-it
      for (let i = 0; i < stackedPostIts.length; i++) {
        const postIt = stackedPostIts[i];
        const updatedPostIt: WorkingBackwardsPostIt = {
          ...postIt,
          stackParentId: null as any, // Utiliser null au lieu de undefined pour JSON
          stackOrder: 0,
          position: {
            x: (postIt.position?.x || 0) + (i + 1) * 30,
            y: (postIt.position?.y || 0) + (i + 1) * 30
          }
        };

        await updatePostIt({
          detail: { postIt: updatedPostIt }
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      }

      // Mettre à jour le parent et le transformer en post-it simple
      const parentPostIt = postIts.find(p => p.id === parentId);
      if (parentPostIt) {
        const simpleParent: WorkingBackwardsPostIt = {
          ...parentPostIt,
          stackChildren: [],
          stackOrder: 0
        };

        console.log('🔄 Transformation du parent en post-it simple après dépilage complet:', simpleParent.id);
        await updatePostIt({
          detail: { postIt: simpleParent }
        } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

        // Fermer les interfaces car il n'y a plus de stack
        closeStackModal();
        closeStackMenu();
        console.log('✅ Parent transformé en post-it simple après dépilage complet');
      }

      // IMPORTANT: Recharger les données depuis le store pour forcer la mise à jour de l'interface
      await workingBackwardsActions.loadPostItsByAnalysisId(analysis.id);

      console.log('✅ Dépilage complet terminé');
    } catch (error) {
      console.error('❌ Erreur lors du dépilage complet:', error);
    } finally {
      isUnstacking = false;
    }
  }

  // Gestion des connexions
  function handleStartConnection(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    console.log('🔗 Début de connexion depuis:', postIt.content);
    
    isConnecting = true;
    connectingPostIt = postIt;
    
    // Trouver les post-its de la colonne suivante comme cibles potentielles
    const nextQuestion = getNextQuestion(postIt.question);
    if (nextQuestion) {
      connectionTargets = getPostItsByQuestion(nextQuestion);
      console.log('🎯 Cibles de connexion:', connectionTargets.map(p => p.content));
    }
  }

  async function handleConnect(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt: targetPostIt } = event.detail;
    
    if (!connectingPostIt) return;
    
    console.log('🔗 Connexion:', connectingPostIt.content, '→', targetPostIt.content);
    console.log('🔗 Source ID:', connectingPostIt.id, 'Target ID:', targetPostIt.id);
    
    // Vérifier si la connexion existe déjà pour éviter les doublons
    const existingRightConnections = connectingPostIt.connectionsRight || [];
    const existingLeftConnections = targetPostIt.connectionsLeft || [];
    
    if (existingRightConnections.includes(targetPostIt.id)) {
      console.log('⚠️ Connexion déjà existante, annulation');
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
        connectionsRight: [...existingRightConnections, targetPostIt.id]
      };
      
      // Ajouter la connexion inverse au post-it cible
      const updatedTargetPostIt: WorkingBackwardsPostIt = {
        ...targetPostIt,
        connectionsLeft: [...existingLeftConnections, connectingPostIt.id]
      };
      
      console.log('🔗 Source mis à jour:', updatedSourcePostIt.connectionsRight);
      console.log('🔗 Target mis à jour:', updatedTargetPostIt.connectionsLeft);
      
      // Sauvegarder les deux post-its
      await updatePostIt({ detail: { postIt: updatedSourcePostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      await updatePostIt({ detail: { postIt: updatedTargetPostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      
      console.log('🔗 Connexion terminée avec succès');
    } catch (error) {
      console.error('❌ Erreur lors de la création de connexion:', error);
    } finally {
      // Reset de l'état de connexion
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
    const { sourceId, targetId } = event.detail;
    
    console.log('🗑️ Suppression de connexion:', sourceId, '→', targetId);
    
    // Activer le loader
    isCalculatingConnections = true;
    
    try {
      // Trouver les post-its source et cible
      const sourcePostIt = postIts.find(p => p.id === sourceId);
      const targetPostIt = postIts.find(p => p.id === targetId);
      
      if (!sourcePostIt || !targetPostIt) {
        console.error('❌ Post-its non trouvés pour la suppression de connexion');
        return;
      }
      
      // Retirer la connexion du post-it source
      const updatedSourcePostIt: WorkingBackwardsPostIt = {
        ...sourcePostIt,
        connectionsRight: (sourcePostIt.connectionsRight || []).filter(id => id !== targetId)
      };
      
      // Retirer la connexion inverse du post-it cible
      const updatedTargetPostIt: WorkingBackwardsPostIt = {
        ...targetPostIt,
        connectionsLeft: (targetPostIt.connectionsLeft || []).filter(id => id !== sourceId)
      };
      
      console.log('🔗 Source après suppression:', updatedSourcePostIt.connectionsRight);
      console.log('🔗 Target après suppression:', updatedTargetPostIt.connectionsLeft);
      
      // Sauvegarder les deux post-its
      await updatePostIt({ detail: { postIt: updatedSourcePostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      await updatePostIt({ detail: { postIt: updatedTargetPostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      
      console.log('✅ Connexion supprimée avec succès');
    } catch (error) {
      console.error('❌ Erreur lors de la suppression de connexion:', error);
    } finally {
      isCalculatingConnections = false;
    }
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  // Marquer l'analyse comme terminée
  async function completeAnalysis() {
    if (readonly) return;
    
    try {
      await workingBackwardsActions.updateAnalysis({
        id: analysis.id,
        isCompleted: true
      });
      
      dispatch('save', { analysis });
    } catch (error) {
      console.error('Erreur lors de la finalisation de l\'analyse:', error);
    }
  }

  // Sauvegarde
  function handleSave() {
    dispatch('save', { analysis });
  }

  // Export
  function handleExport() {
    dispatch('export', { analysis });
  }

  onMount(() => {
    // Charger les post-its si pas déjà fait
    if (postIts.length === 0) {
      workingBackwardsActions.loadPostItsByAnalysisId(analysis.id);
    }
  });
</script>

<div class="working-backwards-board w-full h-full bg-gray-50 p-6">
  <!-- Header avec navigation -->
  <div class="mb-8">
    <div class="flex justify-between items-center mb-4">
      <div>
        <!-- Titre et description supprimés car remontés dans la CVP -->
      </div>
      
      <div class="flex items-center gap-3">
        {#if !readonly}
          <!-- Navigation des étapes -->
          <div class="flex items-center gap-2">
            <button
              class="btn btn-sm btn-outline"
              disabled={WORKING_BACKWARDS_QUESTIONS.findIndex(q => q.value === currentStep) === 0}
              on:click={goToPreviousStep}
            >
              <Icon name="chevron-left" size="sm" />
              Précédent
            </button>
            
            <button
              class="btn btn-sm btn-outline"
              disabled={WORKING_BACKWARDS_QUESTIONS.findIndex(q => q.value === currentStep) === WORKING_BACKWARDS_QUESTIONS.length - 1}
              on:click={goToNextStep}
            >
              Suivant
              <Icon name="chevron-right" size="sm" />
            </button>
          </div>

          <!-- Actions -->
          {#if currentStep === 'experience' && !analysis.isCompleted}
            <button class="btn btn-success" on:click={completeAnalysis}>
              <Icon name="check" size="sm" />
              Finaliser l'analyse
            </button>
          {/if}
        {/if}


        <button class="btn btn-outline" on:click={handleSave}>
          <Icon name="save" size="sm" />
          Sauvegarder
        </button>

        <button class="btn btn-primary" on:click={handleExport}>
          <Icon name="download" size="sm" />
          Exporter PPTX
        </button>
      </div>
    </div>

  </div>

  <!-- Board avec colonnes -->
  <div class="flex gap-6 overflow-x-auto pb-4 relative" bind:this={boardElement}>
    {#each visibleQuestions as question}
      <div
        class="flex-shrink-0 w-80 bg-white rounded-lg shadow-sm border p-4"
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
      postIts={postIts}
      containerElement={boardElement}
      on:removeConnection={handleRemoveConnection}
    />
  </div>

  <!-- Loader pour les connexions -->
  {#if isCalculatingConnections}
    <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 shadow-xl flex flex-col items-center gap-4">
        <div class="flex items-center gap-3">
          <span class="loading loading-spinner loading-md text-primary"></span>
          <span class="text-lg font-medium text-gray-900">Calcul des connexions...</span>
        </div>
        <p class="text-sm text-gray-600 text-center">
          Mise à jour des liens entre les idées en cours
        </p>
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
</div>

<!-- Modal d'ajout de post-it -->
{#if showAddPostItModal}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">
        Ajouter une idée
      </h3>
      
      <div class="mb-4">
        <label class="label">
          <span class="label-text">Question :</span>
        </label>
        <p class="text-sm text-gray-600 bg-gray-50 p-3 rounded">
          {WORKING_BACKWARDS_QUESTIONS.find(q => q.value === newPostItQuestion)?.label}
        </p>
      </div>

      <div class="mb-6">
        <label class="label">
          <span class="label-text">Votre idée :</span>
        </label>
        <textarea
          bind:value={newPostItContent}
          class="textarea textarea-bordered w-full h-24"
          placeholder="Décrivez votre idée..."
          autofocus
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
    on:expand={expandStackView}
    on:reorder={reorderStackFromMenu}
  />
{/if}

<!-- Modal de gestion des stacks -->
{#if showStackModal && stackModalParent}
  <StackModal
    isOpen={showStackModal}
    stackParent={stackModalParent}
    stackChildren={stackModalChildren}
    {isUnstacking}
    {isReordering}
    on:close={closeStackModal}
    on:reorder={reorderStack}
    on:unstack={unstackPostIt}
    on:unstackAll={unstackAll}
  />
{/if}

<style>
  .working-backwards-board {
    min-height: 600px;
  }

  /* Effet de survol pour les zones de drop */
  .working-backwards-board [data-drop-zone]:hover {
    background-color: rgba(59, 130, 246, 0.1);
    border-color: rgb(59, 130, 246);
  }
</style>