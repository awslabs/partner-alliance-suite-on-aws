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
  import { SwotService } from '$lib/services/swot.service';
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
  let isLoadingSwot = false;
  let swotError: string | null = null;

  // Fonction pour charger les données SWOT
  const loadSwotData = async () => {
    if (!businessPlanId) return;
    
    isLoadingSwot = true;
    swotError = null;
    
    try {
      const swotResponse = await SwotService.getByBusinessPlanId(businessPlanId);
      
      // Convertir les données de l'API vers le format attendu par SwotEditor
      swotData = {
        strengths: swotResponse.itemsByCategory.strengths.map(item => ({
          text: item.title,
          actionPlan: item.actionPlan || ''
        })),
        weaknesses: swotResponse.itemsByCategory.weaknesses.map(item => ({
          text: item.title,
          actionPlan: item.actionPlan || ''
        })),
        opportunities: swotResponse.itemsByCategory.opportunities.map(item => ({
          text: item.title,
          actionPlan: item.actionPlan || ''
        })),
        threats: swotResponse.itemsByCategory.threats.map(item => ({
          text: item.title,
          actionPlan: item.actionPlan || ''
        }))
      };
      
      logger.info('Données SWOT chargées pour édition', { businessPlanId, itemCount: swotResponse.items.length });
    } catch (error) {
      logger.error('Erreur lors du chargement des données SWOT', error, { businessPlanId });
      swotError = 'Impossible de charger les données SWOT';
      // Initialiser avec des données vides pour permettre la création
      swotData = {
        strengths: [{ text: '', actionPlan: '' }],
        weaknesses: [{ text: '', actionPlan: '' }],
        opportunities: [{ text: '', actionPlan: '' }],
        threats: [{ text: '', actionPlan: '' }]
      };
    } finally {
      isLoadingSwot = false;
    }
  };

  onMount(async () => {
    if (!businessPlanId) {
      logger.error("Business Plan ID manquant");
      await goto('/dashboard/business-plan');
      return;
    }

    // Charger le business plan et les données SWOT en parallèle
    await Promise.all([
      // Charger le business plan si pas déjà chargé
      (!$currentBusinessPlan || $currentBusinessPlan.id !== businessPlanId) 
        ? businessPlanStore.loadBusinessPlan(businessPlanId)
        : Promise.resolve(),
      // Charger les données SWOT
      loadSwotData()
    ]);
  });

  const handleSave = async (updatedSwotData: SwotData) => {
    if (!businessPlanId) return;

    try {
      isSaving = true;
      
      // TODO: Implémenter la sauvegarde via l'API SWOT
      // Pour l'instant, on met juste à jour les données locales
      swotData = updatedSwotData;
      
      logger.info('Données SWOT sauvegardées localement', { businessPlanId });
      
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
    {#if $isLoading || isLoadingSwot}
      <div class="flex justify-center items-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <span class="ml-3">
          {#if $isLoading}
            Chargement du business plan...
          {:else if isLoadingSwot}
            Chargement des données SWOT...
          {/if}
        </span>
      </div>
    {:else if $businessPlanError}
      <div class="alert alert-error">
        <Icon name="warning-triangle-1" size="sm" />
        <span>Erreur lors du chargement: {$businessPlanError}</span>
      </div>
    {:else if swotError}
      <div class="alert alert-warning mb-4">
        <Icon name="warning-triangle-1" size="sm" />
        <span>{swotError}</span>
      </div>
      {#if swotData}
        <div class="card bg-base-100 shadow">
          <div class="card-body">
            <SwotEditor
              bind:swotData
              readonly={false}
              businessPlanId={businessPlanId}
              on:save={(e) => handleSave(e.detail)}
            />
          </div>
        </div>
      {/if}
    {:else if $currentBusinessPlan && swotData}
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          <SwotEditor
            bind:swotData
            readonly={false}
            businessPlanId={businessPlanId}
            on:save={(e) => handleSave(e.detail)}
          />
        </div>
      </div>
    {:else}
      <div class="alert alert-warning">
        <Icon name="warning-triangle-1" size="sm" />
        <span>Business Plan non trouvé</span>
      </div>
    {/if}
  </div>
</div>