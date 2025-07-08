<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type {
    WorkingBackwardsAnalysis,
    WorkingBackwardsPostIt,
    WorkingBackwardsQuestion
  } from '$lib/types/domains.types';
  import { WORKING_BACKWARDS_QUESTIONS } from '$lib/types/domains.types';
  import PostItComponent from '$lib/components/domains/working-backwards/WorkingBackwardsPostIt.svelte';
  import ConnectionLines from '$lib/components/domains/working-backwards/ConnectionLines.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Props
  export let analysis: WorkingBackwardsAnalysis;
  export let readonly = false;

  // Events
  const dispatch = createEventDispatcher<{
    export: { analysis: WorkingBackwardsAnalysis };
    save: { analysis: WorkingBackwardsAnalysis };
  }>();

  // État local avec données mockées
  let currentStep: WorkingBackwardsQuestion = 'customer';
  let selectedPostIt: WorkingBackwardsPostIt | null = null;
  let draggedPostIt: WorkingBackwardsPostIt | null = null;
  let dropTargetPostIt: WorkingBackwardsPostIt | null = null;
  let showAddPostItModal = false;
  let newPostItQuestion: WorkingBackwardsQuestion = 'customer';
  let newPostItContent = '';
  let nextId = 4;
  let boardElement: HTMLElement;
  
  // État pour les connexions
  let isConnecting = false;
  let connectingPostIt: WorkingBackwardsPostIt | null = null;

  // Données locales mockées pour tester le stacking
  let postIts: WorkingBackwardsPostIt[] = [
    {
      id: 'post-it-1',
      content: 'Entreprises de taille moyenne',
      question: 'customer',
      votes: 2,
      position: { x: 10, y: 10 },
      connections: [],
      stackParentId: undefined,
      stackChildren: [],
      stackOrder: 0,
      connectionsRight: ['post-it-3'],
      connectionsLeft: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'post-it-2',
      content: 'Startups technologiques',
      question: 'customer',
      votes: 1,
      position: { x: 10, y: 120 },
      connections: [],
      stackParentId: undefined,
      stackChildren: [],
      stackOrder: 0,
      connectionsRight: [],
      connectionsLeft: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'post-it-3',
      content: 'Coûts élevés de l\'infrastructure on-premise',
      question: 'problem',
      votes: 3,
      position: { x: 10, y: 10 },
      connections: [],
      stackParentId: undefined,
      stackChildren: [],
      stackOrder: 0,
      connectionsRight: [],
      connectionsLeft: ['post-it-1'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];

  // Réactivité
  $: visibleQuestions = getVisibleQuestions(currentStep);

  // Obtenir les questions visibles selon l'étape actuelle
  // Pour le test, on affiche toutes les colonnes en même temps
  function getVisibleQuestions(step: WorkingBackwardsQuestion): typeof WORKING_BACKWARDS_QUESTIONS[number][] {
    // Afficher toutes les colonnes pour pouvoir tester les connexions
    return WORKING_BACKWARDS_QUESTIONS.slice(0, 2); // customer + problem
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

  // Navigation entre les étapes
  function goToNextStep() {
    const currentIndex = WORKING_BACKWARDS_QUESTIONS.findIndex(q => q.value === currentStep);
    if (currentIndex < WORKING_BACKWARDS_QUESTIONS.length - 1) {
      currentStep = WORKING_BACKWARDS_QUESTIONS[currentIndex + 1].value as WorkingBackwardsQuestion;
    }
  }

  function goToPreviousStep() {
    const currentIndex = WORKING_BACKWARDS_QUESTIONS.findIndex(q => q.value === currentStep);
    if (currentIndex > 0) {
      currentStep = WORKING_BACKWARDS_QUESTIONS[currentIndex - 1].value as WorkingBackwardsQuestion;
    }
  }

  // Gestion des post-its
  function openAddPostItModal(question: WorkingBackwardsQuestion) {
    if (readonly) return;
    newPostItQuestion = question;
    newPostItContent = '';
    showAddPostItModal = true;
  }

  function createPostIt() {
    if (!newPostItContent.trim()) return;

    const newPostIt: WorkingBackwardsPostIt = {
      id: `post-it-${nextId++}`,
      content: newPostItContent.trim(),
      question: newPostItQuestion,
      votes: 0,
      position: {
        x: Math.random() * 200,
        y: Math.random() * 100
      },
      connections: [],
      stackParentId: undefined,
      stackChildren: [],
      stackOrder: 0,
      connectionsRight: [],
      connectionsLeft: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    postIts = [...postIts, newPostIt];
    showAddPostItModal = false;
    newPostItContent = '';
  }

  function updatePostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    const index = postIts.findIndex(p => p.id === postIt.id);
    if (index !== -1) {
      postIts[index] = { ...postIt, updatedAt: new Date().toISOString() };
      postIts = [...postIts];
    }
  }

  function deletePostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    
    if (confirm(`Êtes-vous sûr de vouloir supprimer ce post-it ?\n\n"${postIt.content}"`)) {
      postIts = postIts.filter(p => p.id !== postIt.id);
    }
  }

  function voteForPostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    const index = postIts.findIndex(p => p.id === postIt.id);
    if (index !== -1) {
      postIts[index] = { 
        ...postIts[index], 
        votes: postIts[index].votes + 1,
        updatedAt: new Date().toISOString()
      };
      postIts = [...postIts];
    }
  }

  function unvoteForPostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    const index = postIts.findIndex(p => p.id === postIt.id);
    if (index !== -1 && postIts[index].votes > 0) {
      postIts[index] = { 
        ...postIts[index], 
        votes: postIts[index].votes - 1,
        updatedAt: new Date().toISOString()
      };
      postIts = [...postIts];
    }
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
    console.log('🔄 Début du drag:', draggedPostIt.content);
  }

  function handleDragEnd() {
    console.log('✅ Fin du drag');
    draggedPostIt = null;
    dropTargetPostIt = null;
  }

  // Gestion des événements d'empilement
  function handleDragEnterPostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    if (draggedPostIt && draggedPostIt.id !== postIt.id && draggedPostIt.question === postIt.question) {
      dropTargetPostIt = postIt;
      console.log('🎯 Drop target:', postIt.content);
    }
  }

  function handleDragLeavePostIt(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    if (dropTargetPostIt?.id === postIt.id) {
      dropTargetPostIt = null;
      console.log('❌ Drop target cleared');
    }
  }

  function handleDropOnPostItEvent(event: CustomEvent<{ postIt: WorkingBackwardsPostIt; event: DragEvent }>) {
    handleDropOnPostIt(event.detail.event, event.detail.postIt);
  }

  function handleDrop(event: DragEvent, targetQuestion: WorkingBackwardsQuestion) {
    event.preventDefault();
    dropTargetPostIt = null;
    
    if (draggedPostIt && draggedPostIt.question !== targetQuestion) {
      console.log('📦 Déplacement vers nouvelle question:', targetQuestion);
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
      console.log('📚 Empilement:', draggedPostIt.content, 'sur', targetPostIt.content);
      // Empiler le post-it glissé sur le post-it cible
      stackPostIt(draggedPostIt, targetPostIt);
    }
  }

  // Fonction pour empiler un post-it sur un autre
  function stackPostIt(postItToStack: WorkingBackwardsPostIt, targetPostIt: WorkingBackwardsPostIt) {
    // Si le post-it cible fait déjà partie d'une pile, on ajoute à cette pile
    const parentId = targetPostIt.stackParentId || targetPostIt.id;
    const stackedPostIts = getStackedPostIts(parentId);
    const newStackOrder = stackedPostIts.length;

    console.log('📚 Ajout à la pile:', parentId, 'ordre:', newStackOrder);

    // Mettre à jour le post-it à empiler
    updatePostIt({
      detail: {
        postIt: {
          ...postItToStack,
          stackParentId: parentId,
          stackOrder: newStackOrder
        }
      }
    } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);

    // Mettre à jour le parent pour inclure ce nouvel enfant
    const parentPostIt = targetPostIt.stackParentId ?
      postIts.find(p => p.id === targetPostIt.stackParentId) : targetPostIt;
    
    if (parentPostIt) {
      // S'assurer que stackChildren existe (pour les post-its existants)
      const currentStackChildren = parentPostIt.stackChildren || [];
      
      updatePostIt({
        detail: {
          postIt: {
            ...parentPostIt,
            stackChildren: [...currentStackChildren, postItToStack.id]
          }
        }
      } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
    }
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  // Sauvegarde et export
  function handleSave() {
    console.log('💾 Sauvegarde des données:', postIts);
    dispatch('save', { analysis });
  }

  function handleExport() {
    console.log('📤 Export des données:', postIts);
    dispatch('export', { analysis });
  }

  // Gestion des connexions
  function handleStartConnection(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    console.log('🔗 Début de connexion depuis:', postIt.content);
    isConnecting = true;
    connectingPostIt = postIt;
  }

  function handleConnect(event: CustomEvent<{ postIt: WorkingBackwardsPostIt }>) {
    const { postIt } = event.detail;
    if (connectingPostIt && connectingPostIt.id !== postIt.id) {
      console.log('🔗 Connexion:', connectingPostIt.content, '->', postIt.content);
      
      // Ajouter la connexion
      const updatedSourcePostIt = {
        ...connectingPostIt,
        connectionsRight: [...(connectingPostIt.connectionsRight || []), postIt.id]
      };
      
      const updatedTargetPostIt = {
        ...postIt,
        connectionsLeft: [...(postIt.connectionsLeft || []), connectingPostIt.id]
      };
      
      // Mettre à jour les post-its
      updatePostIt({ detail: { postIt: updatedSourcePostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
      updatePostIt({ detail: { postIt: updatedTargetPostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
    }
    
    // Réinitialiser l'état de connexion
    isConnecting = false;
    connectingPostIt = null;
  }

  // Supprimer une connexion
  function handleRemoveConnection(event: CustomEvent<{ sourceId: string; targetId: string }>) {
    const { sourceId, targetId } = event.detail;
    console.log('❌ Suppression connexion:', sourceId, '->', targetId);
    
    // Trouver et mettre à jour le post-it source
    const sourcePostIt = postIts.find(p => p.id === sourceId);
    if (sourcePostIt) {
      const updatedSourcePostIt = {
        ...sourcePostIt,
        connectionsRight: (sourcePostIt.connectionsRight || []).filter(id => id !== targetId)
      };
      updatePostIt({ detail: { postIt: updatedSourcePostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
    }
    
    // Trouver et mettre à jour le post-it cible
    const targetPostIt = postIts.find(p => p.id === targetId);
    if (targetPostIt) {
      const updatedTargetPostIt = {
        ...targetPostIt,
        connectionsLeft: (targetPostIt.connectionsLeft || []).filter(id => id !== sourceId)
      };
      updatePostIt({ detail: { postIt: updatedTargetPostIt } } as CustomEvent<{ postIt: WorkingBackwardsPostIt }>);
    }
  }
</script>

<div class="working-backwards-board w-full h-full bg-gray-50 p-6">
  <!-- Header avec navigation -->
  <div class="mb-8">
    <div class="flex justify-between items-center mb-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Test Working Backwards - Mode Offline</h2>
        <p class="text-gray-600">Testez la fonctionnalité de stacking en glissant-déposant les post-its les uns sur les autres</p>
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
        <div class="space-y-3 min-h-[400px]">
          {#each getPostItsByQuestion(question.value) as postIt (postIt.id)}
            <PostItComponent
              {postIt}
              {readonly}
              selected={selectedPostIt?.id === postIt.id}
              isDropTarget={dropTargetPostIt?.id === postIt.id}
              draggable={!readonly}
              showConnectors={!readonly}
              isConnecting={isConnecting && connectingPostIt?.id === postIt.id}
              isConnectionTarget={isConnecting && connectingPostIt?.id !== postIt.id}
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
              on:startconnection={handleStartConnection}
              on:connect={handleConnect}
            />
          {/each}

          {#if getPostItsByQuestion(question.value).length === 0}
            <div class="text-center text-gray-400 py-8">
              <Icon name="lightbulb" size="lg" className="mx-auto mb-2 opacity-50" />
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

  <!-- Instructions -->
  <div class="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
    <h4 class="font-semibold text-blue-900 mb-2">Instructions de test :</h4>
    <ul class="text-sm text-blue-800 space-y-1">
      <li>• <strong>Créer des post-its :</strong> Cliquez sur le bouton "+" dans chaque colonne</li>
      <li>• <strong>Empiler des post-its :</strong> Glissez-déposez un post-it sur un autre de la même colonne</li>
      <li>• <strong>Déplacer entre colonnes :</strong> Glissez-déposez un post-it dans une autre colonne</li>
      <li>• <strong>Voter :</strong> Cliquez sur les icônes pouce en haut/bas des post-its</li>
      <li>• <strong>Navigation :</strong> Utilisez les boutons Précédent/Suivant pour voir plus de colonnes</li>
    </ul>
  </div>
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