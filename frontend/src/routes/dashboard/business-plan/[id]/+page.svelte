<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { browser } from '$app/environment';
  import BusinessPlanTabs from '$lib/components/domains/business-plan/BusinessPlanTabs.svelte';
  import { NarrativeBlock } from '$lib/components/narrative';
  import { 
    businessPlanStore, 
    currentBusinessPlan, 
    isLoading, 
    businessPlanError 
  } from '$lib/stores/business-plan';
  import { NavigationService } from '$lib/services/navigation.service';
  import { useTabPersistence, useBreadcrumb } from '$lib/hooks/useNavigation';
  import Icon from '$lib/components/ui/Icon.svelte';
  import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';

  // Get the business plan ID from the URL
  $: businessPlanId = $page.params.id;
  
  // Get the active tab from URL search params, default to 'swot'
  $: activeTab = ($page.url.searchParams.get('tab') as 'swot' | 'matrix' | 'roadmap') || 'swot';

  // Navigation hooks
  $: ({ updateActiveTab, navigateToEdit } = useTabPersistence(businessPlanId || ''));
  $: ({ breadcrumbItems } = useBreadcrumb($currentBusinessPlan?.title || '', activeTab));

  let narrativeContent = '';
  let isLoadingNarrative = false;

  onMount(() => {
    if (businessPlanId) {
      businessPlanStore.loadBusinessPlan(businessPlanId);
    }
  });

  const handleTabChange = (event: CustomEvent<{ tab: 'swot' | 'matrix' | 'roadmap' }>) => {
    const { tab } = event.detail;
    
    if (browser && businessPlanId) {
      updateActiveTab(tab);
    }
  };

  const handleCreateSwot = () => {
    if (businessPlanId) {
      navigateToEdit('swot', 'swot');
    }
  };

  const handleEditSwot = () => {
    if (businessPlanId) {
      navigateToEdit('swot', 'swot');
    }
  };

  const handleCreateMatrix = () => {
    if (businessPlanId) {
      navigateToEdit('matrix', 'matrix');
    }
  };

  const handleEditMatrix = () => {
    if (businessPlanId) {
      navigateToEdit('matrix', 'matrix');
    }
  };

  const handleCreateRoadmap = () => {
    if (businessPlanId) {
      navigateToEdit('roadmap', 'roadmap');
    }
  };

  const handleEditRoadmap = () => {
    if (businessPlanId) {
      navigateToEdit('roadmap', 'roadmap');
    }
  };

  const handleGenerateNarrative = async () => {
    if (!$currentBusinessPlan) return;
    
    isLoadingNarrative = true;
    try {
      // TODO: Implement narrative generation with SWOT context
      // This would call the narrative service with business plan context
      narrativeContent = `Narrative généré pour le Business Plan "${$currentBusinessPlan.title}"...`;
    } catch (error) {
      console.error('Erreur lors de la génération du narrative:', error);
    } finally {
      isLoadingNarrative = false;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  const handleDelete = async () => {
    if (!$currentBusinessPlan) return;
    
    const confirmed = confirm(`Êtes-vous sûr de vouloir supprimer le Business Plan "${$currentBusinessPlan.title}" ?\n\nCette action supprimera également tous les éléments associés (SWOT, matrices, roadmaps, narratives).`);
    
    if (confirmed) {
      try {
        await businessPlanStore.deleteBusinessPlan($currentBusinessPlan.id);
        goto('/dashboard/business-plan');
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        alert('Erreur lors de la suppression du Business Plan');
      }
    }
  };
</script>

<svelte:head>
  <title>
    {$currentBusinessPlan ? $currentBusinessPlan.title : 'Business Plan'} - Churros Machine
  </title>
</svelte:head>

{#if $isLoading}
  <div class="flex flex-col items-center justify-center min-h-96">
    <span class="loading loading-spinner loading-lg"></span>
    <p class="mt-4 text-base-content/70">Chargement du Business Plan...</p>
  </div>
{:else if $businessPlanError}
  <div class="alert alert-error max-w-2xl mx-auto mt-8">
    <Icon name="exclamation-triangle" size="lg" />
    <div>
      <h3 class="font-bold">Erreur de chargement</h3>
      <div class="text-xs">{$businessPlanError}</div>
    </div>
    <a href="/dashboard/business-plan" class="btn btn-sm btn-outline">
      Retour à la liste
    </a>
  </div>
{:else if $currentBusinessPlan}
  <!-- Header -->
  <header class="bg-white shadow-sm">
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={$breadcrumbItems} />
      
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold tracking-tight text-gray-900">
            {$currentBusinessPlan.title}
          </h1>
          <div class="flex items-center gap-4 mt-2">
            <div class="flex items-center text-base-content/70">
              <Icon name="calendar" size="sm" className="mr-1" />
              <span class="text-sm">Date: {formatDate($currentBusinessPlan.date)}</span>
            </div>
            <div class="flex items-center text-base-content/70">
              <Icon name="clock" size="sm" className="mr-1" />
              <span class="text-sm">Créé le {formatDate($currentBusinessPlan.createdAt)}</span>
            </div>
          </div>
        </div>
        
        <div class="flex gap-2">
          <button
            class="btn btn-error btn-outline shadow-none"
            on:click={handleDelete}
          >
            <Icon name="trash" size="sm" />
            Supprimer
          </button>
          <a
            href="/dashboard/business-plan/{$currentBusinessPlan.id}/edit"
            class="btn btn-outline shadow-none"
          >
            <Icon name="pencil" size="sm" />
            Modifier
          </a>
        </div>
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <!-- Tabs Section - Style Dashboard -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <!-- SWOT Card -->
      <div 
        class="card bg-base-100 shadow hover:shadow-lg transition-shadow duration-300 cursor-pointer {activeTab === 'swot' ? 'ring-2 ring-primary' : ''}"
        on:click={() => handleTabChange({ detail: { tab: 'swot' } })}
        on:keydown={(e) => (e.key === 'Enter' || e.key === ' ') && handleTabChange({ detail: { tab: 'swot' } })}
        role="button"
        tabindex="0"
      >
        <div class="card-body relative py-5">
          <!-- Icône avec indicateur intégré - espacement uniforme -->
          <div class="absolute top-4 left-4">
            <div class="relative">
              <Icon name="swot" size="2xl" className="text-primary w-16 h-16" />
              {#if $currentBusinessPlan.hasSwot}
                <div class="absolute -bottom-1 -right-1 w-7 h-7 bg-success rounded-full flex items-center justify-center border-2 border-white">
                  <Icon name="check" size="sm" className="text-white w-4 h-4" />
                </div>
              {:else}
                <div class="absolute -bottom-1 -right-1 w-7 h-7 bg-base-300 rounded-full flex items-center justify-center border-2 border-white">
                  <Icon name="plus" size="sm" className="text-white w-4 h-4" />
                </div>
              {/if}
            </div>
          </div>
          
          <!-- Contenu décalé et aligné verticalement -->
          <div class="ml-24 flex flex-col justify-center min-h-[64px]">
            <h3 class="card-title text-lg mb-1">SWOT</h3>
            <p class="text-base-content/70 text-sm leading-tight">
              Analyse des forces, faiblesses, opportunités et menaces
            </p>
          </div>
        </div>
      </div>

      <!-- Matrix Card -->
      <div 
        class="card bg-base-100 shadow hover:shadow-lg transition-shadow duration-300 cursor-pointer {activeTab === 'matrix' ? 'ring-2 ring-secondary' : ''}"
        on:click={() => handleTabChange({ detail: { tab: 'matrix' } })}
        on:keydown={(e) => (e.key === 'Enter' || e.key === ' ') && handleTabChange({ detail: { tab: 'matrix' } })}
        role="button"
        tabindex="0"
      >
        <div class="card-body relative py-5">
          <!-- Icône avec indicateur intégré - espacement uniforme -->
          <div class="absolute top-4 left-4">
            <div class="relative">
              <Icon name="squares-2x2" size="2xl" className="text-secondary w-16 h-16" />
              {#if $currentBusinessPlan.hasMatrix}
                <div class="absolute -bottom-1 -right-1 w-7 h-7 bg-success rounded-full flex items-center justify-center border-2 border-white">
                  <Icon name="check" size="sm" className="text-white w-4 h-4" />
                </div>
              {:else}
                <div class="absolute -bottom-1 -right-1 w-7 h-7 bg-base-300 rounded-full flex items-center justify-center border-2 border-white">
                  <Icon name="plus" size="sm" className="text-white w-4 h-4" />
                </div>
              {/if}
            </div>
          </div>
          
          <!-- Contenu décalé et aligné verticalement -->
          <div class="ml-24 flex flex-col justify-center min-h-[64px]">
            <h3 class="card-title text-lg mb-1">Matrice</h3>
            <p class="text-base-content/70 text-sm leading-tight">
              Matrice des solutions croisant gammes et clients
            </p>
          </div>
        </div>
      </div>

      <!-- Roadmap Card -->
      <div 
        class="card bg-base-100 shadow hover:shadow-lg transition-shadow duration-300 cursor-pointer {activeTab === 'roadmap' ? 'ring-2 ring-accent' : ''}"
        on:click={() => handleTabChange({ detail: { tab: 'roadmap' } })}
        on:keydown={(e) => (e.key === 'Enter' || e.key === ' ') && handleTabChange({ detail: { tab: 'roadmap' } })}
        role="button"
        tabindex="0"
      >
        <div class="card-body relative py-5">
          <!-- Icône avec indicateur intégré - espacement uniforme -->
          <div class="absolute top-4 left-4">
            <div class="relative">
              <Icon name="calendar" size="2xl" className="text-accent w-16 h-16" />
              {#if $currentBusinessPlan.hasRoadmap}
                <div class="absolute -bottom-1 -right-1 w-7 h-7 bg-success rounded-full flex items-center justify-center border-2 border-white">
                  <Icon name="check" size="sm" className="text-white w-4 h-4" />
                </div>
              {:else}
                <div class="absolute -bottom-1 -right-1 w-7 h-7 bg-base-300 rounded-full flex items-center justify-center border-2 border-white">
                  <Icon name="plus" size="sm" className="text-white w-4 h-4" />
                </div>
              {/if}
            </div>
          </div>
          
          <!-- Contenu décalé et aligné verticalement -->
          <div class="ml-24 flex flex-col justify-center min-h-[64px]">
            <h3 class="card-title text-lg mb-1">Roadmap</h3>
            <p class="text-base-content/70 text-sm leading-tight">
              Planification temporelle des initiatives
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab Content -->
    <div class="mb-8">
      {#if activeTab === 'swot'}
        {#if $currentBusinessPlan.hasSwot}
          <div class="card bg-base-100 shadow">
            <div class="card-body">
              <div class="flex justify-between items-center mb-4">
                <div>
                  <h4 class="text-lg font-semibold">Analyse SWOT</h4>
                  <p class="text-sm text-base-content/70">
                    Forces, Faiblesses, Opportunités et Menaces
                  </p>
                </div>
                <div class="flex gap-2">
                  <button
                    class="btn btn-error btn-outline btn-sm shadow-none"
                    on:click={() => {
                      if (confirm("Êtes-vous sûr de vouloir supprimer cette analyse SWOT ?")) {
                        // TODO: Implement SWOT deletion
                      }
                    }}
                  >
                    <Icon name="trash" size="sm" />
                    Supprimer
                  </button>
                  <button
                    class="btn btn-outline btn-sm shadow-none"
                    on:click={handleEditSwot}
                  >
                    <Icon name="pencil" size="sm" />
                    Modifier
                  </button>
                </div>
              </div>
              <!-- SWOT Content will be loaded here -->
              <div class="text-center py-8 text-base-content/70">
                Contenu SWOT à charger...
              </div>
            </div>
          </div>
        {:else}
          <div class="card bg-base-100 shadow">
            <div class="card-body">
              <div class="hero min-h-64">
                <div class="hero-content text-center">
                  <div class="max-w-md">
                    <Icon name="swot" size="xl" className="mx-auto text-base-content/30 mb-4" />
                    <h4 class="text-lg font-bold">Aucune analyse SWOT</h4>
                    <p class="py-4 text-base-content/70 text-sm">
                      Créez votre analyse SWOT pour identifier les forces, faiblesses, opportunités et menaces.
                    </p>
                    <button
                      class="btn btn-primary shadow-none"
                      on:click={handleCreateSwot}
                    >
                      <Icon name="plus" size="sm" />
                      Créer une analyse SWOT
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        {/if}
      {:else if activeTab === 'matrix'}
        <div class="card bg-base-100 shadow">
          <div class="card-body">
            <BusinessPlanTabs
              businessPlan={$currentBusinessPlan}
              {activeTab}
              on:tabChange={handleTabChange}
              on:createMatrix={handleCreateMatrix}
              on:editMatrix={handleEditMatrix}
            />
          </div>
        </div>
      {:else if activeTab === 'roadmap'}
        <div class="card bg-base-100 shadow">
          <div class="card-body">
            <BusinessPlanTabs
              businessPlan={$currentBusinessPlan}
              {activeTab}
              on:tabChange={handleTabChange}
              on:createRoadmap={handleCreateRoadmap}
              on:editRoadmap={handleEditRoadmap}
            />
          </div>
        </div>
      {/if}
    </div>

    <!-- Narrative Section -->
    <div class="card bg-base-100 shadow">
      <div class="card-body">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h2 class="text-xl font-semibold flex items-center">
              <Icon name="document-text" size="md" className="mr-2" />
              Narrative Stratégique
            </h2>
            <p class="text-base-content/70 text-sm mt-1">
              Document de synthèse généré à partir de vos analyses
            </p>
          </div>
          <button
            class="btn btn-primary"
            on:click={handleGenerateNarrative}
            disabled={isLoadingNarrative}
          >
            {#if isLoadingNarrative}
              <span class="loading loading-spinner loading-sm"></span>
            {:else}
              <Icon name="sparkles" size="sm" />
            {/if}
            Générer Narrative
          </button>
        </div>

        {#if narrativeContent}
          <div class="narrative-content">
            <div class="prose max-w-none">
              {narrativeContent}
            </div>
          </div>
        {:else}
          <div class="hero min-h-48">
            <div class="hero-content text-center">
              <div class="max-w-md">
                <Icon name="document-text" size="xl" className="mx-auto text-base-content/30 mb-4" />
                <h4 class="text-lg font-bold">Aucun narrative généré</h4>
                <p class="py-4 text-base-content/70 text-sm">
                  Générez votre narrative stratégique en vous basant sur vos analyses SWOT, matrice et roadmap.
                </p>
                <button
                  class="btn btn-primary"
                  on:click={handleGenerateNarrative}
                  disabled={isLoadingNarrative}
                >
                  {#if isLoadingNarrative}
                    <span class="loading loading-spinner loading-sm"></span>
                  {:else}
                    <Icon name="sparkles" size="sm" />
                  {/if}
                  Générer Narrative
                </button>
              </div>
            </div>
          </div>
        {/if}
      </div>
    </div>
  </main>
{:else}
  <div class="alert alert-warning max-w-2xl mx-auto mt-8">
    <Icon name="exclamation-triangle" size="lg" />
    <div>
      <h3 class="font-bold">Business Plan non trouvé</h3>
      <div class="text-xs">Le Business Plan demandé n'existe pas ou a été supprimé.</div>
    </div>
    <a href="/dashboard/business-plan" class="btn btn-sm btn-outline">
      Retour à la liste
    </a>
  </div>
{/if}