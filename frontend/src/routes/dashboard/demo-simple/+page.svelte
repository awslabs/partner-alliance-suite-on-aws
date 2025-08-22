<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  
  // Types ultra-simples définis localement
  interface PostIt {
    id: string;
    content: string;
    question: string;
    votes: number;
    column: number;
    row: number;
  }

  interface Connection {
    id: string;
    from: string;
    to: string;
  }

  // État local
  let postIts: PostIt[] = [];
  let connections: Connection[] = [];
  let isConnecting = false;
  let connectingFrom: string | null = null;
  let showModal = false;
  let newContent = '';
  let newQuestion = 'customer';
  let boardElement: HTMLElement;

  // Configuration des colonnes
  const columns = [
    { 
      id: 'customer', 
      name: 'Qui est le client?', 
      color: 'bg-blue-100 border-blue-300',
      column: 0,
      canConnectTo: ['problem']
    },
    { 
      id: 'problem', 
      name: 'Quel est le problème?', 
      color: 'bg-red-100 border-red-300',
      column: 1,
      canConnectTo: ['big_idea']
    },
    { 
      id: 'big_idea', 
      name: 'Quelle est la grande idée?', 
      color: 'bg-yellow-100 border-yellow-300',
      column: 2,
      canConnectTo: ['validation', 'experience']
    },
    { 
      id: 'validation', 
      name: 'Comment valider?', 
      color: 'bg-green-100 border-green-300',
      column: 3,
      canConnectTo: ['experience']
    },
    { 
      id: 'experience', 
      name: 'Quelle expérience?', 
      color: 'bg-purple-100 border-purple-300',
      column: 4,
      canConnectTo: []
    }
  ];

  // Initialisation avec des données de démo
  onMount(() => {
    postIts = [
      {
        id: '1',
        content: 'Entreprises SaaS B2B cherchant à optimiser leurs coûts cloud',
        question: 'customer',
        votes: 3,
        column: 0,
        row: 0
      },
      {
        id: '4',
        content: 'Startups en croissance rapide',
        question: 'customer',
        votes: 1,
        column: 0,
        row: 1
      },
      {
        id: '2',
        content: 'Coûts cloud imprévisibles et en hausse constante',
        question: 'problem',
        votes: 2,
        column: 1,
        row: 0
      },
      {
        id: '5',
        content: 'Manque de visibilité sur l\'utilisation des ressources',
        question: 'problem',
        votes: 1,
        column: 1,
        row: 1
      },
      {
        id: '3',
        content: 'Plateforme d\'optimisation automatique des ressources AWS',
        question: 'big_idea',
        votes: 4,
        column: 2,
        row: 0
      }
    ];

    connections = [
      { id: 'c1', from: '1', to: '2' }
    ];

    // Forcer le recalcul des connexions après le montage
    setTimeout(refreshConnections, 100);
  });

  // Fonctions utilitaires
  function getPostItsByColumn(columnId: string): PostIt[] {
    return postIts.filter(p => p.question === columnId);
  }

  function getColumn(columnId: string) {
    return columns.find(c => c.id === columnId);
  }

  function canConnect(fromQuestion: string, toQuestion: string): boolean {
    const fromColumn = getColumn(fromQuestion);
    return fromColumn?.canConnectTo.includes(toQuestion) || false;
  }

  function isValidTarget(postIt: PostIt): boolean {
    if (!isConnecting || !connectingFrom) return false;
    
    const fromPostIt = postIts.find(p => p.id === connectingFrom);
    if (!fromPostIt) return false;
    
    const canConnectResult = canConnect(fromPostIt.question, postIt.question);
    const alreadyConnected = connections.some(c => c.from === connectingFrom && c.to === postIt.id);
    
    const isValid = canConnectResult && !alreadyConnected;
    
    if (isConnecting) {
      console.log('🎯 Validation cible:', {
        postItId: postIt.id,
        fromQuestion: fromPostIt.question,
        toQuestion: postIt.question,
        canConnect: canConnectResult,
        alreadyConnected,
        isValid
      });
    }
    
    return isValid;
  }

  function hasOutgoingConnections(postItId: string): boolean {
    return connections.some(c => c.from === postItId);
  }

  function hasIncomingConnections(postItId: string): boolean {
    return connections.some(c => c.to === postItId);
  }

  function getPostItColor(votes: number): string {
    if (votes === 0) return 'bg-yellow-100 border-yellow-300';
    if (votes <= 2) return 'bg-orange-100 border-orange-300';
    if (votes <= 5) return 'bg-red-100 border-red-300';
    return 'bg-purple-100 border-purple-300';
  }

  // Actions
  function startConnection(postItId: string) {
    console.log('🔗 Démarrage connexion depuis:', postItId);
    isConnecting = true;
    connectingFrom = postItId;
  }

  function cancelConnection() {
    console.log('❌ Annulation connexion');
    isConnecting = false;
    connectingFrom = null;
  }

  function connectTo(targetId: string) {
    console.log('🎯 Tentative connexion vers:', targetId, 'depuis:', connectingFrom);
    if (!connectingFrom) return;
    
    const newConnection: Connection = {
      id: 'c' + Date.now(),
      from: connectingFrom,
      to: targetId
    };
    
    console.log('✅ Connexion créée:', newConnection);
    connections = [...connections, newConnection];
    cancelConnection();
  }

  function removeConnection(connectionId: string) {
    console.log('🗑️ Suppression connexion:', connectionId);
    connections = connections.filter(c => c.id !== connectionId);
  }

  function getConnectionBetween(fromId: string, toId: string): Connection | null {
    return connections.find(c => c.from === fromId && c.to === toId) || null;
  }

  function vote(postItId: string) {
    postIts = postIts.map(p => 
      p.id === postItId ? { ...p, votes: p.votes + 1 } : p
    );
  }

  function openModal(question: string) {
    newQuestion = question;
    newContent = '';
    showModal = true;
  }

  function createPostIt() {
    if (!newContent.trim()) return;
    
    const column = getColumn(newQuestion);
    if (!column) return;
    
    const existingInColumn = getPostItsByColumn(newQuestion);
    const nextRow = existingInColumn.length;
    
    const newPostIt: PostIt = {
      id: 'p' + Date.now(),
      content: newContent.trim(),
      question: newQuestion,
      votes: 0,
      column: column.column,
      row: nextRow
    };
    
    postIts = [...postIts, newPostIt];
    showModal = false;
    newContent = '';
    
    // Refresh des connexions après ajout
    setTimeout(refreshConnections, 50);
  }

  // Gestion des clics
  function handlePostItClick(postIt: PostIt) {
    console.log('👆 Clic sur post-it:', postIt.id, 'Mode connexion:', isConnecting);
    if (isValidTarget(postIt)) {
      console.log('✅ Cible valide, création connexion');
      connectTo(postIt.id);
    } else if (isConnecting) {
      console.log('❌ Cible invalide');
    }
  }

  // Calcul des chemins de connexion
  function getConnectionPath(connection: Connection) {
    if (!boardElement) return null;
    
    const sourceElement = boardElement.querySelector(`[data-postit-id="${connection.from}"]`) as HTMLElement;
    const targetElement = boardElement.querySelector(`[data-postit-id="${connection.to}"]`) as HTMLElement;
    
    if (!sourceElement || !targetElement) return null;
    
    const boardRect = boardElement.getBoundingClientRect();
    const sourceRect = sourceElement.getBoundingClientRect();
    const targetRect = targetElement.getBoundingClientRect();
    
    // Positions relatives au board
    const fromX = sourceRect.right - boardRect.left;
    const fromY = sourceRect.top + sourceRect.height / 2 - boardRect.top;
    const toX = targetRect.left - boardRect.left;
    const toY = targetRect.top + targetRect.height / 2 - boardRect.top;
    
    // Courbe de Bézier pour une connexion fluide
    const controlX1 = fromX + (toX - fromX) * 0.5;
    const controlY1 = fromY;
    const controlX2 = fromX + (toX - fromX) * 0.5;
    const controlY2 = toY;
    
    const d = `M ${fromX} ${fromY} C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${toX} ${toY}`;
    
    return {
      d,
      midX: (fromX + toX) / 2,
      midY: (fromY + toY) / 2
    };
  }

  // Supprimer une connexion
  function removeConnection(connectionId: string) {
    console.log('🗑️ Suppression connexion:', connectionId);
    connections = connections.filter(c => c.id !== connectionId);
  }

  // Forcer le recalcul des connexions
  function refreshConnections() {
    // Force la réactivité en recréant le tableau
    connections = [...connections];
  }
