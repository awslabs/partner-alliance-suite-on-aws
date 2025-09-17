<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";
  // import { goto } from '$app/navigation'; // TODO: Add proper SvelteKit setup
  import type {
    CVP,
    CVPStatus,
    PackagedOffering,
  } from "$lib/types/domains.types";
  import { CVP_STATUSES } from "$lib/types/domains.types";
  import { cvpStore, cvpActions } from "$lib/stores/cvp";
  import { packagedOfferingsService } from "$lib/services/packaged-offerings.service";
  import Icon from "$lib/components/ui/Icon.svelte";
  import Pagination from "$lib/components/ui/Pagination.svelte";
  import { _ } from "$lib/i18n";
  import { t } from "$lib/utils/temp-i18n";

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
  let showDeleteModal: boolean = false;
  let packagedOfferings: PackagedOffering[] = [];
  let loadingRelatedData: boolean = false;
  let relatedDataLoaded: boolean = false;

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    edit: { cvp: CVP };
    view: { cvp: CVP };
    delete: { cvp: CVP };
    pageChange: { page: number };
    limitChange: { limit: number };
  }>();

  // Charger les données liées quand les CVP changent
  $: if (cvps && cvps.length > 0 && !loadingRelatedData && !relatedDataLoaded) {
    loadRelatedData();
  }

  // Réinitialiser le flag quand la liste des CVP change (nouveau chargement)
  $: {
    const currentCvpIds = cvps?.map((c) => c.id).join(",") || "";
    if (currentCvpIds !== lastCvpIds) {
      lastCvpIds = currentCvpIds;
      relatedDataLoaded = false;
      packagedOfferings = [];
    }
  }

  let lastCvpIds: string = "";

  // Fonction pour charger les données liées (offres packagées)
  async function loadRelatedData(): Promise<void> {
    if (!cvps || cvps.length === 0) {
      packagedOfferings = [];
      relatedDataLoaded = true;
      return;
    }

    if (loadingRelatedData) {
      return;
    }

    try {
      loadingRelatedData = true;

      // Collecter tous les IDs des offres packagées nécessaires
      const neededOfferingIds = new Set<string>();

      cvps.forEach((cvp) => {
        if (cvp.packagedOfferingId) {
          neededOfferingIds.add(cvp.packagedOfferingId);
        }
      });

      // Réinitialiser les offres packagées
      packagedOfferings = [];

      // Charger les offres packagées par batch
      if (neededOfferingIds.size > 0) {
        const offeringResponse =
          await packagedOfferingsService.getPackagedOfferingsByIds(
            Array.from(neededOfferingIds),
          );

        if (offeringResponse.success && offeringResponse.data) {
          packagedOfferings = offeringResponse.data;
        } else {
          console.error('Erreur lors du chargement des offres packagées');
        }
      }

      relatedDataLoaded = true;
    } catch (error) {
      console.error('Erreur lors du chargement des données liées:', error);
      packagedOfferings = [];
      relatedDataLoaded = true;
    } finally {
      loadingRelatedData = false;
    }
  }

  // Fonction pour obtenir une offre packagée par ID
  function getPackagedOffering(id: string): PackagedOffering | null {
    return packagedOfferings.find((offering) => offering.id === id) || null;
  }

  // Gestion de la sélection
  function handleSelectAll(event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target.checked) {
      selectedItems = new Set(cvps.map((cvp) => cvp.id));
    } else {
      selectedItems = new Set();
    }
  }

  function handleSelectItem(id: string): void {
    if (selectedItems.has(id)) {
      selectedItems.delete(id);
    } else {
      selectedItems.add(id);
    }
    selectedItems = selectedItems;
  }

  // Actions sur les éléments
  function handleEdit(cvp: CVP): void {
    dispatch("edit", { cvp });
  }

  function handleView(cvp: CVP): void {
    dispatch("view", { cvp });
  }

  function handleDelete(cvp: CVP): void {
    itemToDelete = cvp;
    showDeleteModal = true;
  }

  async function confirmDelete(): Promise<void> {
    if (!itemToDelete) return;

    const cvpToDelete = itemToDelete;

    try {
      await cvpActions.deleteCVP(itemToDelete.id);
      showDeleteModal = false;
      itemToDelete = null;
      dispatch("delete", { cvp: cvpToDelete });
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      alert(
        $_("domains.cvp.messages.deleteError") ||
          "Erreur lors de la suppression de la CVP.",
      );
    }
  }

  function cancelDelete(): void {
    showDeleteModal = false;
    itemToDelete = null;
  }

  // Utilitaires d'affichage
  function getStatusLabel(status: CVPStatus): string {
    const statusConfig = CVP_STATUSES.find((s) => s.value === status);
    return statusConfig?.label || status;
  }

  function getStatusBadgeClass(status: CVPStatus): string {
    const statusConfig = CVP_STATUSES.find((s) => s.value === status);
    switch (statusConfig?.color) {
      case "green":
        return "badge-success";
      case "orange":
        return "badge-warning";
      case "red":
        return "badge-error";
      case "gray":
        return "badge-ghost";
      default:
        return "badge-neutral";
    }
  }

  function formatDate(dateString: string | undefined): string {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("fr-FR");
  }

  // Réactivité - récupérer les données du store
  $: cvps = $cvpStore.items;
  $: loading = $cvpStore.loading;
  $: error = $cvpStore.error;

  export const className: string = "";
