<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import CVPCard from "$lib/components/domains/cvp/CVPCard.svelte";
  import WorkingBackwards from "$lib/components/domains/working-backwards/WorkingBackwards.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createDetailActions } from "$lib/components/ui/ActionBar/contexts";
  import ActionBar from "$lib/components/ui/ActionBar/ActionBar.svelte";
  import type { ActionConfig } from "$lib/components/ui/ActionBar/types";
  import { WorkingBackwardsExportService } from "$lib/services/working-backwards-export.service";
  import {
    selectedCVP,
    cvpOperations,
    cvpStore,
    cvpActions,
  } from "$lib/stores/cvp";
  import { packagedOfferingsService } from "$lib/services/packaged-offerings.service";
  import {
    workingBackwardsActions,
    workingBackwardsStore,
  } from "$lib/stores/working-backwards";
  import type { PackagedOffering } from "$lib/types/domains.types";
  import { logger } from "$lib/utils/logger";
  import Icon from "$lib/components/ui/Icon.svelte";

  $: cvpId = $page.params.id;
  let packagedOffering: PackagedOffering | null = null;
  let loadingOffering = false;
  let loadedOfferingId: string | null = null;
  let exportLoading = false;
  let deleteAnalysisLoading = false;

  onMount(() => {
    if (cvpId) {
      cvpActions.loadCVP(cvpId);
    }
  });

  // Réinitialiser l'offre packagée quand la CVP change
  $: if (cvpId) {
    // Réinitialiser les données de l'offre packagée pour la nouvelle CVP
    packagedOffering = null;
    loadedOfferingId = null;
    loadingOffering = false;
  }

  // Charger l'offre packagée quand la CVP change (éviter les appels multiples)
  $: if (
    $selectedCVP?.packagedOfferingId &&
    !loadingOffering &&
    $selectedCVP.packagedOfferingId !== loadedOfferingId
  ) {
    loadPackagedOffering($selectedCVP.packagedOfferingId);
  }

  async function loadPackagedOffering(offeringId: string) {
    if (loadingOffering || loadedOfferingId === offeringId) {
      logger.debug("Chargement déjà en cours ou déjà chargé pour offering", {
        offeringId,
      });
      return;
    }

    try {
      loadingOffering = true;
      logger.debug("Chargement de l'offre packagée", { offeringId });

      const response =
        await packagedOfferingsService.getPackagedOffering(offeringId);

      if (response.success && response.data) {
        packagedOffering = response.data;
        loadedOfferingId = offeringId;
        logger.info("Offre packagée chargée", {
          offeringId,
          offeringName: response.data.name,
        });
      } else {
        packagedOffering = null;
        loadedOfferingId = offeringId; // Marquer comme tenté même en cas d'échec
        logger.debug("Aucune offre packagée trouvée", { offeringId });
      }
    } catch (error) {
      logger.error("Erreur lors du chargement de l'offre packagée", error, {
        offeringId,
      });
      packagedOffering = null;
      loadedOfferingId = offeringId; // Marquer comme tenté même en cas d'erreur
    } finally {
      loadingOffering = false;
    }
  }

  const handleBack = () => {
    goto("/dashboard/cvp");
  };

  const handleEdit = () => {
    if ($selectedCVP) {
      goto(`/dashboard/cvp/${$selectedCVP.id}/edit`);
    }
  };

  // État de chargement pour la suppression
  let deleteLoading = false;

  const handleDelete = async () => {
    if (!$selectedCVP) return;

    const confirmed = confirm(
      `Êtes-vous sûr de vouloir supprimer la CVP "${$selectedCVP.title}" ?`,
    );

    if (confirmed) {
      deleteLoading = true;
      try {
        await cvpActions.deleteCVP($selectedCVP.id);
        goto("/dashboard/cvp");
      } catch (error) {
        logger.error("Erreur lors de la suppression CVP", error, { cvpId });
      } finally {
        deleteLoading = false;
      }
    }
  };

  // Fonction d'export PPTX
  const handleExportPPTX = async () => {
    if (!$selectedCVP || !cvpId) return;

    try {
      exportLoading = true;
      await WorkingBackwardsExportService.exportToPptx(cvpId, {
        customTitle: $selectedCVP.title,
        includeConnections: true,
      });
    } catch (error: any) {
      logger.error("Erreur lors de l'export PPTX:", error);
      alert("Erreur lors de l'export PPTX: " + error.message);
    } finally {
      exportLoading = false;
    }
  };

  // Fonction d'édition de l'analyse Working Backwards
  const handleEditAnalysis = () => {
    if ($selectedCVP) {
      goto(`/dashboard/cvp/${$selectedCVP.id}/working-backwards`);
    }
  };

  // Fonction de suppression de l'analyse Working Backwards
  const handleDeleteAnalysis = async () => {
    if (!$selectedCVP || !cvpId) return;

    // Charger l'analyse pour obtenir son ID
    await workingBackwardsActions.loadAnalysisByCvpId(cvpId);
    const analysis = $workingBackwardsStore.currentAnalysis;

    if (!analysis) {
      logger.debug("Aucune analyse Working Backwards à supprimer", { cvpId });
      return;
    }

    const confirmed = confirm(
      `Êtes-vous sûr de vouloir supprimer l'analyse Working Backwards "${analysis.title}" ?`,
    );

    if (confirmed) {
      deleteAnalysisLoading = true;
      try {
        await workingBackwardsActions.deleteAnalysis(analysis.id);
        logger.info("Analyse Working Backwards supprimée", {
          analysisId: analysis.id,
          cvpId,
        });
        // Recharger la page pour mettre à jour l'affichage
        window.location.reload();
      } catch (error) {
        logger.error(
          "Erreur lors de la suppression de l'analyse Working Backwards",
          error,
          { analysisId: analysis.id, cvpId },
        );
        alert("Erreur lors de la suppression de l'analyse");
      } finally {
        deleteAnalysisLoading = false;
      }
    }
  };

  // Configuration des actions pour le contexte détails
  $: actions = createDetailActions(handleBack, handleEdit, handleDelete, {
    deleteLoading,
  });

  // Configuration des actions supplémentaires - bouton télécharger déplacé vers la section Working Backwards
  $: extraActions = [];

  // Configuration des actions pour l'analyse Working Backwards
  $: analysisActions = [
    {
      type: "delete",
      tooltip: "Supprimer l'analyse Working Backwards",
      onClick: handleDeleteAnalysis,
      loading: deleteAnalysisLoading,
      ariaLabel: "Supprimer l'analyse Working Backwards",
      testId: "analysis-delete-action",
    },
    {
      type: "download",
      tooltip: "Exporter l'analyse en PPTX",
      onClick: handleExportPPTX,
      loading: exportLoading,
      ariaLabel: "Exporter l'analyse Working Backwards en PPTX",
      testId: "analysis-export-action",
    },
    {
      type: "edit",
      tooltip: "Éditer l'analyse Working Backwards",
      onClick: handleEditAnalysis,
      ariaLabel: "Éditer l'analyse Working Backwards",
      testId: "analysis-edit-action",
    },
  ];

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: "Dashboard", href: "/dashboard" },
    { label: "CVP", href: "/dashboard/cvp" },
    {
      label: $selectedCVP ? $selectedCVP.title : "Détail",
    },
  ];
