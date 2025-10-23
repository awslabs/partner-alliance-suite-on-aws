<script lang="ts">
  import { onMount } from "svelte";
  // import { goto } from '$app/navigation'; // TODO: Add proper SvelteKit setup
  import type {
    PackagedOffering,
    CustomerReference,
  } from "$lib/types/domains.types";
  import { PACKAGED_OFFERING_CATEGORIES, PACKAGED_OFFERING_STATUSES } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import Pagination from "$lib/components/ui/Pagination.svelte";
  import { customerReferencesService } from "$lib/services/customer-references.service";

  // Props
  export let packagedOfferings: PackagedOffering[] = [];
  export let loading: boolean = false;
  export let error: string | null = null;
  export let pagination = {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false,
  };

  // Events
  import { createEventDispatcher } from "svelte";
  import { _, t } from "$lib/i18n";
  const dispatch = createEventDispatcher<{
    refresh: void;
    delete: { id: string };
    pageChange: { page: number };
    limitChange: { limit: number };
  }>();

  let selectedItems: Set<string> = new Set();
  let showDeleteConfirm: boolean = false;
  let itemToDelete: PackagedOffering | null = null;

  // Map pour stocker les références clients par ID
  let customerReferencesMap: Map<string, CustomerReference> = new Map();
  let loadingCustomerReferences: boolean = false;

  const handleSelectAll = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.checked) {
      selectedItems = new Set(
        (packagedOfferings || []).map((offering) => offering.id),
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

  const handleDelete = (item: PackagedOffering) => {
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

  const getCategoryLabel = (category: string) => {
    const categoryOption = PACKAGED_OFFERING_CATEGORIES.find(
      (cat) => cat.value === category,
    );
    return categoryOption ? categoryOption.label : category;
  };

  const getStatusLabel = (status: string) => {
    const statusOption = PACKAGED_OFFERING_STATUSES.find(
      (stat) => stat.value === status,
    );
    return statusOption ? statusOption.label : status;
  };

  const getStatusBadgeClass = (status: string) => {
    const statusOption = PACKAGED_OFFERING_STATUSES.find(
      (stat) => stat.value === status,
    );
    
    if (!statusOption) return "badge-neutral";
    
    switch (statusOption.color) {
      case "green":
        return "badge-success";
      case "yellow":
        return "badge-warning";
      case "red":
        return "badge-error";
      case "orange":
        return "badge-warning";
      case "gray":
        return "badge-neutral";
      default:
        return "badge-neutral";
    }
  };

  const formatDuration = (duration: any) => {
    if (!duration) return "N/A";
    return `${duration.min}-${duration.max} ${duration.unit}`;
  };

  $: formatPricing = (pricing: any) => {
    if (!pricing) return "N/A";
    if (pricing.model === "custom") return customPricingText;
    if (pricing.amount) {
      return `${pricing.amount}€ ${pricing.currency || ""}`;
    }
    return pricing.model || "N/A";
  };

  // Charger les références clients de manière intelligente
  onMount(async () => {
    await loadRelatedData();
  });

  const loadRelatedData = async () => {
    try {
      loadingCustomerReferences = true;

      // Extraire les IDs uniques des références clients depuis les offres packagées
      const customerReferenceIds = new Set<string>();

      packagedOfferings.forEach((offering) => {
        if (offering.primaryCustomerReferenceId) {
          customerReferenceIds.add(offering.primaryCustomerReferenceId);
        }
      });

      const uniqueIds = Array.from(customerReferenceIds);

      if (uniqueIds.length > 0) {
        // Utiliser le service batch pour charger seulement les références nécessaires
        const response =
          await customerReferencesService.getCustomerReferencesByIds(uniqueIds);

        // Créer un map pour un accès rapide par ID
        customerReferencesMap = new Map();
        const references = response.data || [];
        references.forEach((ref: CustomerReference) => {
          customerReferencesMap.set(ref.id, ref);
        });
      } else {
        customerReferencesMap = new Map();
      }
    } catch (error) {
      customerReferencesMap = new Map();
    } finally {
      loadingCustomerReferences = false;
    }
  };

  const getCustomerReferenceInfo = (referenceId?: string) => {
    if (!referenceId) return null;
    const ref = customerReferencesMap.get(referenceId);
    return ref;
  };

  // Recharger les données liées quand les offres packagées changent
  $: if (packagedOfferings && packagedOfferings.length > 0) {
    packagedOfferings.forEach((offering, index) => {
      console.debug("Processing offering:", {
        name: offering.name,
        id: offering.id,
        primaryCustomerReferenceId: offering.primaryCustomerReferenceId,
        hasProperty: "primaryCustomerReferenceId" in offering,
      });
    });

    // Recharger les données liées avec les nouveaux IDs
    loadRelatedData();
  }

  export const className: string = "";
  
  // Traductions pour éviter les erreurs de souscription dans les templates
  $: customPricingText = $_('domains.packagedOfferings.table.customPricing');
  $: referenceNotFoundText = $_('domains.packagedOfferings.table.referenceNotFound');
  $: noReferenceText = $_('domains.packagedOfferings.table.noReference');
</script>

<div class="card bg-base-100 shadow">
  <div class="card-body">
    <!-- État de chargement -->
    {#if loading}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">
          {$_('domains.packagedOfferings.messages.loading')}
        </p>
      </div>
    {:else if error}
      <div class="alert alert-error">
        <Icon name="error" size="lg" />
        <div>
          <h3 class="font-bold">{$_('common.messages.error')}</h3>
          <div class="text-xs">{error}</div>
        </div>
        <button
          class="btn btn-sm btn-outline"
          on:click={() => dispatch("refresh")}
          aria-label={$_("domains.packagedOfferings.list.actualiserLaListe")}
        >
          {$_('common.actions.retry')}
        </button>
      </div>
    {:else if !packagedOfferings || packagedOfferings.length === 0}
      <div class="hero min-h-96">
        <div class="hero-content text-center">
          <div class="max-w-md">
            <Icon
              name="cube"
              size="xl"
              className="mx-auto text-base-content/30"
            />
            <h1 class="text-2xl font-bold">{$_('domains.packagedOfferings.messages.emptyTitle')}</h1>
            <p class="py-6 text-base-content/70">
              {$_('domains.packagedOfferings.messages.emptyDescription')}
            </p>
            <a
              href="/dashboard/packaged-offerings/create"
              class="btn btn-primary"
            >
              <Icon name="plus" size="sm" />
              {$_('domains.packagedOfferings.actions.createOffering')}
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
              <th>{$_('domains.packagedOfferings.table.headers.name')}</th>
              <th>{$_('domains.packagedOfferings.table.headers.category')}</th>
              <th>{$_('domains.packagedOfferings.table.headers.customerReference')}</th>
              <th>{$_('domains.packagedOfferings.table.headers.awsServices')}</th>
              <th>{$_('domains.packagedOfferings.table.headers.duration')}</th>
              <th>{$_('domains.packagedOfferings.table.headers.pricing')}</th>
              <th>{$t("common.forms.status")}</th>
              <th>{$_('domains.packagedOfferings.table.headers.createdDate')}</th>
              <th>{$_('domains.packagedOfferings.table.headers.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {#each packagedOfferings || [] as offering}
              <tr class="hover:bg-base-200">
                <td>
                  <div class="flex items-center gap-3">
                    <div>
                      <a
                        href="/dashboard/packaged-offerings/{offering.id}"
                        class="font-bold text-primary hover:text-primary-focus hover:underline"
                      >
                        {offering.name}
                      </a>
                      {#if offering.description}
                        <div class="text-sm opacity-70">
                          {offering.description.substring(0, 80)}{offering
                            .description.length > 80
                            ? "..."
                            : ""}
                        </div>
                      {/if}
                    </div>
                  </div>
                </td>
                <td>
                  <div>
                    <span class="badge badge-ghost badge-sm"
                      >{getCategoryLabel(offering.category)}</span
                    >
                    {#if offering.subcategory}
                      <div class="text-xs opacity-50 mt-1">
                        {offering.subcategory}
                      </div>
                    {/if}
                  </div>
                </td>
                <td>
                  {#if offering.primaryCustomerReferenceId}
                    {@const customerRef = getCustomerReferenceInfo(
                      offering.primaryCustomerReferenceId,
                    )}
                    {#if customerRef}
                      <div>
                        <a
                          href="/dashboard/customer-references/{customerRef.id}"
                          class="link link-primary font-medium text-sm"
                          title={$t("common.voirLaReferenceClient")}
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
                        <span class="text-xs opacity-70"></span>
                      </div>
                    {:else}
                      <div class="text-xs opacity-50">
                        {referenceNotFoundText}
                      </div>
                    {/if}
                  {:else}
                    <div class="text-xs opacity-50">{noReferenceText}</div>
                  {/if}
                </td>
                <td>
                  <div class="flex flex-wrap gap-1">
                    {#each (offering.services || []).slice(0, 2) as service}
                      <div class="badge badge-outline badge-xs">{service}</div>
                    {/each}
                    {#if (offering.services || []).length > 2}
                      <div class="badge badge-neutral badge-xs">
                        +{offering.services.length - 2}
                      </div>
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
                  <div
                    class="badge {getStatusBadgeClass(
                      offering.status,
                    )} badge-sm"
                  >
                    {getStatusLabel(offering.status)}
                  </div>
                </td>
                <td class="text-sm opacity-70"
                  >{formatDate(offering.createdAt)}</td
                >
                <td>
                  <div class="flex gap-2">
                    <a
                      href="/dashboard/packaged-offerings/{offering.id}/edit"
                      class="btn btn-ghost btn-xs"
                      title={$t("common.actions.edit")}
                      aria-label={$_("domains.packagedOfferings.list.modifierOfferingName")}
                    >
                      <Icon name="pencil" size="sm" />
                    </a>
                    <button
                      class="btn btn-ghost btn-xs text-error"
                      on:click={() => handleDelete(offering)}
                      title={$t("common.actions.delete")}
                      aria-label={$_("domains.packagedOfferings.list.supprimerOfferingName")}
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
          on:pageChange={(e: any) => dispatch("pageChange", e.detail)}
          on:limitChange={(e: any) => dispatch("limitChange", e.detail)}
        />
      </div>
    {/if}
  </div>
</div>

<!-- Modal de confirmation de suppression -->
{#if showDeleteConfirm && itemToDelete}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg">{$_('domains.packagedOfferings.messages.confirmDeleteTitle')}</h3>
      <p class="py-4">
        {$_('domains.packagedOfferings.messages.confirmDeleteMessage')} <strong
          >{itemToDelete.name}</strong
        > ?
      </p>
      <p class="text-error text-sm"></p>
      <div class="modal-action">
        <button
          class="btn btn-outline"
          on:click={cancelDelete}
          aria-label={$_("domains.packagedOfferings.list.annulerLaSuppression")}
        >
          {$_('common.actions.cancel')}
        </button>
        <button
          class="btn btn-error"
          on:click={confirmDelete}
          aria-label={$_("domains.packagedOfferings.list.confirmerLaSuppression")}
        >
          {$t("common.actions.delete")}
        </button>
      </div>
    </div>
  </div>
{/if}
