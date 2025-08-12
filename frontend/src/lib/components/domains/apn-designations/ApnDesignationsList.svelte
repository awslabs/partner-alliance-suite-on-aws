<script lang="ts">
  import { createEventDispatcher, onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';
  import type { APNDesignation, APNDesignationType, APNDesignationStatus, CustomerReference, PackagedOffering } from '$lib/types/domains.types';
  import {
    APN_DESIGNATION_TYPES,
    APN_DESIGNATION_STATUSES
  } from '$lib/types/domains.types';
  import {
    apnDesignationsStore,
    apnDesignationsActions
  } from '$lib/stores/apn-designations';
  import { customerReferencesService } from '$lib/services/customer-references.service';
  import { packagedOfferingsService } from '$lib/services/packaged-offerings.service';
  import Icon from '$lib/components/ui/Icon.svelte';
  import Pagination from '$lib/components/ui/Pagination.svelte';

  // Props pour la pagination
  export let pagination = {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false
  };

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    delete: { designation: APNDesignation };
    refresh: void;
    pageChange: { page: number };
    limitChange: { limit: number };
  }>();

  // État local
  let itemToDelete: APNDesignation | null = null;
  let showDeleteModal = false;

  // Données liées
  let customerReferences: CustomerReference[] = [];
  let packagedOfferings: PackagedOffering[] = [];
  let loadingRelatedData = false;
  let relatedDataLoaded = false;

  // Variables pour les event listeners
  let handleVisibilityChange: (() => void) | null = null;
  let handleFocus: (() => void) | null = null;

  // Charger les données liées au montage
  onMount(async () => {
    // Ajouter des listeners pour recharger les données quand nécessaire
    if (browser) {
      handleVisibilityChange = () => {
        if (!document.hidden) {
          loadRelatedData();
        }
      };
      
      handleFocus = () => {
        loadRelatedData();
      };
      
      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('focus', handleFocus);
    }
  });

  // Charger les données liées quand les désignations changent
  $: if (designations && designations.length > 0 && !loadingRelatedData && !relatedDataLoaded) {
    loadRelatedData();
  }

  // Cleanup des event listeners
  onDestroy(() => {
    if (browser && handleVisibilityChange && handleFocus) {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    }
  });

  const loadRelatedData = async () => {
    if (loadingRelatedData) {
      return;
    }

    if (!designations || designations.length === 0) {
      return;
    }

    try {
      loadingRelatedData = true;
      
      // Collecter tous les IDs nécessaires depuis les désignations
      const neededCustomerRefIds = new Set<string>();
      const neededOfferingIds = new Set<string>();
      
      designations.forEach(designation => {
        // Ajouter les IDs des références clients
        if (designation.customerReferenceIds) {
          designation.customerReferenceIds.forEach(id => neededCustomerRefIds.add(id));
        }
        
        // Ajouter l'ID de l'offre packagée
        if (designation.packagedOfferingId) {
          neededOfferingIds.add(designation.packagedOfferingId);
        }
      });
      

      
      // Charger spécifiquement les données nécessaires par IDs
      const promises: Promise<any>[] = [];
      
      // Charger les références clients nécessaires par IDs
      if (neededCustomerRefIds.size > 0) {
        const customerRefIdsArray = Array.from(neededCustomerRefIds);
        promises.push(customerReferencesService.getCustomerReferencesByIds(customerRefIdsArray));
      }
      
      // Charger les offres packagées nécessaires par IDs
      if (neededOfferingIds.size > 0) {
        const offeringIdsArray = Array.from(neededOfferingIds);
        promises.push(packagedOfferingsService.getPackagedOfferingsByIds(offeringIdsArray));
      }
      
      const responses = await Promise.all(promises);
      
      // Traiter les réponses
      let referencesResponse = null;
      let offeringsResponse = null;
      
      if (neededCustomerRefIds.size > 0) {
        referencesResponse = responses[0];
        if (neededOfferingIds.size > 0) {
          offeringsResponse = responses[1];
        }
      } else if (neededOfferingIds.size > 0) {
        offeringsResponse = responses[0];
      }
      
      // Assigner les données récupérées
      if (referencesResponse) {
        customerReferences = referencesResponse.data || [];
      }
      
      if (offeringsResponse) {
        packagedOfferings = offeringsResponse.data || [];
      }
      
      relatedDataLoaded = true;
    } catch (error) {
      console.error('❌ Erreur chargement données liées:', error);
    } finally {
      loadingRelatedData = false;
    }
  };

  // Fonctions utilitaires pour récupérer les données liées (réactives)
  $: getCustomerReference = (id: string): CustomerReference | undefined => {
    const found = customerReferences.find(ref => ref.id === id);
    if (!found && customerReferences.length > 0) {
      console.log(`❌ Référence client non trouvée pour ID: ${id}`, {
        searchedId: id,
        availableIds: customerReferences.slice(0, 5).map(r => r.id),
        totalReferences: customerReferences.length
      });
    }
    return found;
  };

  $: getPackagedOffering = (id: string): PackagedOffering | undefined => {
    const found = packagedOfferings.find(off => off.id === id);
    if (!found && packagedOfferings.length > 0) {
      console.log(`❌ Offre packagée non trouvée pour ID: ${id}`, {
        searchedId: id,
        availableIds: packagedOfferings.slice(0, 5).map(o => o.id),
        totalOfferings: packagedOfferings.length
      });
    }
    return found;
  };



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
          {pagination.total || 0} désignation{(pagination.total || 0) !== 1 ? 's' : ''} au total
          {#if designations?.length > 0}
            <span class="text-xs opacity-60">
              ({designations.length} affichée{designations.length !== 1 ? 's' : ''})
            </span>
          {/if}
        </p>
      </div>
      <div class="flex gap-3">
        <button
          class="btn btn-outline"
          on:click={() => {
            relatedDataLoaded = false;
            dispatch('refresh');
            loadRelatedData();
          }}
          disabled={loading || loadingRelatedData}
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
              <th>Nom de la désignation</th>
              <th>Type</th>
              <th>Désignation</th>
              <th>Statut</th>
              <th>Réf. Client 1</th>
              <th>Réf. Client 2</th>
              <th>Réf. Client 3</th>
              <th>Réf. Client 4</th>
              <th>Offre packagée</th>
              <th>Date d'obtention</th>
              <th>Date de renouvellement</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {#each designations as designation (designation.id)}
              <tr class="hover:bg-base-200">
                <td>
                  <div class="flex items-center gap-3">
                    <div>
                      <a 
                        href="/dashboard/apn-designations/{designation.id}"
                        class="font-bold text-primary hover:text-primary-focus hover:underline"
                      >
                        {designation.nom}
                      </a>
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
                <!-- Colonnes pour les 4 références clients possibles -->
                {#each Array(4) as _, index}
                  <td>
                    {#if (designation.customerReferenceIds || [])[index]}
                      {@const refId = (designation.customerReferenceIds || [])[index]}
                      {@const reference = getCustomerReference(refId)}
                      {#if reference}
                        <a href="/dashboard/customer-references/{reference.id}" class="link link-primary text-sm">
                          {reference.clientName}
                        </a>
                      {:else}
                        <span class="text-error text-sm">Réf. {refId} (introuvable)</span>
                      {/if}
                    {:else}
                      <span class="text-gray-400">-</span>
                    {/if}
                  </td>
                {/each}
                <td>
                  {#if designation.packagedOfferingId}
                    {@const offering = getPackagedOffering(designation.packagedOfferingId)}
                    {#if offering}
                      <a href="/dashboard/packaged-offerings/{offering.id}" class="link link-primary text-sm">
                        {offering.name}
                      </a>
                    {:else}
                      <span class="text-error text-sm">Offre {designation.packagedOfferingId} (introuvable)</span>
                    {/if}
                  {:else}
                    <span class="text-gray-400">-</span>
                  {/if}
                </td>
                <td class="text-sm opacity-70">
                  {formatDate(designation.dateObtention)}
                </td>
                <td class="text-sm opacity-70">
                  {formatDate(designation.dateRenouvellement)}
                </td>
                <td>
                  <div class="flex gap-2">
                    <a
                      href="/dashboard/apn-designations/{designation.id}/edit"
                      class="btn btn-ghost btn-xs"
                      title="Modifier"
                    >
                      <Icon name="pencil" size="sm" />
                    </a>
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

      <!-- Pagination -->
      <div class="mt-6 border-t pt-4">
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          hasNext={pagination.hasNext}
          hasPrevious={pagination.hasPrevious}
          loading={loading}
          on:pageChange={(e) => dispatch('pageChange', e.detail)}
          on:limitChange={(e) => dispatch('limitChange', e.detail)}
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