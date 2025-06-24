<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import type { APNDesignation } from '$lib/types/domains.types';
  import { 
    selectedApnDesignation,
    apnDesignationsActions, 
    apnDesignationsOperations 
  } from '$lib/stores/apn-designations';
  import { 
    APN_DESIGNATION_TYPES,
    APN_DESIGNATION_STATUSES
  } from '$lib/types/domains.types';
  import Icon from '$lib/components/ui/Icon.svelte';

  // État local
  let designation: APNDesignation | null = null;
  let loading = true;
  let error: string | null = null;

  // ID de la désignation depuis l'URL
  $: designationId = $page.params.id;

  // Réactivité aux stores
  $: designation = $selectedApnDesignation;
  $: deleting = $apnDesignationsOperations.deleting;

  // Charger la désignation au montage
  onMount(async () => {
    if (designationId) {
      await loadDesignation(designationId);
    }
  });

  // Recharger les données quand l'ID change (navigation)
  $: if (designationId) {
    console.log('🔄 Rechargement de la désignation:', designationId);
    loadDesignation(designationId);
  }

  // Nettoyer au démontage
  onDestroy(() => {
    selectedApnDesignation.set(null);
  });

  // Charger une désignation spécifique
  async function loadDesignation(id: string) {
    try {
      loading = true;
      error = null;
      await apnDesignationsActions.loadApnDesignation(id);
    } catch (err) {
      console.error('Erreur chargement désignation:', err);
      error = err instanceof Error ? err.message : 'Erreur lors du chargement de la désignation';
    } finally {
      loading = false;
    }
  }

  // Actions
  function handleEdit() {
    if (designation) {
      goto(`/dashboard/apn-designations/${designation.id}/edit`);
    }
  }

  async function handleDelete() {
    if (!designation) return;
    
    if (confirm(`Êtes-vous sûr de vouloir supprimer la désignation "${designation.nom}" ?`)) {
      try {
        await apnDesignationsActions.deleteApnDesignation(designation.id);
        goto('/dashboard/apn-designations');
      } catch (err) {
        console.error('Erreur suppression:', err);
        error = err instanceof Error ? err.message : 'Erreur lors de la suppression';
      }
    }
  }

  function handleBack() {
    goto('/dashboard/apn-designations');
  }

  // Utilitaires d'affichage
  function getStatusLabel(status: string): string {
    const statusConfig = APN_DESIGNATION_STATUSES.find(s => s.value === status);
    return statusConfig?.label || status;
  }

  function getStatusBadgeClass(status: string): string {
    const statusConfig = APN_DESIGNATION_STATUSES.find(s => s.value === status);
    const color = statusConfig?.color || 'gray';
    
    const colorMap: Record<string, string> = {
      gray: 'alert-info',
      blue: 'alert-info',
      yellow: 'alert-warning',
      green: 'alert-success',
      red: 'alert-error'
    };
    
    return colorMap[color] || 'alert-info';
  }

  function getTypeLabel(type: string): string {
    const typeConfig = APN_DESIGNATION_TYPES.find(t => t.value === type);
    return typeConfig?.label || type;
  }

  function formatDate(dateString?: string): string {
    if (!dateString) return 'Non définie';
    
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return 'Date invalide';
    }
  }
</script>

