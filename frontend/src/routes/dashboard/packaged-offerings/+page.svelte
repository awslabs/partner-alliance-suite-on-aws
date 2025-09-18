<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { goto } from '$app/navigation';
  import PackagedOfferingsList from "$lib/components/domains/packaged-offerings/PackagedOfferingsList.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createPackagedOfferingActions } from "$lib/components/ui/ActionBar/contexts.js";
  import {
    packagedOfferings,
    packagedOfferingsLoading,
    packagedOfferingsError,
    packagedOfferingsPagination,
    packagedOfferingsActions,
  } from "$lib/stores/packaged-offerings";
  import { logger } from "$lib/utils/logger";
  import { _, translate } from "$lib/i18n";
  import { t } from '$lib/utils/temp-i18n';

  let handleFocus: (() => Promise<void>) | null = null;

  // Variables réactives basées sur le store
  $: items = $packagedOfferings || [];
  $: loading = $packagedOfferingsLoading;
  $: error = $packagedOfferingsError;

  // Actions pour la barre d'actions
  $: actions = createPackagedOfferingActions("list", {
    onBack: () => goto("/dashboard"),
    onCreate: () => goto("/dashboard/packaged-offerings/create"),
  });

  onMount(async () => {
    logger.debug(translate("states.chargementDesOffresPackageesDepuisLAPI"));

    // Charger les offres packagées depuis l'API
    await packagedOfferingsActions.loadPackagedOfferings();

    // Charger les statistiques
    await packagedOfferingsActions.loadStats();

    // Rafraîchir automatiquement quand on revient sur la page
    handleFocus = async () => {
      await packagedOfferingsActions.refresh();
    };

    window.addEventListener("focus", handleFocus);
  });

  onDestroy(() => {
    if (handleFocus) {
      window.removeEventListener("focus", handleFocus);
    }
  });
</script>

<svelte:head>
  <title>{$_("common.offresPackagees")} - Dashboard</title>
</svelte:head>

<PageHeader
  title={$_("common.offresPackagees")}
  {actions}
  breadcrumbItems={[
    { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
    { label: $_("common.offresPackagees") },
  ]}
/>

<div class="container mx-auto px-4 py-8">
  <PackagedOfferingsList
    packagedOfferings={items}
    {loading}
    {error}
    pagination={{...$packagedOfferingsPagination, hasNext: false, hasPrevious: false}}
    on:refresh={() => packagedOfferingsActions.refresh()}
    on:edit={(event: any) =>
      goto(`/dashboard/packaged-offerings/${event.detail.id}/edit`)}
    on:view={(event: any) =>
      goto(`/dashboard/packaged-offerings/${event.detail.id}`)}
  />
</div>
