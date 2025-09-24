<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from '$app/navigation';
  import PackagedOfferingCard from "$lib/components/domains/packaged-offerings/PackagedOfferingCard.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createPackagedOfferingActions } from "$lib/components/ui/ActionBar/contexts.js";
  import {
    currentPackagedOffering,
    packagedOfferingsLoading,
    packagedOfferingsError,
    packagedOfferingsActions,
  } from "$lib/stores/packaged-offerings";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { logger } from "$lib/utils/logger";
  import { _, translate, t } from '$lib/i18n';

  $: offeringId = $page.params.id;

  // Variable declarations
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  onMount(() => {
    if (offeringId) {
      packagedOfferingsActions.loadPackagedOffering(offeringId);
    }
  });

  // Recharger les données quand l'ID change (navigation)
  $: if (offeringId) {
    logger.debug($_("domains.packagedOfferings.general.rechargementDeLOffre"), { offeringId });
    packagedOfferingsActions.loadPackagedOffering(offeringId);
  }

  const handleBack = () => {
    goto("/dashboard/packaged-offerings");
  };

  const handleEdit = () => {
    if ($currentPackagedOffering) {
      goto(`/dashboard/packaged-offerings/${$currentPackagedOffering.id}/edit`);
    }
  };

  const handleDelete = async () => {
    if (!$currentPackagedOffering) return;
    
    const { id, name } = $currentPackagedOffering;
    if (confirm($_('common.messages.deleteConfirm'))) {
      const success = await packagedOfferingsActions.deletePackagedOffering(id);
      if (success) {
        goto("/dashboard/packaged-offerings");
      }
    }
  };

  // Configuration des actions pour le contexte détails
  $: actions = $currentPackagedOffering ? createPackagedOfferingActions('detail', {
    onBack: handleBack,
    onEdit: handleEdit,
    onDelete: handleDelete
  }) : [];

  // Configuration du breadcrumb dynamique
  $: breadcrumbItems = [
    { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
    { label: translate('common.offresPackagees'), href: '/dashboard/packaged-offerings' },
    { label: $currentPackagedOffering?.name || translate('common.detail') }
  ];




</script>

<svelte:head>
  <title>
    {$currentPackagedOffering
      ? `${$currentPackagedOffering.name} - Offres Packagées`
      : "Offre Packagée"} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

<PageHeader
  title={$_("domains.packagedOfferings.general.dTailsDeLOffrePackagE")}
  {actions}
  breadcrumbItems={breadcrumbItems}
/>
<main>
  <!-- Main Content -->
  {#if $packagedOfferingsLoading}
    <div class="flex flex-col items-center justify-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
      <p class="mt-4 text-base-content/70">Chargement de l'offre packagée...</p>
    </div>
  {:else if $packagedOfferingsError}
    <div class="alert alert-error max-w-2xl mx-auto mt-8">
      <Icon name="error" size="lg" />
      <div>
        <h3 class="font-bold">Erreur de chargement</h3>
        <div class="text-xs">{$packagedOfferingsError}</div>
      </div>
    </div>
  {:else if $currentPackagedOffering}
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PackagedOfferingCard
        offering={$currentPackagedOffering}
        showActions={false}
      />
    </div>
  {:else}
    <div class="alert alert-warning max-w-2xl mx-auto mt-8">
      <Icon name="error" size="lg" />
      <div>
        <h3 class="font-bold">Offre packagée non trouvée</h3>
        <div class="text-xs">Lt('common.offrePackageeDemandeeN') + existe pas ou a été supprimée.</div>
      </div>
    </div>
  {/if}
</main>

<!-- Tous les styles sont maintenant remplacés par les classes Tailwind dans le template -->