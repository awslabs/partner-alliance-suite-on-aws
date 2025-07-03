<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import type { CVP, CVPStatus, PackagedOffering } from '$lib/types/domains.types';
  import { CVP_STATUSES } from '$lib/types/domains.types';
  import {
    cvpStore,
    cvpActions
  } from '$lib/stores/cvp';
  import { packagedOfferingsService } from '$lib/services/packaged-offerings.service';
  import Icon from '$lib/components/ui/Icon.svelte';
  import Pagination from '$lib/components/ui/Pagination.svelte';

  // Props
  export let pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };

  // État local
  let selectedItems: Set<string> = new Set();
  let itemToDelete: CVP | null = null;
  let showDeleteModal = false;
  let packagedOfferings: PackagedOffering[] = [];
  let loadingRelatedData = false;
  let relatedDataLoaded = false;

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    edit: { cvp: CVP };
    view: { cvp: CVP };
    delete: { cvp: CVP };
    refresh: void;
    'page-change': { page: number };
    'limit-change': { limit: number };
  }>();

  // Charger les données liées quand les CVP changent
  $: if (cvps && cvps.length > 0 && !loadingRelatedData && !relatedDataLoaded) {
    console.log('CVP chargées, chargement des données liées...');
    loadRelatedData();
  }

  // Réinitialiser le flag quand la liste des CVP change (nouveau chargement)
  $: {
    const currentCvpIds = cvps?.map(c => c.id).join(',') || '';
    if (currentCvpIds !== lastCvpIds) {
      lastCvpIds = currentCvpIds;
      relatedDataLoaded = false;
      packagedOfferings = [];
    }
  }

  let lastCvpIds = '';

  // Fonction pour charger les données liées (offres packagées)
  async function loadRelatedData() {
    if (!cvps || cvps.length === 0) {
      console.log('Aucune CVP disponible, chargement des données liées ignoré');
      packagedOfferings = [];
      relatedDataLoaded = true;
      return;
    }

    if (loadingRelatedData) {
      console.log('Chargement des données liées déjà en cours, ignoré');
      return;
    }

    try {
      loadingRelatedData = true;
      console.log('🔄 Chargement des données liées pour les CVP...');

      // Collecter tous les IDs des offres packagées nécessaires
      const neededOfferingIds = new Set<string>();

      cvps.forEach(cvp => {
        if (cvp.packagedOfferingId) {
          neededOfferingIds.add(cvp.packagedOfferingId);
        }
      });

      console.log(`📋 ${neededOfferingIds.size} offres packagées à charger`);

      // Réinitialiser les offres packagées
      packagedOfferings = [];

      // Charger les offres packagées par batch
      if (neededOfferingIds.size > 0) {
        const offeringResponse = await packagedOfferingsService.getPackagedOfferingsByIds(
          Array.from(neededOfferingIds)
        );

        if (offeringResponse.success && offeringResponse.data) {
          packagedOfferings = offeringResponse.data;
          console.log(`✅ ${packagedOfferings.length} offres packagées chargées`);
        } else {
          console.warn('⚠️ Aucune offre packagée trouvée ou erreur de chargement');
        }
      }

      relatedDataLoaded = true;
      console.log('✅ Données liées chargées avec succès');
    } catch (error) {
      console.error('❌ Erreur lors du chargement des données liées:', error);
      packagedOfferings = [];
      relatedDataLoaded = true;
    } finally {
      loadingRelatedData = false;
    }
  }

  // Fonction pour obtenir une offre packagée par ID
  function getPackagedOffering(id: string): PackagedOffering | null {
    return packagedOfferings.find(offering => offering.id === id) || null;
  }

  // Gestion de la sélection
  function handleSelectAll(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target.checked) {
      selectedItems = new Set(cvps.map(cvp => cvp.id));
    } else {
      selectedItems = new Set();
    }
  }

  function handleSelectItem(id: string) {
    if (selectedItems.has(id)) {
      selectedItems.delete(id);
    } else {
      selectedItems.add(id);
    }
    selectedItems = selectedItems;
  }

  // Actions sur les éléments
  function handleEdit(cvp: CVP) {
    dispatch('edit', { cvp });
  }

  function handleView(cvp: CVP) {
    dispatch('view', { cvp });
  }

  function handleDelete(cvp: CVP) {
    itemToDelete = cvp;
    showDeleteModal = true;
  }

  async function confirmDelete() {
    if (!itemToDelete) return;

    const cvpToDelete = itemToDelete;

    try {
      await cvpActions.deleteCVP(itemToDelete.id);
      showDeleteModal = false;
      itemToDelete = null;
      dispatch('delete', { cvp: cvpToDelete });
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      alert('Erreur lors de la suppression de la CVP.');
    }
  }

  function cancelDelete() {
    showDeleteModal = false;
    itemToDelete = null;
  }

  // Utilitaires d'affichage
  function getStatusLabel(status: CVPStatus): string {
    const statusConfig = CVP_STATUSES.find(s => s.value === status);
    return statusConfig?.label || status;
  }

  function getStatusBadgeClass(status: CVPStatus): string {
    const statusConfig = CVP_STATUSES.find(s => s.value === status);
    switch (statusConfig?.color) {
      case 'green': return 'badge-success';
      case 'orange': return 'badge-warning';
      case 'red': return 'badge-error';
      case 'gray': return 'badge-ghost';
      default: return 'badge-neutral';
    }
  }

  function formatDate(dateString: string | undefined): string {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('fr-FR');
  }

  // Réactivité - récupérer les données du store
  $: cvps = $cvpStore.items;
  $: loading = $cvpStore.loading;
  $: error = $cvpStore.error;
