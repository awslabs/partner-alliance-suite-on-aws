<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { browser } from '$app/environment';
  import { SwotEditor } from '$lib/components/swot';
  import Icon from '$lib/components/ui/Icon.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createSwotActions } from '$lib/components/ui/ActionBar/contexts';
  import { NavigationService } from '$lib/services/navigation.service';
  import { SwotService } from '$lib/services/swot.service';
  import { SwotExportService } from '$lib/services/swot-export.service';
  import type { SwotData } from '$lib/types/swot.types';
  import { useBusinessPlanNavigation, useBreadcrumb } from '$lib/hooks/useNavigation';
  import { 
    businessPlanStore, 
    currentBusinessPlan, 
    isLoading, 
    businessPlanError 
  } from '$lib/stores/business-plan';
  import type { SwotItem, SwotCategory } from '$lib/types/domains.types';
  import { logger } from "$lib/utils/logger";
  import { _ } from '$lib/i18n';
  // Get the business plan ID from the URL
  $: businessPlanId = $page.params.id;
  
  // Navigation hooks
  const { contextParams, handleSaveAndReturn, handleCancelAndReturn } = useBusinessPlanNavigation();
  $: returnTab = ($contextParams.returnTab as 'swot' | 'matrix' | 'roadmap') || 'swot';
  $: returnUrl = $contextParams.returnUrl || `/dashboard/business-plan/${businessPlanId}?tab=${returnTab}`;

  // Declare breadcrumbItems first
  let breadcrumbItems: any[] = [];

  // Breadcrumb hook
  $: ({ breadcrumbItems } = useBreadcrumb($currentBusinessPlan?.title || '', 'swot'));

  // État pour l'export
  let exportLoading: boolean = false;

  // Fonction d'export PPTX
  const handleExportPPTX = async () => {
    if (!businessPlanId || !$currentBusinessPlan) return;

    try {
      exportLoading = true;
      await SwotExportService.exportToPptx(
        $currentBusinessPlan!,
        swotItems,
        {
          customTitle: $currentBusinessPlan.title,
          includeActionPlans: true
        }
      );
    } catch (error: any) {
      logger.error("Erreur lors de l'export PPTX:", error);
      alert("Erreur lors de l'export PPTX: " + error.message);
    } finally {
      exportLoading = false;
    }
  };

  // Actions pour l'édition avancée avec sauvegarde automatique + export
  $: actions = createSwotActions(
    'advanced-edit',
    {
      onBack: handleCancel
    },
    {
      backDisabled: false
    }
  );

  // Actions supplémentaires pour l'export
  $: extraActions = [
    {
      icon: 'download',
      tooltip: 'Exporter PPTX',
      onClick: handleExportPPTX,
      loading: exportLoading,
      colorClass: 'text-blue-500',
      hoverClass: 'hover:bg-blue-50 hover:text-blue-600'
    }
  ];

  // SWOT data
  let swotItems: SwotItem[] = [];
  let isLoadingSwot: boolean = false;
  let swotError: string | null = null;

  // Transform SwotItem[] to SwotData
  function transformSwotItemsToSwotData(items: SwotItem[]): SwotData {
    const swotData: SwotData = {
      strengths: [],
      weaknesses: [],
      opportunities: [],
      threats: []
    };

    items.forEach(item => {
      const swotItem = {
        text: item.title || item.description || '',
        actionPlan: item.actionPlan
      };

      switch (item.category) {
        case 'strengths':
          swotData.strengths.push(swotItem);
          break;
        case 'weaknesses':
          swotData.weaknesses.push(swotItem);
          break;
        case 'opportunities':
          swotData.opportunities.push(swotItem);
          break;
        case 'threats':
          swotData.threats.push(swotItem);
          break;
      }
    });

    return swotData;
  }

  $: swotData = transformSwotItemsToSwotData(swotItems);

  onMount(() => {
    if (businessPlanId) {
      businessPlanStore.loadBusinessPlan(businessPlanId);
      loadSwotItems();
    }
  });

  const loadSwotItems = async () => {
    if (!businessPlanId) return;
    
    isLoadingSwot = true;
    swotError = null;
    
    try {
      const response = await SwotService.getByBusinessPlanId(businessPlanId);
      swotItems = response.items || [];
    } catch (error) {
      logger.error($_('common.messages.loadError'), error);
      swotError = $_('domains.swot.messages.loadingAnalysis');
    } finally {
      isLoadingSwot = false;
    }
  };

  const handleSwotItemCreate = async (event: CustomEvent<{
    category: SwotCategory;
    position: { x: number; y: number };
  }>) => {
    const { category, position } = event.detail;
    
    try {
      await SwotService.create({
        businessPlanId: businessPlanId!,
        category,
        title: $_('domains.swot.fields.item'),
        description: '',
        actionPlan: '',
        position
      });
      
      // Recharger les données après création
      await loadSwotItems();
    } catch (error) {
      logger.error($_("domains.businessPlans.form.erreurLorsDeLaCrAtionDe_"), error, { businessPlanId });
      swotError = $_("domains.businessPlans.form.impossibleDeCrErLLMentS");
    }
  };

  const handleSwotItemUpdate = async (event: CustomEvent<{ item: SwotItem }>) => {
    const { item } = event.detail;
    
    try {
      await SwotService.update(item.id, {
        title: item.title,
        description: item.description,
        actionPlan: item.actionPlan,
        position: item.position
      });
      
      // Recharger les données après mise à jour
      await loadSwotItems();
    } catch (error) {
      logger.error($_("domains.businessPlans.form.erreurLorsDeLaMiseJourDe"), error, { businessPlanId });
      swotError = $_("domains.businessPlans.form.impossibleDeMettreJourLL_");
    }
  };

  const handleSwotItemDelete = async (event: CustomEvent<{ itemId: string }>) => {
    const { itemId } = event.detail;
    
    try {
      await SwotService.delete(itemId);
      
      // Recharger les données après suppression
      await loadSwotItems();
    } catch (error) {
      logger.error($_("domains.businessPlans.form.erreurLorsDeLaSuppression_"), error, { businessPlanId });
      swotError = $_("domains.businessPlans.form.impossibleDeSupprimerLLMe");
    }
  };

  const handleSave = async () => {
    // Sauvegarder et rediriger vers la page du Business Plan avec le bon onglet
    await handleSaveAndReturn();
  };

  const handleCancel = async () => {
    // Annuler et rediriger vers la page du Business Plan
    await handleCancelAndReturn(returnUrl);
  };

  // Export event handlers
  const handleExportStart = () => {
    logger.debug($_('common.actions.export'));
  };

  const handleExportSuccess = () => {
    logger.debug($_('domains.swot.messages.exportSuccess'));
  };

  const handleExportError = (event: CustomEvent<{ error: string }>) => {
    logger.error("Erreur export PowerPoint:", event.detail.error);
    swotError = event.detail.error;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };



  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;

