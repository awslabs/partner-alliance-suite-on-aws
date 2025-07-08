<script lang="ts">
  import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import { onMount, createEventDispatcher } from 'svelte';
  import Icon from '$lib/components/ui/Icon.svelte';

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
  let lastPostItsHash = '';

  // Créer un hash des post-its pour détecter les changements
  function createPostItsHash(postIts: WorkingBackwardsPostIt[]): string {
    return JSON.stringify(postIts.map(p => ({
      id: p.id,
      connectionsRight: p.connectionsRight
    })));
  }

  // Calculer les positions des connexions
  async function calculateConnections() {
    if (!containerElement) {
      return;
    }

    // Vérifier si les post-its ont changé
    const currentHash = createPostItsHash(postIts);
    if (currentHash === lastPostItsHash && connections.length > 0) {
      return; // Pas de changement, pas besoin de recalculer
    }
    lastPostItsHash = currentHash;

    // Permettre au DOM de se mettre à jour avant de calculer les positions
    await new Promise(resolve => setTimeout(resolve, 10));

    try {
      const newConnections: typeof connections = [];
      
      console.log('🔍 [ConnectionLines] Calcul des connexions');
      console.log('🔍 [ConnectionLines] Nombre de post-its reçus:', postIts.length);
      console.log('🔍 [ConnectionLines] Post-its avec connectionsRight:', postIts.filter(p => p.connectionsRight && p.connectionsRight.length > 0));
      
      postIts.forEach(postIt => {
        console.log('🔍 [ConnectionLines] Vérification post-it:', postIt.id, 'connectionsRight:', postIt.connectionsRight);
        
        if (postIt.connectionsRight && postIt.connectionsRight.length > 0) {
          console.log('✅ [ConnectionLines] Post-it avec connexions:', postIt.id, postIt.connectionsRight);
          
          const sourceElement = containerElement.querySelector(`[data-postit-id="${postIt.id}"]`) as HTMLElement;
          if (!sourceElement) {
            console.warn('❌ [ConnectionLines] Élément source non trouvé:', postIt.id);
            return;
          }

          // Éliminer les doublons dans les connexions
          const uniqueTargets = [...new Set(postIt.connectionsRight)];
          
          uniqueTargets.forEach(targetId => {
            const targetElement = containerElement.querySelector(`[data-postit-id="${targetId}"]`) as HTMLElement;
            if (!targetElement) {
              console.warn('❌ [ConnectionLines] Élément cible non trouvé:', targetId);
              return;
            }

            // Utiliser getBoundingClientRect pour obtenir les positions absolues
            const sourceRect = sourceElement.getBoundingClientRect();
            const targetRect = targetElement.getBoundingClientRect();
            const containerRect = containerElement.getBoundingClientRect();
            
            // Position du point de départ (bord droit du post-it source)
            const fromX = sourceRect.right - containerRect.left;
            const fromY = sourceRect.top + sourceRect.height / 2 - containerRect.top;
            
            // Position du point d'arrivée (bord gauche du post-it cible)
            const toX = targetRect.left - containerRect.left;
            const toY = targetRect.top + targetRect.height / 2 - containerRect.top;

            // Calculer le point milieu pour le bouton de suppression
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
            
            console.log('✅ [ConnectionLines] Connexion créée:', connection);
            newConnections.push(connection);
          });
        }
      });

      console.log('🔗 [ConnectionLines] Total connexions calculées:', newConnections.length);
      connections = newConnections;
    } catch (error) {
      console.error('Erreur lors du calcul des connexions:', error);
    }
  }

  // Générer le path SVG avec courbe fluide
  function generatePath(from: { x: number; y: number }, to: { x: number; y: number }): string {
    const deltaX = to.x - from.x;
    const deltaY = to.y - from.y;
    
    // Points de contrôle pour une courbe Bézier fluide
    const controlPoint1X = from.x + deltaX * 0.5;
    const controlPoint1Y = from.y;
    const controlPoint2X = from.x + deltaX * 0.5;
    const controlPoint2Y = to.y;
    
    // Courbe Bézier cubique pour un rendu fluide
    return `M ${from.x} ${from.y} C ${controlPoint1X} ${controlPoint1Y}, ${controlPoint2X} ${controlPoint2Y}, ${to.x} ${to.y}`;
  }

  // Recalculer lors du redimensionnement (avec debounce)
  let resizeTimeout: number;
  function handleResize() {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      lastPostItsHash = ''; // Force le recalcul
      calculateConnections();
    }, 100);
  }

  // Recalculer lors du scroll (avec debounce)
  let scrollTimeout: number;
  function handleScroll() {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      lastPostItsHash = ''; // Force le recalcul
      calculateConnections();
    }, 50);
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

  // Réactif aux changements de postIts et containerElement
  $: if (postIts && containerElement) {
    console.log('🔍 [ConnectionLines] Réactivité déclenchée - postIts:', postIts.length, 'containerElement:', !!containerElement);
    calculateConnections();
  }
  
  // Réactif spécifique pour containerElement
  $: if (containerElement) {
    console.log('🔍 [ConnectionLines] Container element maintenant disponible !');
    calculateConnections();
  }

  onMount(() => {
    calculateConnections();
    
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
      clearTimeout(resizeTimeout);
      clearTimeout(scrollTimeout);
    };
  });
</script>

{#if containerElement}
  <svg
    bind:this={svgElement}
    class="absolute inset-0 pointer-events-none z-0"
    style="width: 100%; height: 100%;"
  >
    {#each connections as connection (connection.id)}
      <!-- Groupe pour chaque connexion avec gestion du survol -->
      <g
        on:mouseenter={() => handleConnectionHover(connection.id)}
        on:mouseleave={handleConnectionLeave}
        class="pointer-events-auto"
      >
        <!-- Ligne de connexion rouge courbée -->
        <path
          d={generatePath(connection.from, connection.to)}
          stroke="#ef4444"
          stroke-width="3"
          fill="none"
          stroke-linecap="round"
          class="drop-shadow-sm cursor-pointer"
        />
        
        <!-- Flèche rouge à la fin -->
        <polygon
          points="{connection.to.x - 10},{connection.to.y - 5} {connection.to.x},{connection.to.y} {connection.to.x - 10},{connection.to.y + 5}"
          fill="#ef4444"
          class="drop-shadow-sm"
        />
        
        <!-- Bouton de suppression au milieu (visible au survol) -->
        {#if hoveredConnection === connection.id}
          <g transform="translate({connection.midpoint.x}, {connection.midpoint.y})">
            <!-- Cercle de fond -->
            <circle
              cx="0"
              cy="0"
              r="12"
              fill="white"
              stroke="#ef4444"
              stroke-width="2"
              class="drop-shadow-md cursor-pointer"
              on:click={() => removeConnection(connection.sourceId, connection.targetId)}
            />
            <!-- Icône X -->
            <path
              d="M-4,-4 L4,4 M4,-4 L-4,4"
              stroke="#ef4444"
              stroke-width="2"
              stroke-linecap="round"
              class="cursor-pointer pointer-events-none"
            />
          </g>
        {/if}
      </g>
    {/each}
  </svg>
{/if}