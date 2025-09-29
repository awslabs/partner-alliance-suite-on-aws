<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import PackagedOfferingForm from '$lib/components/domains/packaged-offerings/PackagedOfferingForm.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createAdvancedEditActions } from '$lib/components/ui/ActionBar/contexts.js';
  import {
    currentPackagedOffering,
    packagedOfferingsLoading,
    packagedOfferingsError,
    packagedOfferingsActions,
  } from '$lib/stores/packaged-offerings';
  import { logger } from '$lib/utils/logger';
  import { _, translate, t } from '$lib/i18n';

  // Paramètres de la route
  $: offeringId = $page.params.id;

  // État local
  let loading: boolean = false;
  let error: string | null = null;

  // Charger l'offre au montage
  onMount(async () => {
    if (offeringId) {
      await packagedOfferingsActions.loadPackagedOffering(offeringId);
    }
  });

  // Gestionnaire de mise à jour
  const handleUpdate = async (event: CustomEvent<{ id: string; data: any }>) => {
    loading = true;
    error = null;

    try {
      logger.debug(translate('common.miseAJourDeLOffre'), { offeringId: event.detail.id, data: event.detail.data });
      
      const updatedOffering = await packagedOfferingsActions.updatePackagedOffering(
        event.detail.id,
        event.detail.data
      );
      
      logger.debug(translate('common.offreMiseAJour'), { updatedOffering });
      
      if (updatedOffering) {
        // Recharger l'offre pour s'assurer d'avoir les dernières données
        await packagedOfferingsActions.loadPackagedOffering(updatedOffering.id);
        
        // Rediriger vers la vue détail
        await goto(`/dashboard/packaged-offerings/${updatedOffering.id}`);
      } else {
        error = translate('states.erreurLorsDeLaMiseAJourDeLOffre');
      }
    } catch (err: any) {
      logger.error(translate('states.erreurMiseAJour'), err);
      error = err.message || translate('states.erreurLorsDeLaMiseAJourDeLOffre');
    } finally {
      loading = false;
    }
  };

  // Gestionnaire d'annulation
  const handleCancel = () => {
    if ($currentPackagedOffering) {
      goto(`/dashboard/packaged-offerings/${$currentPackagedOffering.id}`);
    } else {
      goto('/dashboard/packaged-offerings');
    }
  };

  // Declare variables first
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // Actions pour la barre d'actions - utiliser advanced-edit pour éviter la duplication des boutons
  $: actions = createAdvancedEditActions(handleCancel, {
    backDisabled: loading
  });

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
    { label: translate('common.offresPackagees'), href: '/dashboard/packaged-offerings' },
    ...($currentPackagedOffering ? [
      { label: $currentPackagedOffering.name, href: `/dashboard/packaged-offerings/${$currentPackagedOffering.id}` }
    ] : []),
    { label: translate('common.actions.edit') }
  ];




</script>

<svelte:head>
  <title>
    {$_('common.actions.edit')} - {$currentPackagedOffering?.name || $_('common.offresPackagees')} - Dashboard
  </title>
</svelte:head>

<PageHeader 
  title={$_('common.actions.edit')}
  subtitle={$currentPackagedOffering?.name}
  {actions}
  {breadcrumbItems}
/>

<div class="container mx-auto px-4 py-8">
  {#if $packagedOfferingsLoading}
    <div class="flex justify-center py-8">
      <span class="loading loading-spinner loading-lg"></span>
    </div>
  {:else if $packagedOfferingsError}
    <div class="alert alert-error">
      <span>{$packagedOfferingsError}</span>
    </div>
  {:else if $currentPackagedOffering}
    <PackagedOfferingForm 
      offering={$currentPackagedOffering}
      {loading}
      {error}
      on:update={handleUpdate}
      on:cancel={handleCancel}
    />
  {:else}
    <div class="alert alert-warning">
      <span>{$_('common.offreNonTrouvee')}</span>
    </div>
  {/if}
</div>