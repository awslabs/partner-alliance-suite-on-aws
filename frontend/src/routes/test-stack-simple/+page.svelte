<script lang="ts">
  import { onMount } from 'svelte';
  import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import StackMenu from '$lib/components/domains/working-backwards/StackMenu.svelte';
  import PostItComponent from '$lib/components/domains/working-backwards/WorkingBackwardsPostIt.svelte';

  // Données de test
  let showStackMenu = false;
  let stackParent: WorkingBackwardsPostIt;
  let stackChildren: WorkingBackwardsPostIt[] = [];
  let menuPosition = { x: 300, y: 200 };

  // Créer des données de test
  onMount(() => {
    stackParent = {
      id: 'parent-1',
      content: 'Idée principale avec plusieurs post-its empilés dessous',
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
        content: 'Premier post-it empilé - idée complémentaire',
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
        content: 'Deuxième post-it empilé - autre perspective du problème',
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
        content: 'Troisième post-it empilé - solution alternative',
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

  function openStackMenu() {
    showStackMenu = true;
  }

  function closeStackMenu() {
    showStackMenu = false;
  }

  function handleUnstack(event: CustomEvent<{ postItId: string }>) {
    console.log('🔄 Dépilage post-it:', event.detail.postItId);
    // Simuler le dépilage
    stackChildren = stackChildren.filter(child => child.id !== event.detail.postItId);
    stackParent.stackChildren = stackChildren.map(child => child.id);
    
    // Fermer le menu si plus d'enfants
    if (stackChildren.length === 0) {
      closeStackMenu();
    }
  }

  function handleUnstackAll(event: CustomEvent<{ parentId: string }>) {
    console.log('🔄 Dépilage complet pour:', event.detail.parentId);
    // Simuler le dépilage complet
    stackChildren = [];
    stackParent.stackChildren = [];
    closeStackMenu();
  }

  function handleExpand(event: CustomEvent<{ parentId: string }>) {
    console.log('🔄 Expansion vue détaillée pour:', event.detail.parentId);
    alert('Ouverture du modal détaillé (non implémenté dans ce test)');
  }

  function handleManageStack() {
    openStackMenu();
  }
</script>

<div class="container mx-auto p-8">
  <div class="mb-8">
    <h1 class="text-3xl font-bold text-gray-900 mb-4">Test - Menu Contextuel Simplifié</h1>
    <p class="text-gray-600 mb-6">
      Cette page teste la nouvelle interface simplifiée pour gérer les stacks de post-its :
    </p>
    <ul class="list-disc list-inside text-gray-600 space-y-1 mb-6">
      <li>✅ Menu contextuel au lieu d'un modal complexe</li>
      <li>✅ Actions rapides : dépiler individuellement ou tout dépiler</li>
      <li>✅ Bouton "Détails" pour accéder au modal complet si besoin</li>
      <li>✅ Icônes plus explicites</li>
      <li>✅ Terminologie "Idée principale" au lieu de "Post-it principal"</li>
    </ul>
  </div>

  <div class="bg-white rounded-lg shadow-sm border p-6">
    <h2 class="text-xl font-semibold mb-4">Post-it avec Stack</h2>
    
    <div class="flex items-center gap-6 mb-6">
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
          <h3 class="font-medium mb-3">État de la Stack :</h3>
          <div class="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>Idée principale :</strong>
              <p class="text-gray-600 mt-1">{stackParent?.content || 'N/A'}</p>
            </div>
            <div>
              <strong>Post-its empilés :</strong>
              <p class="text-gray-600 mt-1">{stackChildren.length} post-its</p>
            </div>
            <div>
              <strong>Total votes :</strong>
              <p class="text-gray-600 mt-1">{(stackParent?.votes || 0) + stackChildren.reduce((sum, child) => sum + child.votes, 0)} votes</p>
            </div>
            <div>
              <strong>IDs empilés :</strong>
              <p class="text-gray-600 mt-1 text-xs">{stackChildren.map(c => c.id).join(', ') || 'Aucun'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="flex gap-4">
      <button
        class="btn btn-primary"
        on:click={openStackMenu}
        disabled={!stackParent || stackChildren.length === 0}
      >
        Ouvrir le Menu Contextuel
      </button>
      
      <button
        class="btn btn-outline"
        on:click={() => location.reload()}
      >
        Réinitialiser
      </button>
    </div>
  </div>

  <div class="mt-8 bg-green-50 border border-green-200 rounded-lg p-4">
    <h3 class="font-medium text-green-900 mb-2">✅ Améliorations apportées :</h3>
    <ul class="list-disc list-inside text-green-800 space-y-1 text-sm">
      <li><strong>UX simplifiée :</strong> Menu contextuel compact au lieu d'un modal complexe</li>
      <li><strong>Icônes explicites :</strong> 
        <span class="inline-flex items-center gap-1 bg-white px-2 py-1 rounded text-xs">
          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" stroke-width="2"/></svg>
          pour réorganiser
        </span>
        <span class="inline-flex items-center gap-1 bg-white px-2 py-1 rounded text-xs ml-2">
          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z M12 10.5v6m3-3l-3 3-3-3" stroke-width="2"/></svg>
          pour dépiler
        </span>
      </li>
      <li><strong>Terminologie claire :</strong> "Idée principale" au lieu de "Post-it principal"</li>
      <li><strong>Actions rapides :</strong> Dépilage individuel et complet directement accessibles</li>
      <li><strong>Vue détaillée optionnelle :</strong> Bouton "Détails" pour accéder au modal complet si nécessaire</li>
    </ul>
  </div>

  <div class="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
    <h3 class="font-medium text-blue-900 mb-2">🧪 Instructions de test :</h3>
    <ol class="list-decimal list-inside text-blue-800 space-y-1 text-sm">
      <li>Cliquez sur le badge bleu "4" sur le post-it pour ouvrir le menu contextuel</li>
      <li>Ou utilisez le bouton "Ouvrir le Menu Contextuel"</li>
      <li>Testez le dépilage individuel avec les boutons orange</li>
      <li>Testez le bouton rouge "Tout dépiler"</li>
      <li>Testez le bouton "Détails" pour la vue complète</li>
    </ol>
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