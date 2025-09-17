<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { fly, fade, scale } from "svelte/transition";
  import { cubicOut, cubicInOut } from "svelte/easing";
  import { t } from "$lib/utils/temp-i18n";

  export let activeTab: string;
  export let previousTab: string = "";
  export let transitionType: "slide" | "fade" | "scale" | "none" = "slide";
  export let duration: number = 300;
  export let disabled: boolean = false;

  const dispatch = createEventDispatcher<{
    transitionStart: { from: string; to: string };
    transitionEnd: { from: string; to: string };
  }>();

  let isTransitioning: boolean = false;
  let transitionKey = activeTab;

  // Surveiller les changements d'onglet actif
  $: if (activeTab !== transitionKey && !isTransitioning) {
    handleTabChange(transitionKey, activeTab);
  }

  async function handleTabChange(from: string, to: string): Promise<void> {
    if (disabled || from === to) return;

    isTransitioning = true;

    dispatch("transitionStart", { from, to });

    // Attendre la fin de la transition
    await new Promise((resolve) => setTimeout(resolve, duration));

    transitionKey = to;
    isTransitioning = false;

    dispatch("transitionEnd", { from, to });
  }

  function getTransitionParams(direction: "in" | "out"): any {
    const baseParams = {
      duration,
      easing: cubicOut,
    };

    switch (transitionType) {
      case "slide":
        return {
          ...baseParams,
          x: direction === "in" ? 50 : -50,
          opacity: direction === "in" ? 0 : 1,
        };

      case "fade":
        return {
          ...baseParams,
          opacity: direction === "in" ? 0 : 1,
        };

      case "scale":
        return {
          ...baseParams,
          start: direction === "in" ? 0.95 : 1,
          opacity: direction === "in" ? 0 : 1,
          easing: cubicInOut,
        };

      default:
        return { duration: 0 };
    }
  }

  // Déterminer la direction de la transition basée sur l'ordre des onglets
  function getSlideDirection(from: string, to: string): number {
    const tabOrder = ["matrix", "roadmap", "swot"];
    const fromIndex = tabOrder.indexOf(from);
    const toIndex = tabOrder.indexOf(to);

    if (fromIndex === -1 || toIndex === -1) return 50;

    return toIndex > fromIndex ? 50 : -50;
  }
</script>

<div class="tab-transition-container" class:transitioning={isTransitioning}>
  {#key transitionKey}
    <div
      class="tab-content"
      in:fly={transitionType === "slide"
        ? {
            ...getTransitionParams("in"),
            x: getSlideDirection(previousTab, activeTab),
          }
        : undefined}
      out:fly={transitionType === "slide"
        ? {
            ...getTransitionParams("out"),
            x: -getSlideDirection(previousTab, activeTab),
          }
        : undefined}
    >
      <slot />
    </div>
  {/key}
</div>

<style>
  .tab-transition-container {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
  }

  .tab-content {
    width: 100%;
    height: 100%;
    position: relative;
  }

  .transitioning {
    pointer-events: none;
  }

  /* Optimisations pour les performances */
  .tab-transition-container,
  .tab-content {
    will-change: transform, opacity;
    backface-visibility: hidden;
    transform-style: preserve-3d;
  }

  /* Support pour les animations réduites */
  @media (prefers-reduced-motion: reduce) {
    .tab-content {
      transition: none !important;
      animation: none !important;
    }
  }

  /* Optimisations GPU */
  .tab-content {
    transform: translateZ(0);
  }
</style>