</script>

<svelte:head>
  <title>Démo Simple Working Backwards</title>
</svelte:head>

<div class="min-h-screen bg-base-100">
  <div class="container mx-auto px-4 py-6">
    <!-- Header -->
    <div class="mb-8">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h1 class="text-3xl font-bold tracking-tight text-gray-900 mb-2">
            Working Backwards - Démo Simple
            <span class="badge badge-success badge-sm ml-2">FONCTIONNEL</span>
          </h1>
          <p class="text-gray-600">
            Démonstration du nouveau système de connexions (version simplifiée)
          </p>
        </div>
        
        <div class="flex items-center gap-2">
          <!-- Bouton de test -->
          <button 
            class="btn btn-warning btn-sm"
            on:click={() => {
              console.log('🧪 Test - État actuel:', {
                isConnecting,
                connectingFrom,
                postIts: postIts.length,
                connections: connections.length
              });
              // Test de connexion forcée
              if (postIts.length >= 2) {
                startConnection(postIts[0].id);
              }
            }}
          >
            <Icon name="bug" size="sm" />
            Test Debug
          </button>
          
          <!-- Bouton refresh connexions -->
          <button 
            class="btn btn-info btn-sm"
            on:click={refreshConnections}
          >
            <Icon name="refresh" size="sm" />
            Refresh
          </button>
          
          <a 
            href="/dashboard"
            class="btn btn-outline btn-sm"
          >
            <Icon name="arrow-left" size="sm" />
            Dashboard
          </a>
        </div>
      </div>

      <!-- Statistiques -->
      <div class="stats shadow">
        <div class="stat">
          <div class="stat-title">Post-its</div>
          <div class="stat-value text-primary">{postIts.length}</div>
        </div>
        <div class="stat">
          <div class="stat-title">Connexions</div>
          <div class="stat-value text-secondary">{connections.length}</div>
        </div>
        <div class="stat">
          <div class="stat-title">Votes Total</div>
          <div class="stat-value text-accent">{postIts.reduce((sum, p) => sum + p.votes, 0)}</div>
        </div>
        <div class="stat">
          <div class="stat-title">Mode</div>
          <div class="stat-value text-warning text-sm">
            {#if isConnecting}
              🔗 Connexion
            {:else}
              ✏️ Édition
            {/if}
          </div>
        </div>
      </div>
    </div>

    <!-- Board principal -->
    <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6 relative" bind:this={boardElement}>
      <!-- SVG pour les connexions -->
      <svg class="absolute top-0 left-0 w-full h-full pointer-events-none z-0" style="overflow: visible;">
        {#each connections as connection}
          {#if getConnectionPath(connection)}
            {@const path = getConnectionPath(connection)}
            <g>
              <!-- Ligne de connexion -->
              <path
                d={path.d}
                stroke="#6366f1"
                stroke-width="2"
                fill="none"
                marker-end="url(#arrowhead)"
              />
              <!-- Bouton de suppression au milieu -->
              <circle
                cx={path.midX}
                cy={path.midY}
                r="8"
                fill="white"
                stroke="#ef4444"
                stroke-width="2"
                class="cursor-pointer pointer-events-auto"
                on:click={() => removeConnection(connection.id)}
              />
              <text
                x={path.midX}
                y={path.midY + 1}
                text-anchor="middle"
                class="text-xs fill-red-500 cursor-pointer pointer-events-auto"
                on:click={() => removeConnection(connection.id)}
              >×</text>
            </g>
          {/if}
        {/each}
        
        <!-- Définition de la flèche -->
        <defs>
          <marker
            id="arrowhead"
            markerWidth="10"
            markerHeight="7"
            refX="9"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 10 3.5, 0 7" fill="#6366f1" />
          </marker>
        </defs>
      </svg>
      
      <div class="flex gap-6 overflow-x-auto min-w-max relative z-10">
        {#each columns as column}
          <div class="flex-shrink-0 w-80 {column.color} border-2 border-dashed rounded-lg p-4 min-h-[400px]">
            <!-- En-tête -->
            <div class="mb-4">
              <div class="flex items-center justify-between mb-2">
                <h3 class="font-semibold text-gray-800 text-sm">
                  {column.name}
                </h3>
                <button
                  class="btn btn-xs btn-ghost"
                  on:click={() => openModal(column.id)}
                >
                  <Icon name="plus" size="sm" />
                </button>
              </div>
              
              {#if column.canConnectTo.length > 0}
                <div class="text-xs text-gray-500">
                  → {column.canConnectTo.join(', ')}
                </div>
              {/if}
            </div>

            <!-- Post-its -->
            <div class="space-y-3">
              {#each getPostItsByColumn(column.id) as postIt}
                <div 
                  class="relative bg-white border-2 rounded-lg p-3 min-h-[100px] shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer {getPostItColor(postIt.votes)}"
                  class:border-blue-500={isValidTarget(postIt)}
                  class:bg-blue-50={isValidTarget(postIt)}
                  class:ring-2={connectingFrom === postIt.id}
                  class:ring-orange-400={connectingFrom === postIt.id}
                  data-postit-id={postIt.id}
                  on:click={() => handlePostItClick(postIt)}
                  role="button"
                  tabindex="0"
                  on:keydown={(e) => e.key === 'Enter' && handlePostItClick(postIt)}
                >
                  <!-- Badge votes -->
                  {#if postIt.votes > 0}
                    <div class="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold">
                      {postIt.votes}
                    </div>
                  {/if}

                  <!-- Port de sortie -->
                  {#if column.canConnectTo.length > 0}
                    <div class="absolute top-1/2 -right-2 transform -translate-y-1/2">
                      {#if connectingFrom === postIt.id}
                        <button
                          class="w-4 h-4 bg-red-500 border-2 border-white rounded-full shadow-md hover:scale-110 transition-transform duration-200"
                          on:click|stopPropagation={cancelConnection}
                          title="Annuler la connexion"
                          aria-label="Annuler la connexion"
                        >
                        </button>
                      {:else}
                        <button
                          class="w-4 h-4 bg-orange-500 border-2 border-white rounded-full shadow-md opacity-70 hover:opacity-100 hover:scale-110 transition-all duration-200"
                          class:opacity-100={hasOutgoingConnections(postIt.id)}
                          class:scale-110={hasOutgoingConnections(postIt.id)}
                          on:click|stopPropagation={() => startConnection(postIt.id)}
                          title="Créer une connexion"
                          aria-label="Créer une connexion"
                        >
                        </button>
                      {/if}
                    </div>
                  {/if}

                  <!-- Port d'entrée -->
                  {#if hasIncomingConnections(postIt.id) || isValidTarget(postIt)}
                    <div 
                      class="absolute top-1/2 -left-2 transform -translate-y-1/2 w-4 h-4 border-2 border-white rounded-full shadow-md"
                      class:bg-green-500={hasIncomingConnections(postIt.id)}
                      class:bg-blue-500={isValidTarget(postIt)}
                      class:animate-pulse={isValidTarget(postIt)}
                    >
                    </div>
                  {/if}

                  <!-- Contenu -->
                  <div class="text-sm mb-3 pr-2">
                    {postIt.content}
                  </div>

                  <!-- Actions -->
                  <div class="flex justify-between items-center">
                    <button
                      class="btn btn-xs btn-ghost text-green-600 hover:bg-green-100"
                      on:click|stopPropagation={() => vote(postIt.id)}
                      title="Voter pour cette idée"
                    >
                      <Icon name="thumb-up" size="sm" />
                    </button>
                    
                    <div class="text-xs text-gray-500 flex items-center gap-1">
                      <span>{connections.filter(c => c.from === postIt.id).length} → | ← {connections.filter(c => c.to === postIt.id).length}</span>
                      
                      <!-- Bouton pour supprimer les connexions sortantes -->
                      {#if connections.some(c => c.from === postIt.id)}
                        <button
                          class="btn btn-xs btn-ghost text-red-500 hover:bg-red-100"
                          on:click|stopPropagation={() => {
                            const outgoingConnections = connections.filter(c => c.from === postIt.id);
                            outgoingConnections.forEach(conn => removeConnection(conn.id));
                          }}
                          title="Supprimer les connexions sortantes"
                        >
                          <Icon name="unlink" size="sm" />
                        </button>
                      {/if}
                    </div>
                  </div>

                  <!-- Indicateur de cible -->
                  {#if isValidTarget(postIt)}
                    <div class="absolute inset-0 border-2 border-dashed border-blue-500 rounded-lg bg-blue-100 bg-opacity-50 flex items-center justify-center">
                      <div class="bg-blue-500 text-white px-2 py-1 rounded text-xs font-bold">
                        Cliquer pour connecter
                      </div>
                    </div>
                  {/if}
                </div>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    </div>

    <!-- Instructions -->
    <div class="grid md:grid-cols-2 gap-6">
      <!-- Mode d'emploi -->
      <div class="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 class="font-semibold text-blue-900 mb-3 flex items-center gap-2">
          <Icon name="info" size="sm" />
          Mode d'emploi
        </h3>
        <ul class="text-sm text-blue-800 space-y-2">
          <li class="flex items-start gap-2">
            <Icon name="plus" size="sm" className="text-blue-600 mt-0.5" />
            <span><strong>Ajouter :</strong> Cliquez sur le "+" dans une colonne</span>
          </li>
          <li class="flex items-start gap-2">
            <Icon name="thumb-up" size="sm" className="text-blue-600 mt-0.5" />
            <span><strong>Voter :</strong> Cliquez sur le pouce vers le haut</span>
          </li>
          <li class="flex items-start gap-2">
            <Icon name="link" size="sm" className="text-blue-600 mt-0.5" />
            <span><strong>Connecter :</strong> Cliquez sur le port orange → cible bleue</span>
          </li>
          <li class="flex items-start gap-2">
            <Icon name="unlink" size="sm" className="text-blue-600 mt-0.5" />
            <span><strong>Supprimer connexions :</strong> Cliquez sur l'icône "unlink"</span>
          </li>
          <li class="flex items-start gap-2">
            <Icon name="x" size="sm" className="text-blue-600 mt-0.5" />
            <span><strong>Annuler :</strong> Cliquez sur le port rouge o
      </div>

      <!-- Règles de connexion -->
      <div class="bg-green-50 border border-green-200 rounded-lg p-4">
        <h3 class="font-semibold text-green-900 mb-3 flex items-center gap-2">
          <Icon name="check-circle" size="sm" />
          Règles de connexion
        </h3>
        <ul class="text-sm text-green-800 space-y-1">
          {#each columns as column}
            {#if column.canConnectTo.length > 0}
              <li>
                <strong>{column.name}</strong> → {column.canConnectTo.join(', ')}
              </li>
            {:else}
              <li>
                <strong>{column.name}</strong> → (fin de chaîne)
              </li>
            {/if}
          {/each}
        </ul>
      </div>
    </div>
  </div>
</div>

<!-- Modal d'ajout -->
{#if showModal}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">
        Ajouter un post-it - {columns.find(c => c.id === newQuestion)?.name}
      </h3>
      
      <div class="form-control mb-4">
        <textarea
          bind:value={newContent}
          class="textarea textarea-bordered h-24"
          placeholder="Décrivez votre idée..."
          on:keydown={(e) => {
            if (e.key === 'Enter' && e.ctrlKey) {
              createPostIt();
            }
          }}
        ></textarea>
      </div>
      
      <div class="modal-action">
        <button 
          class="btn btn-ghost" 
          on:click={() => showModal = false}
        >
          Annuler
        </button>
        <button 
          class="btn btn-primary" 
          on:click={createPostIt}
          disabled={!newContent.trim()}
        >
          Créer
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- Indicateur de mode connexion -->
{#if isConnecting}
  <div class="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-orange-500 text-white px-4 py-2 rounded-lg shadow-lg">
    <div class="flex items-center gap-2">
      <Icon name="link" size="sm" />
      <span>Mode connexion - Cliquez sur une cible valide (bleue)</span>
      <button 
        class="btn btn-xs btn-ghost text-white hover:bg-orange-600"
        on:click={cancelConnection}
      >
        <Icon name="x" size="sm" />
      </button>
    </div>
  </div>
{/if}