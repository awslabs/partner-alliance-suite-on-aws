<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";
  import type {
    APNDesignation,
    CustomerReference,
    PackagedOffering,
  } from "$lib/types/domains.types";
  import { APN_DESIGNATION_STATUSES } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { customerReferencesService } from "$lib/services/customer-references.service";
  import { packagedOfferingsService } from "$lib/services/packaged-offerings.service";
  import { _, t } from "$lib/i18n";

  const dispatch = createEventDispatcher();

  // Props
  export let designation: APNDesignation;
  export let showActions: boolean = true;

  // Variables pour les données liées
  let customerReferences: CustomerReference[] = [];
  let packagedOffering: PackagedOffering | null = null;
  let loadingReferences: boolean = false;
  let loadingOffering: boolean = false;

  const handleEdit = () => {
    dispatch("edit", designation.id);
  };

  const handleDelete = () => {
    dispatch("delete", { id: designation.id, name: designation.nom });
  };

  // Charger les données liées au montage
  onMount(async () => {
    await Promise.all([loadCustomerReferences(), loadPackagedOffering()]);
  });

  const loadCustomerReferences = async () => {
    if (
      !designation.customerReferenceIds ||
      designation.customerReferenceIds.length === 0
    )
      return;

    try {
      loadingReferences = true;
      const allReferences =
        await customerReferencesService.getCustomerReferences({ limit: 100 });
      const allReferencesData =
        allReferences.data || (allReferences as any).items || [];

      customerReferences = allReferencesData.filter((ref: CustomerReference) =>
        designation.customerReferenceIds.includes(ref.id),
      );
    } catch (error) {
      customerReferences = [];
    } finally {
      loadingReferences = false;
    }
  };

  const loadPackagedOffering = async () => {
    if (!designation.packagedOfferingId) return;

    try {
      loadingOffering = true;
      const response = await packagedOfferingsService.getPackagedOffering(
        designation.packagedOfferingId,
      );
      packagedOffering = response.data || null;
    } catch (error) {
      packagedOffering = null;
    } finally {
      loadingOffering = false;
    }
  };

  const getStatusBadgeClass = (status: string) => {
    const statusConfig = APN_DESIGNATION_STATUSES.find(
      (s) => s.value === status,
    );
    const color = statusConfig?.color || "gray";

    switch (color) {
      case "green":
        return "alert-success";
      case "red":
        return "alert-error";
      case "yellow":
        return "alert-warning";
      case "blue":
        return "alert-info";
      case "gray":
      default:
        return "alert-neutral";
    }
  };

  const getStatusLabel = (status: string) => {
    const statusConfig = APN_DESIGNATION_STATUSES.find(
      (s) => s.value === status,
    );
    return statusConfig?.label || status;
  };

  const getStatusBadgeClassSmall = (status: string) => {
    const statusConfig = APN_DESIGNATION_STATUSES.find(
      (s) => s.value === status,
    );
    const color = statusConfig?.color || "gray";

    const colorMap: Record<string, string> = {
      gray: "badge-neutral",
      blue: "badge-info",
      yellow: "badge-warning",
      green: "badge-success",
      red: "badge-error",
    };

    return colorMap[color] || "badge-neutral";
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const isExpiringSoon = (expirationDate?: string) => {
    if (!expirationDate) return false;
    const expDate = new Date(expirationDate);
    const now = new Date();
    const diffTime = expDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 30 && diffDays > 0;
  };

  const getValidationStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      completed: $t("common.states.completed"),
      "in-progress": $t("common.states.inProgress"),
      pending: $t("common.states.pending"),
    };
    return labels[status] || status;
  };

  const getValidationStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return "badge-success";
      case "in-progress":
        return "badge-warning";
      case "pending":
        return "badge-error";
      default:
        return "badge-ghost";
    }
  };
</script>

