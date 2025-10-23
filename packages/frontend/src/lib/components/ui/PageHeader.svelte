<!--
  Composant PageHeader standardisé avec intégration ActionBar
  
  Ce composant fournit une structure cohérente pour les en-têtes de page
  avec titre, sous-titre optionnel, breadcrumb et actions standardisées.
-->
<script lang="ts">
  import type { ActionConfig, ExtraActionConfig } from './ActionBar/types.js';
  import ActionBar from './ActionBar/ActionBar.svelte';
  import Breadcrumb from './Breadcrumb.svelte';
  import { _ } from '$lib/i18n';
  
  // Props du composant
  export let title: string;
  export let subtitle: string = '';
  export let actions: ActionConfig[] = [];
  export let extraActions: ExtraActionConfig[] = [];
  export let breadcrumbItems: Array<{ label: string; href?: string }> = [];
  export let className: string = '';


</script>

<!-- 
  Structure principale avec fond et ombre pour délimiter l'en-tête
  Utilise les classes DaisyUI pour la cohérence visuelle
-->
<header 
  class="bg-base-100 shadow {className}"
  data-test-id="page-header"
>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="py-6">
      <!-- Breadcrumb conditionnel -->
      {#if breadcrumbItems.length > 0}
        <nav aria-label={$_('common.filDAriane')}>
          <Breadcrumb items={breadcrumbItems} />
        </nav>
      {/if}
      
      <!-- Structure flex principale: titre à gauche, actions à droite -->
      <div class="flex items-center justify-between mt-2">
        <!-- Zone titre et sous-titre -->
        <div>
          <h1 
            class="text-3xl font-bold tracking-tight text-gray-900"
            data-test-id="page-title"
          >
            {title}
          </h1>
          {#if subtitle}
            <p 
              class="text-gray-600 mt-2"
              data-test-id="page-subtitle"
            >
              {subtitle}
            </p>
          {/if}
        </div>
        
        <!-- Zone actions conditionnelle -->
        {#if actions.length > 0 || extraActions.length > 0}
          <ActionBar {actions} {extraActions} />
        {/if}
      </div>
    </div>
  </div>
</header>