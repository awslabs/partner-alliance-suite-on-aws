<script lang="ts">
  import { onMount } from "svelte";
  import { logger } from "$lib/utils/logger";
  import {
    dashboardMetrics,
    dashboardActions,
  } from "$lib/stores/dashboard-metrics";
  import MetricCard from "$lib/components/dashboard/MetricCard.svelte";
  import Hero from "$lib/components/ui/Hero.svelte";
  import { _, t } from "$lib/i18n";

  onMount(() => {
    logger.debug($t("common.dashboardChargeAvecAuthentification"));
    // Charger toutes les métriques
    dashboardActions.loadAllMetrics();
  });

  // Configuration des cards par ligne selon les spécifications
  $: portfolioCards = [
    {
      title: $_("common.domains.dashboard.metrics.customerReferences.title"),
      description: $_("common.domains.dashboard.metrics.customerReferences.description"),
      icon: "people",
      href: "/dashboard/customer-references",
      value: $dashboardMetrics.customerReferences.total,
      color: "primary" as const,
      loading: $dashboardMetrics.customerReferences.loading,
    },
    {
      title: $_("domains.packagedOfferings.title"),
      description: $_("domains.packagedOfferings.messages.noOfferingsDescription"),
      icon: "box",
      href: "/dashboard/packaged-offerings",
      value: $dashboardMetrics.packagedOfferings.total,
      color: "secondary" as const,
      loading: $dashboardMetrics.packagedOfferings.loading,
    },
    {
      title: $_("domains.apnDesignations.title"),
      description: $_("domains.apnDesignations.messages.noDesignationsDescription"),
      icon: "award",
      href: "/dashboard/apn-designations",
      value: $dashboardMetrics.apnDesignations.total,
      color: "accent" as const,
      loading: $dashboardMetrics.apnDesignations.loading,
    },
  ];

  // Business Plans et CVP avec narratives intégrées sur la même ligne
  $: planningCards = [
    {
      title: $_("domains.businessPlan.title"),
      description: $_("domains.businessPlan.messages.organizationDescription"),
      icon: "briefcase",
      href: "/dashboard/business-plan",
      value: $dashboardMetrics.businessPlans.total,
      color: "primary" as const,
      loading: $dashboardMetrics.businessPlans.loading,
    },
    {
      title: $_("common.domains.dashboard.metrics.cvp.title"),
      description: $_("common.domains.dashboard.metrics.cvp.description"),
      icon: "bullseye",
      href: "/dashboard/cvp",
      value: $dashboardMetrics.cvp.total,
      color: "info" as const,
      loading: $dashboardMetrics.cvp.loading,
    },
  ];

  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
</script>

<!-- Hero Section -->
<Hero />

<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <!-- Section titre pour les métriques -->
    <div class="mb-8">
      <h2 class="text-2xl font-bold text-gray-900 mb-2">
        {$_("common.domains.dashboard.subtitle")}
      </h2>
      <p class="text-gray-600">{$_("common.domains.dashboard.description")}</p>
    </div>

    <div class="container mx-auto max-w-7xl space-y-8">
      <!-- Ligne 1: Portfolio -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {#each portfolioCards as card}
          <MetricCard
            title={card.title}
            description={card.description}
            icon={card.icon}
            href={card.href}
            value={card.value}
            color={card.color}
            loading={card.loading}
          />
        {/each}
      </div>

      <!-- Ligne 2: Business Plans et CVP avec narratives intégrées -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {#each planningCards as card}
          <MetricCard
            title={card.title}
            description={card.description}
            icon={card.icon}
            href={card.href}
            value={card.value}
            color={card.color}
            loading={card.loading}
          />
        {/each}
        <!-- Colonne vide pour maintenir l'alignement -->
        <div class="hidden lg:block"></div>
      </div>
    </div>
  </div>
</main>
