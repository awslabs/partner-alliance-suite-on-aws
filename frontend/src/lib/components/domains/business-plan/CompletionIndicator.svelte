<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { CompletionStatus } from '../../../../shared-types';
  import Tooltip from '$lib/components/ui/Tooltip.svelte';

  export let status: CompletionStatus;
  export let businessPlanId: string;
  export let showTooltip: boolean = true;
  export let size: 'sm' | 'md' | 'lg' = 'md';

  const dispatch = createEventDispatcher<{
    componentClick: { component: 'swot' | 'matrix' | 'roadmap' | 'narrative'; businessPlanId: string };
  }>();

  // Configuration des couleurs et icônes
  const componentConfig = {
    swot: {
      icon: '🎯',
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
      icon: '📊',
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
      icon: '🗓️',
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
      icon: '📝',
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

  const scoreSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  // Génération du contenu du tooltip
  function generateTooltipContent(): string {
    const lines = [
      '<div class="font-semibold mb-2">État de Completion</div>',
      '<div class="space-y-1 text-sm">'
    ];

    // SWOT détaillé
    const swotIcon = status.swot.status === 'complete' ? '🟢' : 
                     status.swot.status === 'partial' ? '🟡' : '🔴';
    const swotLabel = status.swot.status === 'complete' ? 'Complet' :
                      status.swot.status === 'partial' ? 'Partiel' : 'Vide';
    
    lines.push(`<div>${swotIcon} <strong>SWOT:</strong> ${swotLabel} (${status.swot.count} éléments)</div>`);
    
    if (status.swot.count > 0) {
      lines.push('<div class="ml-4 text-xs text-gray-600">');
      lines.push(`• Forces: ${status.swot.details.strengths}`);
      lines.push(`• Faiblesses: ${status.swot.details.weaknesses}`);
      lines.push(`• Opportunités: ${status.swot.details.opportunities}`);
      lines.push(`• Menaces: ${status.swot.details.threats}`);
      lines.push('</div>');
    }

    // Matrice
    const matrixIcon = status.matrix.status === 'present' ? '🟢' : '⚪';
    const matrixLabel = status.matrix.status === 'present' ? 'Présente' : 'Absente';
    lines.push(`<div>${matrixIcon} <strong>Matrice:</strong> ${matrixLabel}</div>`);

    // Roadmap
    const roadmapIcon = status.roadmap.status === 'present' ? '🟢' : '⚪';
    const roadmapLabel = status.roadmap.status === 'present' ? 'Présente' : 'Absente';
    lines.push(`<div>${roadmapIcon} <strong>Roadmap:</strong> ${roadmapLabel}</div>`);

    // Narrative
    const narrativeIcon = status.narrative.status === 'present' ? '🟢' : '⚪';
    const narrativeLabel = status.narrative.status === 'present' ? 
      `${status.narrative.count} généré${status.narrative.count > 1 ? 's' : ''}` : 'Absent';
    lines.push(`<div>${narrativeIcon} <strong>Narrative:</strong> ${narrativeLabel}</div>`);

    lines.push('</div>');
    lines.push(`<div class="mt-2 pt-2 border-t text-xs text-gray-500">Score global: ${status.overall.score}/4 (${status.overall.percentage}%)</div>`);

    return lines.join('');
  }

  // Gestion des clics sur les composants
  function handleComponentClick(component: 'swot' | 'matrix' | 'roadmap' | 'narrative') {
    dispatch('componentClick', { component, businessPlanId });
  }

  // Couleur du score global
  function getScoreColor(score: number): string {
    if (score === 4) return 'text-green-600 font-semibold';
    if (score >= 2) return 'text-orange-600 font-medium';
    return 'text-red-600';
  }
</script>

<div class="completion-indicator flex items-center gap-2">
  <!-- Score global -->
  <div class="flex items-center gap-1">
    <span class="{scoreSizeClasses[size]} {getScoreColor(status.overall.score)}">
      {status.overall.score}/4
    </span>
    <span class="text-xs text-gray-500">({status.overall.percentage}%)</span>
  </div>

  <!-- Badges des composants -->
  <div class="flex items-center gap-1">
    <!-- SWOT Badge -->
    <Tooltip content={showTooltip ? generateTooltipContent() : ''} disabled={!showTooltip}>
      <button
        class="completion-badge {sizeClasses[size]} {componentConfig.swot.getColor(status.swot.status)} 
               rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
        on:click={() => handleComponentClick('swot')}
        title="SWOT: {status.swot.status === 'complete' ? 'Complet' : status.swot.status === 'partial' ? 'Partiel' : 'Vide'}"
      >
        <span class="select-none">{componentConfig.swot.icon}</span>
      </button>
    </Tooltip>

    <!-- Matrix Badge -->
    <Tooltip content={showTooltip ? generateTooltipContent() : ''} disabled={!showTooltip}>
      <button
        class="completion-badge {sizeClasses[size]} {componentConfig.matrix.getColor(status.matrix.status)} 
               rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
        on:click={() => handleComponentClick('matrix')}
        title="Matrice: {status.matrix.status === 'present' ? 'Présente' : 'Absente'}"
      >
        <span class="select-none">{componentConfig.matrix.icon}</span>
      </button>
    </Tooltip>

    <!-- Roadmap Badge -->
    <Tooltip content={showTooltip ? generateTooltipContent() : ''} disabled={!showTooltip}>
      <button
        class="completion-badge {sizeClasses[size]} {componentConfig.roadmap.getColor(status.roadmap.status)} 
               rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
        on:click={() => handleComponentClick('roadmap')}
        title="Roadmap: {status.roadmap.status === 'present' ? 'Présente' : 'Absente'}"
      >
        <span class="select-none">{componentConfig.roadmap.icon}</span>
      </button>
    </Tooltip>

    <!-- Narrative Badge -->
    <Tooltip content={showTooltip ? generateTooltipContent() : ''} disabled={!showTooltip}>
      <button
        class="completion-badge {sizeClasses[size]} {componentConfig.narrative.getColor(status.narrative.status)} 
               rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
        on:click={() => handleComponentClick('narrative')}
        title="Narrative: {status.narrative.status === 'present' ? status.narrative.count + ' généré' + (status.narrative.count > 1 ? 's' : '') : 'Absent'}"
      >
        <span class="select-none">{componentConfig.narrative.icon}</span>
      </button>
    </Tooltip>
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