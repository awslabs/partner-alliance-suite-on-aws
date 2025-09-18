<!--
  Composant garde pour l'i18n
  S'assure que les composants enfants ne sont rendus que lorsque l'i18n est prêt
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { 
    isI18nReady, 
    isInFallbackMode, 
    initializationState,
    InitializationState,
    waitForI18nReady 
  } from '$lib/i18n';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Props
  export let fallbackComponent: any = null;
  export let showLoader = true;
  export let loaderMessage = 'Chargement des traductions...';
  export let errorMessage = 'Erreur de chargement des traductions';
  export let allowFallbackMode = true;
  export let minLoadingTime = 500; // Temps minimum d'affichage du loader (ms)

  // État local
  let mounted = false;
  let loadingStartTime = 0;
  let canRender = false;

  // Fonction pour vérifier si on peut rendre le contenu
  function checkCanRender(): boolean {
    if (!mounted) return false;
    
    // Si l'i18n est prêt, on peut rendre
    if ($isI18nReady) return true;
    
    // Si on autorise le mode fallback et qu'on y est, on peut rendre
    if (allowFallbackMode && $isInFallbackMode) return true;
    
    return false;
  }

  // Réactivité pour mettre à jour canRender
  $: {
    const shouldRender = checkCanRender();
    
    if (shouldRender && !canRender) {
      // S'assurer que le loader est affiché pendant au moins minLoadingTime
      const elapsed = Date.now() - loadingStartTime;
      const remainingTime = Math.max(0, minLoadingTime - elapsed);
      
      setTimeout(() => {
        canRender = true;
      }, remainingTime);
    } else if (!shouldRender) {
      canRender = false;
    }
  }

  onMount(() => {
    loadingStartTime = Date.now();
    mounted = true;

    // Attendre que l'i18n soit prêt de manière asynchrone
    waitForI18nReady().then(() => {
      // La réactivité se chargera de mettre à jour canRender
    }).catch(error => {
      console.error('Erreur lors de l\'attente de l\'i18n:', error);
    });
  });
</script>

{#if canRender}
  <!-- Contenu principal quand l'i18n est prêt -->
  <slot />
  
  <!-- Affichage d'un avertissement en mode fallback -->
  {#if $isInFallbackMode && allowFallbackMode}
    <div class="toast toast-top toast-end">
      <div class="alert alert-warning shadow-lg">
        <Icon name="exclamation-triangle" size="sm" />
        <span class="text-sm">Mode de compatibilité activé</span>
      </div>
    </div>
  {/if}

{:else if $initializationState === InitializationState.ERROR}
  <!-- Affichage d'erreur -->
  {#if fallbackComponent}
    <svelte:component this={fallbackComponent} />
  {:else}
    <div class="flex items-center justify-center min-h-screen bg-base-100">
      <div class="text-center max-w-md mx-auto p-6">
        <div class="mb-4">
          <Icon name="x-circle" size="2xl" className="text-error mx-auto" />
        </div>
        <h2 class="text-xl font-semibold text-error mb-2">
          Erreur d'initialisation
        </h2>
        <p class="text-base-content/70 mb-4">
          {errorMessage}
        </p>
        <button 
          class="btn btn-primary"
          on:click={() => window.location.reload()}
        >
          <Icon name="arrow-clockwise" size="sm" />
          Recharger la page
        </button>
      </div>
    </div>
  {/if}

{:else if showLoader}
  <!-- Loader pendant l'initialisation -->
  <div class="flex items-center justify-center min-h-screen bg-base-100">
    <div class="text-center">
      <div class="mb-4">
        <span class="loading loading-spinner loading-lg text-primary"></span>
      </div>
      <p class="text-base-content/70">
        {loaderMessage}
      </p>
      
      <!-- Indicateur de progression -->
      <div class="mt-4 w-64 mx-auto">
        <div class="text-xs text-base-content/50 mb-2">
          {#if $initializationState === InitializationState.INITIALIZING}
            Initialisation...
          {:else if $initializationState === InitializationState.PRELOADING_ESSENTIALS}
            Chargement des traductions...
          {:else if $initializationState === InitializationState.VALIDATING}
            Validation...
          {:else}
            Préparation...
          {/if}
        </div>
        <progress 
          class="progress progress-primary w-full" 
          value={
            $initializationState === InitializationState.NOT_STARTED ? 0 :
            $initializationState === InitializationState.INITIALIZING ? 25 :
            $initializationState === InitializationState.PRELOADING_ESSENTIALS ? 50 :
            $initializationState === InitializationState.VALIDATING ? 75 :
            100
          } 
          max="100"
        ></progress>
      </div>
    </div>
  </div>

{:else}
  <!-- Pas de loader, attendre silencieusement -->
  <div class="opacity-0 pointer-events-none">
    <slot />
  </div>
{/if}