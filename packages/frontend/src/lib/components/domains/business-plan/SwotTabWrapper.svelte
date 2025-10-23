<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { SwotItem } from '$lib/types/domains.types';
  import type { EnrichedError } from '$lib/services/error-handler.service';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import EnhancedErrorAlert from '$lib/components/common/EnhancedErrorAlert.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import ActionBar from '$lib/components/ui/ActionBar/ActionBar.svelte';
  import type { ActionConfig } from '$lib/components/ui/ActionBar/types';
  import { _ } from '$lib/i18n';

  // Props
  export let businessPlanId: string;
  export let swotItems: SwotItem[] = [];
  export let loading: boolean = false;
  export let error: EnrichedError | string | undefined = undefined;

  // Events
  const dispatch = createEventDispatcher<{
    edit: void;
    create: void;
    refresh: void;
    retry: void;
  }>();

  // Organiser les éléments par catégorie
  $: swotByCategory = {
    strengths: swotItems.filter(item => item.category === 'strengths'),
    weaknesses: swotItems.filter(item => item.category === 'weaknesses'),
    opportunities: swotItems.filter(item => item.category === 'opportunities'),
    threats: swotItems.filter(item => item.category === 'threats')
  };

  const handleEdit = () => {
    dispatch('edit');
  };

  const handleCreate = () => {
    dispatch('create');
  };

  const handleRefresh = () => {
    dispatch('refresh');
  };

  const handleRetry = () => {
    dispatch('retry');
  };

  // Actions pour la barre d'actions standardisée
  $: actions = swotItems.length > 0 ? [
    {
      type: 'edit',
      tooltip: 'Modifier l\'analyse',
      onClick: handleEdit,
      ariaLabel: 'Modifier ' + $_('domains.swot.title'),
      testId: 'swot-edit-action'
    }
  ] as ActionConfig[] : [];

  const handleErrorAction = (event: CustomEvent<{ actionType: string }>) => {
    const { actionType } = event.detail;
    if (actionType === 'créer') {
      handleCreate();
    }
  };

  // Convertir l'erreur string en EnrichedError si nécessaire
  $: enrichedError = typeof error === 'string' 
    ? {
        type: 'UNKNOWN_ERROR' as const,
        message: error,
        originalError: new Error(error),
        context: { businessPlanId, tabType: 'swot' as const },
        timestamp: new Date(),
        canRetry: true,
        userMessage: error,
        actionLabel: $_('domains.common.actions.refresh')
      }
    : error;

  const categoryConfig = {
    strengths: {
      title: 'Forces',
      icon: 'arrow-trending-up',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200'
    },
    weaknesses: {
      title: 'Faiblesses',
      icon: 'arrow-trending-down',
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200'
    },
    opportunities: {
      title: 'Opportunités',
      icon: 'lightbulb',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200'
    },
    threats: {
      title: 'Menaces',
      icon: 'warning-triangle-1',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200'
    }
  };



  export const className: string = '';
</script>

{#if loading}
  <div class="flex justify-center items-center min-h-64">
    <LoadingSpinner size="lg" text={$_("domains.businessPlans.general.chargementDeLAnalyseSwot")} />
  </div>
{:else if enrichedError}
  <EnhancedErrorAlert 
    error={enrichedError}
    title={$_("domains.businessPlans.general.erreurDeChargementDeLAnal")}
    showDetails={true}
    on:retry={handleRetry}
    on:action={handleErrorAction}
    on:dismiss={() => error = undefined}
  />
{:else if swotItems.length === 0}
  <div class="hero min-h-64">
    <div class="hero-content text-center">
      <div class="max-w-md">
        <Icon name="chart-bar" size="xl" className="mx-auto text-base-content/30 mb-4" />
        <h4 class="text-lg font-bold">Aucune analyse SWOT</h4>
        <p class="py-4 text-base-content/70 text-sm">
          Créez votre analyse SWOT pour identifier les forces, faiblesses, opportunités et menaces.
        </p>
        <button class="btn btn-primary" on:click={handleCreate} aria-label="Créer une analyse SWOT">
          <Icon name="plus" size="sm" />
          Créer une analyse SWOT
        </button>
      </div>
    </div>
  </div>
{:else}
  <div class="w-full">
    <div class="flex justify-between items-center mb-4">
      <div>
        <h4 class="text-lg font-semibold">Analyse SWOT</h4>
        <p class="text-sm text-base-content/70">
          {swotItems.length} élément{swotItems.length > 1 ? 's' : ''} identifié{swotItems.length > 1 ? 's' : ''}
        </p>
      </div>
      {#if actions.length > 0}
        <ActionBar {actions} />
      {/if}
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      {#each Object.entries(swotByCategory) as [category, items]}
        {@const config = categoryConfig[category as keyof typeof categoryConfig]}
        <div class="card {config.bgColor} {config.borderColor} border">
          <div class="card-body">
            <h4 class="card-title {config.color} flex items-center">
              <Icon name={config.icon} size="md" className="mr-2" />
              {config.title}
              <div class="badge badge-neutral badge-sm ml-2">{items.length}</div>
            </h4>
            
            {#if items.length > 0}
              <div class="space-y-3 mt-4">
                {#each items as item}
                  <div class="card bg-white shadow-sm">
                    <div class="card-body p-4">
                      <h5 class="font-semibold text-sm">{item.title}</h5>
                      <p class="text-xs text-base-content/70 mt-1">{item.description}</p>
                      {#if item.actionPlan}
                        <div class="mt-2 p-2 bg-base-200 rounded text-xs">
                          <strong>Plan d'action:</strong> {item.actionPlan}
                        </div>
                      {/if}
                    </div>
                  </div>
                {/each}
              </div>
            {:else}
              <div class="text-center py-4">
                <Icon name="plus" size="lg" className="mx-auto text-base-content/30 mb-2" />
                <p class="text-sm text-base-content/50">Aucun élément dans cette catégorie</p>
              </div>
            {/if}
          </div>
        </div>
      {/each}
    </div>

    <!-- Statistiques -->
    <div class="stats shadow mt-6">
      <div class="stat">
        <div class="stat-title">Total éléments</div>
        <div class="stat-value text-primary">{swotItems.length}</div>
      </div>
      <div class="stat">
        <div class="stat-title">Forces</div>
        <div class="stat-value text-success">{swotByCategory.strengths.length}</div>
      </div>
      <div class="stat">
        <div class="stat-title">Faiblesses</div>
        <div class="stat-value text-error">{swotByCategory.weaknesses.length}</div>
      </div>
      <div class="stat">
        <div class="stat-title">Opportunités</div>
        <div class="stat-value text-info">{swotByCategory.opportunities.length}</div>
      </div>
      <div class="stat">
        <div class="stat-title">Menaces</div>
        <div class="stat-value text-warning">{swotByCategory.threats.length}</div>
      </div>
    </div>
  </div>
{/if}