<!-- Header avec icône et informations principales -->
<div class="flex mx-auto w-1/3">
  <div class="avatar bg-accent rounded text-white mr-8 shadow-sm">
    <div class="p-8">
      <Icon name="badge-check" size="xl" />
    </div>
  </div>

  <div class="grow">
    <h2 class="card-title">{designation.nom}</h2>
    <p class="text-base-content/70">{designation.type}</p>
    <p class="text-sm text-base-content/50">{designation.designation}</p>
  </div>
  <div class="justify-end flex gap-2">
    <div class="badge {getStatusBadgeClassSmall(designation.statut)}">
      {getStatusLabel(designation.statut)}
    </div>
    {#if designation.dateRenouvellement && isExpiringSoon(designation.dateRenouvellement)}
      <div class="badge badge-warning">Renouvellement proche</div>
    {/if}
  </div>
</div>

<!-- Statut de la désignation -->
<div
  role="alert"
  class="mt-8 mx-auto w-1/3 alert {getStatusBadgeClass(designation.statut)}"
>
  <span>{getStatusLabel(designation.statut)}</span>
  {#if designation.dateRenouvellement && isExpiringSoon(designation.dateRenouvellement)}
    <span class="text-sm"
      >• Renouvellement le {formatDate(designation.dateRenouvellement)}</span
    >
  {/if}
</div>

<!-- Informations générales -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Informations générales</h3>
    <div class="space-y-2">
      <div>
        <Icon name="badge-check" className="inline mr-2" />
        <strong>Type:</strong>
        {designation.type}
      </div>
      <div>
        <Icon name="category" className="inline mr-2" />
        <strong>Désignation:</strong>
        {designation.designation}
      </div>
      <div>
        <Icon name="flag" className="inline mr-2" />
        <strong>Statut:</strong>
        <span
          class="badge {getStatusBadgeClassSmall(
            designation.statut,
          )} badge-sm ml-1"
        >
          {getStatusLabel(designation.statut)}
        </span>
      </div>
    </div>
  </div>
</div>

