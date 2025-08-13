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
          const targetElement = containerElement.querySelector(`[data-postit-id="${targetId}"]`) as HTMLElement;
          if (!targetElement) {
            return;
          }

          // TOUJOURS recalculer les positions à partir des éléments HTML réels
          const sourceRect = sourceElement.getBoundingClientRect();
          const targetRect = targetElement.getBoundingClientRect();
          const containerRect = containerElement.getBoundingClientRect();
          
          // Prendre en compte le scroll horizontal et vertical du conteneur
          const scrollLeft = containerElement.scrollLeft;
          const scrollTop = containerElement.scrollTop;
          
          // Point de départ : centre du bord droit du post-it source
          const fromX = sourceRect.right - containerRect.left + scrollLeft;
          const fromY = sourceRect.top + sourceRect.height / 2 - containerRect.top + scrollTop;
          
          // Point d'arrivée : centre du bord gauche du post-it cible
          const toX = targetRect.left - containerRect.left + scrollLeft;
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

{#if containerElement}
  <Icon name="connection-line" className="absolute top-0 left-0 pointer-events-none z-0" />
{/if}