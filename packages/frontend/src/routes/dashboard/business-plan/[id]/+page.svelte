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

  onMount(() => {
    if (businessPlanId) {
      businessPlanStore.loadBusinessPlan(businessPlanId);
    }
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR");
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("fr-FR");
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
    ? createDetailActions(handleBack, handleEdit, handleDelete, { deleteLoading })
    : [];

  // Breadcrumb configuration
  $: breadcrumbItems = [
    { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
    { label: $_("domains.businessPlan.title"), href: "/dashboard/business-plan" },
    {
      label: $currentBusinessPlan ? $currentBusinessPlan.title : $_("navigation.breadcrumbs.detail"),
    },
  ];
</script>

<svelte:head>
  <title>
    {$currentBusinessPlan ? $currentBusinessPlan.title : $_("domains.businessPlan.title")} - Partner Alliance Suite on AWS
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
  <PageHeader
    title={$currentBusinessPlan.title}
    subtitle={`Business Plan • ${$_("common.states.createdOn")} ${formatDate($currentBusinessPlan.date)}`}
    actions={headerActions}
    {breadcrumbItems}
  />

  <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <!-- Navigation entre les sections -->
    <BusinessPlanNavigation 
      {businessPlanId} 
      activeSection="overview" 
      businessPlan={$currentBusinessPlan}
    />

    <!-- Contenu principal -->
    <div class="mt-8">
      <div class="max-w-2xl mx-auto">
        <!-- Informations générales -->
        <div class="card bg-base-100 shadow">
          <div class="card-body">
            <h3 class="card-title flex items-center gap-2">
              <Icon name="info-circle" size="md" />
              {$_("domains.businessPlan.details.generalInfo")}
            </h3>
            
            <div class="space-y-4">
              <div>
                <div class="label">
                  <span class="label-text font-semibold">{$_("domains.businessPlan.form.title")}</span>
                </div>
                <div class="text-base">{$currentBusinessPlan.title}</div>
              </div>

              <div>
                <div class="label">
                  <span class="label-text font-semibold">{$_("domains.businessPlan.form.date")}</span>
                </div>
                <div class="text-base">{formatDate($currentBusinessPlan.date)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
{:else}
  <div class="alert alert-warning max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">{$_("common.states.notFound")}</h3>
      <div class="text-xs">
        {$_("domains.businessPlans.messages.notFoundDescription")}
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