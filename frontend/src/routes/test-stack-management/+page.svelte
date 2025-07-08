<script lang="ts">
  import { onMount } from 'svelte';
  import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import StackModal from '$lib/components/domains/working-backwards/StackModal.svelte';
  import PostItComponent from '$lib/components/domains/working-backwards/WorkingBackwardsPostIt.svelte';

  // Données de test
  let showStackModal = false;
  let stackParent: WorkingBackwardsPostIt;
  let stackChildren: WorkingBackwardsPostIt[] = [];

  // Créer des données de test
  onMount(() => {
    stackParent = {
      id: 'parent-1',
      content: 'Post-it principal avec plusieurs enfants empilés',
      question: 'customer',
      votes: 3,
      position: { x: 100, y: 100 },
      connections: [],
      connectionsRight: [],
      connectionsLeft: [],
      stackChildren: ['child-1', 'child-2', 'child-3'],
      stackOrder: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    stackChildren = [
      {
        id: 'child-1',
        content: 'Premier post-it empilé - idée importante',
        question: 'customer',
        votes: 1,
        position: { x: 100, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackParentId: 'parent-1',
        stackChildren: [],
        stackOrder: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'child-2',
        content: 'Deuxième post-it empilé - autre perspective',
        question: 'customer',
        votes: 2,
        position: { x: 100, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackParentId: 'parent-1',
        stackChildren: [],
        stackOrder: 2,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'child-3',
        content: 'Troisième post-it empilé - solution complémentaire',
        question: 'customer',
        votes: 0,
        position: { x: 100, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackParentId: 'parent-1',
        stackChildren: [],
        stackOrder: 3,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
  });

  function openStackModal() {
    showStackModal = true;
  }

  function closeStackModal() {
    showStackModal = false;
  }

  function handleReorder(event: CustomEvent<{ parentId: string; newOrder: WorkingBackwardsPostIt[] }>) {
    console.log('🔄 Réorganisation:', event.detail);
    stackChildren = event.detail.newOrder;
    // Mettre à jour stackParent.stackChildren
    stackParent.stackChildren = event.detail.newOrder.map(child => child.id);
  }

  function handleUnstack(event: CustomEvent<{ postItId: string }>) {
    console.log('📤 Dépilage:', event.detail.postItId);
    // Retirer de stackChildren
    stackChildren = stackChildren.filter(child => child.id !== event.detail.postItId);
    // Mettre à jour stackParent.stackChildren
    stackParent.stackChildren = stackChildren.map(child => child.id);
  }

  function handleUnstackAll(event: CustomEvent<{ parentId: string }>) {
    console.log('📤 Dépilage complet:', event.detail.parentId);
    stackChildren = [];
    stackParent.stackChildren = [];
    closeStackModal();
  }

  function handleManageStack() {
    openStackModal();
  }
</script>

<div class="container mx-auto p-8">
  <div class="mb-8">
    <h1 class="text-3xl font-bold text-gray-900 mb-4">Test - Gestion des Stacks</h1>
    <p class="text-gray-600 mb-6">
      Cette page permet de tester les fonctionnalités de gestion des stacks de post-its :
    </p>
    <ul class="list-disc list-inside text-gray-600 space-y-1 mb-6">
      <li>Consulter les post-its empilés</li>
      <li>Réorganiser l'ordre dans la stack (drag & drop)</li>
      <li>Dépiler un post-it spécifique</li>
      <li>Dépiler tous les post-its d'un coup</li>
    </ul>
  </div>

  <div class="bg-white rounded-lg shadow-sm border p-6">
    <h2 class="text-xl font-semibold mb-4">Post-it avec Stack</h2>
    
    <div class="flex items-center gap-4 mb-6">
      <div class="w-64">
        {#if stackParent}
          <PostItComponent
            postIt={stackParent}
            readonly={false}
            selected={false}
            draggable={false}
            isDropTarget={false}
            on:managestack={handleManageStack}
          />
        {/if}
      </div>
      
      <div class="flex-1">
        <div class="bg-gray-50 p-4 rounded-lg">
          <h3 class="font-medium mb-2">Informations de la Stack :</h3>
          <ul class="text-sm text-gray-600 space-y-1">
            <li><strong>Post-it principal :</strong> {stackParent?.content || 'N/A'}</li>
            <li><strong>Nombre d'enfants :</strong> {stackChildren.length}</li>
            <li><strong>Total votes :</strong> {(stackParent?.votes || 0) + stackChildren.reduce((sum, child) => sum + child.votes, 0)}</li>
          </ul>
        </div>
      </div>
    </div>

    <div class="flex gap-4">
      <button
        class="btn btn-primary"
        on:click={openStackModal}
        disabled={!stackParent || stackChildren.length === 0}
      >
        Ouvrir le Gestionnaire de Stack
      </button>
      
      <button
        class="btn btn-outline"
        on:click={() => location.reload()}
      >
        Réinitialiser les données
      </button>
    </div>
  </div>

  <div class="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
    <h3 class="font-medium text-blue-900 mb-2">Instructions de test :</h3>
    <ol class="list-decimal list-inside text-blue-800 space-y-1 text-sm">
      <li>Cliquez sur le badge bleu avec le nombre "4" sur le post-it pour ouvrir le gestionnaire</li>
      <li>Ou cliquez sur le bouton "Ouvrir le Gestionnaire de Stack"</li>
      <li>Dans le modal, testez le glisser-déposer pour réorganiser les post-its</li>
      <li>Utilisez les boutons de dépilage pour retirer des post-its individuellement</li>
      <li>Testez le bouton "Tout dépiler" pour vider complètement la stack</li>
    </ol>
  </div>
</div>

<!-- Modal de gestion des stacks -->
{#if stackParent}
  <StackModal
    isOpen={showStackModal}
    stackParent={stackParent}
    stackChildren={stackChildren}
    on:close={closeStackModal}
    on:reorder={handleReorder}
    on:unstack={handleUnstack}
    on:unstackAll={handleUnstackAll}
  />
{/if}