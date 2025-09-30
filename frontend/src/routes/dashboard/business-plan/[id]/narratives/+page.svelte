<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";

  import { NarrativeBlock } from "$lib/components/narrative";
  import {
    businessPlanStore,
    currentBusinessPlan,
    isLoading,
    businessPlanError,
  } from "$lib/stores/business-plan";
  // tabNavigationStore supprimé - plus nécessaire avec les routes dédiées

  import { useBreadcrumb } from "$lib/hooks/useNavigation";
  import Icon from "$lib/components/ui/Icon.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createDetailActions } from "$lib/components/ui/ActionBar/contexts";
  import { logger } from "$lib/utils/logger";
  import { _ } from "$lib/i18n";
  import BusinessPlanNavigation from "$lib/components/domains/business-plan/BusinessPlanNavigation.svelte";

  // Get the business plan ID from the URL
  $: businessPlanId = $page.params.id;

  // Declare variables first
  let breadcrumbItems: any[] = [];

  // Navigation hooks
  $: ({ breadcrumbItems } = useBreadcrumb(
    $currentBusinessPlan?.title || "",
    "swot", // Utiliser un type valide temporairement
  ));

  // State for action loading
  let deleteLoading: boolean = false;

  onMount(() => {
    if (businessPlanId) {
      // Plus besoin d'initialiser le store - la route dédiée gère l'état

      // Charger les données du business plan
      businessPlanStore.loadBusinessPlan(businessPlanId);
    }
  });

  // Vérifier si tous les éléments sont complétés pour activer le narrative
  $: canGenerateNarrative =
    $currentBusinessPlan?.hasSwot &&
    $currentBusinessPlan?.hasMatrix &&
    $currentBusinessPlan?.hasRoadmap;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR");
  };

  const handleDelete = async () => {
    if (!$currentBusinessPlan || deleteLoading) return;

    const confirmed = confirm(
      $_("domains.businessPlan.messages.deleteConfirm"),
    );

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

  // Action handlers for PageHeader
  const handleBack = () => {
    goto("/dashboard/business-plan");
  };

  const handleEdit = () => {
    if ($currentBusinessPlan) {
      goto(`/dashboard/business-plan/${$currentBusinessPlan.id}/edit`);
    }
  };

  // Create actions for PageHeader
  $: headerActions = $currentBusinessPlan
    ? createDetailActions(handleBack, handleEdit, handleDelete, {
        deleteLoading,
      })
    : [];
</script>

<svelte:head>
  <title>
    Narratives - {$currentBusinessPlan
      ? $currentBusinessPlan.title
      : $_("domains.businessPlan.title")} - Partner Alliance Suite on AWS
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
    <div class="mt-4">
      <button
        class="btn btn-sm btn-outline"
        on:click={() => goto("/dashboard/business-plan")}
        aria-label="Action"
      >
        <Icon name="arrow-left" size="sm" />
        {$_("common.actions.back")}
      </button>
    </div>
  </div>
{:else if $currentBusinessPlan}
  <!-- Header with standardized ActionBar -->
  <PageHeader
    title={$currentBusinessPlan.title}
    subtitle={`Narratives Stratégiques • Date: ${formatDate($currentBusinessPlan.date)}`}
    actions={headerActions}
    {breadcrumbItems}
  />

  <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <!-- Navigation entre les sections -->
    <BusinessPlanNavigation 
      businessPlanId={businessPlanId} 
      activeSection="narratives" 
      businessPlan={$currentBusinessPlan}
    />

    <!-- Narrative Section -->
    <div class="mt-8">
      {#if canGenerateNarrative}
        <NarrativeBlock
          sourceType="business-plan"
          sourceId={$currentBusinessPlan.id}
          sourceName={$currentBusinessPlan.title}
          onNarrativeGenerated={(narrative: any) => {
            logger.debug($_("domains.businessPlan.messages.narrativeGenerated"), {
              narrative,
            });
          }}
        />
      {:else}
        <div class="card bg-base-100 shadow">
          <div class="card-body">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h2 class="text-xl font-semibold flex items-center">
                  <Icon name="document" size="md" className="mr-2" />
                  Narrative Stratégique
                </h2>
                <p class="text-base-content/70 text-sm mt-1">
                  Document de synthèse généré à partir de vos analyses
                </p>
              </div>
            </div>

            <div class="hero min-h-48">
              <div class="hero-content text-center">
                <div class="max-w-md">
                  <Icon
                    name="document"
                    size="xl"
                    className="mx-auto text-base-content/30 mb-4"
                  />
                  <h4 class="text-lg font-bold">Narrative non disponible</h4>
                  <div
                    class="alert bg-gray-50 border-gray-200 text-gray-700 mt-4 mb-4"
                  >
                    <Icon name="lightbulb" size="sm" />
                    <div class="text-sm">
                      <strong
                        >J'ai besoin de plus de données pour générer un narrative
                        de qualité !</strong
                      >
                      <ul class="list-disc list-inside mt-2">
                        {#if !$currentBusinessPlan?.hasSwot}<li>
                            Analyse SWOT
                          </li>{/if}
                        {#if !$currentBusinessPlan?.hasMatrix}<li>
                            Matrice de Solutions
                          </li>{/if}
                        {#if !$currentBusinessPlan?.hasRoadmap}<li>
                            Roadmap
                          </li>{/if}
                      </ul>
                    </div>
                  </div>
                  <p class="py-4 text-base-content/70 text-sm">
                    Complétez d'abord tous les éléments requis pour accéder aux
                    fonctionnalités de narrative.
                  </p>
                  <div class="flex gap-2 justify-center">
                    {#if !$currentBusinessPlan?.hasSwot}
                      <button 
                        class="btn btn-sm btn-primary"
                        on:click={() => goto(`/dashboard/business-plan/${businessPlanId}/swot`)}
                      >
                        <Icon name="plus" size="sm" />
                        Créer SWOT
                      </button>
                    {/if}
                    {#if !$currentBusinessPlan?.hasMatrix}
                      <button 
                        class="btn btn-sm btn-secondary"
                        on:click={() => goto(`/dashboard/business-plan/${businessPlanId}/matrix`)}
                      >
                        <Icon name="plus" size="sm" />
                        Créer Matrix
                      </button>
                    {/if}
                    {#if !$currentBusinessPlan?.hasRoadmap}
                      <button 
                        class="btn btn-sm btn-accent"
                        on:click={() => goto(`/dashboard/business-plan/${businessPlanId}/roadmap`)}
                      >
                        <Icon name="plus" size="sm" />
                        Créer Roadmap
                      </button>
                    {/if}
                  </div>
                </div>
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
      <div class="text-xs">
        Le Business Plan demandé n'existe pas ou a été supprimé.
      </div>
    </div>
    <div class="mt-4">
      <button
        class="btn btn-sm btn-outline"
        on:click={() => goto("/dashboard/business-plan")}
        aria-label="Action"
      >
        <Icon name="arrow-left" size="sm" />
        {$_("common.actions.back")}
      </button>
    </div>
  </div>
{/if}