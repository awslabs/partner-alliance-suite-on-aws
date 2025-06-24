<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import type { PackagedOffering, CustomerReference } from '$lib/types/domains.types';
  import { PACKAGED_OFFERING_CATEGORIES } from '$lib/types/domains.types';
  import Icon from '$lib/components/ui/Icon.svelte';
  import Pagination from '$lib/components/ui/Pagination.svelte';
  import { customerReferencesService } from '$lib/services/customer-references.service';
  
  // Props
  export let packagedOfferings: PackagedOffering[] = [];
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
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher<{
    refresh: void;
    delete: { id: string };
    pageChange: { page: number };
    limitChange: { limit: number };
  }>();
  
  let selectedItems: Set<string> = new Set();
  let showDeleteConfirm = false;
  let itemToDelete: PackagedOffering | null = null;
  
  // Map pour stocker les références clients par ID
  let customerReferencesMap: Map<string, CustomerReference> = new Map();
  let loadingCustomerReferences = false;
  
  const handleSelectAll = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.checked) {
      selectedItems = new Set((packagedOfferings || []).map(offering => offering.id));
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
  
  const handleDelete = (item: PackagedOffering) => {
    itemToDelete = item;
    showDeleteConfirm = true;
  };
  
  const confirmDelete = () => {
    if (itemToDelete) {
      dispatch('delete', { id: itemToDelete.id });
      showDeleteConfirm = false;
      itemToDelete = null;
    }
  };
  
  const cancelDelete = () => {
    showDeleteConfirm = false;
    itemToDelete = null;
  };
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };
  
  const getCategoryLabel = (category: string) => {
    const categoryOption = PACKAGED_OFFERING_CATEGORIES.find(cat => cat.value === category);
    return categoryOption ? categoryOption.label : category;
  };
  
  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      'draft': 'Brouillon',
      'active': 'Actif',
      'deprecated': 'Déprécié',
      'archived': 'Archivé'
    };
    return labels[status] || status;
  };

  const getStatusBadgeClass = (status: string) => {
    const classes: Record<string, string> = {
      'active': 'badge-success',
      'draft': 'badge-warning',
      'deprecated': 'badge-error',
      'archived': 'badge-neutral'
    };
    return classes[status] || 'badge-neutral';
  };

  const formatDuration = (duration: any) => {
    if (!duration) return 'N/A';
    return `${duration.min}-${duration.max} ${duration.unit}`;
  };

  const formatPricing = (pricing: any) => {
    if (!pricing) return 'N/A';
    if (pricing.model === 'custom') return 'Sur mesure';
    if (pricing.amount) {
      return `${pricing.amount}€ ${pricing.currency || ''}`;
    }
    return pricing.model || 'N/A';
  };

  // Charger les références clients de manière intelligente
  onMount(async () => {
    await loadRelatedData();
  });

  const loadRelatedData = async () => {
    try {
      loadingCustomerReferences = true;
      console.log('🔄 Chargement intelligent des données liées...');
      
      // Extraire les IDs uniques des références clients depuis les offres packagées
      const customerReferenceIds = new Set<string>();
      
      packagedOfferings.forEach(offering => {
        if (offering.primaryCustomerReferenceId) {
          customerReferenceIds.add(offering.primaryCustomerReferenceId);
        }
      });
      
      const uniqueIds = Array.from(customerReferenceIds);
      console.log(`📋 ${uniqueIds.length} références clients uniques à charger:`, uniqueIds);
      
      if (uniqueIds.length > 0) {
        // Utiliser le service batch pour charger seulement les références nécessaires
        const response = await customerReferencesService.getCustomerReferencesByIds(uniqueIds);
        
        // Créer un map pour un accès rapide par ID
        customerReferencesMap = new Map();
        const references = response.data || [];
        references.forEach((ref: CustomerReference) => {
          customerReferencesMap.set(ref.id, ref);
        });
        
        console.log(`✅ ${references.length}/${uniqueIds.length} références clients chargées avec succès`);
      } else {
        console.log('ℹ️ Aucune référence client à charger');
        customerReferencesMap = new Map();
      }
    } catch (error) {
      console.error('❌ Erreur chargement données liées:', error);
      customerReferencesMap = new Map();
    } finally {
      loadingCustomerReferences = false;
    }
  };

  const getCustomerReferenceInfo = (referenceId?: string) => {
    if (!referenceId) return null;
    const ref = customerReferencesMap.get(referenceId);
    console.log('🔍 Recherche référence client:', referenceId, 'trouvée:', !!ref, ref?.clientName);
    return ref;
  };

  // Recharger les données liées quand les offres packagées changent
  $: if (packagedOfferings && packagedOfferings.length > 0) {
    console.log('📦 Offres packagées reçues:', packagedOfferings.length);
    packagedOfferings.forEach((offering, index) => {
      console.log(`📦 Offre ${index + 1}:`, {
        name: offering.name,
        id: offering.id,
        primaryCustomerReferenceId: offering.primaryCustomerReferenceId,
        hasProperty: 'primaryCustomerReferenceId' in offering
      });
    });
    
    // Recharger les données liées avec les nouveaux IDs
    loadRelatedData();
  }
</script>

