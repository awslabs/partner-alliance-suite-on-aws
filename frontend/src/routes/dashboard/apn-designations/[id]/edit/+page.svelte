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
    console.log('🔄 Rechargement de la désignation:', designationId);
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
      console.log('🔄 Mise à jour de la désignation:', designationId, event.detail.data);
      
      // En mode édition, on sait que c'est un UpdateAPNDesignationRequest
      const updateData = event.detail.data as UpdateAPNDesignationRequest;
      const updatedDesignation = await apnDesignationsActions.updateApnDesignation(designationId, updateData);
      
      console.log('✅ Désignation mise à jour:', updatedDesignation);
      
      if (updatedDesignation) {
        // Recharger la désignation pour s'assurer d'avoir les dernières données
        await apnDesignationsActions.loadApnDesignation(updatedDesignation.id);
        
        // Rediriger vers la page de détail
        goto(`/dashboard/apn-designations/${updatedDesignation.id}`);
      } else {
        error = 'Erreur lors de la mise à jour de la désignation APN';
      }
    } catch (err: any) {
      console.error('❌ Erreur mise à jour:', err);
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
      <div class="loading-container">
        <div class="loading loading-spinner loading-lg"></div>
        <p>Chargement de la désignation APN...</p>
      </div>
    {:else if error}
      <div class="error-container">
        <div class="alert alert-error">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" class="w-6 h-6">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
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
          mode="edit"
          loading={loading}
          on:submit={handleUpdate}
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