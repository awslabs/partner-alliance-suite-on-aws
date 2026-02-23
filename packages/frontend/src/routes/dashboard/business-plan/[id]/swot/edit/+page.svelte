<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import { SwotEditor } from "$lib/components/swot";
  import Icon from "$lib/components/ui/Icon.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createSwotActions } from "$lib/components/ui/ActionBar/contexts";
  import { SwotService } from "$lib/services/swot.service";

  import type { SwotData } from "$lib/types/swot.types";
  import {
    useBusinessPlanNavigation,
    useBreadcrumb,
  } from "$lib/hooks/useNavigation";
  import {
    businessPlanStore,
    currentBusinessPlan,
    isLoading,
    businessPlanError,
  } from "$lib/stores/business-plan";
  import type { SwotItem, SwotCategory } from "$lib/types/domains.types";
  import { logger } from "$lib/utils/logger";
  import { _ } from "$lib/i18n";
  // Get the business plan ID from the URL
  $: businessPlanId = $page.params.id;

  // Navigation hooks
  const { contextParams, handleCancelAndReturn } = useBusinessPlanNavigation();
  $: returnTab =
    ($contextParams.returnTab as "swot" | "matrix" | "roadmap") || "swot";
  $: returnUrl =
    $contextParams.returnUrl ||
    `/dashboard/business-plan/${businessPlanId}/${returnTab}`;

  // Declare breadcrumbItems first
  let breadcrumbItems: any[] = [];

  // Breadcrumb hook
  $: ({ breadcrumbItems } = useBreadcrumb(
    $currentBusinessPlan?.title || "",
    "swot",
  ));

  // Actions pour l'édition simple avec boutons annuler/sauvegarder
  let saveLoading = false;

  $: actions = createSwotActions(
    "edit",
    {
      onCancel: handleCancel,
      onSave: handleSave,
    },
    {
      saveLoading,
      saveDisabled: false,
    },
  );

  // Pas d'actions supplémentaires en mode édition
  $: extraActions = [];

  // SWOT data
  let swotItems: SwotItem[] = [];
  let isLoadingSwot: boolean = false;
  let swotError: string | null = null;

  // Référence au composant SwotEditor
  let swotEditor: any;

  // Mapping pour conserver les IDs des items par position
  let itemIdMapping: Record<string, string[]> = {
    strengths: [],
    weaknesses: [],
    opportunities: [],
    threats: [],
  };

  // Transform SwotItem[] to SwotData en conservant les IDs
  function transformSwotItemsToSwotData(items: SwotItem[]): SwotData {
    const swotData: SwotData = {
      strengths: [],
      weaknesses: [],
      opportunities: [],
      threats: [],
    };

    // Réinitialiser le mapping
    itemIdMapping = {
      strengths: [],
      weaknesses: [],
      opportunities: [],
      threats: [],
    };

    items.forEach((item) => {
      const swotItem = {
        text: item.title || item.description || "",
        actionPlan: item.actionPlan,
      };

      switch (item.category) {
        case "strengths":
          swotData.strengths.push(swotItem);
          itemIdMapping.strengths.push(item.id);
          break;
        case "weaknesses":
          swotData.weaknesses.push(swotItem);
          itemIdMapping.weaknesses.push(item.id);
          break;
        case "opportunities":
          swotData.opportunities.push(swotItem);
          itemIdMapping.opportunities.push(item.id);
          break;
        case "threats":
          swotData.threats.push(swotItem);
          itemIdMapping.threats.push(item.id);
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
      logger.error($_("common.messages.loadError"), error);
      swotError = $_("domains.swot.messages.loadingAnalysis");
    } finally {
      isLoadingSwot = false;
    }
  };

  const handleSwotItemCreate = async (
    event: CustomEvent<{
      category: SwotCategory;
      position: { x: number; y: number };
    }>,
  ) => {
    const { category, position } = event.detail;

    try {
      await SwotService.create({
        businessPlanId: businessPlanId!,
        category,
        title: $_("domains.swot.fields.item"),
        description: " ", // Backend exige au moins 1 caractère
        actionPlan: " ", // Backend exige au moins 1 caractère
        position,
      });

      // Recharger les données après création
      await loadSwotItems();
    } catch (error) {
      logger.error(
        $_("domains.businessPlans.form.erreurLorsDeLaCrAtionDe_"),
        error,
        { businessPlanId },
      );
      swotError = $_("domains.businessPlans.form.impossibleDeCrErLLMentS");
    }
  };

  const handleSwotItemUpdate = async (
    event: CustomEvent<{ item: SwotItem }>,
  ) => {
    const { item } = event.detail;

    try {
      await SwotService.update(item.id, {
        title: item.title || " ", // Backend exige au moins 1 caractère
        description: item.description || " ", // Backend exige au moins 1 caractère
        actionPlan: item.actionPlan || " ", // Backend exige au moins 1 caractère
        position: item.position,
      });

      // Recharger les données après mise à jour
      await loadSwotItems();
    } catch (error) {
      logger.error(
        $_("domains.businessPlans.form.erreurLorsDeLaMiseJourDe"),
        error,
        { businessPlanId },
      );
      swotError = $_("domains.businessPlans.form.impossibleDeMettreJourLL_");
    }
  };

  const handleSwotItemDelete = async (
    event: CustomEvent<{ itemId: string }>,
  ) => {
    const { itemId } = event.detail;

    try {
      await SwotService.delete(itemId);

      // Recharger les données après suppression
      await loadSwotItems();
    } catch (error) {
      logger.error(
        $_("domains.businessPlans.form.erreurLorsDeLaSuppression_"),
        error,
        { businessPlanId },
      );
      swotError = $_("domains.businessPlans.form.impossibleDeSupprimerLLMe");
    }
  };

  const handleCancel = async () => {
    // Annuler et rediriger vers la page du Business Plan
    await handleCancelAndReturn(returnUrl);
  };

  // Variable pour gérer la promesse de sauvegarde
  let savePromiseResolve: ((value: any) => void) | null = null;

  const handleSave = async () => {
    if (!swotEditor) return;

    saveLoading = true;
    try {
      // Créer une promesse qui sera résolue quand handleSwotSave sera terminé
      const savePromise = new Promise((resolve) => {
        savePromiseResolve = resolve;
      });

      // Déclencher la sauvegarde du SwotEditor
      swotEditor.triggerSave();

      // Attendre que la sauvegarde soit réellement terminée
      await savePromise;

      // Rediriger vers la page du business plan
      await handleCancelAndReturn(returnUrl);
    } catch (error) {
      logger.error($_("common.messages.saveError"), error);
    } finally {
      saveLoading = false;
      savePromiseResolve = null;
    }
  };

  // Gestionnaire pour l'événement save du SwotEditor
  const handleSwotSave = async (event: CustomEvent<SwotData>) => {
    const swotData = event.detail;

    try {
      const updates: Promise<any>[] = [];
      const processedItemIds = new Set<string>();

      // Pour chaque catégorie dans les données du SwotEditor
      Object.entries(swotData).forEach(([category, items]) => {
        items.forEach((item: any, index: number) => {
          const text = item.text?.trim();

          // Traiter tous les items avec du contenu
          if (text && text.length > 0) {
            // Utiliser le mapping pour trouver l'ID de l'item à cette position
            const itemId =
              itemIdMapping[category as keyof typeof itemIdMapping]?.[index];

            if (itemId) {
              // Item existant - MISE À JOUR par ID
              processedItemIds.add(itemId);
              updates.push(
                SwotService.update(itemId, {
                  title: text,
                  description: text,
                  actionPlan: item.actionPlan || " ", // Backend exige au moins 1 caractère
                }),
              );
            } else {
              // Nouvel item - CRÉATION
              const createData = {
                businessPlanId: businessPlanId!,
                category: category as SwotCategory,
                title: text,
                description: text,
                actionPlan: item.actionPlan || " ", // Backend exige au moins 1 caractère
                position: { x: index * 150, y: 50 },
              };
              updates.push(SwotService.create(createData));
            }
          }
        });
      });

      // GESTION DES SUPPRESSIONS
      // Identifier les items qui existaient mais ne sont plus dans swotData
      swotItems.forEach((existingItem) => {
        if (!processedItemIds.has(existingItem.id)) {
          updates.push(SwotService.delete(existingItem.id));
        }
      });

      // Exécuter toutes les opérations
      if (updates.length > 0) {
        await Promise.all(updates);
      }

      // Recharger les données
      await loadSwotItems();

      // Résoudre la promesse de sauvegarde si elle existe
      if (savePromiseResolve) {
        savePromiseResolve(true);
      }
    } catch (error) {
      logger.error("Erreur lors de la sauvegarde SWOT:", error);

      // Résoudre la promesse même en cas d'erreur pour éviter de bloquer l'UI
      if (savePromiseResolve) {
        savePromiseResolve(false);
      }

      throw error;
    }
  };
</script>

<svelte:head>
  <title>
    {$_("domains.swot.edit")} - {$currentBusinessPlan
      ? $currentBusinessPlan.title
      : $_("domains.businessPlan.title")} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

{#if $isLoading}
  <div class="flex flex-col items-center justify-center min-h-96">
    <span class="loading loading-spinner loading-lg"></span>
    <p class="mt-4 text-base-content/70">
      {$_("common.states.loading")}
    </p>
  </div>
{:else if $businessPlanError}
  <div class="alert alert-error max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">{$_("common.messages.loadingError")}</h3>
      <div class="text-xs">{$businessPlanError}</div>
    </div>
    <div class="mt-4">
      <button
        class="btn btn-sm btn-outline"
        on:click={() => goto("/dashboard/business-plan")}
        aria-label={$_("common.actions.backToList")}
      >
        <Icon name="arrow-left" size="sm" />
        {$_("common.actions.backToList")}
      </button>
    </div>
  </div>
{:else if $currentBusinessPlan}
  <!-- Header avec ActionBar standardisé -->
  <PageHeader
    title={$_("domains.swot.edit")}
    subtitle={$_("domains.swot.editInstructions")}
    {breadcrumbItems}
    {actions}
    {extraActions}
  />

  <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    {#if isLoadingSwot}
      <div class="flex flex-col items-center justify-center min-h-96">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">
          {$_("common.states.loading")}
        </p>
      </div>
    {:else if swotError}
      <div class="alert alert-error max-w-2xl mx-auto">
        <Icon name="error" size="lg" />
        <div>
          <h3 class="font-bold">{$_("domains.swot.messages.loadingError")}</h3>
          <div class="text-xs">{swotError}</div>
        </div>
        <div class="mt-4">
          <button
            class="btn btn-sm btn-outline"
            on:click={loadSwotItems}
            aria-label={$_("domains.swot.actions.retryLoading")}
          >
            <Icon name="arrow-clockwise" size="sm" />
            {$_("domains.swot.actions.retryLoading")}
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
                {$_("domains.swot.title")}
              </h2>
              <p class="text-base-content/70 text-sm mt-1">
                {$_("domains.swot.instructions")}
              </p>
            </div>

            <!-- Export functionality is now handled by SwotGrid component -->
          </div>

          <!-- SWOT Editor -->
          <SwotEditor
            bind:this={swotEditor}
            {businessPlanId}
            businessPlanTitle={$currentBusinessPlan?.title || ""}
            {swotData}
            readonly={false}
            on:save={handleSwotSave}
            on:itemCreate={handleSwotItemCreate}
            on:itemUpdate={handleSwotItemUpdate}
            on:itemDelete={handleSwotItemDelete}
          />
        </div>
      </div>
    {/if}
  </main>
{:else}
  <div class="alert alert-warning max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">{$_("domains.businessPlan.messages.notFound")}</h3>
      <div class="text-xs">
        {$_("domains.businessPlan.messages.notFoundDescription")}
      </div>
    </div>
    <div class="mt-4">
      <button
        class="btn btn-sm btn-outline"
        on:click={() => goto("/dashboard/business-plan")}
        aria-label={$_("common.actions.backToList")}
      >
        <Icon name="arrow-left" size="sm" />
        {$_("common.actions.backToList")}
      </button>
    </div>
  </div>
{/if}
