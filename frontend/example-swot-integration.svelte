<script lang="ts">
  import SwotEditor from '$lib/components/swot/SwotEditor.svelte';
  import type { SwotData } from '$lib/types/swot.types';
  import type { Narrative } from '$lib/types';

  // Props de la page business plan
  export let businessPlan: {
    id: string;
    title: string;
    swot?: SwotData;
  };

  // État local
  let swotData: SwotData | null = businessPlan.swot || null;
  let narratives: Narrative[] = [];

  // Gestionnaire de sauvegarde SWOT
  const handleSwotSave = (event: CustomEvent<SwotData>) => {
    swotData = event.detail;
    // Sauvegarder en base de données
    console.log('SWOT sauvegardé:', swotData);
  };

  // Gestionnaire de génération de narrative
  const handleNarrativeGenerated = (event: CustomEvent<Narrative>) => {
    const narrative = event.detail;
    narratives = [narrative, ...narratives];
    console.log('Nouveau narrative généré:', narrative);
    
    // Optionnel: notification utilisateur
    showNotification('Narrative généré avec succès !');
  };

  function showNotification(message: string) {
    // Implémentation de notification
    console.log('📢', message);
  }
</script>

<div class="business-plan-page">
  <header class="page-header">
    <h1>{businessPlan.title}</h1>
    <p class="subtitle">Analyse SWOT et Narratives</p>
  </header>

  <main class="page-content">
    <!-- Éditeur SWOT avec narratives intégrées -->
    <SwotEditor
      bind:swotData={swotData}
      businessPlanId={businessPlan.id}
      businessPlanTitle={businessPlan.title}
      on:save={handleSwotSave}
      on:narrativeGenerated={handleNarrativeGenerated}
    />

    <!-- Optionnel: Liste des narratives générés -->
    {#if narratives.length > 0}
      <section class="narratives-history mt-8">
        <h2 class="text-xl font-semibold mb-4">Historique des Narratives</h2>
        <div class="space-y-2">
          {#each narratives as narrative}
            <div class="narrative-item p-3 bg-gray-50 rounded border">
              <div class="flex justify-between items-center">
                <span class="font-medium">Version {narrative.version}</span>
                <span class="text-sm text-gray-500">
                  {new Date(narrative.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p class="text-sm text-gray-600 mt-1">
                {narrative.content.substring(0, 100)}...
              </p>
            </div>
          {/each}
        </div>
      </section>
    {/if}
  </main>
</div>

<style>
  .business-plan-page {
    max-width: 1200px;
    margin: 0 auto;
    padding: 24px;
  }

  .page-header {
    margin-bottom: 32px;
    text-align: center;
  }

  .page-header h1 {
    font-size: 2.5rem;
    font-weight: bold;
    color: #1f2937;
    margin-bottom: 8px;
  }

  .subtitle {
    color: #6b7280;
    font-size: 1.1rem;
  }

  .page-content {
    background: white;
    border-radius: 12px;
    padding: 32px;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  }

  .narrative-item {
    transition: all 0.2s ease;
  }

  .narrative-item:hover {
    background-color: #f9fafb;
    transform: translateY(-1px);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }
</style>