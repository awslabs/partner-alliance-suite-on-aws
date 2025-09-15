<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import PackagedOfferingForm from '$lib/components/domains/packaged-offerings/PackagedOfferingForm.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createPackagedOfferingActions } from '$lib/components/ui/ActionBar/contexts.js';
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
      
      logger.debug("Offre mise à jour", { updatedOffering });
      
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

  const handleSave = async (event: CustomEvent<{id: string, data: UpdatePackagedOfferingRequest}>) => {
    await handleUpdate(event);
  };

  // Configuration des actions pour le contexte édition
  $: actions = createPackagedOfferingActions('edit', {
    onCancel: handleCancel,
    onSave: () => {} // La sauvegarde est gérée par le formulaire
  }, {
    saveLoading: loading
  });

  // Configuration du breadcrumb dynamique
  $: breadcrumbItems = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Offres Packagées', href: '/dashboard/packaged-offerings' },
    ...$currentPackagedOffering ? [
      { label: $currentPackagedOffering.name, href: `/dashboard/packaged-offerings/${$currentPackagedOffering.id}` }
    ] : [],
    { label: 'Modifier' }
  ];
</script>

<svelte:head>
  <title>
    {$currentPackagedOffering ? `Modifier ${$currentPackagedOffering.name}` : 'Modifier offre'} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

<PageHeader
  title={$currentPackagedOffering ? `Modifier ${$currentPackagedOffering.name}` : 'Modifier l\'offre packagée'}
  subtitle="Modifiez les informations de l'offre packagée"
  {actions}
  breadcrumbItems={breadcrumbItems}
/>
<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    {#if $packagedOfferingsLoading && !$currentPackagedOffering}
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
      <div class="alert alert-warning max-w-2xl mx-auto mt-8">
        <Icon name="error" size="lg" />
        <div>
          <h3 class="font-bold">Offre packagée non trouvée</h3>
          <div class="text-xs">L'offre packagée que vous tentez de modifier n'existe pas ou a été supprimée.</div>
        </div>
      </div>
    {/if}
  </div>
</main>

<!-- Tous les styles sont maintenant remplacés par les classes Tailwind dans le template -->