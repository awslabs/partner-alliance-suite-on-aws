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

  $: offeringId = $page.params.id;

  onMount(() => {
    if (offeringId) {
      packagedOfferingsActions.loadPackagedOffering(offeringId);
    }
  });

  // Recharger les données quand l'ID change (navigation)
  $: if (offeringId) {
    console.log('🔄 Rechargement de l\'offre:', offeringId);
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
    <div class="loading-container">
      <div class="loading loading-spinner loading-lg"></div>
      <p>Chargement de l'offre packagée...</p>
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
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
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

<style>
  .loading-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 3rem 0;
  }

  .error-container {
    margin: 0 auto;
    max-width: 42rem;
    padding: 3rem 1rem;
  }

  .error-actions {
    display: flex;
    justify-content: center;
    gap: 1rem;
    margin-top: 1.5rem;
  }

  .not-found-container {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 24rem;
  }

  .not-found-content {
    text-align: center;
  }

  .not-found-icon {
    margin: 0 auto 1rem;
    height: 3rem;
    width: 3rem;
    color: #9ca3af;
  }

  .not-found-content h3 {
    font-size: 1.125rem;
    font-weight: 500;
    color: #111827;
    margin-bottom: 0.5rem;
  }

  .not-found-content p {
    color: #6b7280;
    margin-bottom: 1.5rem;
  }
</style>