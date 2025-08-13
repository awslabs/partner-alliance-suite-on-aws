<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import CVPCard from "$lib/components/domains/cvp/CVPCard.svelte";
  import WorkingBackwards from "$lib/components/domains/working-backwards/WorkingBackwards.svelte";
  import {
    selectedCVP,
    cvpOperations,
    cvpStore,
    cvpActions,
  } from "$lib/stores/cvp";
  import { packagedOfferingsService } from "$lib/services/packaged-offerings.service";
  import type { PackagedOffering } from "$lib/types/domains.types";
  import { logger } from "$lib/utils/logger";
  import Icon from "$lib/components/ui/Icon.svelte";

  $: cvpId = $page.params.id;
  let packagedOffering: PackagedOffering | null = null;
  let loadingOffering = false;
  let loadedOfferingId: string | null = null;

  onMount(() => {
    if (cvpId) {
      cvpActions.loadCVP(cvpId);
    }
  });

  // Réinitialiser l'offre packagée quand la CVP change
  $: if (cvpId) {
    // Réinitialiser les données de l'offre packagée pour la nouvelle CVP
    packagedOffering = null;
    loadedOfferingId = null;
    loadingOffering = false;
  }

  // Charger l'offre packagée quand la CVP change (éviter les appels multiples)
  $: if ($selectedCVP?.packagedOfferingId &&
         !loadingOffering &&
         $selectedCVP.packagedOfferingId !== loadedOfferingId) {
    loadPackagedOffering($selectedCVP.packagedOfferingId);
  }

  async function loadPackagedOffering(offeringId: string) {
    if (loadingOffering || loadedOfferingId === offeringId) {
      logger.debug('Chargement déjà en cours ou déjà chargé pour offering', { offeringId });
      return;
    }
    
    try {
      loadingOffering = true;
      logger.debug('Chargement de l\'offre packagée', { offeringId });
      
      const response = await packagedOfferingsService.getPackagedOffering(offeringId);
      
      if (response.success && response.data) {
        packagedOffering = response.data;
        loadedOfferingId = offeringId;
        logger.info('Offre packagée chargée', { offeringId, offeringName: response.data.name });
      } else {
        packagedOffering = null;
        loadedOfferingId = offeringId; // Marquer comme tenté même en cas d'échec
        logger.debug('Aucune offre packagée trouvée', { offeringId });
      }
    } catch (error) {
      logger.error('Erreur lors du chargement de l\'offre packagée', error, { offeringId });
      packagedOffering = null;
      loadedOfferingId = offeringId; // Marquer comme tenté même en cas d'erreur
    } finally {
      loadingOffering = false;
    }
  }

  const handleEdit = (event: CustomEvent<string>) => {
    goto(`/dashboard/cvp/${event.detail}/edit`);
  };

  const handleDelete = async (
    event: CustomEvent<{ id: string; name: string }>,
  ) => {
    const { id, name } = event.detail;

    if (
      confirm(`Êtes-vous sûr de vouloir supprimer la CVP "${name}" ?`)
    ) {
      try {
        await cvpActions.deleteCVP(id);
        goto("/dashboard/cvp");
      } catch (error) {
        logger.error('Erreur lors de la suppression CVP', error, { cvpId });
      }
    }
  };

  const handleBack = () => {
    goto("/dashboard/cvp");
  };
</script>

<svelte:head>
  <title>
    {$selectedCVP
      ? `${$selectedCVP.title} - CVP`
      : "CVP"} - Churros Machine
  </title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/cvp">CVP</a></li>
        <li>
          {$selectedCVP
            ? $selectedCVP.title
            : "Détail"}
        </li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Détails de la CVP
    </h1>
    <div class="flex justify-end gap-2">
      <button class="btn btn-outline" on:click={handleBack}>
        <Icon name="back" />
        Retour à la liste
      </button>
      {#if $selectedCVP}
        <a
          href="/dashboard/cvp/{$selectedCVP.id}/edit"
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
  {#if $cvpOperations.loadingMetadata}
    <div class="flex flex-col items-center justify-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
      <p class="mt-4 text-base-content/70">Chargement de la CVP...</p>
    </div>
  {:else if $cvpStore.error}
    <div class="error-container">
      <div class="alert alert-error">
        <div>
          <h3>Erreur de chargement</h3>
          <p>{$cvpStore.error}</p>
        </div>
      </div>
      <div class="error-actions">
        <button class="btn btn-outline" on:click={handleBack}>
          Retour à la liste
        </button>
        <button
          class="btn btn-primary"
          on:click={() => cvpActions.loadCVP(cvpId)}
        >
          Réessayer
        </button>
      </div>
    </div>
  {:else if $selectedCVP}
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      <!-- Détails de la CVP -->
      <CVPCard
        cvp={$selectedCVP}
        packagedOffering={packagedOffering}
        showActions={true}
        on:edit={handleEdit}
        on:delete={handleDelete}
      />

      <!-- Section Working Backwards -->
      <WorkingBackwards cvpId={$selectedCVP.id} readonly={true} />
    </div>
  {:else}
    <div class="not-found-container">
      <div class="not-found-content">
        <div class="not-found-icon">
          <Icon name="document-not-found-6" />
        </div>
        <h3>CVP non trouvée</h3>
        <p>La CVP demandée n'existe pas ou a été supprimée.</p>
        <button class="btn btn-primary" on:click={handleBack}>
          Retour à la liste
        </button>
      </div>
    </div>
  {/if}
</main>

<!-- Tous les styles sont maintenant remplacés par les classes Tailwind dans le template -->