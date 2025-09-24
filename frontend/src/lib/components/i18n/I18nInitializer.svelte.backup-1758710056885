<!--
  Composant d'initialisation i18n
  Affiche l$_("domains.common.general.tatDeChargementEtGReLes_")initialisation
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { 
    initializationState, 
    initializationStats, 
    isI18nReady, 
    isInFallbackMode,
    InitializationState,
    waitForI18nReady
  } from '$lib/i18n';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Props
  export let showProgress = true;
  export let showErrors = false;
  export let autoHide = true;
  export let hideDelay = 2000;

  // État local
  let visible = true;
  let mounted = false;

  // Réactivité
  $: if (mounted && autoHide && $isI18nReady) {
    setTimeout(() => {
      visible = false;
    }, hideDelay);
  }

  // Fonction pour obtenir le message d'état
  function getStateMessage(state: InitializationState): string {
    switch (state) {
      case InitializationState.NOT_STARTED:
        return $_("domains.common.general.prParationDuSystMeDeTrad");
      case InitializationState.INITIALIZING:
        return $_("domains.common.general.initialisationDuSystMeI18n");
      case InitializationState.PRELOADING_ESSENTIALS:
        return $_("domains.common.general.chargementDesTraductionsEss");
      case InitializationState.VALIDATING:
        return $_("domains.common.general.validationDeLInitialisation");
      case InitializationState.READY:
        return $_("domains.common.general.systMeDeTraductionPrT");
      case InitializationState.FALLBACK_MODE:
        return $_("domains.common.general.modeDeCompatibilitActiv");
      case InitializationState.ERROR:
        return 'Erreur d\'initialisation';
      default:
        return $_("common.states.loading");
    }
  }

  // Fonction pour obtenir l'icône d'état
  function getStateIcon(state: InitializationState): string {
    switch (state) {
      case InitializationState.READY:
        return 'check-circle';
      case InitializationState.FALLBACK_MODE:
        return 'exclamation-triangle';
      case InitializationState.ERROR:
        return 'x-circle';
      default:
        return 'arrow-clockwise';
    }
  }

  // Fonction pour obtenir la couleur d'état
  function getStateColor(state: InitializationState): string {
    switch (state) {
      case InitializationState.READY:
        return 'text-success';
      case InitializationState.FALLBACK_MODE:
        return 'text-warning';
      case InitializationState.ERROR:
        return 'text-error';
      default:
        return 'text-info';
    }
  }

  onMount(() => {
    mounted = true;
  });
</script>

{#if visible && (!$isI18nReady || showProgress)}
  <div class="i18n-initializer" class:fade-out={$isI18nReady && autoHide}>
    <div class="alert shadow-lg max-w-md mx-auto">
      <div class="flex items-center gap-3">
        <!-- Icône d'état -->
        <div class="flex-shrink-0">
          {#if $initializationState === InitializationState.INITIALIZING || $initializationState === InitializationState.PRELOADING_ESSENTIALS || $initializationState === InitializationState.VALIDATING}
            <span class="loading loading-spinner loading-sm {getStateColor($initializationState)}"></span>
          {:else}
            <Icon 
              name={getStateIcon($initializationState)} 
              size="sm" 
              className="{getStateColor($initializationState)}" 
            />
          {/if}
        </div>

        <!-- Message d'état -->
        <div class="flex-1">
          <div class="font-medium text-sm">
            {getStateMessage($initializationState)}
          </div>
          
          {#if showProgress && $initializationStats.duration}
            <div class="text-xs opacity-70 mt-1">
              Initialisé en {$initializationStats.duration}ms
            </div>
          {/if}

          {#if $isInFallbackMode}
            <div class="text-xs text-warning mt-1">
              Certaines traductions peuvent être indisponibles
            </div>
          {/if}
        </div>

        <!-- Bouton de fermeture -->
        {#if $isI18nReady}
          <button 
            class="btn btn-ghost btn-xs" 
            on:click={() => visible = false}
            aria-label=$_("common.actions.close")
          >
            <Icon name="x" size="xs" />
          </button>
        {/if}
      </div>

      <!-- Barre de progression -->
      {#if showProgress && !$isI18nReady}
        <div class="w-full bg-base-300 rounded-full h-1 mt-3">
          <div 
            class="bg-info h-1 rounded-full transition-all duration-300"
            style="width: {
              $initializationState === InitializationState.NOT_STARTED ? '0%' :
              $initializationState === InitializationState.INITIALIZING ? '25%' :
              $initializationState === InitializationState.PRELOADING_ESSENTIALS ? '50%' :
              $initializationState === InitializationState.VALIDATING ? '75%' :
              '100%'
            }"
          ></div>
        </div>
      {/if}

      <!-- Affichage des erreurs -->
      {#if showErrors && $initializationStats.errors.length > 0}
        <div class="mt-3 p-2 bg-error/10 rounded text-xs">
          <div class="font-medium text-error mb-1">
            Erreurs détectées ({$initializationStats.errors.length})
          </div>
          {#each $initializationStats.errors.slice(-3) as error}
            <div class="text-error/80 truncate">
              {error.message}
            </div>
          {/each}
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .i18n-initializer {
    position: fixed;
    top: 1rem;
    right: 1rem;
    z-index: 1000;
    transition: opacity 0.3s ease-in-out;
  }

  .fade-out {
    opacity: 0;
    pointer-events: none;
  }

  @media (max-width: 640px) {
    .i18n-initializer {
      top: 0.5rem;
      right: 0.5rem;
      left: 0.5rem;
    }
  }
</style>