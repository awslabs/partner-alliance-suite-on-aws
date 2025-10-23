<script lang="ts">
  import { _ } from '$lib/i18n';
  
  export let title: string = "";
  export let subtitle: string = "";
  export let description: string = "";
  export let logoSrc: string = "/logo.png";
  export let logoAlt: string = "Logo";
  
  // Utiliser les traductions par défaut si aucune valeur n'est fournie
  $: displayTitle = title || $_('common.domains.dashboard.hero.title');
  $: displaySubtitle = subtitle || $_('common.domains.dashboard.hero.subtitle');
  $: displayDescription = description || $_('common.domains.dashboard.hero.description');


</script>

<div class="bg-gradient-to-br from-blue-50 via-white to-orange-50">
  <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
    <div class="text-center">
      <!-- Logo principal -->
      <div class="flex justify-center mb-8">
        <img
          src={logoSrc}
          alt={logoAlt}
          class="h-24 w-24 sm:h-32 sm:w-32 drop-shadow-lg"
        />
      </div>
      
      <!-- Titre principal -->
      <h1 class="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
        <span class="block">{displayTitle}</span>
      </h1>
      
      <!-- Sous-titre -->
      <p class="mt-6 text-xl text-gray-600 sm:text-2xl max-w-3xl mx-auto">
        {displaySubtitle}
      </p>
      
      <!-- Description -->
      <p class="mt-6 text-lg text-gray-500 max-w-4xl mx-auto leading-relaxed">
        {displayDescription}
      </p>
      
      <!-- Badges de fonctionnalités -->
      <div class="mt-8 flex flex-wrap justify-center gap-3">
        <span class="inline-flex items-center rounded-full bg-blue-100 px-4 py-2 text-sm font-medium text-blue-800">
          <svg class="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
          </svg>
          Business Plans
        </span>
        <span class="inline-flex items-center rounded-full bg-green-100 px-4 py-2 text-sm font-medium text-green-800">
          <svg class="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
          </svg>
          Analyse SWOT
        </span>
        <span class="inline-flex items-center rounded-full bg-purple-100 px-4 py-2 text-sm font-medium text-purple-800">
          <svg class="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
          </svg>
          CVP & Matrices
        </span>
        <span class="inline-flex items-center rounded-full bg-orange-100 px-4 py-2 text-sm font-medium text-orange-800">
          <svg class="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
          </svg>
          Export PowerPoint
        </span>
      </div>
      
      <!-- Statistiques rapides -->
      <div class="mt-12 grid grid-cols-2 gap-8 sm:grid-cols-4">
        <div class="text-center">
          <div class="text-3xl font-bold text-blue-600">5+</div>
          <div class="text-sm text-gray-500">{$_('common.domains.dashboard.hero.stats.modules')}</div>
        </div>
        <div class="text-center">
          <div class="text-3xl font-bold text-green-600">100%</div>
          <div class="text-sm text-gray-500">{$_('common.domains.dashboard.hero.stats.cloudAws')}</div>
        </div>
        <div class="text-center">
          <div class="text-3xl font-bold text-purple-600">AI</div>
          <div class="text-sm text-gray-500">{$_('common.domains.dashboard.hero.stats.aiPowered')}</div>
        </div>
        <div class="text-center">
          <div class="text-3xl font-bold text-orange-600">∞</div>
          <div class="text-sm text-gray-500">{$_('common.domains.dashboard.hero.stats.possibilities')}</div>
        </div>
      </div>
    </div>
  </div>
</div>