<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";

  import {
    businessPlanStore,
    currentBusinessPlan,
    isLoading,
    businessPlanError,
  } from "$lib/stores/business-plan";
  import { NarrativeBlock } from "$lib/components/narrative";
  import Icon from "$lib/components/ui/Icon.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createDetailActions } from "$lib/components/ui/ActionBar/contexts";
  import BusinessPlanNavigation from "$lib/components/domains/business-plan/BusinessPlanNavigation.svelte";
  import { logger } from "$lib/utils/logger";
  import { _ } from "$lib/i18n";

  // Get the business plan ID from the URL
  $: businessPlanId = $page.params.id;

  // State management
  let deleteLoading = false;
  let narrativeActions: any[] = [];

  onMount(() => {
    if (businessPlanId) {
      businessPlanStore.loadBusinessPlan(businessPlanId);
    }
  });

  // Vérifier si tous les éléments sont complétés pour activer le narrative
  $: canGenerateNarrative =
    ($currentBusinessPlan?.hasSwot ?? false) &&
    ($currentBusinessPlan?.hasMatrix ?? false) &&
    ($currentBusinessPlan?.hasRoadmap ?? false);

  // Debug logging pour comprendre l'état du business plan
  $: if ($currentBusinessPlan) {
    logger.debug("Business Plan loaded", {
      id: $currentBusinessPlan.id,
      title: $currentBusinessPlan.title,
      hasSwot: $currentBusinessPlan.hasSwot,
      hasMatrix: $currentBusinessPlan.hasMatrix,
      hasRoadmap: $currentBusinessPlan.hasRoadmap,
      canGenerateNarrative
    });
  } else if ($businessPlanError) {
    logger.error("Business Plan loading error", $businessPlanError);
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR");
  };

  const handleDelete = async () => {
    if (!$currentBusinessPlan || deleteLoading) return;

    const confirmed = confirm($_("domains.businessPlan.messages.deleteConfirm"));

    if (confirmed) {
      deleteLoading = true;
      try {
        await businessPlanStore.deleteBusinessPlan($currentBusinessPlan.id);
        goto("/dashboard/business-plan");
      } catch (error) {
        logger.error($_("domains.businessPlan.errors.deletingError"), error);
        alert($_("common.messages.deleteError"));
      } finally {
        deleteLoading = false;
      }
    }
  };



  // Breadcrumb configuration
  $: breadcrumbItems = [
    { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
    { label: $_("domains.businessPlan.title"), href: "/dashboard/business-plan" },
    {
      label: $currentBusinessPlan ? $currentBusinessPlan.title : $_("navigation.breadcrumbs.detail"),
      href: $currentBusinessPlan ? `/dashboard/business-plan/${$currentBusinessPlan.id}` : undefined,
    },
    { label: $_("domains.narratives.title") },
  ];
</script>

<svelte:head>
  <title>
    Narratives - {$currentBusinessPlan ? $currentBusinessPlan.title : $_("domains.businessPlan.title")} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

{#if $isLoading}
  <div class="flex flex-col items-center justify-center min-h-96">
    <span class="loading loading-spinner loading-lg"></span>
    <p class="mt-4 text-base-content/70">
      {$_("domains.businessPlan.messages.loadingPlans")}
    </p>
  </div>
{:else if $businessPlanError}
  <div class="alert alert-error max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">{$_("common.messages.serverError")}</h3>
      <div class="text-xs">{$businessPlanError}</div>
    </div>
  </div>
{:else if $currentBusinessPlan}
  <PageHeader
    title={$currentBusinessPlan ? $currentBusinessPlan.title : $_("domains.businessPlan.title")}
    subtitle={$currentBusinessPlan ? `Narratives • Date: ${formatDate($currentBusinessPlan.date)}` : undefined}
    actions={narrativeActions}
    {breadcrumbItems}
  />

  <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <BusinessPlanNavigation {businessPlanId} activeSection="narratives" businessPlan={$currentBusinessPlan} />

    <div class="mt-8">
          {#if canGenerateNarrative && $currentBusinessPlan}
            <NarrativeBlock
              sourceType="business-plan"
              sourceId={businessPlanId}
              sourceName={$currentBusinessPlan.title}
              onActionsChange={(actions) => narrativeActions = actions}
            />
          {:else}
            <div class="hero min-h-64">
              <div class="hero-content text-center">
                <div class="max-w-md">
                  <Icon name="document-text" size="xl" className="mx-auto text-base-content/30 mb-4" />
                  <h4 class="text-lg font-bold">Narratives non disponibles</h4>
                  <p class="py-4 text-base-content/70 text-sm">
                    Pour générer des narratives, vous devez d'abord compléter :
                  </p>
                  
                  <div class="text-left space-y-2 mb-6">
                    <div class="flex items-center gap-2">
                      <Icon 
                        name={($currentBusinessPlan?.hasSwot ?? false) ? "check-circle" : "x-circle"} 
                        size="sm" 
                        className={($currentBusinessPlan?.hasSwot ?? false) ? "text-success" : "text-error"} 
                      />
                      <span class={($currentBusinessPlan?.hasSwot ?? false) ? "text-success" : "text-base-content"}>
                        Analyse SWOT
                      </span>
                    </div>
                    
                    <div class="flex items-center gap-2">
                      <Icon 
                        name={($currentBusinessPlan?.hasMatrix ?? false) ? "check-circle" : "x-circle"} 
                        size="sm" 
                        className={($currentBusinessPlan?.hasMatrix ?? false) ? "text-success" : "text-error"} 
                      />
                      <span class={($currentBusinessPlan?.hasMatrix ?? false) ? "text-success" : "text-base-content"}>
                        Matrice de solutions
                      </span>
                    </div>
                    
                    <div class="flex items-center gap-2">
                      <Icon 
                        name={($currentBusinessPlan?.hasRoadmap ?? false) ? "check-circle" : "x-circle"} 
                        size="sm" 
                        className={($currentBusinessPlan?.hasRoadmap ?? false) ? "text-success" : "text-error"} 
                      />
                      <span class={($currentBusinessPlan?.hasRoadmap ?? false) ? "text-success" : "text-base-content"}>
                        Roadmap
                      </span>
                    </div>
                  </div>

                  <div class="flex gap-2 justify-center">
                    {#if !($currentBusinessPlan?.hasSwot ?? false)}
                      <button 
                        class="btn btn-sm btn-outline" 
                        on:click={() => goto(`/dashboard/business-plan/${businessPlanId}/swot`)}
                      >
                        Créer SWOT
                      </button>
                    {/if}
                    
                    {#if !($currentBusinessPlan?.hasMatrix ?? false)}
                      <button 
                        class="btn btn-sm btn-outline" 
                        on:click={() => goto(`/dashboard/business-plan/${businessPlanId}/matrix`)}
                      >
                        Créer Matrice
                      </button>
                    {/if}
                    
                    {#if !($currentBusinessPlan?.hasRoadmap ?? false)}
                      <button 
                        class="btn btn-sm btn-outline" 
                        on:click={() => goto(`/dashboard/business-plan/${businessPlanId}/roadmap`)}
                      >
                        Créer Roadmap
                      </button>
                    {/if}
                  </div>
                </div>
              </div>
            </div>
          {/if}
    </div>
  </main>
{:else}
  <div class="alert alert-warning max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">{$_("common.states.notFound")}</h3>
      <div class="text-xs">Le Business Plan demandé n'existe pas ou a été supprimé.</div>
    </div>
  </div>
{/if}