</script>

<svelte:head>
  <title>
    {$selectedCVP ? `${$selectedCVP.title} - CVP` : "CVP"} - Churros Machine
  </title>
</svelte:head>

<PageHeader
  title="Détails de la CVP"
  {actions}
  {extraActions}
  {breadcrumbItems}
/>
<main>
  <!-- Main Content -->
  {#if $cvpOperations.loadingMetadata && !$selectedCVP}
    <div class="flex flex-col items-center justify-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
      <p class="mt-4 text-base-content/70">Chargement de la CVP...</p>
    </div>
  {:else if $cvpStore.error}
    <div class="alert alert-error max-w-2xl mx-auto mt-8">
      <Icon name="error" size="lg" />
      <div>
        <h3 class="font-bold">Erreur de chargement</h3>
        <div class="text-xs">{$cvpStore.error}</div>
      </div>
    </div>
  {:else if $selectedCVP}
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      <!-- Détails de la CVP -->
      <CVPCard
        cvp={$selectedCVP}
        {packagedOffering}
        {loadingOffering}
        showActions={false}
      />

      <!-- Section Working Backwards -->
      {#if $selectedCVP?.id}
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-xl font-semibold text-gray-900">
                Analyse Working Backwards
              </h2>
              <p class="text-gray-600 text-sm">
                Structurez votre réflexion avec la méthodologie Working
                Backwards
              </p>
            </div>

            <!-- Actions pour l'analyse -->
            <ActionBar actions={analysisActions} />
          </div>

          {#key $selectedCVP.id}
            <WorkingBackwards
              cvpId={$selectedCVP.id}
              readonly={true}
              showTitle={false}
              showActions={false}
            />
          {/key}
        </div>
      {/if}
    </div>
  {:else}
    <div class="alert alert-warning max-w-2xl mx-auto mt-8">
      <Icon name="error" size="lg" />
      <div>
        <h3 class="font-bold">CVP non trouvée</h3>
        <div class="text-xs">
          La CVP demandée n'existe pas ou a été supprimée.
        </div>
      </div>
    </div>
  {/if}
</main>

<!-- Tous les styles sont maintenant remplacés par les classes Tailwind dans le template -->
