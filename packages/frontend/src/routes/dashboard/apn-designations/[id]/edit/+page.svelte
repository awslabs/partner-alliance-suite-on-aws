<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import type {
    APNDesignation,
    CreateAPNDesignationRequest,
    UpdateAPNDesignationRequest,
  } from "$lib/types/domains.types";
  import {
    selectedApnDesignation,
    apnDesignationsActions,
    apnDesignationsOperations,
  } from "$lib/stores/apn-designations";
  import ApnDesignationForm from "$lib/components/domains/apn-designations/ApnDesignationForm.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createEditActions } from "$lib/components/ui/ActionBar/contexts";
  import { logger } from "$lib/utils/logger";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _ } from "$lib/i18n";

  // Declare variables first
  let designationId: string;
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // ID de la désignation depuis l'URL
  $: designationId = $page.params.id;

  let saveLoading: boolean = false;
  let loading: boolean = false;
  let error: string | null = null;
  let formRef: ApnDesignationForm;

  onMount(() => {
    if (designationId) {
      loadDesignation(designationId);
    }
  });

  // Recharger les données quand l'ID change (navigation)
  $: if (designationId) {
    logger.debug($_("common.states.rechargementDeLaDesignation"), { designationId });
    loadDesignation(designationId);
  }

  // Fonction pour charger une désignation avec gestion des états
  const loadDesignation = async (id: string) => {
    try {
      loading = true;
      error = null;
      await apnDesignationsActions.loadApnDesignation(id);
    } catch (err: any) {
      logger.error($_("common.states.erreurChargementDesignation"), err);
      error = err.message || $_("common.states.erreurLorsDuChargementDeLaDesignation");
    } finally {
      loading = false;
    }
  };

  // Nettoyer au démontage
  onDestroy(() => {
    selectedApnDesignation.set(null);
  });

  const handleSave = async () => {
    if (formRef) {
      formRef.submitForm();
    }
  };

  const handleCancel = () => {
    if ($selectedApnDesignation) {
      goto(`/dashboard/apn-designations/${$selectedApnDesignation.id}`);
    } else {
      goto("/dashboard/apn-designations");
    }
  };

  const handleUpdate = async (
    event: CustomEvent<{
      data: CreateAPNDesignationRequest | UpdateAPNDesignationRequest;
    }>,
  ) => {
    if (!designationId) return;

    saveLoading = true;

    try {
      logger.debug($_("common.miseAJourDeLaDesignation"), {
        designationId,
        data: event.detail.data,
      });

      // En mode édition, on sait que c'est un UpdateAPNDesignationRequest
      const updateData = event.detail.data as UpdateAPNDesignationRequest;
      const updatedDesignation =
        await apnDesignationsActions.updateApnDesignation(
          designationId,
          updateData,
        );

      logger.debug($_("common.designationMiseAJour"), { updatedDesignation });

      if (updatedDesignation) {
        // Recharger la désignation pour s'assurer d'avoir les dernières données
        await apnDesignationsActions.loadApnDesignation(updatedDesignation.id);

        // Rediriger vers la page de détail
        goto(`/dashboard/apn-designations/${updatedDesignation.id}`);
      }
    } catch (err: any) {
      logger.error($_("common.states.erreurMiseAJour"), err);
      // L'erreur sera gérée par le store
    } finally {
      saveLoading = false;
    }
  };

  // Configuration des actions pour le contexte édition
  $: actions = createEditActions(handleCancel, handleSave, { saveLoading });

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
    {
      label: $_("domains.apnDesignations.title"),
      href: "/dashboard/apn-designations",
    },
    ...($selectedApnDesignation
      ? [
          {
            label: $selectedApnDesignation.nom,
            href: `/dashboard/apn-designations/${$selectedApnDesignation.id}`,
          },
        ]
      : []),
    { label: $_("common.actions.edit") },
  ];

  // Auto-generated variable declarations to fix TypeScript errors
  let designation: any = null;
</script>

<svelte:head>
  <title>
    {$selectedApnDesignation
      ? $_("domains.apnDesignations.edit.modifyDesignation", { values: { name: $selectedApnDesignation.nom } })
      : $_("domains.apnDesignations.edit.title")} - Partner Alliance Suite on AWS
  </title>
  <meta
    name="description"
    content={$_("domains.apnDesignations.edit.subtitle")}
  />
</svelte:head>

<PageHeader
  title={$selectedApnDesignation
    ? $_("domains.apnDesignations.edit.modifyDesignation", { values: { name: $selectedApnDesignation.nom } })
    : $_("domains.apnDesignations.edit.title")}
  subtitle={$_("domains.apnDesignations.edit.subtitle")}
  {actions}
  {breadcrumbItems}
/>

<div class="page-container">
  <!-- Main Content -->
  <div class="page-content">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {#if loading && !$selectedApnDesignation}
        <div class="flex flex-col items-center justify-center py-12">
          <span class="loading loading-spinner loading-lg"></span>
          <p class="mt-4 text-base-content/70">
            {$_("domains.apnDesignations.edit.loading")}
          </p>
        </div>
      {:else if error}
        <div class="alert alert-error max-w-2xl mx-auto mt-8">
          <Icon name="error" size="lg" />
          <div>
            <h3 class="font-bold">{$_("common.states.loadingError")}</h3>
            <div class="text-xs">{error}</div>
          </div>
        </div>
      {:else if $selectedApnDesignation}
        <div class="form-container">
          <ApnDesignationForm
            bind:this={formRef}
            designation={$selectedApnDesignation}
            loading={saveLoading}
            showActions={false}
            on:submit={handleUpdate}
            on:cancel={handleCancel}
          />
        </div>
      {:else}
        <div class="alert alert-warning max-w-2xl mx-auto mt-8">
          <Icon name="error" size="lg" />
          <div>
            <h3 class="font-bold">{$_("domains.apnDesignations.edit.notFound")}</h3>
            <div class="text-xs">
              {$_("domains.apnDesignations.edit.notFoundDescription")}
            </div>
          </div>
        </div>
      {/if}
    </div>
  </div>
</div>

<!-- Tous les styles sont maintenant remplacés par les classes Tailwind dans le template -->

<style>
  .page-container {
    min-height: 100vh;
    background: #f9fafb;
  }

  .page-content {
    padding: 2rem 0;
  }

  .form-container {
    max-width: 900px;
    margin: 0 auto;
  }

  /* Responsive */
  @media (max-width: 768px) {
    .page-content {
      padding: 1rem 0;
    }

    .form-container {
      padding: 0 1rem;
    }
  }
</style>
