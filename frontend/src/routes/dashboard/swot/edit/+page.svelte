<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { browser } from '$app/environment';
  import { useBusinessPlanNavigation } from '$lib/hooks/useNavigation';
  import Icon from '$lib/components/ui/Icon.svelte';
  import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
  import { SwotEditor } from '$lib/components/swot';
  import type { SwotData } from '$lib/types/swot.types';
  import { 
    businessPlanStore, 
    currentBusinessPlan, 
    isLoading, 
    businessPlanError 
  } from '$lib/stores/business-plan';
  import { logger } from "$lib/utils/logger";

  // Navigation hooks
  const { contextParams, handleSaveAndReturn, handleCancelAndReturn } = useBusinessPlanNavigation();

  // Paramètres de l'URL
  $: businessPlanId = $page.url.searchParams.get('businessPlanId') || '';
  $: returnTab = ($page.url.searchParams.get('tab') as 'swot' | 'matrix' | 'roadmap') || 'swot';
  $: returnTo = $page.url.searchParams.get('returnTo') || '';

  // Breadcrumb
  $: breadcrumbItems = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Business Plans', href: '/dashboard/business-plan' },
    { 
      label: $currentBusinessPlan?.title || 'Business Plan', 
      href: `/dashboard/business-plan/${businessPlanId}?tab=${returnTab}` 
    },
    { label: 'Édition SWOT' }
  ];

  let swotData: SwotData | null = null;
  let isSaving = false;

  onMount(async () => {
    if (!businessPlanId) {
      logger.error("Business Plan ID manquant");
      await goto('/dashboard/business-plan');
      return;
    }

    // Charger le business plan si pas déjà chargé
    if (!$currentBusinessPlan || $currentBusinessPlan.id !== businessPlanId) {
      await businessPlanStore.loadBusinessPlan(businessPlanId);
    }
  });

  // Réactif : charger les données SWOT quand le business plan est chargé
  $: if ($currentBusinessPlan && $currentBusinessPlan.id === businessPlanId && !swotData) {
    swotData = $currentBusinessPlan.swotData || null;
  }

  const handleSave = async (updatedSwotData: SwotData) => {
    if (!businessPlanId) return;

    try {
      isSaving = true;
      // Sauvegarder les données SWOT dans le business plan (sans rechargement)
      await businessPlanStore.updateSwotData(businessPlanId, updatedSwotData);
      
    } catch (error) {
      logger.error("Erreur lors de la sauvegarde SWOT:", error);
      // TODO: Afficher un message d'erreur à l'utilisateur
    } finally {
      isSaving = false;
    }
  };

  const handleFinalSave = async () => {
    if (!businessPlanId || !swotData) return;
    
    try {
      await handleSave(swotData);
      // Retourner à la page du business plan après sauvegarde finale
      await handleSaveAndReturn();
    } catch (error) {
      logger.error("Erreur lors de la sauvegarde finale:", error);
    }
  };

  const handleCancel = async () => {
    const fallbackUrl = `/dashboard/business-plan/${businessPlanId}?tab=${returnTab}`;
    await handleCancelAndReturn(fallbackUrl);
  };


</script>

<div class="min-h-screen bg-base-200">
  <!-- Header -->
  <div class="bg-base-100 shadow">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex justify-between items-center py-6">
        <div>
          <Breadcrumb items={breadcrumbItems} />
          <h1 class="text-2xl font-bold text-gray-900 mt-2">
            Analyse SWOT
          </h1>
          {#if $currentBusinessPlan}
            <p class="text-gray-600 mt-1">
              Analysez les forces, faiblesses, opportunités et menaces de votre business plan
            </p>
          {/if}
        </div>
        
        <div class="flex items-center gap-4">
          <div class="flex gap-2">
            <button
              class="btn btn-outline"
              on:click={handleCancel}
              disabled={isSaving}
            >
              <Icon name="arrow-left" size="sm" />
              Annuler
            </button>
            
            <button
              class="btn btn-primary"
              on:click={handleFinalSave}
              disabled={isSaving || !swotData || 
                        !swotData.strengths?.some(s => s.text?.trim()) || 
                        !swotData.weaknesses?.some(w => w.text?.trim()) || 
                        !swotData.opportunities?.some(o => o.text?.trim()) || 
                        !swotData.threats?.some(t => t.text?.trim())}
            >
              <Icon name="check" size="sm" />
              Terminer
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Content -->
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    {#if $isLoading}
      <div class="flex justify-center items-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
      </div>
    {:else if $businessPlanError}
      <div class="alert alert-error">
        <Icon name="exclamation-triangle" size="sm" />
        <span>Erreur lors du chargement: {$businessPlanError}</span>
      </div>
    {:else if $currentBusinessPlan}
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          <SwotEditor
            bind:swotData
            readonly={false}
            on:save={(e) => handleSave(e.detail)}
          />
        </div>
      </div>
    {:else}
      <div class="alert alert-warning">
        <Icon name="exclamation-triangle" size="sm" />
        <span>Business Plan non trouvé</span>
      </div>
    {/if}
  </div>
</div>