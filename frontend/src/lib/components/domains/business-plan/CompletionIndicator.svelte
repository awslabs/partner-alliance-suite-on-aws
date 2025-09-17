<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { CompletionStatus } from '$lib/types';
  import Icon from '$lib/components/ui/Icon.svelte';

  export let status: CompletionStatus;
  export let businessPlanId: string;
  export let size: 'sm' | 'md' | 'lg' = 'md';

  const dispatch = createEventDispatcher<{
    componentClick: { component: 'swot' | 'matrix' | 'roadmap' | 'narrative'; businessPlanId: string };
  }>();

  // Configuration des icônes et couleurs basée sur la page de détails
  const componentConfig = {
    swot: { /* Type definition simplified */ },
    matrix: { /* Type definition simplified */ },
    roadmap: { /* Type definition simplified */ },
    narrative: { /* Type definition simplified */ }
  };

  // Tailles des boutons
  const sizeClasses = {
    sm: 'btn-xs',
    md: 'btn-sm',
    lg: 'btn-md'
  };

  // Déterminer si un composant est complété
  function isCompleted(component: keyof typeof componentConfig): boolean {
    switch (component) {
      case 'swot':
        return status.swot.status === 'complete' || status.swot.status === 'partial';
      case 'matrix':
        return status.matrix.status === 'present';
      case 'roadmap':
        return status.roadmap.status === 'present';
      case 'narrative':
        return status.narrative.status === 'present';
      default:
        return false;
    }
  }

  // Obtenir les classes CSS pour un composant
  function getButtonClasses(component: keyof typeof componentConfig): string {
    const config = componentConfig[component];
    const sizeClass = sizeClasses[size];
    const statusClass = isCompleted(component) ? config.completedClass : config.ghostClass;
    return `btn ${sizeClass} ${statusClass} shadow-none transition-all duration-200`;
  }

  // Obtenir le tooltip pour un composant
  function getTooltip(component: keyof typeof componentConfig): string {
    const config = componentConfig[component];
    switch (component) {
      case 'swot':
        return `${config.label}: ${status.swot.status === 'complete' ? 'Complet' : status.swot.status === 'partial' ? 'Partiel' : $t('states.vide')}`;
      case 'matrix':
        return `${config.label}: ${status.matrix.status === 'present' ? 'Présente' : 'Absente'}`;
      case 'roadmap':
        return `${config.label}: ${status.roadmap.status === 'present' ? 'Présente' : 'Absente'}`;
      case 'narrative':
        return `${config.label}: ${status.narrative.status === 'present' ? status.narrative.count + ' généré' + (status.narrative.count > 1 ? 's' : '') : 'Absent'}`;
      default:
        return config.label;
    }
  }

  // Gestion des clics sur les composants
  function handleComponentClick(component: 'swot' | 'matrix' | 'roadmap' | 'narrative') {
    dispatch('componentClick', { component, businessPlanId });
  }
</script>

<div class="completion-indicator">
  <!-- Groupe de boutons avec join pour optimiser l'espace -->
  <div class="join">
    <!-- SWOT Button -->
    <div class="tooltip tooltip-bottom" data-tip={getTooltip('swot')}>
      <button
        class="join-item {getButtonClasses('swot')}"
        on:click={() => handleComponentClick('swot')}
      >
        <Icon name={componentConfig.swot.icon} size="xs" />
      </button>
    </div>

    <!-- Matrix Button -->
    <div class="tooltip tooltip-bottom" data-tip={getTooltip('matrix')}>
      <button
        class="join-item {getButtonClasses('matrix')}"
        on:click={() => handleComponentClick('matrix')}
      >
        <Icon name={componentConfig.matrix.icon} size="xs" />
      </button>
    </div>

    <!-- Roadmap Button -->
    <div class="tooltip tooltip-bottom" data-tip={getTooltip('roadmap')}>
      <button
        class="join-item {getButtonClasses('roadmap')}"
        on:click={() => handleComponentClick('roadmap')}
      >
        <Icon name={componentConfig.roadmap.icon} size="xs" />
      </button>
    </div>

    <!-- Narrative Button -->
    <div class="tooltip tooltip-bottom" data-tip={getTooltip('narrative')}>
      <button
        class="join-item {getButtonClasses('narrative')}"
        on:click={() => handleComponentClick('narrative')}
      >
        <Icon name={componentConfig.narrative.icon} size="xs" />
      </button>
    </div>
  </div>
</div>

<style>
  .completion-indicator {
    user-select: none;
  }

  /* Assurer que les boutons join n'ont pas d'ombres par défaut */
  .completion-indicator .join .btn {
    box-shadow: none;
  }

  /* Améliorer l'accessibilité et les interactions */
  .completion-indicator .join .btn:focus {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
</style>