</script>

<div class="card bg-base-100 shadow">
  <div class="card-body">
    <!-- État de chargement -->
    {#if loading}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">
          {$_("domains.cvp.messages.loadingCvps")}
        </p>
      </div>
    {:else if error}
      <div class="alert alert-error">
        <Icon name="error" size="lg" />
        <div>
          <h3 class="font-bold">{$_("domains.cvp.messages.loadingError")}</h3>
          <div class="text-xs">{error}</div>
        </div>
      </div>
    {:else if !cvps || cvps.length === 0}
      <div class="hero min-h-96">
        <div class="hero-content text-center">
          <div class="max-w-md">
            <Icon
              name="star"
              size="xl"
              className="mx-auto text-base-content/30"
            />
            <h1 class="text-2xl font-bold">
              {$_("domains.cvp.messages.noCvps")}
            </h1>
            <p class="py-6 text-base-content/70">
              {$_("domains.cvp.messages.createFirstCvp") ||
                t(
                  "actions.commencezParCreerVotrePremiereCustomerValueProposition",
                )}
            </p>
            <a href="/dashboard/cvp/create" class="btn btn-primary">
              <Icon name="plus" size="sm" />
              {$_("domains.cvp.create.title")}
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
              <th>{$_("domains.cvp.table.title")}</th>
              <th>{$_("domains.cvp.table.status")}</th>
              <th>{$_("domains.cvp.table.packagedOffering")}</th>
              <th>{$_("domains.cvp.table.createdAt")}</th>
              <th>{$_("domains.cvp.table.updatedAt")}</th>
              <th>{$_("domains.cvp.table.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {#each cvps as cvp (cvp.id)}
              <tr class="hover:bg-base-200">
                <td>
                  <div>
                    <a
                      href="/dashboard/cvp/{cvp.id}"
                      class="font-bold text-primary hover:text-primary-focus hover:underline"
                    >
                      {cvp.title}
                    </a>
                    <div class="text-sm opacity-70">
                      {$_("domains.cvp.table.id")}: {cvp.id.substring(0, 8)}...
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
                    {@const offering = getPackagedOffering(
                      cvp.packagedOfferingId,
                    )}
                    {#if offering}
                      <div class="max-w-xs">
                        <div class="font-medium">{offering.name}</div>
                        <div class="text-sm opacity-70">
                          {offering.category}
                        </div>
                      </div>
                    {:else if loadingRelatedData}
                      <div class="flex items-center gap-2">
                        <span class="loading loading-spinner loading-xs"></span>
                        <span class="text-sm opacity-70"
                          >{$_("domains.cvp.table.loading")}</span
                        >
                      </div>
                    {:else}
                      <span class="text-error text-sm"
                        >Offre {cvp.packagedOfferingId} ({$_(
                          "domains.cvp.table.notFound",
                        )})</span
                      >
                    {/if}
                  {:else}
                    <span class="text-gray-400"
                      >{$_("domains.cvp.table.none")}</span
                    >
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
                      on:click={() => handleEdit(cvp)}
                      title={$_("common.actions.edit")}
                      aria-label="Modifier {cvp.title}"
                    >
                      <Icon name="pencil" size="sm" />
                    </button>
                    <button
                      class="btn btn-ghost btn-xs text-error"
                      on:click={() => handleDelete(cvp)}
                      title={$_("common.actions.delete")}
                      aria-label="Supprimer {cvp.title}"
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
{#if showDeleteModal && itemToDelete}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg">{$_("domains.cvp.deleteModal.title")}</h3>
      <p class="py-4">
        {$_("domains.cvp.deleteModal.message").replace(
          "{title}",
          itemToDelete.title,
        )}
      </p>
      <p class="text-error text-sm">{$_("domains.cvp.deleteModal.warning")}</p>
      <div class="modal-action">
        <button
          class="btn btn-outline"
          on:click={cancelDelete}
          aria-label={$_("domains.cvp.deleteModal.cancel")}
        >
          {$_("domains.cvp.deleteModal.cancel")}
        </button>
        <button
          class="btn btn-error"
          on:click={confirmDelete}
          aria-label={$_("domains.cvp.deleteModal.confirm")}
        >
          {$_("domains.cvp.deleteModal.confirm")}
        </button>
      </div>
    </div>
  </div>
{/if}
