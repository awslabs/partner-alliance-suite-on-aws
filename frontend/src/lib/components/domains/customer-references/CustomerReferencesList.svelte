<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import type { CustomerReference } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import ActionBar from "$lib/components/ui/ActionBar/ActionBar.svelte";
  import type { ActionConfig } from "$lib/components/ui/ActionBar/types.js";
  import Pagination from "$lib/components/ui/Pagination.svelte";

  // Props
  export let customerReferences: CustomerReference[] = [];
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
  import { createEventDispatcher } from "svelte";
  const dispatch = createEventDispatcher<{
    refresh: void;
    delete: { id: string };
    pageChange: { page: number };
    limitChange: { limit: number };
  }>();

  let selectedItems: Set<string> = new Set();
  let showDeleteConfirm = false;
  let itemToDelete: CustomerReference | null = null;

  const handleSelectAll = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.checked) {
      selectedItems = new Set(
        customerReferences.map((reference) => reference.id),
      );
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

  const handleDelete = (item: CustomerReference) => {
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

  // Crée les actions inline pour chaque référence client
  const createReferenceActions = (reference: CustomerReference): ActionConfig[] => {
    return [
      {
        type: 'edit',
        tooltip: 'Modifier',
        onClick: () => goto(`/dashboard/customer-references/${reference.id}/edit`),
        ariaLabel: `Modifier la référence ${reference.clientName}`,
        testId: `edit-reference-${reference.id}`
      },
      {
        type: 'delete',
        tooltip: 'Supprimer',
        onClick: () => handleDelete(reference),
        ariaLabel: `Supprimer la référence ${reference.clientName}`,
        testId: `delete-reference-${reference.id}`
      }
    ];
  };
</script>

<div class="card bg-base-100 shadow">
  <div class="card-body">
    <!-- Header avec compteur -->
    <div class="mb-6">
      <p class="text-sm text-base-content/70">
        {pagination.total || 0} référence{(pagination.total || 0) !== 1 ? "s" : ""} au total
        {#if customerReferences?.length > 0}
          <span class="text-xs opacity-60">
            ({customerReferences.length} affichée{customerReferences.length !== 1 ? "s" : ""})
          </span>
        {/if}
      </p>
    </div>

    <!-- État de chargement -->
    {#if loading}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">Chargement des références clients...</p>
      </div>
    {:else if error}
      <div class="alert alert-error">
        <Icon name="error" size="lg" />
        <div>
          <h3 class="font-bold">Erreur de chargement</h3>
          <div class="text-xs">{error}</div>
        </div>
        <button class="btn btn-sm btn-outline" on:click={() => dispatch("refresh")}>
          <Icon name="refresh" size="sm" />
          Réessayer
        </button>
      </div>
    {:else if !customerReferences || customerReferences.length === 0}
      <div class="hero min-h-96">
        <div class="hero-content text-center">
          <div class="max-w-md">
            <Icon name="users" size="xl" className="mx-auto text-base-content/30" />
            <h1 class="text-2xl font-bold">Aucune référence client</h1>
            <p class="py-6 text-base-content/70">
              Commencez par créer votre première référence client.
            </p>
            <div class="flex gap-3 justify-center">
              <button
                class="btn btn-outline"
                on:click={() => dispatch("refresh")}
                disabled={loading}
              >
                <Icon name="refresh" size="sm" />
                Actualiser
              </button>
              <a href="/dashboard/customer-references/create" class="btn btn-primary">
                <Icon name="plus" size="sm" />
                Créer une référence
              </a>
            </div>
          </div>
        </div>
      </div>
    {:else}
      <!-- Table des références -->
      <div class="overflow-x-auto">
        <table class="table table-zebra">
          <thead>
            <tr>
              <th>Entreprise / Projet</th>
              <th>Contact</th>
              <th>Industrie</th>
              <th>Services AWS</th>
              <th>Statut</th>
              <th>Visibilité</th>
              <th>Date de publication</th>
              <th>Date de création</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {#each customerReferences as reference}
              <tr class="hover:bg-base-200">
                <td>
                  <div class="flex items-center gap-3">
                    <div>
                      <a 
                        href="/dashboard/customer-references/{reference.id}"
                        class="font-bold text-primary hover:text-primary-focus hover:underline"
                      >
                        {reference.clientName}
                      </a>
                      {#if reference.projectName}
                        <div class="text-sm opacity-70 font-medium">
                          {reference.projectName}
                        </div>
                      {/if}
                    </div>
                  </div>
                </td>
                <td>
                  {#if reference.contactPerson && reference.contactPerson.name}
                    <div>
                      <div class="font-bold">{reference.contactPerson.name}</div>
                      <div class="text-sm opacity-50">{reference.contactPerson.title || "Titre non spécifié"}</div>
                      <div class="text-xs opacity-40">{reference.contactPerson.email}</div>
                    </div>
                  {:else}
                    <div class="text-sm opacity-50">Aucun contact</div>
                  {/if}
                </td>
                <td>
                  <span class="badge badge-ghost badge-sm">{reference.industry}</span>
                </td>
                <td>
                  <div class="flex flex-wrap gap-1">
                    {#each reference.services.slice(0, 2) as service}
                      <div class="badge badge-outline badge-xs">{service}</div>
                    {/each}
                    {#if reference.services.length > 2}
                      <div class="badge badge-neutral badge-xs">+{reference.services.length - 2}</div>
                    {/if}
                  </div>
                </td>
                <td>
                  <div class="badge {
                    reference.status === 'active' ? 'badge-success' :
                    reference.status === 'inactive' ? 'badge-error' :
                    reference.status === 'pending' ? 'badge-warning' :
                    'badge-neutral'
                  } badge-sm">
                    {
                      reference.status === 'active' ? 'Actif' :
                      reference.status === 'inactive' ? 'Inactif' :
                      reference.status === 'pending' ? 'En attente' :
                      reference.status === 'archived' ? 'Archivé' :
                      reference.status
                    }
                  </div>
                </td>
                <td>
                  <div class="badge {reference.isPublic ? 'badge-success' : 'badge-warning'} badge-sm">
                    {reference.isPublic ? "Public" : "Privé"}
                  </div>
                </td>
                <td class="text-sm opacity-70">
                  {#if reference.publishedDate}
                    {formatDate(reference.publishedDate)}
                  {:else}
                    <span class="text-gray-400">Non définie</span>
                  {/if}
                </td>
                <td class="text-sm opacity-70">{formatDate(reference.createdAt)}</td>
                <td>
                  <ActionBar 
                    actions={createReferenceActions(reference)} 
                    size="sm"
                  />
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
        Êtes-vous sûr de vouloir supprimer la référence client <strong>{itemToDelete.clientName}</strong> ?
      </p>
      <p class="text-error text-sm">Cette action est irréversible.</p>
      <div class="modal-action">
        <button class="btn btn-outline" on:click={cancelDelete}>Annuler</button>
        <button class="btn btn-error" on:click={confirmDelete}>Supprimer</button>
      </div>
    </div>
  </div>
{/if}
