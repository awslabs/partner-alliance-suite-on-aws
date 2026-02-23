<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";

  import {
    businessPlanStore,
    currentBusinessPlan,
    isLoading,
    businessPlanError,
  } from "$lib/stores/business-plan";
  import MatrixGrid from "$lib/components/solution-matrix/MatrixGrid.svelte";
  import { tabDataManager } from "$lib/services/tab-data-manager.service";
  import { SolutionMatrixService } from "$lib/services/solution-matrix.service";
  import Icon from "$lib/components/ui/Icon.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createDetailActions } from "$lib/components/ui/ActionBar/contexts";
  import ActionBar from "$lib/components/ui/ActionBar/ActionBar.svelte";
  import type { ActionConfig, ExtraActionConfig } from "$lib/components/ui/ActionBar/types";
  import BusinessPlanNavigation from "$lib/components/domains/business-plan/BusinessPlanNavigation.svelte";
  import { logger } from "$lib/utils/logger";
  import { _ } from "$lib/i18n";
  import type { SolutionMatrix } from "$lib/types/solution-matrix";
  import type { ExportOptions } from "$lib/types/export.types";

  // Get the business plan ID from the URL
  $: businessPlanId = $page.params.id;

  // State management
  let matrix: SolutionMatrix | null = null;
  let matrixLoading = false;
  let matrixError: string | null = null;
  let exportLoading = false;
  let deleteLoading = false;

  onMount(() => {
    if (businessPlanId) {
      businessPlanStore.loadBusinessPlan(businessPlanId);
      loadMatrixData();
    }

    // Recharger les données quand la page devient visible (ex: retour via bouton navigateur)
    const handleVisibilityChange = () => {
      if (!document.hidden && businessPlanId) {
        loadMatrixData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Cleanup
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  });

  // Load Matrix data
  const loadMatrixData = async () => {
    if (!businessPlanId) return;
    
    matrixLoading = true;
    matrixError = null;
    
    try {
      matrix = await tabDataManager.getMatrixData(businessPlanId);
    } catch (error) {
      matrixError = error instanceof Error ? error.message : 'Erreur lors du chargement de la matrice';
      logger.error('Erreur chargement matrice:', error);
    } finally {
      matrixLoading = false;
    }
  };

  const handleCreateMatrix = () => {
    if (businessPlanId) {
      goto(`/dashboard/business-plan/${businessPlanId}/matrix/edit`);
    }
  };

  const handleEditMatrix = () => {
    if (matrix) {
      goto(`/dashboard/business-plan/${businessPlanId}/matrix/edit`);
    }
  };

  const handleDeleteMatrix = async () => {
    if (!matrix) return;
    
    const confirmed = confirm(`Êtes-vous sûr de vouloir supprimer la matrice "${matrix.name}" ?`);
    if (confirmed) {
      try {
        await SolutionMatrixService.delete(matrix.id);
        await loadMatrixData(); // Reload after deletion
      } catch (error) {
        logger.error('Erreur suppression matrice:', error);
        alert($_("common.messages.deleteError"));
      }
    }
  };

  const handleMatrixExport = async () => {
    if (!matrix || exportLoading) return;

    try {
      exportLoading = true;
      logger.info('Début export PPTX matrice', { matrixId: matrix.id });

      const exportOptions: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: !!matrix.roadmap,
        customTitle: `Matrice de Solutions - ${matrix.name}`
      };

      const blob = await SolutionMatrixService.exportToPptx(matrix.id, exportOptions);
      
      const timestamp = new Date().toISOString().split('T')[0];
      const sanitizedName = matrix.name.replace(/[^a-zA-Z0-9\-_]/g, '_');
      
      let suffix = '';
      if (exportOptions.includeMatrix && exportOptions.includeRoadmap) {
        suffix = '_complet';
      } else if (exportOptions.includeMatrix) {
        suffix = '_matrice';
      }
      
      const fileName = `${sanitizedName}${suffix}_${timestamp}.pptx`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      logger.info($_('domains.solutionMatrix.messages.exportSuccess'), { 
        matrixId: matrix.id, 
        fileName,
        fileSize: blob.size 
      });

    } catch (error: any) {
      logger.error('Erreur export PPTX matrice', error, { matrixId: matrix?.id });
      alert(`Erreur lors de l'export PPTX : ${error.message || 'Erreur inconnue'}`);
    } finally {
      exportLoading = false;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR");
  };

  const handleDelete = async () => {
    if (!$currentBusinessPlan || deleteLoading) return;

    const confirmed = confirm(
      $_("domains.businessPlan.messages.deleteConfirm"),
    );

    if (confirmed) {
      deleteLoading = true;
      try {
        await businessPlanStore.deleteBusinessPlan($currentBusinessPlan.id);
        goto("/dashboard/business-plan");
      } catch (error) {
        logger.error($_("domains.businessPlan.errors.deletingError"), error);
        alert($_("common.messages.deleteError"));
      } finally {
        deleteLoading = false;
      }
    }
  };



  // Breadcrumb configuration
  $: breadcrumbItems = [
    { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
    {
      label: $_("domains.businessPlan.title"),
      href: "/dashboard/business-plan",
    },
    {
      label: $currentBusinessPlan
        ? $currentBusinessPlan.title
        : $_("navigation.breadcrumbs.detail"),
      href: $currentBusinessPlan
        ? `/dashboard/business-plan/${$currentBusinessPlan.id}`
        : undefined,
    },
    {
      label: $_("domains.solutionMatrix.title"),
    },
  ];

  // Matrix actions
  $: matrixActions = matrix ? [
    {
      type: 'delete',
      tooltip: $_('domains.solutionMatrix.actions.deleteMatrix'),
      onClick: handleDeleteMatrix,
      ariaLabel: $_('domains.solutionMatrix.actions.deleteMatrix'),
      testId: 'matrix-delete-action'
    },
    {
      type: 'edit',
      tooltip: $_('domains.solutionMatrix.actions.editMatrix'),
      onClick: handleEditMatrix,
      ariaLabel: $_('domains.solutionMatrix.actions.editMatrix'),
      testId: 'matrix-edit-action'
    }
  ] as ActionConfig[] : [];

  // Matrix extra actions for export
  $: matrixExtraActions = matrix ? [
    {
      icon: 'download',
      tooltip: $_("domains.businessPlans.general.exporterLaMatriceEnPptx"),
      onClick: handleMatrixExport,
      loading: exportLoading,
      colorClass: 'text-blue-500',
      hoverClass: 'hover:bg-blue-50 hover:text-blue-600',
      ariaLabel: $_("domains.businessPlans.general.exporterLaMatriceEnPptx"),
      testId: 'matrix-export-action'
    }
  ] as ExtraActionConfig[] : [];
</script>

<svelte:head>
  <title>
    Matrix - {$currentBusinessPlan
      ? $currentBusinessPlan.title
      : $_("domains.businessPlan.title")} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

<PageHeader
  title={$currentBusinessPlan ? $currentBusinessPlan.title : $_("domains.businessPlan.title")}
  subtitle={$currentBusinessPlan ? `Solution Matrix • Date: ${formatDate($currentBusinessPlan.date)}` : undefined}
  actions={matrixActions}
  extraActions={matrixExtraActions}
  {breadcrumbItems}
/>

{#if $isLoading}
  <div class="flex flex-col items-center justify-center min-h-96">
    <span class="loading loading-spinner loading-lg"></span>
    <p class="mt-4 text-base-content/70">
      {$_("domains.businessPlan.messages.loadingPlans")}
    </p>
  </div>
{:else if $businessPlanError}
  <div class="alert alert-error max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">{$_("common.messages.serverError")}</h3>
      <div class="text-xs">{$businessPlanError}</div>
    </div>
    <div class="mt-4">
      <button
        class="btn btn-sm btn-outline"
        on:click={() => goto("/dashboard/business-plan")}
        aria-label="Action"
      >
        <Icon name="arrow-left" size="sm" />
        {$_("common.actions.back")}
      </button>
    </div>
  </div>
{:else if $currentBusinessPlan}
  <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <!-- Navigation entre les sections -->
    <BusinessPlanNavigation 
      {businessPlanId} 
      activeSection="matrix" 
      businessPlan={$currentBusinessPlan}
    />

    <!-- Matrix Content -->
    <div class="mt-8">
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          {#if matrixLoading}
            <div class="flex justify-center items-center min-h-64">
              <div class="text-center py-8 text-base-content/70">
                <div class="loading loading-spinner loading-lg mb-4"></div>
                <p>{$_("domains.solutionMatrix.messages.loadingMatrix")}</p>
              </div>
            </div>
          {:else if matrixError}
            <div class="alert alert-error">
              <Icon name="error" size="lg" />
              <div>
                <h3 class="font-bold">{$_("domains.solutionMatrix.messages.errorLoading")}</h3>
                <div class="text-xs">{matrixError}</div>
              </div>
              <button class="btn btn-sm btn-outline" on:click={loadMatrixData}>
                {$_("domains.solutionMatrix.actions.retry")}
              </button>
            </div>
          {:else if matrix}
            <div class="w-full">
              <div class="mb-4">
                <h4 class="text-lg font-semibold">{$_("domains.solutionMatrix.title")}</h4>
              </div>
              <MatrixGrid {matrix} readonly={true} />
            </div>
          {:else}
            <div class="hero min-h-64">
              <div class="hero-content text-center">
                <div class="max-w-md">
                  <Icon name="grid" size="xl" className="mx-auto text-base-content/30 mb-4" />
                  <h4 class="text-lg font-bold">{$_("domains.solutionMatrix.messages.noMatrix")}</h4>
                  <p class="py-4 text-base-content/70 text-sm">
                    {$_("domains.solutionMatrix.messages.createMatrixDescription")}
                  </p>
                  <div class="text-xs text-base-content/50 mt-2">
                    <p>💡 Si vous avez des problèmes de chargement, vérifiez que l'API backend est accessible.</p>
                  </div>
                  <button class="btn btn-primary mt-4" on:click={handleCreateMatrix} aria-label={$_("domains.solutionMatrix.actions.createMatrix")}>
                    <Icon name="plus" size="sm" />
                    {$_("domains.solutionMatrix.actions.createMatrix")}
                  </button>
                </div>
              </div>
            </div>
          {/if}
        </div>
      </div>
    </div>
  </main>
{:else}
  <div class="alert alert-warning max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">{$_("common.states.notFound")}</h3>
      <div class="text-xs">
        {$_("domains.businessPlans.messages.notFoundDescription")}
      </div>
    </div>
    <div class="mt-4">
      <button
        class="btn btn-sm btn-outline"
        on:click={() => goto("/dashboard/business-plan")}
        aria-label="Action"
      >
        <Icon name="arrow-left" size="sm" />
        {$_("common.actions.back")}
      </button>
    </div>
  </div>
{/if}