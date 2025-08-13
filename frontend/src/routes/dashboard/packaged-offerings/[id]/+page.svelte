<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import PackagedOfferingCard from "$lib/components/domains/packaged-offerings/PackagedOfferingCard.svelte";
  import {
    currentPackagedOffering,
    packagedOfferingsLoading,
    packagedOfferingsError,
    packagedOfferingsActions,
  } from "$lib/stores/packaged-offerings";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { logger } from "$lib/utils/logger";

  $: offeringId = $page.params.id;

  onMount(() => {
    if (offeringId) {
      packagedOfferingsActions.loadPackagedOffering(offeringId);
    }
  });

  // Recharger les données quand l'ID change (navigation)
  $: if (offeringId) {
    logger.debug('Rechargement de l\'offre', { offeringId });
    packagedOfferingsActions.loadPackagedOffering(offeringId);
  }

  const handleEdit = (event: CustomEvent<string>) => {
    goto(`/dashboard/packaged-offerings/${event.detail}/edit`);
  };

  const handleDelete = async (
    event: CustomEvent<{ id: string; name: string }>,
  ) => {
    const { id, name } = event.detail;

    if (
      confirm(`Êtes-vous sûr de vouloir supprimer l'offre "${name}" ?`)
    ) {
      const success =
        await packagedOfferingsActions.deletePackagedOffering(id);
      if (success) {
        goto("/dashboard/packaged-offerings");
      }
    }
  };

  const handleBack = () => {
    goto("/dashboard/packaged-offerings");
  };
</script>

<svelte:head>
  <title>
    {$currentPackagedOffering
      ? `${$currentPackagedOffering.name} - Offres Packagées`
      : "Offre Packagée"} - Churros Machine
  </title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/packaged-offerings">Offres Packagées</a></li>
        <li>
          {$currentPackagedOffering
            ? $currentPackagedOffering.name
            : "Détail"}
        </li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Détails de l'offre packagée
    </h1>
    <div class="flex justify-end gap-2">
      <button class="btn btn-outline" on:click={handleBack}>
        <Icon name="back" />
        Retour à la liste
      </button>
      {#if $currentPackagedOffering}
        <a
          href="/dashboard/packaged-offerings/{$currentPackagedOffering.id}/edit"
          class="btn btn-primary shadow-none"
        >
          <Icon name="pencil" />
          Modifier
        </a>
      {/if}
    </div>
  </div>
</header>
<main>
  <!-- Main Content -->
  {#if $packagedOfferingsLoading}
    <div class="flex flex-col items-center justify-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
      <p class="mt-4 text-base-content/70">Chargement de l'offre packagée...</p>
    </div>
  {:else if $packagedOfferingsError}
    <div class="error-container">
      <div class="alert alert-error">
        <div>
          <h3>Erreur de chargement</h3>
          <p>{$packagedOfferingsError}</p>
        </div>
      </div>
      <div class="error-actions">
        <button class="btn btn-outline" on:click={handleBack}>
          Retour à la liste
        </button>
        <button
          class="btn btn-primary"
          on:click={() =>
            packagedOfferingsActions.loadPackagedOffering(offeringId)}
        >
          Réessayer
        </button>
      </div>
    </div>
  {:else if $currentPackagedOffering}
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PackagedOfferingCard
        offering={$currentPackagedOffering}
        showActions={true}
        on:edit={handleEdit}
        on:delete={handleDelete}
      />
    </div>
  {:else}
    <div class="not-found-container">
      <div class="not-found-content">
        <div class="not-found-icon">
          <Icon name="document-not-found-6" />
        </div>
        <h3>Offre packagée non trouvée</h3>
        <p>L'offre packagée demandée n'existe pas ou a été supprimée.</p>
        <button class="btn btn-primary" on:click={handleBack}>
          Retour à la liste
        </button>
      </div>
    </div>
  {/if}
</main>

<!-- Tous les styles sont maintenant remplacés par les classes Tailwind dans le template -->