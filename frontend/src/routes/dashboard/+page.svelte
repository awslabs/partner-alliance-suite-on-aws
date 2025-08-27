<script lang="ts">
  import { onMount } from "svelte";
  import { logger } from "$lib/utils/logger";
  import { dashboardMetrics, dashboardActions } from "$lib/stores/dashboard-metrics";
  import MetricCard from "$lib/components/dashboard/MetricCard.svelte";

  onMount(() => {
    logger.debug("Dashboard chargé avec authentification");
    // Charger toutes les métriques
    dashboardActions.loadAllMetrics();
  });

  // Configuration des cards par ligne selon les spécifications
  $: portfolioCards = [
    {
      title: "Références Clients",
      description: "Gérez vos références clients et témoignages",
      icon: "people",
      href: "/dashboard/customer-references",
      value: $dashboardMetrics.customerReferences.total,
      color: "primary" as const,
      loading: $dashboardMetrics.customerReferences.loading
    },
    {
      title: "Offres Packagées",
      description: "Administrez vos offres et configurations",
      icon: "box",
      href: "/dashboard/packaged-offerings",
      value: $dashboardMetrics.packagedOfferings.total,
      color: "secondary" as const,
      loading: $dashboardMetrics.packagedOfferings.loading
    },
    {
      title: "Désignations APN",
      description: "Contrôlez vos certifications et désignations",
      icon: "award",
      href: "/dashboard/apn-designations",
      value: $dashboardMetrics.apnDesignations.total,
      color: "accent" as const,
      loading: $dashboardMetrics.apnDesignations.loading
    }
  ];

  // Business Plans et CVP avec narratives intégrées sur la même ligne
  $: planningCards = [
    {
      title: "Business Plans",
      description: `${$dashboardMetrics.businessPlans.total} plans créés • ${$dashboardMetrics.narrativesBP.total} narratives générées`,
      icon: "briefcase",
      href: "/dashboard/business-plan",
      value: $dashboardMetrics.businessPlans.total,
      color: "primary" as const,
      loading: $dashboardMetrics.businessPlans.loading
    },
    {
      title: "CVP",
      description: `${$dashboardMetrics.cvp.total} propositions créées • ${$dashboardMetrics.narrativesCVP.total} narratives générées`,
      icon: "bullseye",
      href: "/dashboard/cvp",
      value: $dashboardMetrics.cvp.total,
      color: "info" as const,
      loading: $dashboardMetrics.cvp.loading
    }
  ];
</script>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">Dashboard</h1>
  </div>
</header>

<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="container mx-auto p-6 max-w-7xl space-y-8">
      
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
