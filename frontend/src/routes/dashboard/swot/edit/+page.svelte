<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from '$app/navigation';
  import { browser } from '$app/environment';
  import { useBusinessPlanNavigation } from "$lib/hooks/useNavigation";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createSwotActions } from "$lib/components/ui/ActionBar/contexts";
  import { _, translate } from '$lib/i18n';
  import Icon from "$lib/components/ui/Icon.svelte";
  import { SwotEditor } from "$lib/components/swot";
  import type { SwotData } from "$lib/types/swot.types";
  import type { SwotCategory } from "$lib/types/domains.types";
  import {
    businessPlanStore,
    currentBusinessPlan,
    isLoading,
    businessPlanError,
  } from "$lib/stores/business-plan";
  import { SwotService } from "$lib/services/swot.service";
  import { logger } from "$lib/utils/logger";
  import { t } from '$lib/utils/temp-i18n';

  // Navigation hooks
  const { contextParams, handleSaveAndReturn, handleCancelAndReturn } =
    useBusinessPlanNavigation();

  // Paramètres de l'URL
  $: businessPlanId = $page.url.searchParams.get("businessPlanId") || "";
  // Declare variables first
  let breadcrumbItems: any[] = [];
  let actions: any[] = [];

  $: returnTab =
    ($page.url.searchParams.get("tab") as "swot" | "matrix" | "roadmap") ||
    "swot";
  $: returnTo = $page.url.searchParams.get("returnTo") || "";

  // Breadcrumb
  $: breadcrumbItems = [
    { label: $_('navigation.breadcrumbs.dashboard'), href: "/dashboard" },
    { label: $_('navigation.plan.businessPlans'), href: "/dashboard/business-plan" },
    {
      label: $currentBusinessPlan?.title || $_('domains.businessPlan.title'),
      href: `/dashboard/business-plan/${businessPlanId}?tab=${returnTab}`,
    },
    { label: $_('domains.swot.edit') },
  ];

  // Actions pour l'édition simple avec bouton sauvegarder
  $: actions = createSwotActions(
    "edit",
    {
      onCancel: handleCancel,
      onSave: handleFinalSave,
    },
    {
      saveLoading: isSaving,
      saveDisabled: false, // Toujours activé pour le moment
    },
  );

  let swotData: SwotData | null = null;
  let isLoadingSwot: boolean = false;
  let swotError: string | null = null;
  let isSaving: boolean = false;

  // Fonction pour charger les données SWOT
  const loadSwotData = async () => {
    if (!businessPlanId) return;

    isLoadingSwot = true;
    swotError = null;

    try {
      const swotResponse =
        await SwotService.getByBusinessPlanId(businessPlanId);

      // Convertir les données de l'API vers le format attendu par SwotEditor
      swotData = {
        strengths: swotResponse.itemsByCategory.strengths.map((item: any) => ({
          text: item.title,
          actionPlan: item.actionPlan || "",
        })),
        weaknesses: swotResponse.itemsByCategory.weaknesses.map((item: any) => ({
          text: item.title,
          actionPlan: item.actionPlan || "",
        })),
        opportunities: swotResponse.itemsByCategory.opportunities.map(
          (item: any) => ({
            text: item.title,
            actionPlan: item.actionPlan || "",
          }),
        ),
        threats: swotResponse.itemsByCategory.threats.map((item: any) => ({
          text: item.title,
          actionPlan: item.actionPlan || "",
        })),
      };

      logger.info(translate('domains.donneesSwotChargeesPourEdition'), {
        businessPlanId,
        itemCount: swotResponse.items.length,
      });
    } catch (error) {
      logger.error(translate('states.erreurLorsDuChargementDesDonneesSwot'), error, {
        businessPlanId,
      });
      swotError = $_('domains.swot.messages.loadingAnalysis');
      // Initialiser avec des données vides pour permettre la création
      swotData = {
        strengths: [{ text: "", actionPlan: "" }],
        weaknesses: [{ text: "", actionPlan: "" }],
        opportunities: [{ text: "", actionPlan: "" }],
        threats: [{ text: "", actionPlan: "" }],
      };
    } finally {
      isLoadingSwot = false;
    }
  };

  // Fonction pour vérifier s'il y a du contenu valide
  const hasValidContent = () => {
    if (!swotData) {
      logger.debug("hasValidContent: pas de swotData");
      return false;
    }
    
    const hasContent = Object.values(swotData).some(category => 
      category.some((item: any) => item.text && item.text.trim().length > 0)
    );
    
    logger.debug("hasValidContent:", { hasContent, swotData });
    return hasContent;
  };

  onMount(async () => {
    if (!businessPlanId) {
      logger.error(translate('domains.businessPlanIdManquant'));
      await goto("/dashboard/business-plan");
      return;
    }

    // Charger le business plan et les données SWOT en parallèle
    await Promise.all([
      // Charger le business plan si pas déjà chargé
      !$currentBusinessPlan || $currentBusinessPlan.id !== businessPlanId
        ? businessPlanStore.loadBusinessPlan(businessPlanId)
        : Promise.resolve(),
      // Charger les données SWOT
      loadSwotData(),
    ]);
  });

  const handleSave = async () => {
    if (!businessPlanId || !swotData || isSaving) {
      return;
    }

    logger.info(translate('domains.debutSauvegardeSwot'), { businessPlanId });

    try {
      isSaving = true;
      swotError = null;

      // Charger les éléments SWOT existants pour récupérer les IDs
      const existingSwotResponse = await SwotService.getByBusinessPlanId(businessPlanId);
      const existingItems = existingSwotResponse.items || [];

      // Convertir SwotData vers les appels API appropriés
      const categories: Array<{
        key: SwotCategory;
        items: Array<{ text: string; actionPlan?: string }>;
      }> = [
        { key: "strengths", items: swotData.strengths },
        { key: "weaknesses", items: swotData.weaknesses },
        { key: "opportunities", items: swotData.opportunities },
        { key: "threats", items: swotData.threats },
      ];

      // Traiter chaque catégorie
      for (const category of categories) {
        const existingCategoryItems = existingItems.filter(
          (item: any) => item.category === category.key,
        );

        // Filtrer les éléments avec du contenu valide
        const validItems = category.items.filter((item: any) => 
          item.text && item.text.trim().length > 0
        );

        // Mettre à jour ou créer les éléments
        for (let i: number = 0; i < validItems.length; i++) {
          const item = validItems[i];
          const existingItem = existingCategoryItems[i];

          if (existingItem) {
            // Mettre à jour l'élément existant
            logger.info(translate('domains.miseAJourElementSwot'), { 
              id: existingItem.id, 
              title: item.text,
              url: `${window.location.origin}/api/swot/items/${existingItem.id}`
            });
            
            try {
              await SwotService.update(existingItem.id, {
                title: item.text,
                description: item.text,
                actionPlan: item.actionPlan && item.actionPlan.trim() ? item.actionPlan : translate('common.aDefinir'),
                position: existingItem.position,
              });
              logger.info(translate('states.elementSwotMisAJourAvecSucces'), { id: existingItem.id });
            } catch (updateError) {
              logger.error(translate('states.erreurMiseAJourElementSwot'), updateError);
              throw updateError;
            }
          } else {
            // Créer un nouvel élément
            logger.info(translate('domains.creationElementSwot'), { 
              businessPlanId, 
              category: category.key, 
              title: item.text,
              url: `${window.location.origin}/api/swot/${businessPlanId}/items`
            });
            
            try {
              const newItem = await SwotService.create({
                businessPlanId,
                category: category.key,
                title: item.text,
                description: item.text,
                actionPlan: item.actionPlan && item.actionPlan.trim() ? item.actionPlan : translate('common.aDefinir'),
                position: { x: i * 100, y: 50 },
              });
              logger.info(translate('states.elementSwotCreeAvecSucces'), { id: newItem.id });
            } catch (createError) {
              logger.error(translate('states.erreurCreationElementSwot'), createError);
              throw createError;
            }
          }
        }

        // Supprimer les éléments en trop
        if (existingCategoryItems.length > validItems.length) {
          const itemsToDelete = existingCategoryItems.slice(
            validItems.length,
          );
          for (const itemToDelete of itemsToDelete) {
            logger.info(translate('domains.suppressionElementSwot'), { 
              id: itemToDelete.id,
              url: `${window.location.origin}/api/swot/items/${itemToDelete.id}`
            });
            
            try {
              await SwotService.delete(itemToDelete.id);
              logger.info(translate('states.elementSwotSupprimeAvecSucces'), { id: itemToDelete.id });
            } catch (deleteError) {
              logger.error(translate('states.erreurSuppressionElementSwot'), deleteError);
              throw deleteError;
            }
          }
        }
      }

      logger.info(translate('domains.sauvegardeSwotReussie'), { businessPlanId });
    } catch (error) {
      logger.error(translate('states.erreurLorsDeLaSauvegardeSwot'), error);
      swotError = $_('common.messages.saveError');
    } finally {
      isSaving = false;
    }
  };

  const handleFinalSave = async () => {
    if (!businessPlanId || !swotData) return;

    try {
      await handleSave();
      
      // Invalider le cache des données SWOT pour forcer le rechargement
      const { tabDataManager } = await import('$lib/services/tab-data-manager.service');
      tabDataManager.invalidateCache(businessPlanId, 'swot');
      logger.info(translate('domains.cacheSwotInvalide'), { businessPlanId });
      
      // Retourner à la page du business plan après sauvegarde finale
      await handleSaveAndReturn();
    } catch (error) {
      logger.error(translate('states.erreurLorsDeLaSauvegardeFinale'), error);
    }
  };



  const handleCancel = async () => {
    const fallbackUrl = `/dashboard/business-plan/${businessPlanId}?tab=${returnTab}`;
    await handleCancelAndReturn(fallbackUrl);
  };



  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;
