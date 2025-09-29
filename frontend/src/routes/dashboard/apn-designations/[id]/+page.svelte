<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import type { APNDesignation } from "$lib/types/domains.types";
  import {
    selectedApnDesignation,
    apnDesignationsActions,
    apnDesignationsOperations,
  } from "$lib/stores/apn-designations";
  import {
    APN_DESIGNATION_TYPES,
    APN_DESIGNATION_STATUSES,
  } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createDetailActions } from "$lib/components/ui/ActionBar/contexts";
  import { logger } from "$lib/utils/logger";
  import { t, _ } from "$lib/i18n";

  // État local
  let designation: APNDesignation | null = null;
  let loading: boolean = true;
  let error: string | null = null;

  // Variable declarations
  let designationId: string;
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // ID de la désignation depuis l'URL
  $: designationId = $page.params.id;

  // Réactivité aux stores
  $: designation = $selectedApnDesignation;
  $: deleting = $apnDesignationsOperations.deleting;

  // Charger la désignation au montage
  onMount(async () => {
    if (designationId) {
      await loadDesignation(designationId);
    }
  });

  // Recharger les données quand l'ID change (navigation)
  $: if (designationId) {
    logger.debug($t("states.rechargementDeLaDesignation"), { designationId });
    loadDesignation(designationId);
  }

  // Nettoyer au démontage
  onDestroy(() => {
    selectedApnDesignation.set(null);
  });

  // Charger une désignation spécifique
  async function loadDesignation(...args: any[]): Promise<void> {
    try {
      loading = true;
      error = null;
      await apnDesignationsActions.loadApnDesignation(designationId);
    } catch (err) {
      logger.error($t("states.erreurChargementDesignation"), err);
      error =
        err instanceof Error
          ? err.message
          : $t("states.erreurLorsDuChargementDeLaDesignation");
    } finally {
      loading = false;
    }
  }

  // Actions
  const handleBack = () => {
    goto("/dashboard/apn-designations");
  };

  const handleEdit = () => {
    if (designation) {
      goto(`/dashboard/apn-designations/${designation.id}/edit`);
    }
  };

  // État de chargement pour la suppression
  let deleteLoading: boolean = false;

  const handleDelete = async () => {
    if (!designation) return;

    const confirmed = confirm(
      $_("domains.apnDesignations.messages.deleteConfirmWithName", {
        values: { name: designation.nom },
      }),
    );

    if (confirmed) {
      deleteLoading = true;
      try {
        await apnDesignationsActions.deleteApnDesignation(designation.id);
        goto("/dashboard/apn-designations");
      } catch (err) {
        logger.error($t("states.erreurSuppression"), err);
        error =
          err instanceof Error ? err.message : $_("common.states.deleteError");
      } finally {
        deleteLoading = false;
      }
    }
  };

  // Configuration des actions pour le contexte détails
  $: actions = createDetailActions(handleBack, handleEdit, handleDelete, {
    deleteLoading,
  });

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
    {
      label: $_("domains.apnDesignations.title"),
      href: "/dashboard/apn-designations",
    },
    {
      label: designation ? designation.nom : $_("common.detail"),
    },
  ];

  // Utilitaires d'affichage
  function getStatusLabel(status: string): string {
    // Utiliser les clés de traduction au lieu des labels en dur
    const statusKeyMap: Record<string, string> = {
      "à démarrer": "domains.apnDesignations.status.pending",
      "en cours": "domains.apnDesignations.status.active",
      soumise: "domains.apnDesignations.status.submitted",
      passée: "domains.apnDesignations.status.expired",
      archivée: "domains.apnDesignations.status.suspended",
    };

    const translationKey = statusKeyMap[status];
    return translationKey ? $_(translationKey) : status;
  }

  function getStatusBadgeClass(status: string): string {
    const statusConfig = APN_DESIGNATION_STATUSES.find(
      (s) => s.value === status,
    );
    const color = statusConfig?.color || "gray";

    const colorMap: Record<string, string> = {
      gray: "alert-info",
      blue: "alert-info",
      yellow: "alert-warning",
      green: "alert-success",
      red: "alert-error",
    };

    return colorMap[color] || "alert-info";
  }

  function getTypeLabel(type: string): string {
    // Utiliser les clés de traduction au lieu des labels en dur
    const typeKeyMap: Record<string, string> = {
      consulting: "domains.apnDesignations.types.consulting",
      technology: "domains.apnDesignations.types.technology",
      training: "domains.apnDesignations.types.training",
      support: "domains.apnDesignations.types.support",
      reseller: "domains.apnDesignations.types.reseller",
      distributor: "domains.apnDesignations.types.distributor",
    };

    const translationKey = typeKeyMap[type];
    return translationKey ? $_(translationKey) : type;
  }

  function formatDate(dateString?: string): string {
    try {
      if (!dateString) return $t("common.forms.noDate");
      return new Date(dateString).toLocaleDateString();
    } catch (error) {
      return $t("common.forms.invalidDate");
    }
  }
</script>

<svelte:head>
  <title>
    {designation
      ? `${designation.nom} - ${$_("domains.apnDesignations.title")}`
      : $_("domains.apnDesignations.details.title")} - Partner Alliance Suite on
    AWS
  </title>
  <meta
    name="description"
    content={$_("domains.apnDesignations.details.title")}
  />
</svelte:head>

<PageHeader
  title={$_("domains.apnDesignations.details.title")}
  {actions}
  {breadcrumbItems}
/>

