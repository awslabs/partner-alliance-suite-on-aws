<script lang="ts">
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { _ } from '$lib/i18n';

  $: status = $page.status;
  $: message = $page.error?.message;

  const handleGoHome = () => {
    goto('/dashboard');
  };

  const handleGoBack = () => {
    if (typeof window !== 'undefined') {
      window.history.back();
    } else {
      goto('/dashboard');
    }
  };

  // Déterminer le titre et la description selon le code d'erreur
  $: errorTitle = status === 404 
    ? $_('common.errors.notFound.title') || 'Page non trouvée'
    : status === 403 
    ? $_('common.errors.forbidden.title') || 'Accès interdit'
    : status === 500 
    ? $_('common.errors.serverError.title') || 'Erreur serveur'
    : $_('common.errors.generic.title') || 'Une erreur est survenue';

  $: errorDescription = status === 404 
    ? $_('common.errors.notFound.description') || 'La page que vous recherchez n\'existe pas ou a été déplacée.'
    : status === 403 
    ? $_('common.errors.forbidden.description') || 'Vous n\'avez pas les permissions nécessaires pour accéder à cette page.'
    : status === 500 
    ? $_('common.errors.serverError.description') || 'Une erreur interne du serveur s\'est produite.'
    : $_('common.errors.generic.description') || 'Une erreur inattendue s\'est produite.';

  $: errorIcon = status === 404 
    ? 'search'
    : status === 403 
    ? 'shield-x'
    : status === 500 
    ? 'server'
    : 'exclamation-triangle';
</script>

<svelte:head>
  <title>{errorTitle} - Partner Alliance Suite on AWS</title>
</svelte:head>

<!-- Layout avec navigation pour maintenir la cohérence -->
<div class="min-h-full">
  <!-- Navigation simplifiée pour les erreurs -->
  <nav class="bg-gray-800">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex h-16 items-center justify-between">
        <div class="flex items-center">
          <a href="/dashboard" class="flex items-center hover:opacity-80 transition-opacity">
            <div class="shrink-0">
              <img
                class="size-8"
                src="/logo.png"
                alt="Partner Alliance Suite on AWS"
              />
            </div>
            <span class="rounded-md px-3 py-2 text-sm font-medium text-white">
              Partner Alliance Suite on AWS
            </span>
          </a>
        </div>
      </div>
    </div>
  </nav>

  <!-- Contenu de l'erreur -->
  <main class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
    <div class="mx-auto max-w-lg">
      <div class="text-center">
        <!-- Icône d'erreur -->
        <div class="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-red-100">
          <Icon 
            name={errorIcon} 
            size="2xl" 
            className="text-red-600" 
          />
        </div>

        <!-- Code d'erreur -->
        <h1 class="mt-6 text-6xl font-bold tracking-tight text-gray-900">
          {status}
        </h1>

        <!-- Titre de l'erreur -->
        <h2 class="mt-4 text-2xl font-bold tracking-tight text-gray-900">
          {errorTitle}
        </h2>

        <!-- Description -->
        <p class="mt-4 text-base text-gray-600">
          {errorDescription}
        </p>

        <!-- Message d'erreur technique (si disponible) -->
        {#if message && status !== 404}
          <div class="mt-4 p-4 bg-gray-50 rounded-lg">
            <p class="text-sm text-gray-700 font-mono">
              {message}
            </p>
          </div>
        {/if}

        <!-- Actions -->
        <div class="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <button
            on:click={handleGoBack}
            class="btn btn-outline btn-primary"
          >
            <Icon name="arrow-left" size="sm" />
            {$_('common.actions.back') || 'Retour'}
          </button>
          
          <button
            on:click={handleGoHome}
            class="btn btn-primary"
          >
            <Icon name="house" size="sm" />
            {$_('common.actions.goHome') || 'Accueil'}
          </button>
        </div>

        <!-- Liens utiles pour 404 -->
        {#if status === 404}
          <div class="mt-8 border-t border-gray-200 pt-8">
            <h3 class="text-lg font-medium text-gray-900 mb-4">
              {$_('common.errors.notFound.suggestions') || 'Pages populaires'}
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <a 
                href="/dashboard/business-plan" 
                class="text-blue-600 hover:text-blue-800 hover:underline"
              >
                <Icon name="document" size="sm" className="inline mr-2" />
                {$_('domains.businessPlan.title') || 'Plans d\'affaires'}
              </a>
              <a 
                href="/dashboard/cvp" 
                class="text-blue-600 hover:text-blue-800 hover:underline"
              >
                <Icon name="star" size="sm" className="inline mr-2" />
                {$_('domains.cvp.title') || 'CVP'}
              </a>
              <a 
                href="/dashboard/customer-references" 
                class="text-blue-600 hover:text-blue-800 hover:underline"
              >
                <Icon name="people" size="sm" className="inline mr-2" />
                {$_('domains.customerReferences.title') || 'Références clients'}
              </a>
              <a 
                href="/dashboard/packaged-offerings" 
                class="text-blue-600 hover:text-blue-800 hover:underline"
              >
                <Icon name="cube" size="sm" className="inline mr-2" />
                {$_('domains.packagedOfferings.title') || 'Offres packagées'}
              </a>
            </div>
          </div>
        {/if}
      </div>
    </div>
  </main>
</div>