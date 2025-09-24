<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  // import { goto } from '$app/navigation'; // TODO: Add proper SvelteKit setup
  import {
    solutionMatrixStore,
    currentMatrix,
    isLoading,
    matrixError,
  } from "$lib/stores/solution-matrix";
  import { SolutionMatrixService } from "$lib/services/solution-matrix.service";
  import { BusinessPlanService } from "$lib/services/business-plan.service";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createRoadmapActions } from "$lib/components/ui/ActionBar/contexts.js";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _, translate } from "$lib/i18n";
  import RoadmapView from "$lib/components/roadmap/RoadmapView.svelte";
  import type { RoadmapConfig } from "$lib/types/solution-matrix";
  import { goto } from "$app/navigation";

  $: matrixId = $page.params.id;

  // États de l'édition
  let roadmapData: RoadmapConfig | null = null;
  let businessPlanName: string = translate("domains.businessPlan");
  let isModified: boolean = false;
  let isSaving: boolean = false;
  let saveError: string | null = null;
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // États des modales
  let showActivityModal: boolean = false;
  let showMilestoneModal: boolean = false;
  let currentWorkstreamId: string | null = null;
  let editingActivity: any = null;
  let editingMilestone: any = null;

  // Formulaires des modales
  let activityForm = {
    name: "",
    description: "",
    startQuarter: "",
    endQuarter: "",
    status: "planned",
  };

  let milestoneForm = {
    name: "",
    description: "",
    quarter: "",
    status: "planned",
  };

  // Réactif : charger le nom du BP quand les paramètres changent
  $: {
    const returnTo = $page.url.searchParams.get("returnTo");
    const businessPlanId = $page.url.searchParams.get("businessPlanId");

    if (
      returnTo === "business-plan" &&
      businessPlanId &&
      businessPlanName === $_("domains.businessPlan")
    ) {
      loadBusinessPlanName(businessPlanId);
    }
  }

  onMount(() => {
    if (matrixId) {
      solutionMatrixStore.loadMatrix(matrixId);
    }
  });

  // Initialiser les données de roadmap
  $: if ($currentMatrix && !roadmapData) {
    if ($currentMatrix.roadmap) {
      // Roadmap existante - la copier
      roadmapData = { ...$currentMatrix.roadmap };
    } else {
      // Nouvelle roadmap - créer une structure par défaut
      roadmapData = {
        startQuarter: "Q1 2024",
        endQuarter: "Q4 2024",
        workstreams: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: "current-user",
        updatedBy: "current-user",
      };
      isModified = true;
    }
  }

  // Générer les options de trimestres
  function generateQuarterOptions(): string[] {
    if (!roadmapData) return [];

    const startYear = parseInt(roadmapData.startQuarter.split(" ")[1]);
    const startQ = parseInt(
      roadmapData.startQuarter.split(" ")[0].substring(1),
    );
    const endYear = parseInt(roadmapData.endQuarter.split(" ")[1]);
    const endQ = parseInt(roadmapData.endQuarter.split(" ")[0].substring(1));

    const quarters = [];
    for (let year = startYear; year <= endYear; year++) {
      const startQuarter = year === startYear ? startQ : 1;
      const endQuarter = year === endYear ? endQ : 4;

      for (let q = startQuarter; q <= endQuarter; q++) {
        quarters.push(`Q${q} ${year}`);
      }
    }

    return quarters;
  }

  $: quarterOptions = roadmapData ? generateQuarterOptions() : [];
  $: years =
    quarterOptions.length > 0
      ? [...new Set(quarterOptions.map((q: any) => q.split(" ")[1]))]
      : [];

  // Grouper les trimestres par année pour l'affichage
  const getQuartersByYear = (quarters: string[]) => {
    if (!roadmapData || quarters.length === 0) return {};
    const result: { [year: string]: string[] } = {};
    quarters.forEach((quarter: any) => {
      const year = quarter.split(" ")[1];
      if (!result[year]) result[year] = [];
      result[year].push(quarter);
    });
    return result;
  };

  $: quartersByYear = getQuartersByYear(quarterOptions);

  // Générer les options de trimestres disponibles pour les sélecteurs
  function generateAvailableQuarters(): string[] {
    const quarters = [];
    const currentYear = new Date().getFullYear();

    // Générer 3 années : année courante - 1, courante, courante + 2
    for (let year = currentYear - 1; year <= currentYear + 2; year++) {
      for (let q = 1; q <= 4; q++) {
        quarters.push(`Q${q} ${year}`);
      }
    }

    return quarters;
  }

  // Fonction pour comparer deux trimestres
  function isQuarterBefore(quarter1: string, quarter2: string): boolean {
    const [q1, year1] = quarter1.split(" ");
    const [q2, year2] = quarter2.split(" ");

    const year1Num = parseInt(year1);
    const year2Num = parseInt(year2);
    const q1Num = parseInt(q1.replace("Q", ""));
    const q2Num = parseInt(q2.replace("Q", ""));

    if (year1Num < year2Num) return true;
    if (year1Num > year2Num) return false;
    return q1Num < q2Num;
  }

  // Calculer la durée en trimestres
  function getQuarterDuration(
    startQuarter: string,
    endQuarter: string,
  ): number {
    const [startQ, startYear] = startQuarter.split(" ");
    const [endQ, endYear] = endQuarter.split(" ");

    const startYearNum = parseInt(startYear);
    const endYearNum = parseInt(endYear);
    const startQNum = parseInt(startQ.replace("Q", ""));
    const endQNum = parseInt(endQ.replace("Q", ""));

    return (endYearNum - startYearNum) * 4 + (endQNum - startQNum) + 1;
  }

  // Options disponibles pour les sélecteurs
  $: allAvailableQuarters = generateAvailableQuarters();
  $: availableStartQuarters = allAvailableQuarters;
  $: availableEndQuarters =
    roadmapData && roadmapData?.startQuarter
      ? allAvailableQuarters.filter(
          (quarter: any) =>
            !isQuarterBefore(quarter, roadmapData!.startQuarter),
        )
      : allAvailableQuarters;

  // Sauvegarde
  async function saveRoadmap(): Promise<void> {
    if (!roadmapData || !matrixId) return;

    isSaving = true;
    saveError = null;

    try {
      const updateData = {
        startQuarter: roadmapData.startQuarter,
        endQuarter: roadmapData.endQuarter,
        workstreams: roadmapData.workstreams as any, // Cast temporaire pour compatibilité
      };

      if ($currentMatrix?.roadmap) {
        // Mise à jour d'une roadmap existante
        await SolutionMatrixService.updateRoadmap(matrixId, updateData);
      } else {
        // Création d'une nouvelle roadmap
        await SolutionMatrixService.createRoadmap(matrixId, updateData);
      }

      await solutionMatrixStore.loadMatrix(matrixId);
      isModified = false;

      // Retourner au contexte précédent
      handleCancel();
    } catch (error) {
      console.error("Erreur lors de la sauvegarde:", error);
      saveError = $_("states.erreurLorsDeLaSauvegardeDeLaRoadmap");
    } finally {
      isSaving = false;
    }
  }

  function handleCancel(...args: any[]): any {
    if (
      isModified &&
      !confirm(
        $_(
          "messages.vousAvezDesModificationsNonSauvegardeesEtesVousSurDeVouloirQuitter",
        ),
      )
    ) {
      return;
    }

    // Vérifier les paramètres de retour
    const returnTo = $page.url.searchParams.get("returnTo");
    const businessPlanId = $page.url.searchParams.get("businessPlanId");
    const tab = $page.url.searchParams.get("tab");

    if (returnTo === "business-plan" && businessPlanId) {
      goto(
        `/dashboard/business-plan/${businessPlanId}?tab=${tab || "roadmap"}`,
      );
    } else {
      goto(`/dashboard/matrix/${matrixId}`);
    }
  }

  async function loadBusinessPlanName(businessPlanId: string): Promise<void> {
    try {
      const businessPlan = await BusinessPlanService.getById(businessPlanId);
      businessPlanName = businessPlan.title || "Business Plan";
    } catch (err) {
      console.error(
        $_("states.erreurLorsDuChargementDuBusinessPlanPourRoadmap"),
        err,
      );
      businessPlanName = "Business Plan";
    }
  }

  // Gestionnaires d'événements pour RoadmapView
  function handleUpdateWorkstream(event: CustomEvent): void {
    const { workstreamId, name } = event.detail;

    if (!roadmapData) return;

    roadmapData = {
      ...roadmapData,
      workstreams: roadmapData.workstreams.map((ws: any) =>
        ws.id === workstreamId ? { ...ws, name } : ws,
      ),
      updatedAt: new Date().toISOString(),
    };

    isModified = true;
  }

  function handleAddWorkstream(event: CustomEvent): void {
    const { name } = event.detail;

    if (!roadmapData) return;

    const newWorkstream = {
      id: `ws-${Date.now()}`,
      name,
      color: "#10B981",
      activities: [],
      milestones: [],
      order: roadmapData.workstreams.length + 1,
    };

    roadmapData = {
      ...roadmapData,
      workstreams: [...roadmapData.workstreams, newWorkstream],
      updatedAt: new Date().toISOString(),
    };

    isModified = true;
  }

  function handleRemoveWorkstream(event: CustomEvent): void {
    const { workstreamId } = event.detail;

    if (!roadmapData) return;

    roadmapData = {
      ...roadmapData,
      workstreams: roadmapData.workstreams.filter(
        (ws: any) => ws.id !== workstreamId,
      ),
      updatedAt: new Date().toISOString(),
    };

    isModified = true;
  }

  function handleOpenActivityModal(event: CustomEvent): void {
    const { workstreamId, activity } = event.detail;
    openActivityModal(workstreamId, activity);
  }

  function handleOpenMilestoneModal(event: CustomEvent): void {
    const { workstreamId, milestone } = event.detail;
    openMilestoneModal(workstreamId, milestone);
  }

  function handleDeleteActivity(event: CustomEvent): void {
    const { workstreamId, activityId } = event.detail;
    removeActivity(workstreamId, activityId);
  }

  // Gestion des activités
  function openActivityModal(workstreamId: string, activity?: any): void {
    currentWorkstreamId = workstreamId;
    editingActivity = activity || null;

    if (activity) {
      activityForm = {
        name: activity.name,
        description: activity.description || "",
        startQuarter: activity.startQuarter,
        endQuarter: activity.endQuarter,
        status: activity.status,
      };
    } else {
      activityForm = {
        name: "",
        description: "",
        startQuarter: quarterOptions[0] || "",
        endQuarter: quarterOptions[quarterOptions.length - 1] || "",
        status: "planned",
      };
    }

    showActivityModal = true;
  }

  function saveActivity(...args: any[]): any {
    if (!roadmapData || !currentWorkstreamId || !activityForm.name.trim())
      return;

    const workstream = roadmapData.workstreams.find(
      (w: any) => w.id === currentWorkstreamId,
    );
    if (!workstream) return;

    if (editingActivity) {
      // Modifier l'activité existante
      const index = workstream.activities.findIndex(
        (a: any) => a.id === editingActivity.id,
      );
      if (index !== -1) {
        workstream.activities[index] = {
          ...editingActivity,
          ...activityForm,
          startDate: quarterToDate(activityForm.startQuarter, true),
          endDate: quarterToDate(activityForm.endQuarter, false),
          createdAt: editingActivity.createdAt || new Date().toISOString(),
          createdBy: editingActivity.createdBy || "current-user",
        };
      }
    } else {
      // Ajouter une nouvelle activité
      const newActivity = {
        id: `activity-${Date.now()}`,
        ...activityForm,
        status: activityForm.status as any,
        startDate: quarterToDate(activityForm.startQuarter, true),
        endDate: quarterToDate(activityForm.endQuarter, false),
        createdAt: new Date().toISOString(),
        createdBy: "current-user",
      };
      workstream.activities.push(newActivity);
    }

    isModified = true;
    roadmapData = { ...roadmapData, updatedAt: new Date().toISOString() };
    closeActivityModal();
  }

  function removeActivity(workstreamId: string, activityId: string): void {
    if (!roadmapData) return;

    if (confirm($_("actions.etesVousSurDeVouloirSupprimerCetteActivite"))) {
      const workstream = roadmapData.workstreams.find(
        (w: any) => w.id === workstreamId,
      );
      if (workstream) {
        workstream.activities = workstream.activities.filter(
          (a: any) => a.id !== activityId,
        );
        isModified = true;
        roadmapData = { ...roadmapData, updatedAt: new Date().toISOString() };
      }
    }
  }

  function closeActivityModal(...args: any[]): any {
    showActivityModal = false;
    currentWorkstreamId = null;
    editingActivity = null;
  }

  // Gestion des milestones
  function openMilestoneModal(workstreamId: string, milestone?: any): void {
    currentWorkstreamId = workstreamId;
    editingMilestone = milestone || null;

    if (milestone) {
      milestoneForm = {
        name: milestone.name,
        description: milestone.description || "",
        quarter: milestone.quarter,
        status: milestone.status,
      };
    } else {
      milestoneForm = {
        name: "",
        description: "",
        quarter: quarterOptions[0] || "",
        status: "planned",
      };
    }

    showMilestoneModal = true;
  }

  function saveMilestone(...args: any[]): any {
    if (!roadmapData || !currentWorkstreamId || !milestoneForm.name.trim())
      return;

    const workstream = roadmapData.workstreams.find(
      (w: any) => w.id === currentWorkstreamId,
    );
    if (!workstream) return;

    if (editingMilestone) {
      // Modifier le milestone existant
      const index = workstream.milestones.findIndex(
        (m: any) => m.id === editingMilestone.id,
      );
      if (index !== -1) {
        workstream.milestones[index] = {
          ...editingMilestone,
          ...milestoneForm,
          date: quarterToDate(milestoneForm.quarter, true),
          createdAt: editingMilestone.createdAt || new Date().toISOString(),
          createdBy: editingMilestone.createdBy || "current-user",
        };
      }
    } else {
      // Ajouter un nouveau milestone
      const newMilestone = {
        id: `milestone-${Date.now()}`,
        ...milestoneForm,
        status: milestoneForm.status as any,
        date: quarterToDate(milestoneForm.quarter, true),
        createdAt: new Date().toISOString(),
        createdBy: "current-user",
      };
      workstream.milestones.push(newMilestone);
    }

    isModified = true;
    roadmapData = { ...roadmapData, updatedAt: new Date().toISOString() };
    closeMilestoneModal();
  }

  function removeMilestone(workstreamId: string, milestoneId: string): void {
    if (!roadmapData) return;

    if (confirm($_("actions.etesVousSurDeVouloirSupprimerCeJalon"))) {
      const workstream = roadmapData.workstreams.find(
        (w: any) => w.id === workstreamId,
      );
      if (workstream) {
        workstream.milestones = workstream.milestones.filter(
          (m: any) => m.id !== milestoneId,
        );
        isModified = true;
        roadmapData = { ...roadmapData, updatedAt: new Date().toISOString() };
      }
    }
  }

  function closeMilestoneModal(...args: any[]): any {
    showMilestoneModal = false;
    currentWorkstreamId = null;
    editingMilestone = null;
  }

  // Fonction pour convertir un trimestre en date
  function quarterToDate(quarter: string, isStart: boolean = true): string {
    const [q, year] = quarter.split(" ");
    const quarterNum = parseInt(q.substring(1));
    const yearNum = parseInt(year);

    if (isStart) {
      // Date de début du trimestre
      const month = (quarterNum - 1) * 3 + 1;
      return `${yearNum}-${month.toString().padStart(2, "0")}-01`;
    } else {
      // Date de fin du trimestre
      const month = quarterNum * 3;
      const lastDay = new Date(yearNum, month, 0).getDate();
      return `${yearNum}-${month.toString().padStart(2, "0")}-${lastDay}`;
    }
  }

  function handleShowHelp(...args: any[]): any {
    alert(
      $_(
        "actions.aideSurLaRoadmapNNCliquezSurUnChantierPourVoirSesActionsNSurvolezUneActivitePourLaModifierSupprimerNUtilisezLaBarreDActionsGlobalePourAjouterDesChantiers",
      ),
    );
  }

  // Actions pour la barre d'actions
  $: actions = createRoadmapActions(
    "edit",
    {
      onCancel: handleCancel,
      onSave: saveRoadmap,
    },
    {
      saveLoading: isSaving,
      saveDisabled: !isModified,
    },
  );

  // Breadcrumb items dynamiques selon le contexte
  $: breadcrumbItems = (() => {
    const returnTo = $page.url.searchParams.get("returnTo");
    const businessPlanId = $page.url.searchParams.get("businessPlanId");

    if (returnTo === "business-plan" && businessPlanId) {
      return [
        { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
        {
          label: $_("navigation.plan.businessPlans"),
          href: "/dashboard/business-plan",
        },
        {
          label: businessPlanName,
          href: `/dashboard/business-plan/${businessPlanId}`,
        },
        {
          label: $_("domains.roadmap"),
          href: `/dashboard/business-plan/${businessPlanId}?tab=roadmap`,
        },
        { label: "Édition" },
      ];
    } else {
      return [
        { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
        { label: $_("domains.matricesDeSolutions"), href: "/dashboard/matrix" },
        {
          label: $currentMatrix?.name || $_("navigation.plan.matrix"),
          href: `/dashboard/matrix/${matrixId}`,
        },
        {
          label: $_("domains.roadmap"),
          href: `/dashboard/matrix/${matrixId}/roadmap`,
        },
        { label: "Édition" },
      ];
    }
  })();

  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;
</script>

<svelte:head>
  <title>
    {$currentMatrix
      ? `Édition Roadmap - ${$currentMatrix.name}`
      : $_("domains.editionRoadmap")} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

<PageHeader
  title={$_("domains.editionDeLaRoadmap")}
  {actions}
  {breadcrumbItems}
/>

<main>
  {#if $isLoading}
    <div class="flex flex-col items-center justify-center py-16 gap-4">
      <div class="loading loading-spinner loading-lg"></div>
      <p class="text-lg text-gray-600">Chargement de la roadmap...</p>
    </div>
  {:else if $matrixError}
    <div class="max-w-2xl mx-auto mt-8 text-center">
      <div class="alert alert-error">
        <div>
          <h3 class="font-bold">Erreur de chargement</h3>
          <p>{$matrixError}</p>
        </div>
      </div>
    </div>
  {:else if roadmapData}
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {#if saveError}
        <div class="alert alert-error mb-6">
          <Icon name="error" className="w-5 h-5" />
          <span>{saveError}</span>
        </div>
      {/if}

      <!-- Configuration de base -->
      <div class="card bg-base-100 shadow mb-6">
        <div class="card-body">
          <h2 class="card-title">Configuration de la roadmap</h2>
          <div class="grid grid-cols-2 gap-4">
            <div class="form-control">
              <label class="label" for="startQuarter">
                <span class="label-text">Trimestre de début</span>
              </label>
              <select
                id="startQuarter"
                class="select select-bordered w-full"
                bind:value={roadmapData.startQuarter}
                on:change={() => {
                  isModified = true;
                  // Vérifier que le trimestre de fin n'est pas avant le début
                  if (
                    roadmapData &&
                    roadmapData.endQuarter &&
                    roadmapData.startQuarter &&
                    isQuarterBefore(
                      roadmapData.endQuarter,
                      roadmapData.startQuarter,
                    )
                  ) {
                    roadmapData.endQuarter = roadmapData.startQuarter;
                  }
                }}
              >
                {#each availableStartQuarters as quarter}
                  <option value={quarter}>{quarter}</option>
                {/each}
              </select>
            </div>
            <div class="form-control">
              <label class="label" for="endQuarter">
                <span class="label-text">Trimestre de fin</span>
              </label>
              <select
                id="endQuarter"
                class="select select-bordered w-full"
                bind:value={roadmapData.endQuarter}
                on:change={() => (isModified = true)}
              >
                {#each availableEndQuarters as quarter}
                  <option value={quarter}>{quarter}</option>
                {/each}
              </select>
            </div>
          </div>
          {#if roadmapData.startQuarter && roadmapData.endQuarter}
            <div class="text-sm text-gray-500 mt-2">
              Période sélectionnée : {roadmapData.startQuarter} → {roadmapData.endQuarter}
              ({getQuarterDuration(
                roadmapData.startQuarter,
                roadmapData.endQuarter,
              )} trimestres)
            </div>
          {/if}
        </div>
      </div>

      <!-- Roadmap View -->
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          <RoadmapView
            roadmap={roadmapData}
            readonly={false}
            {quarterOptions}
            {years}
            {quartersByYear}
            on:updateWorkstream={handleUpdateWorkstream}
            on:addWorkstream={handleAddWorkstream}
            on:removeWorkstream={handleRemoveWorkstream}
            on:openActivityModal={handleOpenActivityModal}
            on:openMilestoneModal={handleOpenMilestoneModal}
            on:deleteActivity={handleDeleteActivity}
            on:showHelp={handleShowHelp}
          />
        </div>
      </div>
    </div>
  {/if}
</main>

<!-- Modal Activité -->
{#if showActivityModal}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">
        {editingActivity
          ? "Modifier l'activité"
          : $_("common.ajouterUneActivite")}
      </h3>

      <div class="space-y-6">
        <div class="form-control w-full">
          <label class="label pb-1" for="activity-name">
            <span class="label-text font-medium">Nom de l'activité *</span>
          </label>
          <input
            id="activity-name"
            type="text"
            class="input input-bordered w-full"
            bind:value={activityForm.name}
            placeholder={translate("common.exAnalyseDesBesoins")}
          />
        </div>

        <div class="form-control w-full">
          <label class="label pb-1" for="activity-description">
            <span class="label-text font-medium"></span>
          </label>
          <textarea
            id="activity-description"
            class="textarea textarea-bordered w-full"
            bind:value={activityForm.description}
            placeholder={$_("domains.dashboard.form.descriptionDeLActivit")}
            rows="3"
          ></textarea>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="form-control w-full">
            <label class="label pb-1" for="activity-start-quarter">
              <span class="label-text font-medium">Trimestre de début</span>
            </label>
            <select
              id="activity-start-quarter"
              class="select select-bordered w-full"
              bind:value={activityForm.startQuarter}
            >
              {#each quarterOptions as quarter}
                <option value={quarter}>{quarter}</option>
              {/each}
            </select>
          </div>

          <div class="form-control w-full">
            <label class="label pb-1" for="activity-end-quarter">
              <span class="label-text font-medium">Trimestre de fin</span>
            </label>
            <select
              id="activity-end-quarter"
              class="select select-bordered w-full"
              bind:value={activityForm.endQuarter}
            >
              {#each quarterOptions as quarter}
                <option value={quarter}>{quarter}</option>
              {/each}
            </select>
          </div>
        </div>

        <div class="form-control w-full">
          <label class="label pb-1" for="activity-status">
            <span class="label-text font-medium"></span>
          </label>
          <select
            id="activity-status"
            class="select select-bordered w-full"
            bind:value={activityForm.status}
          >
            <option value="planned"></option>
            <option value="in-progress"></option>
            <option value="completed"></option>
            <option value="blocked"></option>
          </select>
        </div>
      </div>

      <div class="modal-action">
        <button
          class="btn btn-outline"
          on:click={closeActivityModal}
          aria-label={$_("domains.dashboard.form.annuler")}
        >
          Annuler
        </button>
        <button
          class="btn btn-primary"
          on:click={saveActivity}
          disabled={!activityForm.name.trim()}
          aria-label={editingActivity ? $_("common.actions.edit") : "Ajouter"}
        >
          {editingActivity ? $_("common.actions.edit") : "Ajouter"}
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- Modal Milestone -->
{#if showMilestoneModal}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">
        {editingMilestone ? $_("actions.modifierLeJalon") : "Ajouter un jalon"}
      </h3>

      <div class="space-y-6">
        <div class="form-control w-full">
          <label class="label pb-1" for="milestone-name">
            <span class="label-text font-medium">Nom du jalon *</span>
          </label>
          <input
            id="milestone-name"
            type="text"
            class="input input-bordered w-full"
            bind:value={milestoneForm.name}
            placeholder={$_("domains.dashboard.form.exLivraisonDeLAnalyse")}
          />
        </div>

        <div class="form-control w-full">
          <label class="label pb-1" for="milestone-description">
            <span class="label-text font-medium"></span>
          </label>
          <textarea
            id="milestone-description"
            class="textarea textarea-bordered w-full"
            bind:value={milestoneForm.description}
            placeholder={$_("forms.descriptionDuJalon")}
            rows="3"
          ></textarea>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="form-control w-full">
            <label class="label pb-1" for="milestone-quarter">
              <span class="label-text font-medium">Trimestre</span>
            </label>
            <select
              id="milestone-quarter"
              class="select select-bordered w-full"
              bind:value={milestoneForm.quarter}
            >
              {#each quarterOptions as quarter}
                <option value={quarter}>{quarter}</option>
              {/each}
            </select>
          </div>

          <div class="form-control w-full">
            <label class="label pb-1" for="milestone-status">
              <span class="label-text font-medium"></span>
            </label>
            <select
              id="milestone-status"
              class="select select-bordered w-full"
              bind:value={milestoneForm.status}
            >
              <option value="planned"></option>
              <option value="in-progress"></option>
              <option value="completed"></option>
              <option value="blocked"></option>
            </select>
          </div>
        </div>
      </div>

      <div class="modal-action">
        <button
          class="btn btn-outline"
          on:click={closeMilestoneModal}
          aria-label={$_("domains.dashboard.form.annuler")}
        >
          Annuler
        </button>
        <button
          class="btn btn-primary"
          on:click={saveMilestone}
          disabled={!milestoneForm.name.trim()}
          aria-label={editingMilestone
            ? $_("navigation.breadcrumbs.edit")
            : "Ajouter"}
        >
          {editingMilestone ? $_("navigation.breadcrumbs.edit") : "Ajouter"}
        </button>
      </div>
    </div>
  </div>
{/if}