</script>

<div class="card bg-base-100 shadow">
  <div class="card-body">
    <!-- Header avec actions -->
    <div class="flex justify-between items-center mb-6">
      <div>
        <p class="text-sm text-base-content/70">
          {pagination.total || 0} CVP{(pagination.total || 0) !== 1 ? 's' : ''} au total
          {#if cvps?.length > 0}
            <span class="text-xs opacity-60">
              ({cvps.length} affichée{cvps.length !== 1 ? 's' : ''})
            </span>
          {/if}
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
        <a href="/dashboard/cvp/create" class="btn btn-primary">
          <Icon name="plus" size="sm" />
          Nouvelle CVP
        </a>
      </div>
    </div>

    <!-- État de chargement -->
    {#if loading}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">Chargement des CVP...</p>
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
    {:else if !cvps || cvps.length === 0}
      <div class="hero min-h-96">
        <div class="hero-content text-center">
          <div class="max-w-md">
            <Icon name="star" size="xl" className="mx-auto text-base-content/30" />
            <h1 class="text-2xl font-bold">Aucune CVP trouvée</h1>
            <p class="py-6 text-base-content/70">
              Commencez par créer votre première Customer Value Proposition.
            </p>
            <a href="/dashboard/cvp/create" class="btn btn-primary">
              <Icon name="plus" size="sm" />
              Créer une CVP
            </a>
          </div>
        </div>
      </div>
    {:else}
      <!-- Tableau des CVP -->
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
                    checked={selectedItems.size === (cvps?.length || 0) && (cvps?.length || 0) > 0}
                  />
                </label>
              </th>
              <th>Titre</th>
              <th>Statut</th>
              <th>Offre Packagée</th>
              <th>Créé le</th>
              <th>Modifié le</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {#each cvps as cvp (cvp.id)}
              <tr class="hover:bg-base-200" class:bg-primary={selectedItems.has(cvp.id)} class:bg-opacity-10={selectedItems.has(cvp.id)}>
                <th>
                  <label>
                    <input
                      type="checkbox"
                      class="checkbox"
                      checked={selectedItems.has(cvp.id)}
                      on:change={() => handleSelectItem(cvp.id)}
                    />
                  </label>
                </th>
                <td>
                  <div>
                    <div class="font-bold">{cvp.title}</div>
                    <div class="text-sm opacity-70">
                      ID: {cvp.id.substring(0, 8)}...
                    </div>
                  </div>
                </td>
                <td>
                  <div class="badge {getStatusBadgeClass(cvp.status)} badge-sm">
                    {getStatusLabel(cvp.status)}
                  </div>
                </td>
                <td>
                  {#if cvp.packagedOfferingId}
                    {@const offering = getPackagedOffering(cvp.packagedOfferingId)}
                    {#if offering}
                      <div class="max-w-xs">
                        <div class="font-medium">{offering.name}</div>
                        <div class="text-sm opacity-70">{offering.category}</div>
                      </div>
                    {:else if loadingRelatedData}
                      <div class="flex items-center gap-2">
                        <span class="loading loading-spinner loading-xs"></span>
                        <span class="text-sm opacity-70">Chargement...</span>
                      </div>
                    {:else}
                      <span class="text-error text-sm">Offre {cvp.packagedOfferingId} (introuvable)</span>
                    {/if}
                  {:else}
                    <span class="text-gray-400">-</span>
                  {/if}
                </td>
                <td class="text-sm opacity-70">
                  {formatDate(cvp.createdAt)}
                </td>
                <td class="text-sm opacity-70">
                  {formatDate(cvp.updatedAt)}
                </td>
                <td>
                  <div class="flex gap-2">
                    <button
                      class="btn btn-ghost btn-xs"
                      on:click={() => handleView(cvp)}
                      title="Voir"
                    >
                      <Icon name="eye" size="sm" />
                    </button>
                    <button
                      class="btn btn-ghost btn-xs"
                      on:click={() => handleEdit(cvp)}
                      title="Modifier"
                    >
                      <Icon name="pencil" size="sm" />
                    </button>
                    <button
                      class="btn btn-ghost btn-xs text-error"
                      on:click={() => handleDelete(cvp)}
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
          on:pageChange={(e) => dispatch('page-change', e.detail)}
          on:limitChange={(e) => dispatch('limit-change', e.detail)}
        />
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
        Êtes-vous sûr de vouloir supprimer la CVP "<strong>{itemToDelete.title}</strong>" ?
      </p>
      <p class="text-error text-sm">Cette action est irréversible.</p>
      <div class="modal-action">
        <button class="btn btn-outline" on:click={cancelDelete}>Annuler</button>
        <button class="btn btn-error" on:click={confirmDelete}>Supprimer</button>
      </div>
    </div>
  </div>
{/if}