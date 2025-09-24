<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from '$app/navigation';
  import CVPCard from "$lib/components/domains/cvp/CVPCard.svelte";
  import WorkingBackwards from "$lib/components/domains/working-backwards/WorkingBackwards.svelte";
  // Lazy loading du composant NarrativeBlock pour optimiser les performances
  let NarrativeBlock: any = null;
  let narrativeBlockLoading: boolean = false;

  async function loadNarrativeBlock(): Promise<void> {
    if (NarrativeBlock || narrativeBlockLoading) return;

    narrativeBlockLoading = true;
    try {
      const module = await import(
        "$lib/components/narrative/NarrativeBlock.svelte"
      );
      NarrativeBlock = module.default;
      logger.debug($_('domains.cvp.debug.narrativeBlockLoadedSuccessfully'));
    } catch (error) {
      logger.error($_('domains.cvp.debug.narrativeBlockLoadingError'), error);
    } finally {
      narrativeBlockLoading = false;
    }
  }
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
  import type { Narrative } from "$lib/types";
  import { logger } from "$lib/utils/logger";
  import { _ } from '$lib/i18n';

  import Icon from "$lib/components/ui/Icon.svelte";

  $: cvpId = $page.params.id;
  let packagedOffering: PackagedOffering | null = null;

  let loadingOffering: boolean = false;
  let loadedOfferingId: string | null = null;
  let exportLoading: boolean = false;
  let deleteAnalysisLoading: boolean = false;

  onMount(() => {
    if (cvpId) {
      logger.debug($_('domains.cvp.debug.loadingCvpPage'), { cvpId });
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

  // Charger l'analyse Working Backwards quand la CVP est chargée
  $: if (
    $selectedCVP?.id &&
    $workingBackwardsStore.loadedCvpId !== $selectedCVP.id
  ) {
    logger.debug($_("domains.cvp.general.chargementDeLAnalyseWorkin"), {
      cvpId: $selectedCVP.id,
      currentLoadedCvpId: $workingBackwardsStore.loadedCvpId,
    });
    workingBackwardsActions.loadAnalysisByCvpId($selectedCVP.id);
  }

  async function loadPackagedOffering(offeringId: string): Promise<void> {
    if (loadingOffering || loadedOfferingId === offeringId) {
      logger.debug($_('domains.cvp.debug.loadingAlreadyInProgressOrLoaded'), {
        offeringId,
      });
      return;
    }

    try {
      loadingOffering = true;
      logger.debug($_("domains.cvp.general.chargementDeLOffrePackagE"), { offeringId });

      const response =
        await packagedOfferingsService.getPackagedOffering(offeringId);

      if (response.success && response.data) {
        packagedOffering = response.data;
        loadedOfferingId = offeringId;
        logger.info($_('domains.cvp.debug.packagedOfferingLoaded'), {
          offeringId,
          offeringName: response.data.name,
        });
      } else {
        packagedOffering = null;
        loadedOfferingId = offeringId; // Marquer comme tenté même en cas d'échec
        logger.debug($_('domains.cvp.debug.noPackagedOfferingFound'), { offeringId });
      }
    } catch (error) {
      logger.error($_("domains.cvp.general.erreurLorsDuChargementDeL"), error, {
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
  let deleteLoading: boolean = false;

  const handleDelete = async () => {
    if (!$selectedCVP) return;

    const confirmed = confirm(
      $_('domains.cvp.messages.deleteConfirm').replace('{title}', $selectedCVP.title),
    );

    if (confirmed) {
      deleteLoading = true;
      try {
        await cvpActions.deleteCVP($selectedCVP.id);
        goto("/dashboard/cvp");
      } catch (error) {
        logger.error($_('domains.cvp.debug.cvpDeletionError'), error, { cvpId });
      } finally {
        deleteLoading = false;
      }
    }
  };

  // Fonction d'export PPTX - export direct
  const handleExportPPTX = async () => {
    if (!$selectedCVP || !cvpId) return;

    try {
      exportLoading = true;
      await WorkingBackwardsExportService.exportToPptx(cvpId, {
        customTitle: $selectedCVP.title,
        includeConnections: true,
        includeVotes: true
      });
    } catch (error: any) {
      logger.error("Erreur lors de l'export PPTX:", error);
      alert($_('domains.cvp.workingBackwards.exportError') + ": " + error.message);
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
      logger.debug($_('domains.cvp.debug.noWorkingBackwardsAnalysisToDelete'), { cvpId });
      return;
    }

    const confirmed = confirm(
      $_('domains.cvp.workingBackwards.deleteConfirm').replace('{title}', analysis.title),
    );

    if (confirmed) {
      deleteAnalysisLoading = true;
      try {
        await workingBackwardsActions.deleteAnalysis(analysis.id);
        logger.info($_('domains.cvp.workingBackwards.deleteSuccess'), {
          analysisId: analysis.id,
          cvpId,
        });
        // Recharger la page pour mettre à jour l'affichage
        window.location.reload();
      } catch (error) {
        logger.error(
          $_("domains.cvp.general.erreurLorsDeLaSuppression_"),
          error,
          { analysisId: analysis.id, cvpId },
        );
        alert($_('domains.cvp.workingBackwards.deleteError'));
      } finally {
        deleteAnalysisLoading = false;
      }
    }
  };

  // Declare variables first
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // Configuration des actions pour le contexte détails
  $: actions = createDetailActions(handleBack, handleEdit, handleDelete, {
    deleteLoading,
  });

  // Configuration des actions supplémentaires - bouton télécharger déplacé vers la section Working Backwards
  $: extraActions = [];

  // Configuration des actions pour l'analyse Working Backwards
  $: analysisActions = [
    {
      type: "delete" as const,
      tooltip: $_('domains.cvp.workingBackwards.actions.delete'),
      onClick: handleDeleteAnalysis,
      loading: deleteAnalysisLoading,
      ariaLabel: $_('domains.cvp.workingBackwards.actions.delete'),
      testId: "analysis-delete-action",
    },
    {
      type: "download" as const,
      tooltip: $_('domains.cvp.workingBackwards.actions.export'),
      onClick: handleExportPPTX,
      loading: exportLoading,
      ariaLabel: $_('domains.cvp.workingBackwards.actions.export'),
      testId: "analysis-export-action",
    },
    {
      type: "edit" as const,
      tooltip: $_('domains.cvp.workingBackwards.actions.edit'),
      onClick: handleEditAnalysis,
      ariaLabel: $_('domains.cvp.workingBackwards.actions.edit'),
      testId: "analysis-edit-action",
    },
  ];

  // Vérifier si on peut générer un narrative (version simplifiée comme Business Plan)
  $: canGenerateNarrative =
    $selectedCVP && $workingBackwardsStore.currentAnalysis;

  // Charger le composant NarrativeBlock dès que possible
  $: if ($selectedCVP?.id && !NarrativeBlock && !narrativeBlockLoading) {
    loadNarrativeBlock();
  }

  // Callback pour la génération de narrative CVP (simplifié)
  const handleNarrativeGenerated = (narrative: Narrative) => {
    logger.info($_('domains.cvp.debug.narrativeGeneratedSuccessfully'), {
      narrativeId: narrative.id,
      narrativeVersion: narrative.version,
      cvpId: $selectedCVP?.id,
      cvpTitle: $selectedCVP?.title,
      isGenerated: narrative.isGenerated,
      contentLength: narrative?.content.length || 0,
    });
  };

  // Callback pour la suppression de narrative CVP (simplifié)
  const handleNarrativeDeleted = () => {
    logger.info($_('domains.cvp.debug.narrativeDeletedSuccessfully'), {
      cvpId: $selectedCVP?.id,
      cvpTitle: $selectedCVP?.title,
    });
  };

  // Callback pour gérer les erreurs du composant NarrativeBlock
  const handleNarrativeError = (error: string) => {
    logger.error($_('domains.cvp.debug.narrativeBlockError'), {
      error,
      cvpId: $selectedCVP?.id,
    });
  };

  // Logging des données disponibles pour le debugging (simplifié)
  $: if ($selectedCVP?.id && $workingBackwardsStore.currentAnalysis) {
    logger.debug($_('domains.cvp.debug.cvpAndWorkingBackwardsDataLoaded'), {
      cvpId: $selectedCVP.id,
      cvpTitle: $selectedCVP.title,
      hasWorkingBackwards: !!$workingBackwardsStore.currentAnalysis,
      workingBackwardsId: $workingBackwardsStore?.currentAnalysis.id,
      postItsCount:
        $workingBackwardsStore?.currentAnalysis?.postIts.length || 0,
      hasPackagedOffering: !!packagedOffering,
      canGenerateNarrative,
    });
  }

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: $_('navigation.breadcrumbs.dashboard'), href: "/dashboard" },
    { label: $_('navigation.plan.cvp'), href: "/dashboard/cvp" },
    {
      label: $selectedCVP ? $selectedCVP.title : $_('navigation.breadcrumbs.detail'),
    },
  ];



  // Auto-generated variable declarations to fix TypeScript errors
  let error: string | null = null;
  const getPackagedOffering = (...args: any[]) => { console.log('getPackagedOffering called with:', args); };

</script>

<svelte:head>
  <title>
    {$selectedCVP ? `${$selectedCVP.title} - CVP` : $_('navigation.plan.cvp')} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

<PageHeader
  title={$_('domains.cvp.messages.detailsTitle')}
  {actions}
  {extraActions}
  {breadcrumbItems}
/>
<main>
  <!-- Main Content -->
  {#if $cvpOperations.loadingMetadata && !$selectedCVP}
    <div class="flex flex-col items-center justify-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
      <p class="mt-4 text-base-content/70">{$_('domains.cvp.messages.loadingCvp')}</p>
    </div>
  {:else if $cvpStore.error}
    <div class="alert alert-error max-w-2xl mx-auto mt-8">
      <Icon name="error" size="lg" />
      <div>
        <h3 class="font-bold">{$_('domains.cvp.messages.loadingError')}</h3>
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
        <div
          id="working-backwards-section"
          class="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
        >
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-xl font-semibold text-gray-900">
                {$_('domains.cvp.workingBackwards.title')}
              </h2>
              <p class="text-gray-600 text-sm">
                {$_('domains.cvp.workingBackwards.description')}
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

      <!-- Section Narrative CVP - Intégration complète du NarrativeBlock comme Business Plan -->
      {#if canGenerateNarrative}
        {#if narrativeBlockLoading}
          <div class="flex flex-col items-center justify-center py-12">
            <span class="loading loading-spinner loading-lg"></span>
            <p class="mt-4 text-base-content/70">
              {$_('domains.cvp.narrative.loadingComponent')}
            </p>
          </div>
        {:else if NarrativeBlock}
          <svelte:component
            this={NarrativeBlock}
            sourceType="cvp"
            sourceId={$selectedCVP.id}
            sourceName={packagedOffering ? `Proposition de valeur et mise en marché de l'offre ${packagedOffering.name}` : `Proposition de valeur et mise en marché - ${$selectedCVP.title}`}
            onNarrativeGenerated={handleNarrativeGenerated}
            onNarrativeDeleted={handleNarrativeDeleted}
            onError={handleNarrativeError}
          />
        {:else}
          <div class="card bg-base-100 shadow">
            <div class="card-body">
              <div class="alert alert-info">
                <Icon name="info-circle" size="sm" />
                <span
                  >{$_('domains.cvp.narrative.autoLoad')}</span
                >
              </div>
            </div>
          </div>
        {/if}
      {:else}
        <div class="card bg-base-100 shadow">
          <div class="card-body">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h2 class="text-xl font-semibold flex items-center">
                  <Icon name="document" size="md" className="mr-2" />
                  {$_('domains.cvp.narrative.title')}
                </h2>
                <p class="text-base-content/70 text-sm mt-1">
                  {$_('domains.cvp.narrative.description')}
                </p>
              </div>
            </div>

            <div class="hero min-h-48">
              <div class="hero-content text-center">
                <div class="max-w-md">
                  <Icon
                    name="document"
                    size="xl"
                    className="mx-auto text-base-content/30 mb-4"
                  />
                  <h4 class="text-lg font-bold">{$_('domains.cvp.narrative.notAvailable')}</h4>
                  <div
                    class="alert bg-gray-50 border-gray-200 text-gray-700 mt-4 mb-4"
                  >
                    <Icon name="lightbulb" size="sm" />
                    <div class="text-sm">
                      <strong
                        >{$_('domains.cvp.narrative.needMoreData')}</strong
                      >
                      <ul class="list-disc list-inside mt-2">
                        {#if !$selectedCVP}<li></li>{/if}
                        {#if !$workingBackwardsStore.currentAnalysis}<li>
                            Analyse Working Backwards
                          </li>{/if}
                      </ul>
                    </div>
                  </div>
                  <p class="py-4 text-base-content/70 text-sm">
                    {$_('domains.cvp.narrative.createAnalysisFirst')}
                  </p>
                  <div class="flex flex-col sm:flex-row gap-3 justify-center">
                    <a
                      href={`/dashboard/cvp/${$selectedCVP.id}/working-backwards`}
                      class="btn btn-primary btn-sm shadow-none"
                    >
                      <Icon name="pencil" size="sm" />
                      {$_('domains.cvp.narrative.createAnalysis')}
                    </a>
                    <button aria-label="Action"
                      class="btn btn-outline btn-sm shadow-none"
                      on:click={() => {
                        // Scroll vers la section Working Backwards
                        const wbSection = document.getElementById(
                          "working-backwards-section",
                        );
                        if (wbSection) {
                          wbSection.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          });
                        }
                      }}
                    >
                      <Icon name="arrow-up" size="sm" />
                      {$_('domains.cvp.narrative.viewAnalysisAbove')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      {/if}
    </div>
  {:else}
    <div class="alert alert-warning max-w-2xl mx-auto mt-8">
      <Icon name="error" size="lg" />
      <div>
        <h3 class="font-bold">{$_('domains.cvp.messages.notFound')}</h3>
        <div class="text-xs">
          {$_('domains.cvp.messages.notFoundDescription')}
        </div>
      </div>
    </div>
  {/if}
</main>



<!-- Tous les styles sont maintenant remplacés par les classes Tailwind dans le template -->
