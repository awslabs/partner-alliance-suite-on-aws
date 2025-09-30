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
    import { SwotEditor } from "$lib/components/swot";
    import { SwotExportService } from "$lib/services/swot-export.service";
    import { tabDataManager } from "$lib/services/tab-data-manager.service";
    import Icon from "$lib/components/ui/Icon.svelte";
    import PageHeader from "$lib/components/ui/PageHeader.svelte";
    import { createDetailActions } from "$lib/components/ui/ActionBar/contexts";
    import ActionBar from "$lib/components/ui/ActionBar/ActionBar.svelte";
    import type {
        ActionConfig,
        ExtraActionConfig,
    } from "$lib/components/ui/ActionBar/types";
    import BusinessPlanNavigation from "$lib/components/domains/business-plan/BusinessPlanNavigation.svelte";
    import { logger } from "$lib/utils/logger";
    import { _ } from "$lib/i18n";
    import type { SwotData } from "$lib/types/swot.types";
    import type { SwotItem } from "$lib/types/domains.types";

    // Get the business plan ID from the URL
    $: businessPlanId = $page.params.id;

    // State management
    let swotData: SwotData = {
        strengths: [],
        weaknesses: [],
        opportunities: [],
        threats: [],
    };
    let swotItems: SwotItem[] = [];
    let swotLoading = false;
    let swotError: string | null = null;
    let swotExportLoading = false;
    let deleteLoading = false;

    onMount(() => {
        if (businessPlanId) {
            businessPlanStore.loadBusinessPlan(businessPlanId);
            loadSwotData();
        }
    });

    // Load SWOT data
    const loadSwotData = async () => {
        if (!businessPlanId) return;

        swotLoading = true;
        swotError = null;

        try {
            const swotResponse =
                await tabDataManager.getSwotData(businessPlanId);
            swotItems = swotResponse.items || [];

            // Convert SwotItem from API to SwotEditor format
            swotData = {
                strengths: swotResponse.itemsByCategory.strengths.map(
                    (item) => ({
                        text: item.title,
                        actionPlan: item.actionPlan || "",
                    }),
                ),
                weaknesses: swotResponse.itemsByCategory.weaknesses.map(
                    (item) => ({
                        text: item.title,
                        actionPlan: item.actionPlan || "",
                    }),
                ),
                opportunities: swotResponse.itemsByCategory.opportunities.map(
                    (item) => ({
                        text: item.title,
                        actionPlan: item.actionPlan || "",
                    }),
                ),
                threats: swotResponse.itemsByCategory.threats.map((item) => ({
                    text: item.title,
                    actionPlan: item.actionPlan || "",
                })),
            };
        } catch (error) {
            swotError =
                error instanceof Error
                    ? error.message
                    : "Erreur lors du chargement des données SWOT";
            logger.error("Erreur chargement SWOT:", error);
        } finally {
            swotLoading = false;
        }
    };

    const handleCreateSwot = () => {
        if (businessPlanId) {
            goto(
                `/dashboard/swot/create?businessPlanId=${businessPlanId}&returnTo=business-plan&tab=swot`,
            );
        }
    };

    const handleEditSwot = () => {
        if (businessPlanId && swotItems.length > 0) {
            goto(
                `/dashboard/swot/${swotItems[0].businessPlanId}/edit?returnTo=business-plan&tab=swot`,
            );
        }
    };

    const handleDeleteSwot = async () => {
        if (!swotItems.length) return;

        const confirmed = confirm($_("domains.swot.messages.deleteConfirm"));
        if (confirmed) {
            try {
                // TODO: Implement SWOT deletion
                await loadSwotData(); // Reload after deletion
            } catch (error) {
                logger.error("Erreur suppression SWOT:", error);
                alert($_("common.messages.deleteError"));
            }
        }
    };

    const handleSwotExport = async () => {
        if (!$currentBusinessPlan || swotExportLoading) return;

        try {
            swotExportLoading = true;
            await SwotExportService.exportToPptx(
                $currentBusinessPlan,
                swotItems,
                {
                    customTitle: $currentBusinessPlan.title,
                    includeActionPlans: true,
                },
            );
            logger.debug($_("domains.swot.messages.exportSuccess"));
        } catch (error: any) {
            logger.error("Erreur lors de l'export SWOT PPTX:", error);
            alert("Erreur lors de l'export PPTX: " + error.message);
        } finally {
            swotExportLoading = false;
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



    // Breadcrumb configuration
    $: breadcrumbItems = [
        { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
        {
            label: $_("domains.businessPlan.title"),
            href: "/dashboard/business-plan",
        },
        {
            label: $currentBusinessPlan
                ? $currentBusinessPlan.title
                : $_("navigation.breadcrumbs.detail"),
            href: $currentBusinessPlan
                ? `/dashboard/business-plan/${$currentBusinessPlan.id}`
                : undefined,
        },
        {
            label: $_("domains.swot.title"),
        },
    ];

    // SWOT actions
    $: swotActions =
        swotData &&
        (swotData.strengths.length > 0 ||
            swotData.weaknesses.length > 0 ||
            swotData.opportunities.length > 0 ||
            swotData.threats.length > 0)
            ? ([
                  {
                      type: "delete",
                      tooltip: $_("domains.swot.actions.deleteItem"),
                      onClick: handleDeleteSwot,
                      ariaLabel: $_("domains.swot.actions.deleteItem"),
                      testId: "swot-delete-action",
                  },
                  {
                      type: "edit",
                      tooltip: $_("domains.swot.actions.editItem"),
                      onClick: handleEditSwot,
                      ariaLabel: $_("domains.swot.actions.editItem"),
                      testId: "swot-edit-action",
                  },
              ] as ActionConfig[])
            : [];

    // SWOT extra actions for export
    $: swotExtraActions =
        swotData &&
        (swotData.strengths.length > 0 ||
            swotData.weaknesses.length > 0 ||
            swotData.opportunities.length > 0 ||
            swotData.threats.length > 0)
            ? [
                  {
                      icon: "download",
                      tooltip: $_("domains.swot.actions.exportSwot"),
                      onClick: handleSwotExport,
                      loading: swotExportLoading,
                      colorClass: "text-blue-500",
                      hoverClass: "hover:bg-blue-50 hover:text-blue-600",
                      ariaLabel: $_("domains.swot.actions.exportSwot"),
                      testId: "swot-export-action",
                  },
              ]
            : [];
</script>

<svelte:head>
    <title>
        SWOT - {$currentBusinessPlan
            ? $currentBusinessPlan.title
            : $_("domains.businessPlan.title")} - Partner Alliance Suite on AWS
    </title>
</svelte:head>

<PageHeader
    title={$currentBusinessPlan
        ? $currentBusinessPlan.title
        : $_("domains.businessPlan.title")}
    subtitle={$currentBusinessPlan
        ? `SWOT Analysis • Date: ${formatDate($currentBusinessPlan.date)}`
        : undefined}
    actions={swotActions}
    extraActions={swotExtraActions}
    {breadcrumbItems}
/>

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
                    {#if swotLoading}
                        <div class="flex justify-center items-center min-h-64">
                            <div class="text-center py-8 text-base-content/70">
                                <div
                                    class="loading loading-spinner loading-lg mb-4"
                                ></div>
                                <p>{$_("domains.swot.messages.loadingAnalysis")}</p>
                            </div>
                        </div>
                    {:else if swotError}
                        <div class="alert alert-error">
                            <Icon name="error" size="lg" />
                            <div>
                                <h3 class="font-bold">{$_("domains.solutionMatrix.messages.errorLoading")}</h3>
                                <div class="text-xs">{swotError}</div>
                            </div>
                            <button
                                class="btn btn-sm btn-outline"
                                on:click={loadSwotData}
                            >
                                {$_("domains.solutionMatrix.actions.retry")}
                            </button>
                        </div>
                    {:else if swotData && (swotData.strengths.length > 0 || swotData.weaknesses.length > 0 || swotData.opportunities.length > 0 || swotData.threats.length > 0)}
                        <div class="w-full">
                            <div class="mb-4">
                                <h4 class="text-lg font-semibold">
                                    {$_("domains.swot.title")}
                                </h4>
                                <p class="text-sm text-base-content/70">
                                    {$_(
                                        "domains.swot.categories.strengths",
                                    )}, {$_(
                                        "domains.swot.categories.weaknesses",
                                    )}, {$_(
                                        "domains.swot.categories.opportunities",
                                    )} et {$_(
                                        "domains.swot.categories.threats",
                                    )}
                                </p>
                            </div>
                            <SwotEditor {swotData} readonly={true} />
                        </div>
                    {:else}
                        <div class="hero min-h-64">
                            <div class="hero-content text-center">
                                <div class="max-w-md">
                                    <Icon
                                        name="swot"
                                        size="xl"
                                        className="mx-auto text-base-content/30 mb-4"
                                    />
                                    <h4 class="text-lg font-bold">
                                        {$_("domains.swot.messages.noItems")}
                                    </h4>
                                    <p
                                        class="py-4 text-base-content/70 text-sm"
                                    >
                                        {$_("domains.swot.messages.createSwotDescription")}
                                    </p>
                                    <button
                                        class="btn btn-primary"
                                        on:click={handleCreateSwot}
                                        aria-label={$_("domains.swot.create")}
                                    >
                                        <Icon name="plus" size="sm" />
                                        {$_("domains.swot.create")}
                                    </button>
                                </div>
                            </div>
                        </div>
                    {/if}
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
