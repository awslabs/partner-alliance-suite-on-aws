<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { APNDesignation, APNDesignationType, APNDesignationStatus } from '$lib/types/domains.types';
  import { 
    APN_DESIGNATION_TYPES,
    APN_DESIGNATION_STATUSES
  } from '$lib/types/domains.types';
  import { 
    apnDesignationsStore, 
    apnDesignationsActions
  } from '$lib/stores/apn-designations';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    edit: { designation: APNDesignation };
    view: { designation: APNDesignation };
    delete: { designation: APNDesignation };
    refresh: void;
  }>();

  // État local
  let selectedItems: Set<string> = new Set();
  let itemToDelete: APNDesignation | null = null;
  let showDeleteModal = false;

  // Sélection des éléments
  const handleSelectAll = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.checked) {
      selectedItems = new Set(designations.map(designation => designation.id));
    } else {
      selectedItems = new Set();
    }
  };
  
  const handleSelectItem = (id: string) => {
    if (selectedItems.has(id)) {
      selectedItems.delete(id);
    } else {
      selectedItems.add(id);
    }
    selectedItems = selectedItems;
  };

  // Actions sur les éléments
  function handleEdit(designation: APNDesignation) {
    dispatch('edit', { designation });
  }

  function handleView(designation: APNDesignation) {
    dispatch('view', { designation });
  }

  function handleDelete(designation: APNDesignation) {
    itemToDelete = designation;
    showDeleteModal = true;
  }

  async function confirmDelete() {
    if (!itemToDelete) return;
    
    const designationToDelete = itemToDelete;
    
    try {
      await apnDesignationsActions.deleteApnDesignation(itemToDelete.id);
      showDeleteModal = false;
      itemToDelete = null;
      dispatch('delete', { designation: designationToDelete });
    } catch (error) {
      console.error('Erreur suppression:', error);
    }
  }

  function cancelDelete() {
    showDeleteModal = false;
    itemToDelete = null;
  }

  // Utilitaires d'affichage
  function getStatusLabel(status: APNDesignationStatus): string {
    const statusConfig = APN_DESIGNATION_STATUSES.find(s => s.value === status);
    return statusConfig?.label || status;
  }

  function getStatusBadgeClass(status: APNDesignationStatus): string {
    const statusConfig = APN_DESIGNATION_STATUSES.find(s => s.value === status);
    const color = statusConfig?.color || 'gray';
    
    const colorMap: Record<string, string> = {
      gray: 'badge-neutral',
      blue: 'badge-info',
      yellow: 'badge-warning',
      green: 'badge-success',
      red: 'badge-error'
    };
    
    return colorMap[color] || 'badge-neutral';
  }

  function getTypeLabel(type: APNDesignationType): string {
    const typeConfig = APN_DESIGNATION_TYPES.find(t => t.value === type);
    return typeConfig?.label || type;
  }

  function formatDate(dateString?: string): string {
    if (!dateString) return 'Non définie';
    
    try {
      return new Date(dateString).toLocaleDateString('fr-FR');
    } catch {
      return 'Date invalide';
    }
  }

  // Réactivité - récupérer les données du store
  $: designations = $apnDesignationsStore.items;
  $: loading = $apnDesignationsStore.loading;
  $: error = $apnDesignationsStore.error;
</script>

