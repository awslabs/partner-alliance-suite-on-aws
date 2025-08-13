<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import type { APNDesignation, CreateAPNDesignationRequest, UpdateAPNDesignationRequest } from '$lib/types/domains.types';
  import { 
    selectedApnDesignation,
    apnDesignationsActions, 
    apnDesignationsOperations 
  } from '$lib/stores/apn-designations';
  import ApnDesignationForm from '$lib/components/domains/apn-designations/ApnDesignationForm.svelte';
  import { logger } from "$lib/utils/logger";
  import Icon from '../../../../../lib/components/ui/Icon.svelte';

  // ID de la désignation depuis l'URL
  $: designationId = $page.params.id;

  let loading = false;
  let error: string | null = null;

  onMount(() => {
    if (designationId) {
      apnDesignationsActions.loadApnDesignation(designationId);
    }
  });

  // Recharger les données quand l'ID change (navigation)
  $: if (designationId) {
    logger.debug("Rechargement de la désignation", { designationId });
    apnDesignationsActions.loadApnDesignation(designationId);
  }

  // Nettoyer au démontage
  onDestroy(() => {
    selectedApnDesignation.set(null);
  });

  const handleUpdate = async (event: CustomEvent<{ data: CreateAPNDesignationRequest | UpdateAPNDesignationRequest }>) => {
    if (!designationId) return;

    loading = true;
    error = null;

    try {
      logger.debug("Mise à jour de la désignation", { designationId, data: event.detail.data });
      
      // En mode édition, on sait que c'est un UpdateAPNDesignationRequest
      const updateData = event.detail.data as UpdateAPNDesignationRequest;
      const updatedDesignation = await apnDesignationsActions.updateApnDesignation(designationId, updateData);
      
      logger.debug("Désignation mise à jour", { updatedDesignation });
      
      if (updatedDesignation) {
        // Recharger la désignation pour s'assurer d'avoir les dernières données
        await apnDesignationsActions.loadApnDesignation(updatedDesignation.id);
        
        // Rediriger vers la page de détail
        goto(`/dashboard/apn-designations/${updatedDesignation.id}`);
      } else {
        error = 'Erreur lors de la mise à jour de la désignation APN';
      }
    } catch (err: any) {
      logger.error("Erreur mise à jour:", err);
      error = err.message || 'Erreur lors de la mise à jour de la désignation APN';
    } finally {
      loading = false;
    }
  };

  const handleCancel = () => {
    if ($selectedApnDesignation) {
      goto(`/dashboard/apn-designations/${$selectedApnDesignation.id}`);
    } else {
      goto('/dashboard/apn-designations');
    }
  };
</script>

<svelte:head>
  <title>
    {$selectedApnDesignation ? `Modifier ${$selectedApnDesignation.nom}` : 'Modifier désignation'} - Churros Machine
  </title>
  <meta name="description" content="Modifier une désignation APN existante" />
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/apn-designations">Désignations APN</a></li>
        {#if $selectedApnDesignation}
          <li><a href="/dashboard/apn-designations/{$selectedApnDesignation.id}">{$selectedApnDesignation.nom}</a></li>
        {/if}
        <li>Modifier</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      {$selectedApnDesignation ? `Modifier ${$selectedApnDesignation.nom}` : 'Modifier la désignation APN'}
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      Modifiez les informations de la désignation APN
    </h2>
  </div>
</header>

<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    {#if $apnDesignationsOperations.loadingMetadata && !$selectedApnDesignation}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">Chargement de la désignation APN...</p>
      </div>
    {:else if error}
      <div class="error-container">
        <div class="alert alert-error">
          <Icon name="warning-triangle-1" className="w-6 h-6" />
          <div>
            <h3>Erreur de chargement</h3>
            <p>{error}</p>
          </div>
        </div>
        <div class="error-actions">
          <button class="btn btn-outline" on:click={() => goto('/dashboard/apn-designations')}>
            Retour à la liste
          </button>
          <button class="btn btn-primary" on:click={() => apnDesignationsActions.loadApnDesignation(designationId)}>
            Réessayer
          </button>
        </div>
      </div>
    {:else if $selectedApnDesignation}
      <div class="form-container">
        <ApnDesignationForm
          designation={$selectedApnDesignation}
          loading={loading}
          on:submit={handleUpdate}
          on:cancel={handleCancel}
        />
      </div>
    {:else}
      <div class="not-found-container">
        <div class="not-found-content">
          <div class="not-found-icon">
            <Icon name="not-found" />
          </div>
          <h3>Désignation APN non trouvée</h3>
          <p>La désignation APN que vous tentez de modifier n'existe pas ou a été supprimée.</p>
          <button class="btn btn-primary" on:click={() => goto('/dashboard/apn-designations')}>
            Retour à la liste
          </button>
        </div>
      </div>
    {/if}
  </div>
</main>

<!-- Tous les styles sont maintenant remplacés par les classes Tailwind dans le template -->