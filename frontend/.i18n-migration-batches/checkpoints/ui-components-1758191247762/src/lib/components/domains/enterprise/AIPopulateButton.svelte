<!--
  Composant AIPopulateButton - Bouton de pré-peuplement IA
  
  Ce composant gère le bouton de pré-peuplement automatique des données
  d'entreprise via l'IA avec états de chargement et feedback visuel.
-->
<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import type { AIPopulateButtonProps } from '$lib/types/enterprise.types';
  import { t } from '$lib/utils/temp-i18n';

  // Props
  export let companyName: string;
  export let onPopulate: ((companyName: string) => Promise<void>) | undefined = undefined;
  export let loading: boolean = false;
  export let disabled: boolean = false;
  export let className: string = '';

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    populate: string;
  }>();

  // Variables réactives
  $: canPopulate = companyName.trim().length >= 2 && !loading && !disabled;
  $: buttonText = loading ? 'Recherche en cours...' : t('common.prePeuplerAvecL') + 'IA';
  $: tooltipText = getTooltipText();

  /**
   * Obtenir le texte du tooltip selon l'état
   */
  function getTooltipText(): string {
    if (loading) {
      return 'Recherche d\'informations en cours...';
    }
    
    if (disabled) {
      return t('common.prePeuplementIaNonDisponible');
    }
    
    if (companyName.trim().length < 2) {
      return t('common.saisissezAuMoins2CaracteresPourUtiliserL') + ' + IA';
    }
    
    return 'Rechercher automatiquement les informations de cette entreprise';
  }

  /**
   * Gérer le clic sur le bouton
   */
  async function handleClick(): Promise<void> {
    if (!canPopulate) return;
    
    if (onPopulate) {
      await onPopulate(companyName.trim());
    } else {
      dispatch('populate', companyName.trim());
    }
  }

  /**
   * Obtenir les classes CSS du bouton
   */
  function getButtonClasses(): string {
    let classes = 'btn btn-outline btn-sm gap-2 shadow-none ' + className;
    
    if (loading) {
      classes += ' btn-disabled';
    } else if (canPopulate) {
      classes += ' btn-primary hover:btn-primary';
    } else {
      classes += ' btn-disabled';
    }
    
    return classes.trim();
  }

  /**
   * Obtenir les classes CSS de l'icône
   */
  function getIconClasses(): string {
    if (loading) {
      return 'text-gray-400';
    } else if (canPopulate) {
      return 'text-primary';
    } else {
      return 'text-gray-400';
    }
  }


</script>

<!-- Wrapper avec tooltip -->
<div class="tooltip tooltip-bottom" data-tip={tooltipText}>
  <button
    type="button"
    class={getButtonClasses()}
    on:click={handleClick}
    disabled={!canPopulate}
    aria-label={buttonText}
    data-test-id="ai-populate-button"
  >
    {#if loading}
      <!-- Indicateur de chargement -->
      <span class="loading loading-spinner loading-xs"></span>
      <span class="hidden sm:inline">Recherche...</span>
    {:else}
      <!-- Icône IA -->
      <Icon 
        name="lightbulb" 
        size="xs" 
        className={getIconClasses()}
      />
      <span class="hidden sm:inline">IA</span>
    {/if}
  </button>
</div>

<style>
  /* Animation pour l'état de chargement */
  .btn:disabled .loading {
    opacity: 0.7;
  }
  
  /* Amélioration de l'accessibilité */
  .btn:focus-visible {
    outline: 2px solid hsl(var(--p));
    outline-offset: 2px;
  }
  
  /* Transition douce pour les changements d'état */
  .btn {
    transition: all 0.2s ease-in-out;
  }
  
  /* Style spécial pour l'état de chargement */
  .btn.btn-disabled.loading-state {
    background-color: hsl(var(--p) / 0.1);
    border-color: hsl(var(--p) / 0.3);
    color: hsl(var(--p));
  }
</style>