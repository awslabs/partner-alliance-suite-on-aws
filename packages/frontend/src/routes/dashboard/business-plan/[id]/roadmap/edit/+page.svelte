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
    import { tabDataManager } from "$lib/services/tab-data-manager.service";
    import RoadmapView from "$lib/components/roadmap/RoadmapView.svelte";
    import PageHeader from "$lib/components/ui/PageHeader.svelte";
    import type { ActionConfig } from "$lib/components/ui/ActionBar/types";
    import Icon from "$lib/components/ui/Icon.svelte";
    import { logger } from "$lib/utils/logger";
    import { _ } from "$lib/i18n";
    import type { RoadmapConfig } from "$lib/types/solution-matrix";

    // Get the business plan ID from the URL
    $: businessPlanId = $page.params.id;
    $: returnTab = $page.url.searchParams.get("return") || "roadmap";

    // State management
    let roadmap: RoadmapConfig | null = null;
    let roadmapLoading = false;
    let roadmapError: string | null = null;
    let saveLoading = false;
    let hasChanges = false;

    onMount(() => {
        if (businessPlanId) {
            businessPlanStore.loadBusinessPlan(businessPlanId);
            loadRoadmapData();
        }
    });

    // Load Roadmap data
    const loadRoadmapData = async () => {
        if (!businessPlanId) return;

        roadmapLoading = true;
        roadmapError = null;

        try {
            roadmap = await tabDataManager.getRoadmapData(businessPlanId);
            if (!roadmap) {
                // Create a default roadmap structure if none exists
                roadmap = {
                    startQuarter: "Q1 2024",
                    endQuarter: "Q4 2024",
                    workstreams: [],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                };
            }
        } catch (error) {
            roadmapError =
                error instanceof Error
                    ? error.message
                    : "Erreur lors du chargement de la roadmap";
            logger.error("Erreur chargement roadmap:", error);
        } finally {
            roadmapLoading = false;
        }
    };

    // Generate quarter options and years for the roadmap view
    $: quarterOptions = roadmap
        ? generateQuarterOptions(roadmap.startQuarter, roadmap.endQuarter)
        : [];
    $: years = roadmap
        ? generateYears(roadmap.startQuarter, roadmap.endQuarter)
        : [];
    $: quartersByYear = roadmap
        ? generateQuartersByYear(roadmap.startQuarter, roadmap.endQuarter)
        : {};

    // Action handlers
    const handleCancel = () => {
        if (hasChanges) {
            const confirmed = confirm($_("common.messages.unsavedChanges"));
            if (!confirmed) return;
        }
        goto(`/dashboard/business-plan/${businessPlanId}/${returnTab}`);
    };

    const handleSave = async () => {
        if (!roadmap || !businessPlanId || saveLoading) return;

        saveLoading = true;
        try {
            await tabDataManager.saveRoadmapData(businessPlanId, roadmap);
            hasChanges = false;
            logger.info("Roadmap sauvegardée avec succès");
            goto(`/dashboard/business-plan/${businessPlanId}/${returnTab}`);
        } catch (error) {
            logger.error("Erreur sauvegarde roadmap:", error);
            alert($_("common.messages.saveError"));
        } finally {
            saveLoading = false;
        }
    };

    const handleRoadmapChange = (event: CustomEvent) => {
        roadmap = event.detail;
        hasChanges = true;
    };

    // Helper functions (copied from roadmap view page)
    function generateQuarterOptions(
        startQuarter: string,
        endQuarter: string,
    ): string[] {
        const quarters = [];
        const startYear = parseInt(startQuarter.split(" ")[1]);
        const startQ = parseInt(startQuarter.split(" ")[0].substring(1));
        const endYear = parseInt(endQuarter.split(" ")[1]);
        const endQ = parseInt(endQuarter.split(" ")[0].substring(1));

        for (let year = startYear; year <= endYear; year++) {
            const startQuarterForYear = year === startYear ? startQ : 1;
            const endQuarterForYear = year === endYear ? endQ : 4;

            for (let q = startQuarterForYear; q <= endQuarterForYear; q++) {
                quarters.push(`Q${q} ${year}`);
            }
        }

        return quarters;
    }

    function generateYears(startQuarter: string, endQuarter: string): string[] {
        const startYear = parseInt(startQuarter.split(" ")[1]);
        const endYear = parseInt(endQuarter.split(" ")[1]);
        const years = [];

        for (let year = startYear; year <= endYear; year++) {
            years.push(year.toString());
        }

        return years;
    }

    function generateQuartersByYear(
        startQuarter: string,
        endQuarter: string,
    ): { [year: string]: string[] } {
        const quartersByYear: { [year: string]: string[] } = {};
        const startYear = parseInt(startQuarter.split(" ")[1]);
        const startQ = parseInt(startQuarter.split(" ")[0].substring(1));
        const endYear = parseInt(endQuarter.split(" ")[1]);
        const endQ = parseInt(endQuarter.split(" ")[0].substring(1));

        for (let year = startYear; year <= endYear; year++) {
            const startQuarterForYear = year === startYear ? startQ : 1;
            const endQuarterForYear = year === endYear ? endQ : 4;
            const quartersForYear = [];

            for (let q = startQuarterForYear; q <= endQuarterForYear; q++) {
                quartersForYear.push(`Q${q} ${year}`);
            }

            quartersByYear[year.toString()] = quartersForYear;
        }

        return quartersByYear;
    }

    // Create actions for PageHeader - save and cancel actions
    $: headerActions = [
        {
            type: "cancel" as const,
            tooltip: $_("common.actions.cancel"),
            onClick: handleCancel,
            ariaLabel: $_("common.actions.cancel"),
            testId: "roadmap-cancel-action",
        },
        {
            type: "save" as const,
            tooltip: $_("common.actions.save"),
            onClick: handleSave,
            loading: saveLoading,
            ariaLabel: $_("common.actions.save"),
            testId: "roadmap-save-action",
        },
    ] as ActionConfig[];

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
            label: $_("domains.solutionMatrix.roadmap.title"),
            href: `/dashboard/business-plan/${businessPlanId}/roadmap`,
        },
        { label: $_("common.actions.edit") },
    ];
</script>

<svelte:head>
    <title>
        Édition Roadmap - {$currentBusinessPlan
            ? $currentBusinessPlan.title
            : $_("domains.businessPlan.title")} - Partner Alliance Suite on AWS
    </title>
</svelte:head>

<PageHeader
    title={$_("domains.roadmap.actions.editRoadmap")}
    subtitle={$currentBusinessPlan ? $currentBusinessPlan.title : undefined}
    actions={headerActions}
    {breadcrumbItems}
/>

{#if $isLoading || roadmapLoading}
    <div class="flex flex-col items-center justify-center min-h-96">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">
            {$_("domains.roadmap.messages.loadingRoadmap")}
        </p>
    </div>
{:else if $businessPlanError || roadmapError}
    <div class="alert alert-error max-w-2xl mx-auto mt-8">
        <Icon name="error" size="lg" />
        <div>
            <h3 class="font-bold">{$_("common.messages.serverError")}</h3>
            <div class="text-xs">{$businessPlanError || roadmapError}</div>
        </div>
    </div>
{:else if $currentBusinessPlan && roadmap}
    <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div class="card bg-base-100 shadow">
            <div class="card-body">
                <RoadmapView
                    {roadmap}
                    readonly={false}
                    {quarterOptions}
                    {years}
                    {quartersByYear}
                    on:change={handleRoadmapChange}
                />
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
    </div>
{/if}
