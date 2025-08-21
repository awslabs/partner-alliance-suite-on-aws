<script lang="ts">
  import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import { onMount, createEventDispatcher } from 'svelte';
  import Icon from '../../ui/Icon.svelte';

  // Props
  export let postIts: WorkingBackwardsPostIt[] = [];
  export let containerElement: HTMLElement | null = null;

  // Events
  const dispatch = createEventDispatcher<{
    removeConnection: { sourceId: string; targetId: string };
  }>();

  let svgElement: SVGSVGElement;
  let connections: Array<{
    from: { x: number; y: number };
    to: { x: number; y: number };
    id: string;
    sourceId: string;
    targetId: string;
    midpoint: { x: number; y: number };
  }> = [];
  let hoveredConnection: string | null = null;
  let svgWidth = 0;
  let svgHeight = 0;

  // Calculer les positions des connexions de manière simplifiée
  function calculateConnections() {
    console.log("🚀 DEBUT calculateConnections");
    if (!containerElement) {
      console.log("❌ Pas de containerElement");
      return;
    }

    // Calculer la taille réelle du contenu scrollable
    svgWidth = Math.max(containerElement.scrollWidth, containerElement.clientWidth);
    svgHeight = Math.max(containerElement.scrollHeight, containerElement.clientHeight);
    
    const newConnections: typeof connections = [];
    
    console.log("🔍 DEBUG: Analyse des connexions dans les post-its");
    postIts.forEach(postIt => {
      console.log(`📝 PostIt ${postIt.id} (question: ${postIt.question}):`, {
        content: postIt.content?.substring(0, 30) + "...",
        connectionsRight: postIt.connectionsRight,
        connectionsLeft: postIt.connectionsLeft
      });
      
      if (postIt.connectionsRight && postIt.connectionsRight.length > 0) {
        const sourceElement = containerElement.querySelector(`[data-postit-id="${postIt.id}"]`) as HTMLElement;
        if (!sourceElement) {
          return;
        }

        // Éliminer les doublons dans les connexions
        const uniqueTargets = [...new Set(postIt.connectionsRight)];
        
        uniqueTargets.forEach(targetId => {
          const targetPostIt = postIts.find(p => p.id === targetId);
          
          // VALIDATION : Vérifier que la connexion est logique (colonnes consécutives de gauche à droite)
          // Inclure toutes les questions possibles dans l'ordre logique
          const questionOrder = ['customer', 'problem', 'big_idea', 'experience', 'validation'];
          const sourceIndex = questionOrder.indexOf(postIt.question);
          const targetIndex = targetPostIt ? questionOrder.indexOf(targetPostIt.question) : -1;
          
          // Ne garder que les connexions vers la colonne suivante
          if (targetIndex !== sourceIndex + 1) {
            console.log(`  ❌ Connexion invalide ignorée: ${postIt.question} → ${targetPostIt?.question} (index ${sourceIndex} → ${targetIndex})`);
            return;
          }
          
          console.log(`  ✅ Connexion valide: ${postIt.question} → ${targetPostIt?.question}`);
          
          const targetElement = containerElement.querySelector(`[data-postit-id="${targetId}"]`) as HTMLElement;
          if (!targetElement) {
            console.log(`  ❌ Element DOM non trouvé pour ${targetId}`);
            return;
          }

          // Calculer les positions relatives au conteneur
          const sourceRect = sourceElement.getBoundingClientRect();
          const targetRect = targetElement.getBoundingClientRect();
          const containerRect = containerElement.getBoundingClientRect();
          
          // Positions relatives au conteneur (sans scroll car le SVG suit le conteneur)
          const fromX = sourceRect.right - containerRect.left;
          const fromY = sourceRect.top + sourceRect.height / 2 - containerRect.top;
          
          const toX = targetRect.left - containerRect.left;
          const toY = targetRect.top + targetRect.height / 2 - containerRect.top;
          

          
          // Point milieu pour le bouton de suppression
          const midX = (fromX + toX) / 2;
          const midY = (fromY + toY) / 2;

          const connection = {
            from: { x: fromX, y: fromY },
            to: { x: toX, y: toY },
            id: `${postIt.id}-${targetId}`,
            sourceId: postIt.id,
            targetId: targetId,
            midpoint: { x: midX, y: midY }
          };
          
          newConnections.push(connection);
        });
      }
    });

    connections = newConnections;
    console.log("✅ FIN calculateConnections - Connexions créées:", newConnections.length);
    console.log("📋 RÉSUMÉ DES CONNEXIONS:");
    newConnections.forEach(conn => {
      const sourcePostIt = postIts.find(p => p.id === conn.sourceId);
      const targetPostIt = postIts.find(p => p.id === conn.targetId);
      console.log(`  ${sourcePostIt?.question} → ${targetPostIt?.question} (${conn.sourceId.substring(0,8)} → ${conn.targetId.substring(0,8)})`);
    });
  }

  // Supprimer une connexion
  function removeConnection(sourceId: string, targetId: string) {
    dispatch('removeConnection', { sourceId, targetId });
  }

  // Gestion du survol des connexions
  function handleConnectionHover(connectionId: string) {
    hoveredConnection = connectionId;
  }

  function handleConnectionLeave() {
    hoveredConnection = null;
  }

  // Créer un hash des connexions pour détecter les changements
  function createConnectionsHash(postIts: WorkingBackwardsPostIt[]): string {
    return JSON.stringify(postIts.map(p => ({
      id: p.id,
      connectionsRight: p.connectionsRight || []
    })).sort((a, b) => a.id.localeCompare(b.id)));
  }

  let lastConnectionsHash = '';

  // Recalculer quand les données changent
  $: if (postIts && containerElement) {
    const currentHash = createConnectionsHash(postIts);
    if (currentHash !== lastConnectionsHash) {
      lastConnectionsHash = currentHash;
      // Force un recalcul complet avec un délai pour laisser le DOM se mettre à jour
      setTimeout(() => {
        connections = []; // Reset les connexions existantes
        svgWidth = 0; // Reset les dimensions du SVG
        svgHeight = 0;
        calculateConnections();
      }, 50);
    }
  }

  // Fonction pour forcer un refresh complet
  function forceRefresh() {
    connections = [];
    lastConnectionsHash = '';
    // Reset aussi les dimensions du SVG
    svgWidth = 0;
    svgHeight = 0;
    setTimeout(calculateConnections, 100);
  }

  onMount(() => {
    calculateConnections();
    
    // Recalculer lors du redimensionnement
    const handleResize = () => {
      forceRefresh();
    };
    
    // Recalculer lors du scroll horizontal
    const handleScroll = () => {
      forceRefresh();
    };
    
    window.addEventListener('resize', handleResize);
    
    // Ajouter l'écouteur de scroll sur le conteneur
    if (containerElement) {
      containerElement.addEventListener('scroll', handleScroll);
    }
    
    return () => {
      window.removeEventListener('resize', handleResize);
      if (containerElement) {
        containerElement.removeEventListener('scroll', handleScroll);
      }
    };
  });

  // Exposer la fonction de refresh pour debug
  if (typeof window !== 'undefined') {
    (window as any).refreshConnections = forceRefresh;
  }