<main>
  <!-- Main Content -->
  {#if loading}
    <div class="flex flex-col items-center justify-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
      <p class="mt-4 text-base-content/70">
        {$_("domains.apnDesignations.details.loading")}
      </p>
    </div>
  {:else if error}
    <div class="error-container">
      <div class="alert alert-error">
        <div>
          <h3>{$_("common.states.loadingError")}</h3>
          <p>{error}</p>
        </div>
      </div>
      <div class="error-actions">
        <button
          class="btn btn-outline"
          on:click={handleBack}
          aria-label={$_("common.actions.backToList")}
        >
          <Icon name="arrow-left" size="sm" />
          {$_("common.actions.backToList")}
        </button>
        <button
          class="btn btn-primary"
          on:click={() => loadDesignation(designationId)}
          aria-label={$_("common.actions.retry")}
        >
          {$_("common.actions.retry")}
        </button>
      </div>
    </div>
  {:else if designation}
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <!-- Header avec icône et informations principales -->
      <div class="flex mx-auto w-1/3">
        <div class="avatar bg-primary rounded text-white mr-8 shadow-sm">
          <div class="p-8">
            <Icon name="shield-check" size="xl" />
          </div>
        </div>

        <div class="grow">
          <h2 class="card-title">{designation.nom}</h2>
          <p class="text-base-content/70">{getTypeLabel(designation.type)}</p>
          <p class="text-sm text-base-content/50">{designation.designation}</p>
        </div>
      </div>

      <!-- Statut de la désignation -->
      <div
        role="alert"
        class="mt-8 mx-auto w-1/3 alert {getStatusBadgeClass(
          designation.statut,
        )}"
      >
        <span>{getStatusLabel(designation.statut)}</span>
      </div>

      <!-- Informations de base -->
      <div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
        <div class="card-body">
          <h3 class="card-title">
            {$_("domains.apnDesignations.details.generalInfo")}
          </h3>
          <div class="overflow-x-auto">
            <table class="table table-sm border-1 border-primary/10">
              <tbody>
                <tr>
                  <td class="w-1/3"></td>
                  <td class="font-medium">{designation.nom}</td>
                </tr>
                <tr>
                  <td>{$_("common.fields.type")}</td>
                  <td>{getTypeLabel(designation.type)}</td>
                </tr>
                <tr>
                  <td>{$_("common.fields.designation")}</td>
                  <td>{designation.designation}</td>
                </tr>
                <tr>
                  <td></td>
                  <td>
                    <div
                      class="badge {getStatusBadgeClass(
                        designation.statut,
                      ).replace('alert-', 'badge-')} badge-sm"
                    >
                      {getStatusLabel(designation.statut)}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Dates importantes -->
      <div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
        <div class="card-body">
          <h3 class="card-title">
            {$_("domains.apnDesignations.details.importantDates")}
          </h3>
          <div class="overflow-x-auto">
            <table class="table table-sm border-1 border-primary/10">
              <tbody>
                <tr>
                  <td class="w-1/3"
                    >{$_("domains.apnDesignations.details.obtentionDate")}</td
                  >
                  <td>
                    {#if designation.dateObtention}
                      <span class="font-medium"
                        >{formatDate(designation.dateObtention)}</span
                      >
                    {:else}
                      <span class="text-base-content/50"></span>
                    {/if}
                  </td>
                </tr>
                <tr>
                  <td>{$_("domains.apnDesignations.details.renewalDate")}</td>
                  <td>
                    {#if designation.dateRenouvellement}
                      <span class="font-medium"
                        >{formatDate(designation.dateRenouvellement)}</span
                      >
                    {:else}
                      <span class="text-base-content/50"></span>
                    {/if}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Informations système -->
      <div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
        <div class="card-body">
          <h3 class="card-title">
            {$_("domains.apnDesignations.details.systemInfo")}
          </h3>
          <div class="overflow-x-auto">
            <table class="table table-sm border-1 border-primary/10">
              <tbody>
                <tr>
                  <td class="w-1/3">{$_("common.fields.id")}</td>
                  <td>
                    <div class="font-mono text-xs p-2 bg-base-200 rounded">
                      {designation.id}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td>{$_("common.fields.createdAt")}</td>
                  <td>{formatDate(designation.createdAt)}</td>
                </tr>
                {#if designation.updatedAt !== designation.createdAt}
                  <tr>
                    <td>{$_("common.fields.updatedAt")}</td>
                    <td>{formatDate(designation.updatedAt)}</td>
                  </tr>
                {/if}
                {#if designation.createdBy}
                  <tr>
                    <td>{$_("common.fields.createdBy")}</td>
                    <td>{designation.createdBy}</td>
                  </tr>
                {/if}
                {#if designation.updatedBy && designation.updatedBy !== designation.createdBy}
                  <tr>
                    <td>{$_("common.fields.updatedBy")}</td>
                    <td>{designation.updatedBy}</td>
                  </tr>
                {/if}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  {:else}
    <div class="not-found-container">
      <div class="not-found-content">
        <div class="not-found-icon">
          <Icon name="document-missing" />
        </div>
        <h3>{$_("domains.apnDesignations.details.notFound")}</h3>
        <p>{$_("domains.apnDesignations.details.notFoundDescription")}</p>
        <button
          class="btn btn-primary"
          on:click={handleBack}
          aria-label={$_("common.actions.backToList")}
        >
          {$_("common.actions.backToList")}
        </button>
      </div>
    </div>
  {/if}
</main>

<!-- Tous les styles sont maintenant remplacés par les classes Tailwind dans le template -->