</script>

<svelte:head>
  <title>
    {$_('domains.swot.edit')} - {$currentBusinessPlan ? $currentBusinessPlan.title : $_('domains.businessPlan.title')} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

{#if $isLoading}
  <div class="flex flex-col items-center justify-center min-h-96">
    <span class="loading loading-spinner loading-lg"></span>
    <p class="mt-4 text-base-content/70">Chargement du Business Plan...</p>
  </div>
{:else if $businessPlanError}
  <div class="alert alert-error max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">Erreur de chargement</h3>
      <div class="text-xs">{$businessPlanError}</div>
    </div>
    <div class="mt-4">
      <button class="btn btn-sm btn-outline" on:click={() => goto('/dashboard/business-plan')} aria-label="Action">
        <Icon name="arrow-left" size="sm" />
        Retour à la liste
      </button>
    </div>
  </div>
{:else if $currentBusinessPlan}
  <!-- Header avec ActionBar standardisé -->
  <PageHeader
    title={$_('domains.swot.edit')}
    subtitle={$_('common.messages.autoSave')}
    breadcrumbItems={breadcrumbItems}
    {actions}
    {extraActions}
  />

  <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    {#if isLoadingSwot}
      <div class="flex flex-col items-center justify-center min-h-96">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">Chargement de l'analyse SWOT...</p>
      </div>
    {:else if swotError}
      <div class="alert alert-error max-w-2xl mx-auto">
        <Icon name="error" size="lg" />
        <div>
          <h3 class="font-bold">Erreur de chargement SWOT</h3>
          <div class="text-xs">{swotError}</div>
        </div>
        <div class="mt-4">
          <button class="btn btn-sm btn-outline" on:click={loadSwotItems} aria-label="Réessayer le chargement SWOT">
            <Icon name="arrow-clockwise" size="sm" />
            Réessayer
          </button>
        </div>
      </div>
    {:else}
      <!-- SWOT Editor -->
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          <div class="flex items-center justify-between mb-6">
            <div>
              <h2 class="text-xl font-semibold flex items-center">
                <Icon name="chart-bar" size="md" className="mr-2" />
                Analyse SWOT
              </h2>
              <p class="text-base-content/70 text-sm mt-1">
                Cliquez dans un quadrant pour ajouter un élément. Cliquez sur un post-it pour l'éditer.
              </p>
            </div>
            
            <!-- Export functionality is now handled by SwotGrid component -->
          </div>

          <!-- SWOT Editor -->
          <SwotEditor
            {businessPlanId}
            businessPlanTitle={$currentBusinessPlan?.title || ''}
            {swotData}
            readonly={false}
            on:itemCreate={handleSwotItemCreate}
            on:itemUpdate={handleSwotItemUpdate}
            on:itemDelete={handleSwotItemDelete}
            on:exportStart={handleExportStart}
            on:exportSuccess={handleExportSuccess}
            on:exportError={handleExportError}
          />
        </div>
      </div>
    {/if}
  </main>
{:else}
  <div class="alert alert-warning max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">Business Plan non trouvé</h3>
      <div class="text-xs">Le Business Plan demandé n'existe pas ou a été supprimé.</div>
    </div>
    <div class="mt-4">
      <button class="btn btn-sm btn-outline" on:click={() => goto('/dashboard/business-plan')} aria-label="Action">
        <Icon name="arrow-left" size="sm" />
        Retour à la liste
      </button>
    </div>
  </div>
{/if}