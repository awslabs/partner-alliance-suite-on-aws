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
  import { t } from "$lib/i18n";
    import { _ } from "svelte-i18n";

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
      `Êtes-vous sûr de vouloir supprimer la désignation "${designation.nom}" ?`,
    );

    if (confirmed) {
      deleteLoading = true;
      try {
        await apnDesignationsActions.deleteApnDesignation(designation.id);
        goto("/dashboard/apn-designations");
      } catch (err) {
        logger.error($t("states.erreurSuppression"), err);
        error =
          err instanceof Error ? err.message : $_("domains.apnDesignations.general.erreurLorsDeLaSuppression");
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
      label: $t("common.designationsApn"),
      href: "/dashboard/apn-designations",
    },
    {
      label: designation ? designation.nom : $t("common.detail"),
    },
  ];

  // Utilitaires d'affichage
  function getStatusLabel(status: string): string {
    const statusConfig = APN_DESIGNATION_STATUSES.find(
      (s) => s.value === status,
    );
    return statusConfig?.label || status;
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
    const typeConfig = APN_DESIGNATION_TYPES.find((t) => t.value === type);
    return typeConfig?.label || type;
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
    {designation ? `${designation.nom} - Désignations APN` : "Désignation APN"} -
    Partner Alliance Suite on AWS
  </title>
  <meta
    name="description"
    content={$t("common.detailsDUneDesignationAwsPartnerNetwork")}
  />
</svelte:head>

<PageHeader
  title={$t("common.detailsDeLaDesignationApn")}
  {actions}
  {breadcrumbItems}
/>

<main>
  <!-- Main Content -->
  {#if loading}
    <div class="flex flex-col items-center justify-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
      <p class="mt-4 text-base-content/70">
        Chargement de la désignation APN...
      </p>
    </div>
  {:else if error}
    <div class="error-container">
      <div class="alert alert-error">
        <div>
          <h3>Erreur de chargement</h3>
          <p>{error}</p>
        </div>
      </div>
      <div class="error-actions">
        <button
          class="btn btn-outline"
          on:click={handleBack}
          aria-label=$_("domains.apnDesignations.general.retourLaListe")
        >
          <Icon name="arrow-left" size="sm" />
          Retour à la liste
        </button>
        <button
          class="btn btn-primary"
          on:click={() => loadDesignation(designationId)}
          aria-label=$_("domains.apnDesignations.general.rEssayer")
        >
          Réessayer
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
        <div class="justify-end flex gap-2">
          <div class="badge badge-secondary">
            {getStatusLabel(designation.statut)}
          </div>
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
          <h3 class="card-title">Informations générales</h3>
          <div class="overflow-x-auto">
            <table class="table table-sm border-1 border-primary/10">
              <tbody>
                <tr>
                  <td class="w-1/3"></td>
                  <td class="font-medium">{designation.nom}</td>
                </tr>
                <tr>
                  <td>Type</td>
                  <td>{getTypeLabel(designation.type)}</td>
                </tr>
                <tr>
                  <td>Désignation</td>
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
          <h3 class="card-title">Dates importantes</h3>
          <div class="overflow-x-auto">
            <table class="table table-sm border-1 border-primary/10">
              <tbody>
                <tr>
                  <td class="w-1/3">Date d'obtention</td>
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
                  <td>Date de renouvellement</td>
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
          <h3 class="card-title">Informations système</h3>
          <div class="overflow-x-auto">
            <table class="table table-sm border-1 border-primary/10">
              <tbody>
                <tr>
                  <td class="w-1/3">ID</td>
                  <td>
                    <div class="font-mono text-xs p-2 bg-base-200 rounded">
                      {designation.id}
                    </div>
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
                {#if designation.createdBy}
                  <tr>
                    <td>Créé par</td>
                    <td>{designation.createdBy}</td>
                  </tr>
                {/if}
                {#if designation.updatedBy && designation.updatedBy !== designation.createdBy}
                  <tr>
                    <td>Modifié par</td>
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
        <h3>Désignation APN non trouvée</h3>
        <p>La désignation APN demandée n'existe pas ou a été supprimée.</p>
        <button
          class="btn btn-primary"
          on:click={handleBack}
          aria-label=$_("domains.apnDesignations.general.retourLaListe")
        >
          Retour à la liste
        </button>
      </div>
    </div>
  {/if}
</main>

<!-- Tous les styles sont maintenant remplacés par les classes Tailwind dans le template -->
