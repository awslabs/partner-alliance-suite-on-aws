<script lang="ts">
  import { onMount } from 'svelte';
  import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import ConnectionLines from '$lib/components/domains/working-backwards/ConnectionLines.svelte';

  let containerElement: HTMLElement;
  
  // Données de test simulées
  const mockPostIts: WorkingBackwardsPostIt[] = [
    {
      id: 'post1',
      content: 'Post-it 1',
      question: 'customer',
      votes: 2,
      position: { x: 50, y: 50 },
      connections: [],
      connectionsRight: ['post2', 'post3'],
      connectionsLeft: [],
      stackChildren: [],
      stackOrder: 0,
      stackParentId: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'post2',
      content: 'Post-it 2',
      question: 'problem',
      votes: 1,
      position: { x: 400, y: 80 },
      connections: [],
      connectionsRight: [],
      connectionsLeft: ['post1'],
      stackChildren: [],
      stackOrder: 0,
      stackParentId: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'post3',
      content: 'Post-it 3',
      question: 'problem',
      votes: 0,
      position: { x: 400, y: 200 },
      connections: [],
      connectionsRight: [],
      connectionsLeft: ['post1'],
      stackChildren: [],
      stackOrder: 0,
      stackParentId: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];
</script>

<div class="p-8">
  <h1 class="text-2xl font-bold mb-6">Test des connexions - Flèches rouges</h1>
  
  <div class="bg-gray-50 p-6 rounded-lg">
    <div 
      bind:this={containerElement}
      class="relative bg-white rounded-lg border p-4 overflow-x-auto"
      style="min-height: 400px; width: 100%;"
    >
      <!-- Post-its simulés -->
      {#each mockPostIts as postIt}
        <div
          class="absolute bg-yellow-200 border-2 border-yellow-300 rounded-lg p-3 min-h-[120px] w-[200px] shadow-md"
          style="left: {postIt.position.x}px; top: {postIt.position.y}px;"
          data-postit-id={postIt.id}
        >
          <div class="text-sm font-medium mb-2">{postIt.content}</div>
          <div class="text-xs text-gray-600">ID: {postIt.id}</div>
          <div class="text-xs text-gray-600">Votes: {postIt.votes}</div>
          {#if postIt.connectionsRight.length > 0}
            <div class="text-xs text-blue-600 mt-1">
              → Connecté à: {postIt.connectionsRight.join(', ')}
            </div>
          {/if}
        </div>
      {/each}

      <!-- Composant des lignes de connexion -->
      <ConnectionLines postIts={mockPostIts} {containerElement} />
    </div>
  </div>

  <div class="mt-6 p-4 bg-blue-50 rounded-lg">
    <h2 class="font-bold mb-2">Instructions de test :</h2>
    <ul class="text-sm space-y-1">
      <li>• Le Post-it 1 devrait avoir des flèches rouges vers Post-it 2 et Post-it 3</li>
      <li>• Les flèches devraient partir du bord droit du Post-it 1</li>
      <li>• Les flèches devraient arriver au bord gauche des Post-its 2 et 3</li>
      <li>• Les flèches devraient être correctement positionnées au centre vertical de chaque post-it</li>
    </ul>
  </div>
</div>