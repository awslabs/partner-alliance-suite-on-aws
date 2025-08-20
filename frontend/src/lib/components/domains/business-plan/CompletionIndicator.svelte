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

  // Configuration des couleurs et icônes
  const componentConfig = {
    swot: {
      icon: 'swot',
      label: 'SWOT',
      getColor: (status: string) => {
        switch (status) {
          case 'complete': return 'text-green-600 bg-green-100';
          case 'partial': return 'text-orange-600 bg-orange-100';
          case 'empty': return 'text-red-600 bg-red-100';
          default: return 'text-gray-600 bg-gray-100';
        }
      }
    },
    matrix: {
      icon: 'squares-2x2',
      label: 'Matrice',
      getColor: (status: string) => {
        switch (status) {
          case 'present': return 'text-green-600 bg-green-100';
          case 'absent': return 'text-gray-600 bg-gray-100';
          default: return 'text-gray-600 bg-gray-100';
        }
      }
    },
    roadmap: {
      icon: 'calendar',
      label: 'Roadmap',
      getColor: (status: string) => {
        switch (status) {
          case 'present': return 'text-green-600 bg-green-100';
          case 'absent': return 'text-gray-600 bg-gray-100';
          default: return 'text-gray-600 bg-gray-100';
        }
      }
    },
    narrative: {
      icon: 'file-text',
      label: 'Narrative',
      getColor: (status: string) => {
        switch (status) {
          case 'present': return 'text-green-600 bg-green-100';
          case 'absent': return 'text-gray-600 bg-gray-100';
          default: return 'text-gray-600 bg-gray-100';
        }
      }
    }
  };

  // Tailles des badges
  const sizeClasses = {
    sm: 'w-6 h-6 text-xs',
    md: 'w-8 h-8 text-sm',
    lg: 'w-10 h-10 text-base'
  };





  // Gestion des clics sur les composants
  function handleComponentClick(component: 'swot' | 'matrix' | 'roadmap' | 'narrative') {
    dispatch('componentClick', { component, businessPlanId });
  }


</script>

<div class="completion-indicator flex items-center gap-2">
  <!-- Badges des composants -->
  <div class="flex items-center gap-1">
    <!-- SWOT Badge -->
    <button
      class="completion-badge {sizeClasses[size]} {componentConfig.swot.getColor(status.swot.status)} 
             rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
      on:click={() => handleComponentClick('swot')}
      title="SWOT: {status.swot.status === 'complete' ? 'Complet' : status.swot.status === 'partial' ? 'Partiel' : 'Vide'}"
    >
      <Icon name={componentConfig.swot.icon} size="xs" />
    </button>

    <!-- Matrix Badge -->
    <button
      class="completion-badge {sizeClasses[size]} {componentConfig.matrix.getColor(status.matrix.status)} 
             rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
      on:click={() => handleComponentClick('matrix')}
      title="Matrice: {status.matrix.status === 'present' ? 'Présente' : 'Absente'}"
    >
      <Icon name={componentConfig.matrix.icon} size="xs" />
    </button>

    <!-- Roadmap Badge -->
    <button
      class="completion-badge {sizeClasses[size]} {componentConfig.roadmap.getColor(status.roadmap.status)} 
             rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
      on:click={() => handleComponentClick('roadmap')}
      title="Roadmap: {status.roadmap.status === 'present' ? 'Présente' : 'Absente'}"
    >
      <Icon name={componentConfig.roadmap.icon} size="xs" />
    </button>

    <!-- Narrative Badge -->
    <button
      class="completion-badge {sizeClasses[size]} {componentConfig.narrative.getColor(status.narrative.status)} 
             rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
      on:click={() => handleComponentClick('narrative')}
      title="Narrative: {status.narrative.status === 'present' ? status.narrative.count + ' généré' + (status.narrative.count > 1 ? 's' : '') : 'Absent'}"
    >
      <Icon name={componentConfig.narrative.icon} size="xs" />
    </button>
  </div>
</div>

<style>
  .completion-indicator {
    user-select: none;
  }

  .completion-badge {
    border: 1px solid rgba(0, 0, 0, 0.1);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  }

  .completion-badge:hover {
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }

  .completion-badge:active {
    transform: scale(0.95);
  }
</style>
