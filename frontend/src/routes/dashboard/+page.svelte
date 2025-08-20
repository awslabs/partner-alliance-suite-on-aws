<script lang="ts">
  import { onMount } from "svelte";
  import { browser } from "$app/environment";
  import { goto } from "$app/navigation";
  import { currentUser } from "$lib/stores/auth";
  import { logger } from "$lib/utils/logger";
  import {
    customerReferencesStats,
    customerReferencesActions,
  } from "$lib/stores/customer-references";
  import {
    packagedOfferingsStats,
    packagedOfferingsActions,
  } from "$lib/stores/packaged-offerings";
  import {
    apnDesignationsStats,
    apnDesignationsActions,
  } from "$lib/stores/apn-designations";
  import Icon from "$lib/components/ui/Icon.svelte";

  onMount(() => {
    if (browser) {
      logger.debug("Dashboard chargé avec authentification");
      // Charger les statistiques
      customerReferencesActions.loadStats();
      packagedOfferingsActions.loadStats();
      apnDesignationsActions.loadStats();
    }
  });

  const handleQuickAction = (action: string) => {
    switch (action) {
      case "customer-reference":
        goto("/dashboard/customer-references/create");
        break;
      case "packaged-offering":
        goto("/dashboard/packaged-offerings/create");
        break;
      case "apn-designation":
        goto("/dashboard/apn-designations/create");
        break;
    }
  };
</script>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">Dashboard</h1>
  </div>
</header>
<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="container mx-auto p-6 max-w-7xl">
      <!-- Statistiques rapides -->
      <div class="bg-base-100 stats shadow mb-8 w-full">
        <div class="stat">
          <div class="stat-figure text-primary">
            <Icon name="document-text" size="xl" />
          </div>
          <div class="stat-title">Customer References</div>
          <div class="stat-value text-primary">
            {$customerReferencesStats?.total || 0}
          </div>
          <div class="stat-desc">
            {$customerReferencesStats?.recentlyAdded || 0} récentes
          </div>
        </div>

        <div class="stat">
          <div class="stat-figure text-secondary">
            <Icon name="cube" size="xl" />
          </div>
          <div class="stat-title">Packaged Offerings</div>
          <div class="stat-value text-secondary">
            {$packagedOfferingsStats?.total || 0}
          </div>
          <div class="stat-desc">
            {$packagedOfferingsStats?.active || 0} actives
          </div>
        </div>

        <div class="stat">
          <div class="stat-figure text-accent">
            <Icon name="boxes" size="xl" />
          </div>
          <div class="stat-title">APN Designations</div>
          <div class="stat-value text-accent">
            {$apnDesignationsStats?.total || 0}
          </div>
          <div class="stat-desc">
            {$apnDesignationsStats?.passees || 0} passées
          </div>
        </div>
      </div>

      <!-- Navigation vers les domaines -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <div
          class="card bg-base-100 shadow hover:shadow-2xl transition-shadow duration-300"
        >
          <div class="card-body">
            <div class="flex items-center gap-4 mb-4">
              <div class="avatar placeholder">
                <div class="text-primary">
                  <Icon name="users" size="lg" />
                </div>
              </div>
              <h2 class="card-title">Customer References</h2>
            </div>
            <p class="text-base-content/70">
              Gérez les références clients et leurs informations associées.
            </p>
            <div class="card-actions justify-end">
              <a
                href="/dashboard/customer-references"
                class="btn btn-primary btn-sm"
              >
                Accéder
                <Icon name="chevron-right" size="sm" />
              </a>
            </div>
          </div>
        </div>

        <div
          class="card bg-base-100 shadow hover:shadow-2xl transition-shadow duration-300"
        >
          <div class="card-body">
            <div class="flex items-center gap-4 mb-4">
              <div class="avatar placeholder">
                <div
                  class="text-secondary"
                >
                  <Icon name="cube" size="lg" />
                </div>
              </div>
              <h2 class="card-title">Packaged Offerings</h2>
            </div>
            <p class="text-base-content/70">
              Administrez les offres packagées et leurs configurations.
            </p>
            <div class="card-actions justify-end">
              <a
                href="/dashboard/packaged-offerings"
                class="btn btn-secondary btn-sm"
              >
                Accéder
                <Icon name="chevron-right" size="sm" />
              </a>
            </div>
          </div>
        </div>

        <div
          class="card bg-base-100 shadow hover:shadow-2xl transition-shadow duration-300"
        >
          <div class="card-body">
            <div class="flex items-center gap-4 mb-4">
              <div class="avatar placeholder">
                <div class="text-accent">
                  <Icon name="badge-check" size="lg" />
                </div>
              </div>
              <h2 class="card-title">APN Designations</h2>
            </div>
            <p class="text-base-content/70">
              Contrôlez les désignations APN et certifications.
            </p>
            <div class="card-actions justify-end">
              <a
                href="/dashboard/apn-designations"
                class="btn btn-accent btn-sm"
              >
                Accéder
                <Icon name="chevron-right" size="sm" />
              </a>
            </div>
          </div>
        </div>
      </div>

      <!-- Actions rapides -->
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          <h2 class="card-title text-2xl mb-6">Actions rapides</h2>
          <div class="flex flex-wrap gap-4">
            <button
              class="btn btn-primary"
              on:click={() => handleQuickAction("customer-reference")}
            >
              <Icon name="plus" size="md" />
              Nouvelle référence client
            </button>
            <button
              class="btn btn-secondary"
              on:click={() => handleQuickAction("packaged-offering")}
            >
              <Icon name="plus" size="md" />
              Nouvelle offre packagée
            </button>
            <button
              class="btn btn-accent"
              on:click={() => handleQuickAction("apn-designation")}
            >
              <Icon name="plus" size="md" />
              Nouvelle désignation APN
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</main>