<svelte:head>
  <title>
    {designation ? `${designation.nom} - Désignations APN` : 'Désignation APN'} - Churros Machine
  </title>
  <meta name="description" content="Détails d'une désignation AWS Partner Network" />
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/apn-designations">Désignations APN</a></li>
        <li>
          {designation ? designation.nom : 'Détail'}
        </li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Détails de la désignation APN
    </h1>
    <div class="flex justify-end gap-2">
      <button class="btn btn-outline" on:click={handleBack}>
        <Icon name="back" />
        Retour à la liste
      </button>
      {#if designation}
        <a
          href="/dashboard/apn-designations/{designation.id}/edit"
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
  {#if loading}
    <div class="loading-container">
      <div class="loading loading-spinner loading-lg"></div>
      <p>Chargement de la désignation APN...</p>
    </div>
  {:else if error}
    <div class="error-container">
      <div class="alert alert-error">
        <div>
          <h3>Erreur de chargement</h3>
          <p>{error}</p>
        </div>
      </div>
      <div class="error-actions">
        <button class="btn btn-outline" on:click={handleBack}>
          Retour à la liste
        </button>
        <button
          class="btn btn-primary"
          on:click={() => loadDesignation(designationId)}
        >
          Réessayer
        </button>
      </div>
    </div>
  {:else if designation}
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <!-- Header avec icône et informations principales -->
      <div class="flex mx-auto w-1/3">
        <div class="avatar bg-primary rounded text-white mr-8 shadow-sm">
          <div class="p-8">
            <Icon name="shield-check" size="xl" />
          </div>
        </div>

        <div class="grow">
          <h2 class="card-title">{designation.nom}</h2>
          <p class="text-base-content/70">{getTypeLabel(designation.type)}</p>
          <p class="text-sm text-base-content/50">{designation.designation}</p>
        </div>
        <div class="justify-end flex gap-2">
          <div class="badge badge-secondary">
            {getStatusLabel(designation.statut)}
          </div>
        </div>
      </div>

      <!-- Statut de la désignation -->
      <div role="alert" class="mt-8 mx-auto w-1/3 alert {getStatusBadgeClass(designation.statut)}">
        <span>{getStatusLabel(designation.statut)}</span>
      </div>

      <!-- Informations de base -->
      <div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
        <div class="card-body">
          <h3 class="card-title">Informations générales</h3>
          <div class="overflow-x-auto">
            <table class="table table-sm border-1 border-primary/10">
              <tbody>
                <tr>
                  <td class="w-1/3">Nom</td>
                  <td class="font-medium">{designation.nom}</td>
                </tr>
                <tr>
                  <td>Type</td>
                  <td>{getTypeLabel(designation.type)}</td>
                </tr>
                <tr>
                  <td>Désignation</td>
                  <td>{designation.designation}</td>
                </tr>
                <tr>
                  <td>Statut</td>
                  <td>
                    <div class="badge {getStatusBadgeClass(designation.statut).replace('alert-', 'badge-')} badge-sm">
                      {getStatusLabel(designation.statut)}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Dates importantes -->
      <div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
        <div class="card-body">
          <h3 class="card-title">Dates importantes</h3>
          <div class="overflow-x-auto">
            <table class="table table-sm border-1 border-primary/10">
              <tbody>
                <tr>
                  <td class="w-1/3">Date d'obtention</td>
                  <td>
                    {#if designation.dateObtention}
                      <span class="font-medium">{formatDate(designation.dateObtention)}</span>
                    {:else}
                      <span class="text-base-content/50">Non définie</span>
                    {/if}
                  </td>
                </tr>
                <tr>
                  <td>Date de renouvellement</td>
                  <td>
                    {#if designation.dateRenouvellement}
                      <span class="font-medium">{formatDate(designation.dateRenouvellement)}</span>
                    {:else}
                      <span class="text-base-content/50">Non définie</span>
                    {/if}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Informations système -->
      <div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
        <div class="card-body">
          <h3 class="card-title">Informations système</h3>
          <div class="overflow-x-auto">
            <table class="table table-sm border-1 border-primary/10">
              <tbody>
                <tr>
                  <td class="w-1/3">ID</td>
                  <td>
                    <div class="font-mono text-xs p-2 bg-base-200 rounded">
                      {designation.id}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td>Date de création</td>
                  <td>{formatDate(designation.createdAt)}</td>
                </tr>
                {#if designation.updatedAt !== designation.createdAt}
                  <tr>
                    <td>Date de modification</td>
                    <td>{formatDate(designation.updatedAt)}</td>
                  </tr>
                {/if}
                {#if designation.createdBy}
                  <tr>
                    <td>Créé par</td>
                    <td>{designation.createdBy}</td>
                  </tr>
                {/if}
                {#if designation.updatedBy && designation.updatedBy !== designation.createdBy}
                  <tr>
                    <td>Modifié par</td>
                    <td>{designation.updatedBy}</td>
                  </tr>
                {/if}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="mt-8 mx-auto w-1/3">
        <div class="flex justify-end gap-2">
          <button class="btn btn-sm btn-outline btn-primary" on:click={handleEdit}>
            <Icon name="pencil" />
            Modifier
          </button>

          <button 
            class="btn btn-sm btn-outline btn-error" 
            on:click={handleDelete}
            disabled={deleting}
          >
            {#if deleting}
              <span class="loading loading-spinner loading-sm"></span>
            {:else}
              <Icon name="trash" />
            {/if}
            Supprimer
          </button>
        </div>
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
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        </div>
        <h3>Désignation APN non trouvée</h3>
        <p>La désignation APN demandée n'existe pas ou a été supprimée.</p>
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