<div class="card bg-base-100 shadow">
  <div class="card-body">
    <!-- Header avec actions -->
    <div class="flex justify-between items-center mb-6">
      <div>
        <p class="text-sm text-base-content/70">
          {pagination.total || 0} offre{(pagination.total || 0) !== 1 ? 's' : ''} au total
          {#if packagedOfferings?.length > 0}
            <span class="text-xs opacity-60">
              ({packagedOfferings.length} affichée{packagedOfferings.length !== 1 ? 's' : ''})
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
        <a href="/dashboard/packaged-offerings/create" class="btn btn-primary">
          <Icon name="plus" size="sm" />
          Nouvelle offre
        </a>
      </div>
    </div>

    <!-- État de chargement -->
    {#if loading}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">Chargement des offres packagées...</p>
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
    {:else if !packagedOfferings || packagedOfferings.length === 0}
      <div class="hero min-h-96">
        <div class="hero-content text-center">
          <div class="max-w-md">
            <Icon name="cube" size="xl" className="mx-auto text-base-content/30" />
            <h1 class="text-2xl font-bold">Aucune offre packagée</h1>
            <p class="py-6 text-base-content/70">
              Commencez par créer votre première offre packagée.
            </p>
            <a href="/dashboard/packaged-offerings/create" class="btn btn-primary">
              <Icon name="plus" size="sm" />
              Créer une offre
            </a>
          </div>
        </div>
      </div>
    {:else}
      <!-- Table des offres -->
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
                    checked={selectedItems.size === (packagedOfferings?.length || 0) && (packagedOfferings?.length || 0) > 0}
                  />
                </label>
              </th>
              <th>Nom de l'offre</th>
              <th>Catégorie</th>
              <th>Référence client</th>
              <th>Services AWS</th>
              <th>Durée</th>
              <th>Tarification</th>
              <th>Statut</th>
              <th>Date de création</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {#each (packagedOfferings || []) as offering}
              <tr class="hover:bg-base-200" class:bg-primary={selectedItems.has(offering.id)} class:bg-opacity-10={selectedItems.has(offering.id)}>
                <th>
                  <label>
                    <input
                      type="checkbox"
                      class="checkbox"
                      checked={selectedItems.has(offering.id)}
                      on:change={() => handleSelectItem(offering.id)}
                    />
                  </label>
                </th>
                <td>
                  <div class="flex items-center gap-3">
                    <div>
                      <div class="font-bold">{offering.name}</div>
                      {#if offering.description}
                        <div class="text-sm opacity-70">
                          {offering.description.substring(0, 80)}{offering.description.length > 80 ? '...' : ''}
                        </div>
                      {/if}
                    </div>
                  </div>
                </td>
                <td>
                  <div>
                    <span class="badge badge-ghost badge-sm">{getCategoryLabel(offering.category)}</span>
                    {#if offering.subcategory}
                      <div class="text-xs opacity-50 mt-1">{offering.subcategory}</div>
                    {/if}
                  </div>
                </td>
                <td>
                  {#if offering.primaryCustomerReferenceId}
                    {@const customerRef = getCustomerReferenceInfo(offering.primaryCustomerReferenceId)}
                    {#if customerRef}
                      <div>
                        <a
                          href="/dashboard/customer-references/{customerRef.id}"
                          class="link link-primary font-medium text-sm"
                          title="Voir la référence client"
                        >
                          {customerRef.clientName}
                        </a>
                        <div class="text-xs opacity-70 mt-1">
                          {customerRef.projectName}
                        </div>
                      </div>
                    {:else if loadingCustomerReferences}
                      <div class="flex items-center gap-2">
                        <span class="loading loading-spinner loading-xs"></span>
                        <span class="text-xs opacity-70">Chargement...</span>
                      </div>
                    {:else}
                      <div class="text-xs opacity-50">Référence introuvable</div>
                    {/if}
                  {:else}
                    <div class="text-xs opacity-50">Aucune référence</div>
                  {/if}
                </td>
                <td>
                  <div class="flex flex-wrap gap-1">
                    {#each (offering.services || []).slice(0, 2) as service}
                      <div class="badge badge-outline badge-xs">{service}</div>
                    {/each}
                    {#if (offering.services || []).length > 2}
                      <div class="badge badge-neutral badge-xs">+{offering.services.length - 2}</div>
                    {/if}
                  </div>
                </td>
                <td class="text-sm opacity-70">
                  {formatDuration(offering.duration)}
                </td>
                <td class="text-sm opacity-70">
                  {formatPricing(offering.pricing)}
                </td>
                <td>
                  <div class="badge {getStatusBadgeClass(offering.status)} badge-sm">
                    {getStatusLabel(offering.status)}
                  </div>
                </td>
                <td class="text-sm opacity-70">{formatDate(offering.createdAt)}</td>
                <td>
                  <div class="flex gap-2">
                    <a
                      href="/dashboard/packaged-offerings/{offering.id}"
                      class="btn btn-ghost btn-xs"
                      title="Voir"
                    >
                      <Icon name="eye" size="sm" />
                    </a>
                    <a
                      href="/dashboard/packaged-offerings/{offering.id}/edit"
                      class="btn btn-ghost btn-xs"
                      title="Modifier"
                    >
                      <Icon name="pencil" size="sm" />
                    </a>
                    <button
                      class="btn btn-ghost btn-xs text-error"
                      on:click={() => handleDelete(offering)}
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
        Êtes-vous sûr de vouloir supprimer l'offre packagée <strong>{itemToDelete.name}</strong> ?
      </p>
      <p class="text-error text-sm">Cette action est irréversible.</p>
      <div class="modal-action">
        <button class="btn btn-outline" on:click={cancelDelete}>Annuler</button>
        <button class="btn btn-error" on:click={confirmDelete}>Supprimer</button>
      </div>
    </div>
  </div>
{/if}