<!-- Références clients -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">
      <Icon name="users" className="inline mr-2" />
      Références clients ({(designation.customerReferenceIds || []).length})
    </h3>

    {#if (designation.customerReferenceIds || []).length === 0}
      <div class="text-base-content/50 italic">
        Aucune référence client associée à cette désignation.
      </div>
    {:else if loadingReferences}
      <div class="flex items-center space-x-2">
        <span class="loading loading-spinner loading-sm"></span>
        <span>Chargement des références...</span>
      </div>
    {:else if customerReferences.length > 0}
      <div class="space-y-3">
        {#each customerReferences as reference}
          <div
            class="p-3 bg-base-200 rounded-lg hover:bg-base-300 transition-colors"
          >
            <div class="flex items-center justify-between">
              <div class="flex-1">
                <div class="font-medium">
                  {reference.clientName} - {reference.projectName}
                </div>
                <div class="text-sm text-gray-600">
                  {reference.industry} • {reference.region}
                </div>
                {#if reference.services.length > 0}
                  <div class="text-sm text-gray-500 mt-1">
                    Services: {reference.services
                      .slice(0, 3)
                      .join(", ")}{reference.services.length > 3 ? "..." : ""}
                  </div>
                {/if}
              </div>
              <div class="flex gap-2">
                <a
                  href="/dashboard/customer-references/{reference.id}"
                  class="btn btn-ghost btn-sm"
                  title={$t("common.voirLaReferenceClient")}
                >
                  <Icon name="eye" size="sm" />
                </a>
                <a
                  href="/dashboard/customer-references/{reference.id}/edit"
                  class="btn btn-ghost btn-sm"
                  title={$t("actions.modifierLaReferenceClient")}
                >
                  <Icon name="edit" size="sm" />
                </a>
              </div>
            </div>
          </div>
        {/each}
      </div>
    {:else}
      <div class="text-base-content/50 italic">
        Références clients non trouvées (IDs configurés mais données
        indisponibles)
      </div>
    {/if}
  </div>
</div>

<!-- Offre packagée associée -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">
      <Icon name="cube" className="inline mr-2" />
      Offre packagée associée
    </h3>

    {#if !designation.packagedOfferingId}
      <div class="text-base-content/50 italic">
        Aucune offre packagée associée à cette désignation.
      </div>
    {:else if loadingOffering}
      <div class="flex items-center space-x-2">
        <span class="loading loading-spinner loading-sm"></span>
        <span>Chargement de l'offre...</span>
      </div>
    {:else if packagedOffering}
      <div
        class="p-3 bg-base-200 rounded-lg hover:bg-base-300 transition-colors"
      >
        <div class="flex items-center justify-between">
          <div class="flex-1">
            <div class="font-medium">{packagedOffering.name}</div>
            <div class="text-sm text-gray-600">
              {packagedOffering.category} • {packagedOffering.status}
            </div>
            {#if packagedOffering.description}
              <div class="text-sm text-gray-500 mt-1">
                {packagedOffering.description.substring(
                  0,
                  100,
                )}{packagedOffering.description.length > 100 ? "..." : ""}
              </div>
            {/if}
            {#if packagedOffering.services.length > 0}
              <div class="text-sm text-gray-500 mt-1">
                Services AWS: {packagedOffering.services
                  .slice(0, 5)
                  .join(", ")}{packagedOffering.services.length > 5
                  ? "..."
                  : ""}
              </div>
            {/if}
          </div>
          <div class="flex gap-2">
            <a
              href="/dashboard/packaged-offerings/{packagedOffering.id}"
              class="btn btn-ghost btn-sm"
              title={$_("domains.apnDesignations.card.voirLOffrePackagE")}
            >
              <Icon name="eye" size="sm" />
            </a>
            <a
              href="/dashboard/packaged-offerings/{packagedOffering.id}/edit"
              class="btn btn-ghost btn-sm"
              title={$_("domains.apnDesignations.card.modifierLOffrePackagE")}
            >
              <Icon name="edit" size="sm" />
            </a>
          </div>
        </div>
      </div>
    {:else}
      <div class="text-base-content/50 italic">
        Offre packagée non trouvée (ID configuré : {designation.packagedOfferingId})
      </div>
    {/if}
  </div>
</div>

<!-- Informations détaillées -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Informations détaillées</h3>

    <div class="overflow-x-auto">
      <table class="table table-sm border-1 border-primary/10">
        <tbody>
          <tr>
            <td class="w-1/3">Type</td>
            <td>{designation.type}</td>
          </tr>
          <tr>
            <td>Désignation</td>
            <td>{designation.designation}</td>
          </tr>
          <tr>
            <td></td>
            <td>
              <span
                class="badge {getStatusBadgeClassSmall(
                  designation.statut,
                )} badge-sm"
              >
                {getStatusLabel(designation.statut)}
              </span>
            </td>
          </tr>
          {#if designation.dateObtention}
            <tr>
              <td>Date d'obtention</td>
              <td>{formatDate(designation.dateObtention)}</td>
            </tr>
          {/if}
          {#if designation.dateRenouvellement}
            <tr>
              <td>Date de renouvellement</td>
              <td
                class:text-warning={isExpiringSoon(
                  designation.dateRenouvellement,
                )}
              >
                {formatDate(designation.dateRenouvellement)}
                {#if isExpiringSoon(designation.dateRenouvellement)}
                  <span class="badge badge-warning badge-xs ml-2">Proche</span>
                {/if}
              </td>
            </tr>
          {/if}
          <tr>
            <td>{$t("common.referencesClients")}</td>
            <td>
              {(designation.customerReferenceIds || []).length} référence{(
                designation.customerReferenceIds || []
              ).length > 1
                ? "s"
                : ""}
            </td>
          </tr>
          <tr>
            <td>Offre packagée</td>
            <td>
              {designation?.packagedOfferingId
                ? $t("common.associee")
                : $t("states.aucune")}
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
        </tbody>
      </table>
    </div>
  </div>
</div>

<!-- Actions -->
{#if showActions}
  <div class="mt-8 mx-auto w-1/3">
    <div class="flex justify-end gap-2">
      <button class="btn btn-sm btn-outline btn-primary" on:click={handleEdit}>
        <Icon name="edit" />
        Modifier
      </button>

      <button class="btn btn-sm btn-outline btn-error" on:click={handleDelete}>
        <Icon name="trash" />
        Supprimer
      </button>
    </div>
  </div>
{/if}
