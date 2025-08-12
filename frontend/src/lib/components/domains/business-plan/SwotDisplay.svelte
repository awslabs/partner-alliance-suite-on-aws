<script lang="ts">
  import { onMount } from 'svelte';
  import { SwotService } from '$lib/services/swot.service';
  import type { SwotItem } from '$lib/types/domains.types';
  import Icon from '$lib/components/ui/Icon.svelte';

  export let businessPlanId: string;
  export let swotItems: SwotItem[] = []; // Recevoir les données depuis le parent
  export let showLoader = false; // Désactiver le loader par défaut

  let loading = showLoader;
  let error: string | null = null;

  // Organiser les éléments par catégorie
  $: swotByCategory = {
    strengths: swotItems.filter(item => item.category === 'strengths'),
    weaknesses: swotItems.filter(item => item.category === 'weaknesses'),
    opportunities: swotItems.filter(item => item.category === 'opportunities'),
    threats: swotItems.filter(item => item.category === 'threats')
  };

  onMount(async () => {
    // Si pas de données passées en prop, charger depuis l'API
    if (swotItems.length === 0) {
      await loadSwotItems();
    }
  });

  async function loadSwotItems() {
    try {
      loading = showLoader;
      error = null;
      const response = await SwotService.getByBusinessPlanId(businessPlanId);
      
      // L'API retourne un objet avec items et itemsByCategory
      swotItems = response.items || [];
      
      console.log('SWOT items loaded:', swotItems);
    } catch (err) {
      console.error('Erreur lors du chargement des éléments SWOT:', err);
      error = 'Impossible de charger les éléments SWOT';
      swotItems = [];
    } finally {
      loading = false;
    }
  }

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
      icon: 'light-bulb',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200'
    },
    threats: {
      title: 'Menaces',
      icon: 'exclamation-triangle',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200'
    }
  };
</script>

{#if error}
  <div class="alert alert-error">
    <Icon name="exclamation-triangle" size="lg" />
    <div>
      <h3 class="font-bold">Erreur de chargement</h3>
      <div class="text-xs">{error}</div>
    </div>
    <button class="btn btn-sm btn-outline shadow-none" on:click={loadSwotItems}>
      Réessayer
    </button>
  </div>
{:else if swotItems.length === 0}
  <div class="hero min-h-48">
    <div class="hero-content text-center">
      <div class="max-w-md">
        <Icon name="chart-bar" size="xl" className="mx-auto text-base-content/30 mb-4" />
        <h4 class="text-lg font-bold">Aucun élément SWOT</h4>
        <p class="py-4 text-base-content/70 text-sm">
          Aucun élément SWOT n'a été trouvé pour ce Business Plan.
        </p>
      </div>
    </div>
  </div>
{:else}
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
{/if}