</script>

{#if containerElement && connections.length > 0}
  <svg
    bind:this={svgElement}
    class="absolute top-0 left-0 pointer-events-none z-0"
    width={svgWidth}
    height={svgHeight}
    style="overflow: visible;"
  >
    {#each connections as connection (connection.id)}
      <g class="connection-group">
        <!-- Ligne de connexion -->
        <path
          d="M {connection.from.x} {connection.from.y} Q {(connection.from.x + connection.to.x) / 2} {connection.from.y} {connection.to.x} {connection.to.y}"
          stroke="#6366f1"
          stroke-width="2"
          fill="none"
          class="connection-line"
          class:hovered={hoveredConnection === connection.id}
        />
        
        <!-- Flèche à la fin -->
        <polygon
          points="{connection.to.x - 8},{connection.to.y - 4} {connection.to.x},{connection.to.y} {connection.to.x - 8},{connection.to.y + 4}"
          fill="#6366f1"
          class="connection-arrow"
        />
        
        <!-- Bouton de suppression au milieu -->
        <circle
          cx={connection.midpoint.x}
          cy={connection.midpoint.y}
          r="8"
          fill="white"
          stroke="#ef4444"
          stroke-width="2"
          class="connection-remove-btn pointer-events-auto cursor-pointer"
          on:click={() => removeConnection(connection.sourceId, connection.targetId)}
          on:mouseenter={() => handleConnectionHover(connection.id)}
          on:mouseleave={() => handleConnectionLeave()}
        />
        <text
          x={connection.midpoint.x}
          y={connection.midpoint.y + 1}
          text-anchor="middle"
          class="connection-remove-text pointer-events-auto cursor-pointer text-xs fill-red-500"
          on:click={() => removeConnection(connection.sourceId, connection.targetId)}
          on:mouseenter={() => handleConnectionHover(connection.id)}
          on:mouseleave={() => handleConnectionLeave()}
        >×</text>
      </g>
    {/each}
  </svg>
{/if}

<style>
  .connection-line {
    transition: stroke-width 0.2s ease;
  }
  
  .connection-line.hovered {
    stroke-width: 3;
  }
  
  .connection-remove-btn:hover {
    fill: #fef2f2;
  }
  
  .connection-remove-text {
    font-family: monospace;
    font-weight: bold;
    user-select: none;
  }
</style>