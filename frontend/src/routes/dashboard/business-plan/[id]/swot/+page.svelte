<script lang="ts">
    import { onMount } from "svelte";
    import { page } from "$app/stores";
    import { goto } from "$app/navigation";

    import BusinessPlanTabs from "$lib/components/domains/business-plan/BusinessPlanTabs.svelte";
    import {
        businessPlanStore,
        currentBusinessPlan,
        isLoading,
        businessPlanError,
    } from "$lib/stores/business-plan";
    // tabNavigationStore supprimé - plus nécessaire avec les routes dédiées

    import { useTabPersistence, useBreadcrumb } from "$lib/hooks/useNavigation";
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
    $: ({ navigateToEdit } = useTabPersistence(businessPlanId || ""));
    $: ({ breadcrumbItems } = useBreadcrumb(
        $currentBusinessPlan?.title || "",
        "swot",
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

    const handleCreateSwot = () => {
        if (businessPlanId) {
            navigateToEdit("swot", "swot");
        }
    };

    const handleEditSwot = () => {
        if (businessPlanId) {
            navigateToEdit("swot", "swot");
        }
    };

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
                await businessPlanStore.deleteBusinessPlan(
                    $currentBusinessPlan.id,
                );
                goto("/dashboard/business-plan");
            } catch (error) {
                logger.error(
                    $_("domains.businessPlan.errors.deletingError"),
                    error,
                );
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
        SWOT - {$currentBusinessPlan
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
        subtitle={`SWOT Analysis • Date: ${formatDate($currentBusinessPlan.date)}`}
        actions={headerActions}
        {breadcrumbItems}
    />

    <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <!-- Navigation entre les sections -->
        <BusinessPlanNavigation
            {businessPlanId}
            activeSection="swot"
            businessPlan={$currentBusinessPlan}
        />

        <!-- SWOT Content -->
        <div class="mt-8">
            <div class="card bg-base-100 shadow">
                <div class="card-body">
                    <BusinessPlanTabs
                        businessPlan={$currentBusinessPlan}
                        activeTab="swot"
                        on:createSwot={handleCreateSwot}
                        on:editSwot={handleEditSwot}
                    />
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
