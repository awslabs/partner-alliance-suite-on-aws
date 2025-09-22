<!--
  Page principale Enterprise - Gestion de l'entreprise
  
  This page manages conditional display between the creation form
  and enterprise details based on configuration state.
-->
<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import Icon from "$lib/components/ui/Icon.svelte";
  import LoadingSpinner from "$lib/components/ui/LoadingSpinner.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import EnterpriseDetails from "$lib/components/domains/enterprise/EnterpriseDetails.svelte";
  import { createAdvancedEditActions } from "$lib/components/ui/ActionBar/contexts";
  import { enterpriseService } from "$lib/services/enterprise.service";
  import { _ } from "$lib/i18n";
  import { loadDomainTranslations, TranslationDomain } from "$lib/i18n/lazy-loader";
  import type { Enterprise } from "$lib/types/enterprise.types";
  import { logger } from "$lib/utils/logger";

  // État de la page
  let enterprise: Enterprise | null = null;
  let loading: boolean = true;
  let saving: boolean = false;
  let error: string | null = null;

  // Variables réactives
  $: hasEnterprise = enterprise !== null;
  // Declare variables first
  let breadcrumbItems: any[] = [];
  let actions: any[] = [];

  $: pageTitle = hasEnterprise ? $_("domains.enterprise.title") : $_("domains.enterprise.setup.title");
  $: breadcrumbItems = [
    { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
    { label: $_("navigation.breadcrumbs.enterprise") },
  ];
  $: actions = hasEnterprise
    ? createAdvancedEditActions(() => handleReload(), { backDisabled: loading })
    : [];

  /**
   * Initialisation de la page
   */
  onMount(async () => {
    // Ensure navigation domain is loaded for breadcrumbs
    try {
      await loadDomainTranslations(TranslationDomain.NAVIGATION);
      console.log('✅ Navigation domain loaded for enterprise page');
    } catch (error) {
      console.warn('⚠️ Failed to load navigation domain:', error);
    }

    await loadEnterprise();

    // Rediriger vers setup si pas d'entreprise
    if (!hasEnterprise) {
      await goto("/dashboard/enterprise/setup");
      return;
    }
  });

  /**
   * Charger l'entreprise depuis l'API
   */
  async function loadEnterprise(): Promise<void> {
    try {
      loading = true;
      error = null;

      logger.debug("Loading enterprise");
      enterprise = await enterpriseService.getEnterprise();

      logger.debug("Enterprise loaded", {
        hasEnterprise: enterprise !== null,
      });
    } catch (err: any) {
      logger.error("Error loading enterprise", err);
      error = err.message || $_("domains.enterprise.messages.loadError");
    } finally {
      loading = false;
    }
  }

  /**
   * Handle enterprise modification
   */
  async function handleEdit(): Promise<void> {
    await goto("/dashboard/enterprise/edit");
  }

  /**
   * Handle enterprise reset
   */
  async function handleReset(): Promise<void> {
    console.log("🔄 handleReset called in main page");

    try {
      saving = true;
      error = null;

      console.log("🔄 Starting service reset");
      logger.debug("Resetting enterprise");
      await enterpriseService.resetEnterprise();

      console.log("🔄 Reset successful, redirecting to setup");
      // Redirect to setup page
      await goto("/dashboard/enterprise/setup");

      logger.info($_("domains.enterprise.messages.resetSuccess"));
    } catch (err: any) {
      console.error("🔄 Reset error:", err);
      logger.error("Error resetting enterprise", err);
      error = err.message || $_("domains.enterprise.messages.resetError");
    } finally {
      saving = false;
    }
  }

  /**
   * Recharger la page
   */
  async function handleReload(): Promise<void> {
    await loadEnterprise();
  }
</script>

<svelte:head>
  <title>{pageTitle} - Partner Alliance Suite on AWS</title>
</svelte:head>

<PageHeader title={pageTitle} {actions} {breadcrumbItems} />

<main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
  <!-- Global error -->
  {#if error}
    <div class="alert alert-error mb-6">
      <Icon name="x-circle" size="sm" />
      <div>
        <h3 class="font-bold">{$_("common.states.error")}</h3>
        <div class="text-xs">{error}</div>
      </div>
      <button
        class="btn btn-sm btn-ghost"
        on:click={() => (error = null)}
        aria-label={$_("common.actions.close")}
      >
        <Icon name="x" size="xs" />
      </button>
    </div>
  {/if}

  <!-- Initial loading -->
  {#if loading}
    <div class="flex items-center justify-center py-12">
      <div class="text-center">
        <LoadingSpinner size="lg" />
        <p class="mt-4 text-gray-600">{$_("domains.enterprise.messages.loadingEnterprise")}</p>
      </div>
    </div>

    <!-- Mode visualisation -->
  {:else if enterprise}
    <div class="max-w-6xl mx-auto">
      <EnterpriseDetails
        {enterprise}
        loading={saving}
        on:edit={handleEdit}
        on:reset={handleReset}
      />
    </div>

    <!-- Error state -->
  {:else}
    <div class="flex items-center justify-center py-12">
      <div class="text-center">
        <Icon name="x-circle" size="2xl" className="text-error mx-auto mb-4" />
        <h2 class="text-xl font-bold text-gray-900 mb-2">
          {$_("domains.enterprise.errors.loadingError")}
        </h2>
        <p class="text-gray-600 mb-4">
          {$_("domains.enterprise.errors.unableToLoad")}
        </p>
        <button
          class="btn btn-primary"
          on:click={handleReload}
          aria-label={$_("common.actions.retry")}
        >
          <Icon name="refresh" size="sm" />
          {$_("common.actions.retry")}
        </button>
      </div>
    </div>
  {/if}
</main>
