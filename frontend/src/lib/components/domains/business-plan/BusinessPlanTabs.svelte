<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { BusinessPlanWithRelations } from "$lib/types/business-plan";
  import Icon from "$lib/components/ui/Icon.svelte";

  // Props
  export let businessPlan: BusinessPlanWithRelations;
  export let activeTab: 'swot' | 'matrix' | 'roadmap' = 'swot';

  // Events
  const dispatch = createEventDispatcher<{
    tabChange: { tab: 'swot' | 'matrix' | 'roadmap' };
    createSwot: void;
    editSwot: void;
    createMatrix: void;
    editMatrix: void;
    createRoadmap: void;
    editRoadmap: void;
  }>();

  const tabs = [
    {
      id: 'swot' as const,
      label: 'SWOT',
      icon: 'chart-bar',
      hasContent: businessPlan.hasSwot,
      description: 'Analyse des forces, faiblesses, opportunités et risques'
    },
    {
      id: 'matrix' as const,
      label: 'Matrice',
      icon: 'table',
      hasContent: businessPlan.hasMatrix,
      description: 'Matrice des solutions croisant gammes et clients'
    },
    {
      id: 'roadmap' as const,
      label: 'Roadmap',
      icon: 'calendar',
      hasContent: businessPlan.hasRoadmap,
      description: 'Planification temporelle des initiatives'
    }
  ];

  const handleTabClick = (tabId: 'swot' | 'matrix' | 'roadmap') => {
    dispatch('tabChange', { tab: tabId });
  };

  const handleCreateAction = (tabId: 'swot' | 'matrix' | 'roadmap') => {
    switch (tabId) {
      case 'swot':
        dispatch('createSwot');
        break;
      case 'matrix':
        dispatch('createMatrix');
        break;
      case 'roadmap':
        dispatch('createRoadmap');
        break;
    }
  };

  const handleEditAction = (tabId: 'swot' | 'matrix' | 'roadmap') => {
    switch (tabId) {
      case 'swot':
        dispatch('editSwot');
        break;
      case 'matrix':
        dispatch('editMatrix');
        break;
      case 'roadmap':
        dispatch('editRoadmap');
        break;
    }
  };
</script>

<div class="card bg-base-100 shadow">
  <div class="card-body">
    <!-- Tabs Navigation -->
    <div class="tabs tabs-bordered mb-6">
      {#each tabs as tab}
        <button
          class="tab tab-lg"
          class:tab-active={activeTab === tab.id}
          on:click={() => handleTabClick(tab.id)}
        >
          <Icon name={tab.icon} size="sm" className="mr-2" />
          {tab.label}
          {#if tab.hasContent}
            <div class="badge badge-success badge-sm ml-2">✓</div>
          {:else}
            <div class="badge badge-ghost badge-sm ml-2">○</div>
          {/if}
        </button>
      {/each}
    </div>

    <!-- Tab Content -->
    <div class="tab-content">
      {#each tabs as tab}
        {#if activeTab === tab.id}
          <div class="tab-panel">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="text-xl font-semibold flex items-center">
                  <Icon name={tab.icon} size="md" className="mr-2" />
                  {tab.label}
                </h3>
                <p class="text-base-content/70 text-sm mt-1">{tab.description}</p>
              </div>
              <div class="flex gap-2">
                {#if tab.hasContent}
                  <button
                    class="btn btn-outline btn-sm"
                    on:click={() => handleEditAction(tab.id)}
                  >
                    <Icon name="pencil" size="sm" />
                    Modifier
                  </button>
                {:else}
                  <button
                    class="btn btn-primary btn-sm"
                    on:click={() => handleCreateAction(tab.id)}
                  >
                    <Icon name="plus" size="sm" />
                    Créer
                  </button>
                {/if}
              </div>
            </div>

            <!-- Content Area -->
            <div class="content-area min-h-64">
              {#if tab.hasContent}
                <!-- Content exists - show preview or summary -->
                <div class="alert alert-info">
                  <Icon name="information-circle" size="lg" />
                  <div>
                    <h4 class="font-bold">{tab.label} configuré</h4>
                    <div class="text-sm">
                      {#if tab.id === 'swot'}
                        Votre analyse SWOT est prête. Cliquez sur "Modifier" pour la consulter ou l'éditer.
                      {:else if tab.id === 'matrix'}
                        Votre matrice des solutions est configurée. Cliquez sur "Modifier" pour la consulter ou l'éditer.
                      {:else if tab.id === 'roadmap'}
                        Votre roadmap est configurée. Cliquez sur "Modifier" pour la consulter ou l'éditer.
                      {/if}
                    </div>
                  </div>
                </div>
              {:else}
                <!-- No content - show creation prompt -->
                <div class="hero min-h-48">
                  <div class="hero-content text-center">
                    <div class="max-w-md">
                      <Icon name={tab.icon} size="xl" className="mx-auto text-base-content/30 mb-4" />
                      <h4 class="text-lg font-bold">Aucun {tab.label.toLowerCase()}</h4>
                      <p class="py-4 text-base-content/70 text-sm">
                        {#if tab.id === 'swot'}
                          Créez votre analyse SWOT pour identifier les forces, faiblesses, opportunités et risques de votre projet.
                        {:else if tab.id === 'matrix'}
                          Créez votre matrice des solutions pour croiser vos gammes de services avec vos groupes de clients.
                        {:else if tab.id === 'roadmap'}
                          Créez votre roadmap pour planifier les initiatives dans le temps.
                        {/if}
                      </p>
                      <button
                        class="btn btn-primary"
                        on:click={() => handleCreateAction(tab.id)}
                      >
                        <Icon name="plus" size="sm" />
                        Créer {tab.label}
                      </button>
                    </div>
                  </div>
                </div>
              {/if}
            </div>
          </div>
        {/if}
      {/each}
    </div>
  </div>
</div>