</script>

<div class="min-h-screen bg-base-200">
  <!-- Header avec ActionBar standardisé -->
  <PageHeader
    title={$_('domains.swot.title')}
    subtitle={$currentBusinessPlan
      ? translate('domains.analysezLesForcesFaiblessesOpportunitesEtMenacesDeVotreBusinessPlan')
      : ""}
    {breadcrumbItems}
    {actions}
  />



  <!-- Content -->
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    {#if $isLoading || isLoadingSwot}
      <div class="flex justify-center items-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <span class="ml-3">
          {#if $isLoading}
            {$_('domains.businessPlan.messages.loadingPlans')}
          {:else if isLoadingSwot}
            {$_('domains.swot.messages.loadingAnalysis')}
          {/if}
        </span>
      </div>
    {:else if $businessPlanError}
      <div class="alert alert-error">
        <Icon name="error" size="sm" />
        <span>{$_('common.messages.serverError')}: {$businessPlanError}</span>
      </div>
    {:else if swotError}
      <div class="alert alert-warning mb-4">
        <Icon name="error" size="sm" />
        <span>{swotError}</span>
      </div>
      {#if swotData}
        <div class="card bg-base-100 shadow">
          <div class="card-body">
            <SwotEditor
              bind:swotData
              readonly={false}
              {businessPlanId}
              on:save={handleSave}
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
            {businessPlanId}
            on:save={handleSave}
          />
        </div>
      </div>
    {:else}
      <div class="alert alert-warning">
        <Icon name="error" size="sm" />
        <span>{$_('common.states.notFound')}</span>
      </div>
    {/if}
  </div>
</div>
