<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { goto } from "$app/navigation";
  import type { SolutionMatrix } from "$lib/types/solution-matrix";
  import Icon from "$lib/components/ui/Icon.svelte";
  import Pagination from "$lib/components/ui/Pagination.svelte";

  // Props
  export let matrices: SolutionMatrix[] = [];
  export let loading = false;
  export let error: string | null = null;
  export let pagination = {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false
  };

  // Events
  const dispatch = createEventDispatcher<{
    refresh: void;
    delete: { id: string };
    pageChange: { page: number };
    limitChange: { limit: number };
  }>();

  let selectedItems: Set<string> = new Set();
  let showDeleteConfirm = false;
  let itemToDelete: SolutionMatrix | null = null;

  const handleSelectAll = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.checked) {
      selectedItems = new Set(matrices.map((matrix) => matrix.id));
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

  const handleDelete = (item: SolutionMatrix) => {
    itemToDelete = item;
    showDeleteConfirm = true;
  };

  const confirmDelete = () => {
    if (itemToDelete) {
      dispatch("delete", { id: itemToDelete.id });
      showDeleteConfirm = false;
      itemToDelete = null;
    }
  };

  const cancelDelete = () => {
    showDeleteConfirm = false;
    itemToDelete = null;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR");
  };

  function getStatusLabel(status: string) {
    switch (status) {
      case 'draft': return 'Brouillon';
      case 'published': return 'Publié';
      case 'archived': return 'Archivé';
      default: return status;
    }
  }

  function getStatusBadgeClass(status: string) {
    switch (status) {
      case 'draft': return 'badge-warning';
      case 'published': return 'badge-success';
      case 'archived': return 'badge-error';
      default: return 'badge-neutral';
    }
  }
</script>

<div class="card bg-base-100 shadow">
  <div class="card-body">
    <!-- Header avec actions -->
    <div class="flex justify-between items-center mb-6">
      <div>
        <p class="text-sm text-base-content/70">
          {pagination.total || 0} matrice{(pagination.total || 0) !== 1 ? "s" : ""} au total
          {#if matrices?.length > 0}
            <span class="text-xs opacity-60">
              ({matrices.length} affichée{matrices.length !== 1 ? "s" : ""})
            </span>
          {/if}
        </p>
      </div>
      <div class="flex gap-3">
        <button
          class="btn btn-outline"
          on:click={() => dispatch("refresh")}
          disabled={loading}
        >
          <Icon name="refresh" size="sm" />
          Actualiser
        </button>
        <a href="/dashboard/matrix/create" class="btn btn-primary">
          <Icon name="plus" size="sm" />
          Nouvelle matrice
        </a>
      </div>
    </div>

    <!-- État de chargement -->
    {#if loading}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">Chargement des matrices...</p>
      </div>
    {:else if error}
      <div class="alert alert-error">
        <Icon name="exclamation-triangle" size="lg" />
        <div>
          <h3 class="font-bold">Erreur de chargement</h3>
          <div class="text-xs">{error}</div>
        </div>
        <button class="btn btn-sm btn-outline" on:click={() => dispatch("refresh")}>
          Réessayer
        </button>
      </div>
    {:else if !matrices || matrices.length === 0}
      <div class="hero min-h-96">
        <div class="hero-content text-center">
          <div class="max-w-md">
            <Icon name="grid" size="xl" className="mx-auto text-base-content/30" />
            <h1 class="text-2xl font-bold">Aucune matrice de solutions</h1>
            <p class="py-6 text-base-content/70">
              Commencez par créer votre première matrice de solutions.
            </p>
            <a href="/dashboard/matrix/create" class="btn btn-primary">
              <Icon name="plus" size="sm" />
              Créer une matrice
            </a>
          </div>
        </div>
      </div>
    {:else}
      <!-- Table des matrices -->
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
                    checked={selectedItems.size === (matrices?.length || 0) && (matrices?.length || 0) > 0}
                  />
                </label>
              </th>
              <th>Nom de la matrice</th>
              <th>Description</th>
              <th>Dimensions</th>
              <th>Cellules</th>
              <th>Statut</th>
              <th>Date de création</th>
              <th>Dernière modification</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {#each matrices as matrix}
              <tr class="hover:bg-base-200" class:bg-primary={selectedItems.has(matrix.id)} class:bg-opacity-10={selectedItems.has(matrix.id)}>
                <th>
                  <label>
                    <input
                      type="checkbox"
                      class="checkbox"
                      checked={selectedItems.has(matrix.id)}
                      on:change={() => handleSelectItem(matrix.id)}
                    />
                  </label>
                </th>
                <td>
                  <div class="font-bold">{matrix.name}</div>
                </td>
                <td>
                  {#if matrix.description}
                    <div class="text-sm opacity-70 max-w-xs truncate">
                      {matrix.description}
                    </div>
                  {:else}
                    <div class="text-sm opacity-50">Aucune description</div>
                  {/if}
                </td>
                <td>
                  <div class="text-sm">
                    <div class="flex items-center gap-1">
                      <Icon name="arrow-right" size="sm" />
                      <span>{matrix.horizontals.length} gammes services (lignes)</span>
                    </div>
                    <div class="flex items-center gap-1">
                      <Icon name="arrow-down" size="sm" />
                      <span>{matrix.verticals.length} groupes clients (colonnes)</span>
                    </div>
                  </div>
                </td>
                <td>
                  <div class="badge badge-outline badge-sm">
                    {matrix.verticals.length * matrix.horizontals.length}
                  </div>
                </td>
                <td>
                  <div class="badge {getStatusBadgeClass(matrix.status)} badge-sm">
                    {getStatusLabel(matrix.status)}
                  </div>
                </td>
                <td class="text-sm opacity-70">{formatDate(matrix.createdAt)}</td>
                <td class="text-sm opacity-70">{formatDate(matrix.updatedAt)}</td>
                <td>
                  <div class="flex gap-2">
                    <a
                      href="/dashboard/matrix/{matrix.id}"
                      class="btn btn-ghost btn-xs"
                      title="Voir"
                    >
                      <Icon name="eye" size="sm" />
                    </a>
                    <a
                      href="/dashboard/matrix/{matrix.id}/edit"
                      class="btn btn-ghost btn-xs"
                      title="Modifier"
                    >
                      <Icon name="pencil" size="sm" />
                    </a>
                    <button
                      class="btn btn-ghost btn-xs text-error"
                      on:click={() => handleDelete(matrix)}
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

      <!-- Pagination -->
      <div class="mt-6 border-t pt-4">
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          hasNext={pagination.hasNext}
          hasPrevious={pagination.hasPrevious}
          {loading}
          on:pageChange={(e) => dispatch('pageChange', e.detail)}
          on:limitChange={(e) => dispatch('limitChange', e.detail)}
        />
      </div>
    {/if}
  </div>
</div>

<!-- Modal de confirmation de suppression -->
{#if showDeleteConfirm && itemToDelete}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg">Confirmer la suppression</h3>
      <p class="py-4">
        Êtes-vous sûr de vouloir supprimer la matrice <strong>{itemToDelete.name}</strong> ?
      </p>
      <p class="text-error text-sm">Cette action est irréversible.</p>
      <div class="modal-action">
        <button class="btn btn-outline" on:click={cancelDelete}>Annuler</button>
        <button class="btn btn-error" on:click={confirmDelete}>Supprimer</button>
      </div>
    </div>
  </div>
{/if}