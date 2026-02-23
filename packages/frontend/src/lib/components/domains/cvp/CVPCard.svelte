<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { CVP, PackagedOffering } from "$lib/types/domains.types";
  import { CVP_STATUSES } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";

  const dispatch = createEventDispatcher();

  // Props
  export let cvp: CVP;
  export let packagedOffering: PackagedOffering | null = null;
  export let loadingOffering: boolean = false;
  export let showActions: boolean = true;

  const handleEdit = () => {
    dispatch("edit", cvp.id);
  };

  const handleDelete = () => {
    dispatch("delete", { id: cvp.id, name: cvp.title });
  };

  const getStatusBadgeClass = (status: string) => {
    const statusConfig = CVP_STATUSES.find(s => s.value === status);
    switch (statusConfig?.color) {
      case 'green': return 'alert-success';
      case 'orange': return 'alert-warning';
      case 'red': return 'alert-error';
      case 'gray': return 'alert-info';
      default: return 'alert-info';
    }
  };

  const getStatusLabel = (status: string) => {
    const statusConfig = CVP_STATUSES.find(s => s.value === status);
    return statusConfig?.label || status;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };




  // Auto-generated variable declarations to fix TypeScript errors
  let error: string | null = null;
</script>

<!-- Header avec icône et informations principales -->
<div class="flex mx-auto w-1/3">
  <div class="avatar bg-accent rounded text-white mr-8 shadow-sm">
    <div class="p-8">
      <Icon name="star" size="xl" />
    </div>
  </div>

  <div class="grow">
    <h2 class="card-title">{cvp.title}</h2>
    <p class="industry">Customer Value Proposition</p>
  </div>
</div>

<!-- Statut de la CVP -->
<div role="alert" class="mt-8 mx-auto w-1/3 alert {getStatusBadgeClass(cvp.status)}">
  <span>{getStatusLabel(cvp.status)}</span>
</div>

<!-- Informations de la CVP -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Informations de la CVP</h3>

    <div class="overflow-x-auto">
      <table class="table table-sm border-1 border-primary/10">
        <tbody>
          {#if cvp.packagedOfferingId}
            <tr>
              <td class="w-1/3">Offre Packagée</td>
              <td>
                {#if loadingOffering}
                  <div class="flex items-center gap-2">
                    <span class="loading loading-spinner loading-xs"></span>
                    <span class="text-sm opacity-70"></span>
                  </div>
                {:else if packagedOffering}
                  <div>
                    <div class="font-medium">{packagedOffering.name}</div>
                    <div class="text-sm opacity-70">{packagedOffering.category}</div>
                  </div>
                {:else}
                  <span class="text-error text-sm">Offre {cvp.packagedOfferingId} (introuvable)</span>
                {/if}
              </td>
            </tr>
          {/if}
          <tr>
            <td class="w-1/3">Date de création</td>
            <td>{formatDate(cvp.createdAt)}</td>
          </tr>
          {#if cvp.updatedAt !== cvp.createdAt}
            <tr>
              <td>Date de modification</td>
              <td>{formatDate(cvp.updatedAt)}</td>
            </tr>
          {/if}
        </tbody>
      </table>
    </div>
  </div>
</div>

<!-- Actions -->
{#if showActions}
  <div class="mt-8 mx-auto w-1/3">
    <div class="flex justify-end gap-2">
      <button class="btn btn-sm btn-outline btn-primary" on:click={handleEdit} aria-label="Action">
        <Icon name="edit" />
        Modifier
      </button>

      <button class="btn btn-sm btn-outline btn-error" on:click={handleDelete} aria-label="Action">
        <Icon name="trash" />
        Supprimer
      </button>
    </div>
  </div>
{/if}