<div class="card bg-base-100 shadow">
  <div class="card-body">
    <!-- Header avec actions -->
    <div class="flex justify-between items-center mb-6">
      <div>
        <p class="text-sm text-base-content/70">
          {designations?.length || 0} désignation{(designations?.length || 0) !== 1 ? 's' : ''}
        </p>
      </div>
      <div class="flex gap-3">
        <button
          class="btn btn-outline"
          on:click={() => dispatch('refresh')}
          disabled={loading}
        >
          <Icon name="refresh" size="sm" />
          Actualiser
        </button>
        <a href="/dashboard/apn-designations/create" class="btn btn-primary">
          <Icon name="plus" size="sm" />
          Nouvelle désignation
        </a>
      </div>
    </div>

    <!-- État de chargement -->
    {#if loading}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">Chargement des désignations APN...</p>
      </div>
    {:else if error}
      <div class="alert alert-error">
        <Icon name="exclamation-triangle" size="lg" />
        <div>
          <h3 class="font-bold">Erreur de chargement</h3>
          <div class="text-xs">{error}</div>
        </div>
        <button class="btn btn-sm btn-outline" on:click={() => dispatch('refresh')}>
          Réessayer
        </button>
      </div>
    {:else if !designations || designations.length === 0}
      <div class="hero min-h-96">
        <div class="hero-content text-center">
          <div class="max-w-md">
            <Icon name="shield-check" size="xl" className="mx-auto text-base-content/30" />
            <h1 class="text-2xl font-bold">Aucune désignation APN</h1>
            <p class="py-6 text-base-content/70">
              Commencez par créer votre première désignation APN.
            </p>
            <a href="/dashboard/apn-designations/create" class="btn btn-primary">
              <Icon name="plus" size="sm" />
              Créer une désignation
            </a>
          </div>
        </div>
      </div>
    {:else}
      <!-- Table des désignations -->
      <div class="overflow-x-auto">
        <table class="table table-zebra">
          <thead>
            <tr>
              <th>
                <label>
                  <input
                    type="checkbox"
                    class="checkbox"
                    on:change={handleSelectAll}
                    checked={selectedItems.size === (designations?.length || 0) && (designations?.length || 0) > 0}
                  />
                </label>
              </th>
              <th>Nom de la désignation</th>
              <th>Type</th>
              <th>Désignation</th>
              <th>Statut</th>
              <th>Date d'obtention</th>
              <th>Date de renouvellement</th>
              <th>Date de création</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {#each designations as designation (designation.id)}
              <tr class="hover:bg-base-200" class:bg-primary={selectedItems.has(designation.id)} class:bg-opacity-10={selectedItems.has(designation.id)}>
                <th>
                  <label>
                    <input
                      type="checkbox"
                      class="checkbox"
                      checked={selectedItems.has(designation.id)}
                      on:change={() => handleSelectItem(designation.id)}
                    />
                  </label>
                </th>
                <td>
                  <div class="flex items-center gap-3">
                    <div>
                      <div class="font-bold">{designation.nom}</div>
                      <div class="text-sm opacity-70">
                        ID: {designation.id.substring(0, 8)}...
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <span class="badge badge-ghost badge-sm">{getTypeLabel(designation.type)}</span>
                </td>
                <td>
                  <div class="max-w-xs">
                    <div class="font-medium">{designation.designation}</div>
                  </div>
                </td>
                <td>
                  <div class="badge {getStatusBadgeClass(designation.statut)} badge-sm">
                    {getStatusLabel(designation.statut)}
                  </div>
                </td>
                <td class="text-sm opacity-70">
                  {formatDate(designation.dateObtention)}
                </td>
                <td class="text-sm opacity-70">
                  {formatDate(designation.dateRenouvellement)}
                </td>
                <td class="text-sm opacity-70">{formatDate(designation.createdAt)}</td>
                <td>
                  <div class="flex gap-2">
                    <button
                      class="btn btn-ghost btn-xs"
                      on:click={() => handleView(designation)}
                      title="Voir"
                    >
                      <Icon name="eye" size="sm" />
                    </button>
                    <button
                      class="btn btn-ghost btn-xs"
                      on:click={() => handleEdit(designation)}
                      title="Modifier"
                    >
                      <Icon name="pencil" size="sm" />
                    </button>
                    <button
                      class="btn btn-ghost btn-xs text-error"
                      on:click={() => handleDelete(designation)}
                      title="Supprimer"
                    >
                      <Icon name="trash" size="sm" />
                    </button>
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</div>

<!-- Modal de confirmation de suppression -->
{#if showDeleteModal && itemToDelete}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg">Confirmer la suppression</h3>
      <p class="py-4">
        Êtes-vous sûr de vouloir supprimer la désignation APN <strong>{itemToDelete.nom}</strong> ?
      </p>
      <p class="text-error text-sm">Cette action est irréversible.</p>
      <div class="modal-action">
        <button class="btn btn-outline" on:click={cancelDelete}>
          Annuler
        </button>
        <button class="btn btn-error" on:click={confirmDelete}>
          Supprimer
        </button>
      </div>
    </div>
  </div>
{/if}