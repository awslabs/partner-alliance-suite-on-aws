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
      console.log('🔄 Mise à jour de l\'offre:', event.detail.id, event.detail.data);
      
      const updatedOffering = await packagedOfferingsActions.updatePackagedOffering(
        event.detail.id,
        event.detail.data
      );
      
      console.log('✅ Offre mise à jour:', updatedOffering);
      
      if (updatedOffering) {
        // Recharger l'offre pour s'assurer d'avoir les dernières données
        await packagedOfferingsActions.loadPackagedOffering(updatedOffering.id);
        
        // Rediriger vers la page de détail
        goto(`/dashboard/packaged-offerings/${updatedOffering.id}`);
      } else {
        error = 'Erreur lors de la mise à jour de l\'offre packagée';
      }
    } catch (err: any) {
      console.error('❌ Erreur mise à jour:', err);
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
      <div class="loading-container">
        <div class="loading loading-spinner loading-lg"></div>
        <p>Chargement de l'offre packagée...</p>
      </div>
    {:else if $packagedOfferingsError}
      <div class="error-container">
        <div class="alert alert-error">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" class="w-6 h-6">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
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
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                    d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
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

  .form-container {
    margin: 0 auto;
    max-width: 56rem;
  }

  .not-found-container {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 24rem;
  }

  .not-found-content {
    text-align: center;
    max-width: 28rem;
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