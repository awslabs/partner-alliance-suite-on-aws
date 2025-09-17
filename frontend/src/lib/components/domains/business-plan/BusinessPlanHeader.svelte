<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { BusinessPlan, CompletionStatus } from '$lib/types';
  import CompletionIndicator from './CompletionIndicator.svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import { t } from '$lib/utils/temp-i18n';

  export let businessPlan: BusinessPlan;
  export let completionStatus: CompletionStatus | null = null;
  export let loadingCompletion: boolean = false;
  export let showCompletion: boolean = true;

  const dispatch = createEventDispatcher<{
    edit: void;
    delete: void;
    tabChange: { tab: 'swot' | 'matrix' | 'roadmap' | 'narrative' };
  }>();

  /**
   * Formate une date pour l'affichage
   */
  function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  /**
   * Gère le clic sur un composant de completion
   */
  function handleCompletionClick(event: CustomEvent): void {
    const { component } = event.detail;
    dispatch('tabChange', { tab: component as any });
  }

  /**
   * Obtient la description du niveau de completion
   */
  function getCompletionDescription(status: CompletionStatus): string {
    const score = status.overall.score;
    const percentage = status.overall.percentage;
    
    if (score === 4) {
      return `Business Plan complet à ${percentage}%`;
    } else if (score >= 2) {
      return `Business Plan en cours (${score}/4 composants, ${percentage}%)`;
    } else if (score >= 1) {
      return `Business Plan démarré (${score}/4 composants, ${percentage}%)`;
    } else {
      return t('actions.businessPlanVideCommencezParCreerVotreAnalyseSwot');
    }
  }

  /**
   * Obtient les suggestions d'actions suivantes
   */
  function getNextActionSuggestions(status: CompletionStatus): string[] {
    const suggestions: string[] = [];
    
    if (status.swot.status === 'empty') {
      suggestions.push(t('domains.creezVotreAnalyseSwotPourIdentifierLesForcesFaiblessesOpportunitesEtMenaces'));
    } else if (status.swot.status === 'partial') {
      suggestions.push(t('domains.completezVotreAnalyseSwotEnRemplissantToutesLesCategories'));
    }
    
    if (status.matrix.status === 'absent' && status.swot.status !== 'empty') {
      suggestions.push(t('domains.creezUneMatriceDeSolutionsBaseeSurVotreAnalyseSwot'));
    }
    
    if (status.roadmap.status === 'absent' && status.matrix.status === 'present') {
      suggestions.push(t('domains.ajoutezUneRoadmapAVotreMatricePourPlanifierLaMiseEnUvre'));
    }
    
    if (status.narrative.status === 'absent' && status.swot.status !== 'empty') {
      suggestions.push(t('domains.generezUnNarrativePourSynthetiserVotreStrategie'));
    }
    
    if (suggestions.length === 0) {
      suggestions.push(t('domains.felicitationsVotreBusinessPlanEstCompletVousPouvezMaintenantL') + ' exporter ou le partager.');
    }
    
    return suggestions;
  }




</script>

<div class="business-plan-header bg-white border-b border-gray-200">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="py-6">
      <!-- En-tête principal -->
      <div class="flex items-start justify-between">
        <div class="flex-1 min-w-0">
          <!-- Titre et date -->
          <div class="flex items-center">
            <h1 class="text-2xl font-bold text-gray-900 truncate">
              {businessPlan.title}
            </h1>
            <div class="ml-4 flex-shrink-0">
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                📅 {formatDate(businessPlan.date)}
              </span>
            </div>
          </div>

          <!-- Métadonnées -->
          <div class="mt-1 flex items-center text-sm text-gray-500">
            <span>Créé le {formatDate(businessPlan.createdAt)}</span>
            <span class="mx-2">•</span>
            <span>Modifié le {formatDate(businessPlan.updatedAt)}</span>
          </div>
        </div>

        <!-- Actions -->
        <div class="ml-4 flex items-center space-x-3">
          <button
            on:click={() => dispatch('edit')}
            aria-label="Modifier le business plan"
            class="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            ✏️ Modifier
          </button>
          <button
            on:click={() => dispatch('delete')}
            aria-label="Supprimer le business plan"
            class="inline-flex items-center px-3 py-2 border border-red-300 shadow-sm text-sm leading-4 font-medium rounded-md text-red-700 bg-white hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            🗑️ Supprimer
          </button>
        </div>
      </div>

      <!-- Section de completion -->
      {#if showCompletion}
        <div class="mt-6 bg-gray-50 rounded-lg p-4">
          <div class="flex items-start justify-between">
            <div class="flex-1">
              <h3 class="text-sm font-medium text-gray-900 mb-2">État de Completion</h3>
              
              {#if loadingCompletion}
                <div class="flex items-center">
                  <LoadingSpinner size="sm" />
                  <span class="ml-2 text-sm text-gray-600">Calcul en cours...</span>
                </div>
              {:else if completionStatus}
                <!-- Indicateur de completion -->
                <div class="flex items-center justify-between mb-3">
                  <CompletionIndicator 
                    status={completionStatus}
                    businessPlanId={businessPlan.id}
                    size="lg"
                    on:componentClick={handleCompletionClick}
                  />
                </div>

                <!-- Description -->
                <p class="text-sm text-gray-700 mb-3">
                  {getCompletionDescription(completionStatus)}
                </p>

                <!-- Suggestions d'actions -->
                <div class="space-y-2">
                  <h4 class="text-xs font-medium text-gray-900 uppercase tracking-wide">
                    Prochaines étapes suggérées
                  </h4>
                  <ul class="space-y-1">
                    {#each getNextActionSuggestions(completionStatus) as suggestion}
                      <li class="text-xs text-gray-600 flex items-start">
                        <span class="text-blue-500 mr-2 flex-shrink-0">→</span>
                        <span>{suggestion}</span>
                      </li>
                    {/each}
                  </ul>
                </div>
              {:else}
                <p class="text-sm text-gray-500">
                  Impossible de charger l'état de completion
                </p>
              {/if}
            </div>
          </div>
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .business-plan-header {
    position: sticky;
    top: 0;
    z-index: 10;
    backdrop-filter: blur(8px);
    background-color: rgba(255, 255, 255, 0.95);
  }
</style>
