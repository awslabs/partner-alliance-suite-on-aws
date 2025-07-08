<script lang="ts">
  import { onMount } from 'svelte';
  import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import StackMenu from '$lib/components/domains/working-backwards/StackMenu.svelte';
  import PostItComponent from '$lib/components/domains/working-backwards/WorkingBackwardsPostIt.svelte';

  // État du menu
  let showStackMenu = false;
  let stackParent: WorkingBackwardsPostIt;
  let stackChildren: WorkingBackwardsPostIt[] = [];
  let menuPosition = { x: 300, y: 200 };

  // Données de test
  onMount(() => {
    stackParent = {
      id: 'test-parent',
      content: 'Idée principale - Cliquez sur le badge bleu (4) ou le bouton carré pour ouvrir le menu',
      question: 'customer',
      votes: 2,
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
        content: 'Post-it empilé 1',
        question: 'customer',
        votes: 1,
        position: { x: 100, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackParentId: 'test-parent',
        stackChildren: [],
        stackOrder: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'child-2',
        content: 'Post-it empilé 2',
        question: 'customer',
        votes: 0,
        position: { x: 100, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackParentId: 'test-parent',
        stackChildren: [],
        stackOrder: 2,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'child-3',
        content: 'Post-it empilé 3',
        question: 'customer',
        votes: 1,
        position: { x: 100, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackParentId: 'test-parent',
        stackChildren: [],
        stackOrder: 3,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
  });

  // Gestion des événements
  function handleManageStack(event: CustomEvent<{ postIt: WorkingBackwardsPostIt; event?: MouseEvent }>) {
    console.log('🎯 handleManageStack appelé !', event.detail);
    
    const { postIt, event: mouseEvent } = event.detail;
    
    // Position du menu
    if (mouseEvent) {
      menuPosition = { x: mouseEvent.clientX + 10, y: mouseEvent.clientY };
      console.log('📍 Position souris:', menuPosition);
    } else {
      menuPosition = { x: 300, y: 200 };
      console.log('📍 Position par défaut:', menuPosition);
    }
    
    // Ouvrir le menu
    showStackMenu = true;
    console.log('✅ Menu ouvert !');
  }

  function closeStackMenu() {
    console.log('❌ Fermeture du menu');
    showStackMenu = false;
  }

  function handleUnstack(event: CustomEvent<{ postItId: string }>) {
    console.log('🔄 Dépilage:', event.detail.postItId);
    stackChildren = stackChildren.filter(child => child.id !== event.detail.postItId);
    stackParent.stackChildren = stackChildren.map(child => child.id);
  }

  function handleUnstackAll() {
    console.log('🔄 Dépilage complet');
    stackChildren = [];
    stackParent.stackChildren = [];
    closeStackMenu();
  }

  function handleExpand() {
    console.log('🔄 Expansion');
    alert('Modal détaillé (simulation)');
  }

  // Test manuel
  function openMenuManually() {
    console.log('🧪 Test manuel - ouverture du menu');
    showStackMenu = true;
  }
</script>

<div class="container mx-auto p-8">
  <div class="mb-8">
    <h1 class="text-3xl font-bold text-gray-900 mb-4">🐛 Debug - Menu Contextuel</h1>
    <p class="text-gray-600 mb-4">
      Cette page permet de déboguer le menu contextuel des stacks.
    </p>
    
    <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
      <h3 class="font-medium text-yellow-900 mb-2">État actuel :</h3>
      <ul class="text-yellow-800 text-sm space-y-1">
        <li><strong>Menu ouvert :</strong> {showStackMenu ? '✅ OUI' : '❌ NON'}</li>
        <li><strong>Position :</strong> x={menuPosition.x}, y={menuPosition.y}</li>
        <li><strong>Post-its empilés :</strong> {stackChildren.length}</li>
      </ul>
    </div>
  </div>

  <div class="grid md:grid-cols-2 gap-8">
    <!-- Post-it de test -->
    <div class="bg-white rounded-lg shadow-sm border p-6">
      <h2 class="text-xl font-semibold mb-4">Post-it avec Stack</h2>
      
      <div class="mb-4">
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

      <div class="space-y-2">
        <button
          class="btn btn-primary btn-sm"
          on:click={openMenuManually}
        >
          🧪 Ouvrir le menu manuellement
        </button>
        
        <button
          class="btn btn-outline btn-sm"
          on:click={closeStackMenu}
        >
          ❌ Fermer le menu
        </button>
      </div>
    </div>

    <!-- Instructions -->
    <div class="bg-blue-50 border border-blue-200 rounded-lg p-6">
      <h3 class="font-semibold text-blue-900 mb-3">🎯 Comment tester :</h3>
      <ol class="list-decimal list-inside text-blue-800 space-y-2 text-sm">
        <li>
          <strong>Badge bleu :</strong> Cliquez sur le badge bleu avec "4" en haut à gauche du post-it
        </li>
        <li>
          <strong>Bouton carré :</strong> Survolez le post-it et cliquez sur le bouton carré dans les actions
        </li>
        <li>
          <strong>Test manuel :</strong> Utilisez le bouton "Ouvrir le menu manuellement" pour forcer l'ouverture
        </li>
      </ol>

      <div class="mt-4 p-3 bg-white rounded border">
        <h4 class="font-medium text-gray-900 mb-2">Ce qui doit s'afficher :</h4>
        <p class="text-gray-700 text-sm">
          Un menu contextuel blanc avec ombre qui liste les 4 post-its (1 principal + 3 empilés) 
          avec des boutons pour dépiler individuellement ou tout dépiler.
        </p>
      </div>
    </div>
  </div>

  <!-- Console de debug -->
  <div class="mt-8 bg-gray-900 text-green-400 rounded-lg p-4 font-mono text-sm">
    <div class="mb-2 text-gray-400">Console de debug :</div>
    <div>Ouvrez la console du navigateur (F12) pour voir les logs détaillés</div>
  </div>
</div>

<!-- Menu contextuel -->
{#if stackParent}
  <StackMenu
    isOpen={showStackMenu}
    stackParent={stackParent}
    stackChildren={stackChildren}
    position={menuPosition}
    on:close={closeStackMenu}
    on:unstack={handleUnstack}
    on:unstackAll={handleUnstackAll}
    on:expand={handleExpand}
  />
{/if}