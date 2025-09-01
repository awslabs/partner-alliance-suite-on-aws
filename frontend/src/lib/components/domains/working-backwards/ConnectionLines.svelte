<script lang="ts">
  import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import { onMount, createEventDispatcher } from 'svelte';
  import Icon from '../../ui/Icon.svelte';

  // Props
  export let postIts: WorkingBackwardsPostIt[] = [];
  export let containerElement: HTMLElement | null = null;
  export let readonly = false;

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
    
    if (!containerElement) {
      return;
    }

    // Calculer la taille réelle du contenu scrollable
    svgWidth = Math.max(containerElement.scrollWidth, containerElement.clientWidth);
    svgHeight = Math.max(containerElement.scrollHeight, containerElement.clientHeight);
    
    const newConnections: typeof connections = [];
    
    postIts.forEach(postIt => {
      
      if (postIt.connectionsRight && postIt.connectionsRight.length > 0) {
        const sourceElement = containerElement.querySelector(`[data-postit-id="${postIt.id}"]`) as HTMLElement;
        if (!sourceElement) {
          return;
        }

        // Éliminer les doublons dans les connexions
        const uniqueTargets = [...new Set(postIt.connectionsRight)];
        
        uniqueTargets.forEach(targetId => {
          const targetPostIt = postIts.find(p => p.id === targetId);
          
          // VALIDATION : Vérifier que la connexion est logique
          // Accepter toutes les connexions entre colonnes différentes (pas de connexions vers soi-même)
          const questionOrder = ['customer', 'problem', 'big_idea', 'experience', 'validation'];
          const sourceIndex = questionOrder.indexOf(postIt.question);
          const targetIndex = targetPostIt ? questionOrder.indexOf(targetPostIt.question) : -1;
          
          // Rejeter seulement les connexions invalides
          if (targetIndex === -1) {
            return;
          }
          
          // Rejeter les connexions vers la même colonne (sauf si c'est un post-it différent dans la même colonne)
          if (sourceIndex === targetIndex && postIt.id === targetId) {
            return;
          }
          
          const targetElement = containerElement.querySelector(`[data-postit-id="${targetId}"]`) as HTMLElement;
          if (!targetElement) {
            return;
          }

          // Calculer les positions relatives au conteneur
          const sourceRect = sourceElement.getBoundingClientRect();
          const targetRect = targetElement.getBoundingClientRect();
          const containerRect = containerElement.getBoundingClientRect();
          
          // Positions relatives au conteneur avec ajustement pour le scroll
          const scrollLeft = containerElement.scrollLeft || 0;
          const scrollTop = containerElement.scrollTop || 0;
          
          // Point de départ : port de sortie à droite du post-it source
          const fromX = sourceRect.right - containerRect.left + scrollLeft + 8;
          const fromY = sourceRect.top + sourceRect.height / 2 - containerRect.top + scrollTop;
          
          // Point d'arrivée : port d'entrée à gauche du post-it cible
          const toX = targetRect.left - containerRect.left + scrollLeft - 8;
          const toY = targetRect.top + targetRect.height / 2 - containerRect.top + scrollTop;
          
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
      }, 100); // Augmenté le délai pour s'assurer que le DOM est prêt
    }
  }

  // Recalculer aussi quand containerElement devient disponible
  $: if (containerElement && postIts.length > 0) {
    setTimeout(() => {
      calculateConnections();
    }, 150);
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
    class="absolute inset-0 pointer-events-none z-10"
    width="100%"
    height="100%"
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
        
        <!-- Bouton de suppression au milieu (seulement en mode édition) -->
        {#if !readonly}
          <circle
            cx={connection.midpoint.x}
            cy={connection.midpoint.y}
            r="8"
            fill="white"
            stroke="#ef4444"
            stroke-width="2"
            class="connection-remove-btn pointer-events-auto cursor-pointer"
            role="button"
            tabindex="0"
            aria-label="Supprimer la connexion"
            on:click={() => removeConnection(connection.sourceId, connection.targetId)}
            on:keydown={(e) => e.key === 'Enter' || e.key === ' ' ? removeConnection(connection.sourceId, connection.targetId) : null}
            on:mouseenter={() => handleConnectionHover(connection.id)}
            on:mouseleave={() => handleConnectionLeave()}
          />
          <text
            x={connection.midpoint.x}
            y={connection.midpoint.y + 1}
            text-anchor="middle"
            class="connection-remove-text pointer-events-auto cursor-pointer text-xs fill-red-500"
            role="button"
            tabindex="0"
            aria-label="Supprimer la connexion"
            on:click={() => removeConnection(connection.sourceId, connection.targetId)}
            on:keydown={(e) => e.key === 'Enter' || e.key === ' ' ? removeConnection(connection.sourceId, connection.targetId) : null}
            on:mouseenter={() => handleConnectionHover(connection.id)}
            on:mouseleave={() => handleConnectionLeave()}
          >×</text>
        {/if}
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