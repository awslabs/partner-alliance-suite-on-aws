<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import CVPCard from "$lib/components/domains/cvp/CVPCard.svelte";
  import WorkingBackwardsPreview from "$lib/components/domains/working-backwards/WorkingBackwardsPreview.svelte";
  import {
    selectedCVP,
    cvpOperations,
    cvpStore,
    cvpActions,
  } from "$lib/stores/cvp";
  import { packagedOfferingsService } from "$lib/services/packaged-offerings.service";
  import type { PackagedOffering } from "$lib/types/domains.types";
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
      console.log('⏳ Chargement déjà en cours ou déjà chargé pour offering:', offeringId);
      return;
    }
    
    try {
      loadingOffering = true;
      console.log('🔄 Chargement de l\'offre packagée:', offeringId);
      
      const response = await packagedOfferingsService.getPackagedOffering(offeringId);
      
      if (response.success && response.data) {
        packagedOffering = response.data;
        loadedOfferingId = offeringId;
        console.log('✅ Offre packagée chargée:', response.data.name);
      } else {
        packagedOffering = null;
        loadedOfferingId = offeringId; // Marquer comme tenté même en cas d'échec
        console.log('ℹ️ Aucune offre packagée trouvée pour ID:', offeringId);
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement de l\'offre packagée:', error);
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
        console.error('Erreur lors de la suppression:', error);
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
    <div class="loading-container">
      <div class="loading loading-spinner loading-lg"></div>
      <p>Chargement de la CVP...</p>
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
      <div>
        <div class="mb-4">
          <h2 class="text-xl font-semibold text-gray-900 mb-2">
            Analyse Working Backwards
          </h2>
          <p class="text-gray-600 text-sm">
            Structurez votre réflexion avec la méthodologie Working Backwards pour définir clairement votre proposition de valeur.
          </p>
        </div>
        
        <WorkingBackwardsPreview cvpId={$selectedCVP.id} />
      </div>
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
        <h3>CVP non trouvée</h3>
        <p>La CVP demandée n'existe pas ou a été supprimée.</p>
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
    padding: 4rem 0;
    gap: 1rem;
  }

  .loading-container p {
    color: #6b7280;
    font-size: 1.125rem;
  }

  .error-container {
    max-width: 600px;
    margin: 2rem auto;
    text-align: center;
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
    min-height: 400px;
  }

  .not-found-content {
    text-align: center;
    max-width: 400px;
  }

  .not-found-icon {
    width: 4rem;
    height: 4rem;
    color: #9ca3af;
    margin: 0 auto 1rem;
  }

  .not-found-content h3 {
    font-size: 1.5rem;
    font-weight: 600;
    color: #1f2937;
    margin-bottom: 0.5rem;
  }

  .not-found-content p {
    color: #6b7280;
    margin-bottom: 1.5rem;
  }
</style>