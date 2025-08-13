<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import PackagedOfferingForm from '$lib/components/domains/packaged-offerings/PackagedOfferingForm.svelte';
  import { 
    currentPackagedOffering, 
    packagedOfferingsLoading, 
    packagedOfferingsError,
    packagedOfferingsActions 
  } from '$lib/stores/packaged-offerings';
  import type { UpdatePackagedOfferingRequest } from '$lib/types/domains.types';
  import { logger } from "$lib/utils/logger";
  import Icon from '../../../../../lib/components/ui/Icon.svelte';

  $: offeringId = $page.params.id;

  let loading = false;
  let error: string | null = null;

  onMount(() => {
    if (offeringId) {
      packagedOfferingsActions.loadPackagedOffering(offeringId);
    }
  });

  const handleUpdate = async (event: CustomEvent<{id: string, data: UpdatePackagedOfferingRequest}>) => {
    loading = true;
    error = null;

    try {
      logger.debug('Mise à jour de l\'offre', { offeringId: event.detail.id, data: event.detail.data });
      
      const updatedOffering = await packagedOfferingsActions.updatePackagedOffering(
        event.detail.id,
        event.detail.data
      );
      
      logger.debug("Offre mise à jour:", updatedOffering);
      
      if (updatedOffering) {
        // Recharger l'offre pour s'assurer d'avoir les dernières données
        await packagedOfferingsActions.loadPackagedOffering(updatedOffering.id);
        
        // Rediriger vers la page de détail
        goto(`/dashboard/packaged-offerings/${updatedOffering.id}`);
      } else {
        error = 'Erreur lors de la mise à jour de l\'offre packagée';
      }
    } catch (err: any) {
      logger.error("Erreur mise à jour:", err);
      error = err.message || 'Erreur lors de la mise à jour de l\'offre packagée';
    } finally {
      loading = false;
    }
  };

  const handleCancel = () => {
    if ($currentPackagedOffering) {
      goto(`/dashboard/packaged-offerings/${$currentPackagedOffering.id}`);
    } else {
      goto('/dashboard/packaged-offerings');
    }
  };
</script>

<svelte:head>
  <title>
    {$currentPackagedOffering ? `Modifier ${$currentPackagedOffering.name}` : 'Modifier offre'} - Churros Machine
  </title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/packaged-offerings">Offres Packagées</a></li>
        {#if $currentPackagedOffering}
          <li><a href="/dashboard/packaged-offerings/{$currentPackagedOffering.id}">{$currentPackagedOffering.name}</a></li>
        {/if}
        <li>Modifier</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      {$currentPackagedOffering ? `Modifier ${$currentPackagedOffering.name}` : 'Modifier l\'offre packagée'}
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      Modifiez les informations de l'offre packagée
    </h2>
  </div>
</header>
<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    {#if $packagedOfferingsLoading && !$currentPackagedOffering}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">Chargement de l'offre packagée...</p>
      </div>
    {:else if $packagedOfferingsError}
      <div class="error-container">
        <div class="alert alert-error">
          <Icon name="warning-triangle-5" className="w-6 h-6" />
          <div>
            <h3>Erreur de chargement</h3>
            <p>{$packagedOfferingsError}</p>
          </div>
        </div>
        <div class="error-actions">
          <button class="btn btn-outline" on:click={() => goto('/dashboard/packaged-offerings')}>
            Retour à la liste
          </button>
          <button class="btn btn-primary" on:click={() => packagedOfferingsActions.loadPackagedOffering(offeringId)}>
            Réessayer
          </button>
        </div>
      </div>
    {:else if $currentPackagedOffering}
      <div class="form-container">
        <PackagedOfferingForm
          offering={$currentPackagedOffering}
          loading={loading}
          error={error}
          on:update={handleUpdate}
          on:cancel={handleCancel}
        />
      </div>
    {:else}
      <div class="not-found-container">
        <div class="not-found-content">
          <div class="not-found-icon">
            <Icon name="document-not-found-6" />
          </div>
          <h3>Offre packagée non trouvée</h3>
          <p>L'offre packagée que vous tentez de modifier n'existe pas ou a été supprimée.</p>
          <button class="btn btn-primary" on:click={() => goto('/dashboard/packaged-offerings')}>
            Retour à la liste
          </button>
        </div>
      </div>
    {/if}
  </div>
</main>

<!-- Tous les styles sont maintenant remplacés par les classes Tailwind dans le template -->