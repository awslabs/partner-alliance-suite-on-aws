<!--
  Page de démonstration du système multi-langue
  Accessible via /examples/multi-language
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import LanguageSelectorExample from '$lib/components/examples/LanguageSelectorExample.svelte';
  import { _ } from '$lib/i18n';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Titre de la page
  $: pageTitle = $_('examples.multiLanguage.pageTitle') || 'Démonstration Multi-langue';
</script>

<svelte:head>
  <title>{pageTitle} - Partner Alliance Suite</title>
  <meta name="description" content="Démonstration des fonctionnalités multi-langue de l'application" />
</svelte:head>

<div class="min-h-screen bg-base-200">
  <!-- En-tête de la page -->
  <div class="bg-base-100 shadow-sm border-b border-base-200">
    <div class="container mx-auto px-6 py-4">
      <div class="flex items-center gap-4">
        <a href="/dashboard" class="btn btn-ghost btn-sm">
          <Icon name="arrow-left" size="sm" />
          Retour au dashboard
        </a>
        <div class="divider divider-horizontal"></div>
        <div>
          <h1 class="text-2xl font-bold">{pageTitle}</h1>
          <p class="text-base-content/70 text-sm">
            Testez et explorez les fonctionnalités du système multi-langue
          </p>
        </div>
      </div>
    </div>
  </div>

  <!-- Contenu principal -->
  <div class="py-8">
    <LanguageSelectorExample />
  </div>

  <!-- Pied de page -->
  <footer class="bg-base-100 border-t border-base-200 mt-12">
    <div class="container mx-auto px-6 py-8">
      <div class="text-center text-base-content/50">
        <p class="text-sm">
          Cette page démontre les capacités du système i18n de Partner Alliance Suite.
        </p>
        <p class="text-xs mt-2">
          Développé avec SvelteKit et svelte-i18n
        </p>
      </div>
    </div>
  </footer>
</div>

<style>
  .container {
    max-width: 1200px;
  }
</style>