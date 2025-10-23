<script lang="ts">
  import type {
    RoadmapConfig,
    RoadmapWorkstream,
    RoadmapActivity,
    RoadmapMilestone,
  } from "$lib/types/solution-matrix";
  import { SolutionMatrixService } from "$lib/services/solution-matrix.service";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { createEventDispatcher } from "svelte";
  import { logger } from "$lib/utils/logger";
  import { _, t } from "$lib/i18n";

  export let roadmap: RoadmapConfig;
  export const matrixId: string = "";
  export let onSave: (updatedRoadmap: any) => Promise<void>;
  export let onCancel: () => void;

  const dispatch = createEventDispatcher();

  let localRoadmap = JSON.parse(JSON.stringify(roadmap));
  let isSaving: boolean = false;
  let saveError: string = "";

  // Couleurs par défaut pour les chantiers
  const defaultColors = ["#3B82F6", "#10B981", "#8B5CF6", "#F59E0B"];

  // Générer la liste des trimestres
  const generateQuarters = (
    startQuarter: string,
    endQuarter: string,
  ): string[] => {
    const quarters = [];
    const startYear = parseInt(startQuarter.split(" ")[1]);
    const startQ = parseInt(startQuarter.split(" ")[0].substring(1));
    const endYear = parseInt(endQuarter.split(" ")[1]);
    const endQ = parseInt(endQuarter.split(" ")[0].substring(1));

    for (let year = startYear; year <= endYear; year++) {
      const startQuarterForYear = year === startYear ? startQ : 1;
      const endQuarterForYear = year === endYear ? endQ : 4;

      for (
        let quarter = startQuarterForYear;
        quarter <= endQuarterForYear;
        quarter++
      ) {
        quarters.push(`Q${quarter} ${year}`);
      }
    }
    return quarters;
  };

  $: quarters = generateQuarters(
    localRoadmap.startQuarter,
    localRoadmap.endQuarter,
  );
  $: years = [...new Set(quarters.map((q) => q.split(" ")[1]))];

  // Ajouter un nouveau chantier
  const addWorkstream = () => {
    const newWorkstream: RoadmapWorkstream = {
      id: `workstream-${Date.now()}`,
      name: `Nouveau chantier ${localRoadmap.workstreams.length + 1}`,
      color:
        defaultColors[localRoadmap.workstreams.length % defaultColors.length],
      activities: [],
      milestones: [],
      order: localRoadmap.workstreams.length,
    };
    localRoadmap.workstreams = [...localRoadmap.workstreams, newWorkstream];
  };

  // Supprimer un chantier
  const deleteWorkstream = (workstreamId: string) => {
    if (confirm($t("actions.etesVousSurDeVouloirSupprimerCeChantier"))) {
      localRoadmap.workstreams = localRoadmap.workstreams.filter(
        (w: RoadmapWorkstream) => w.id !== workstreamId,
      );
    }
  };

  // Modifier le nom d'un chantier
  const updateWorkstreamName = (workstreamId: string, newName: string) => {
    const workstream = localRoadmap.workstreams.find(
      (w: RoadmapWorkstream) => w.id === workstreamId,
    );
    if (workstream) {
      workstream.name = newName;
      localRoadmap = { ...localRoadmap };
    }
  };

  // Modifier la couleur d'un chantier
  const updateWorkstreamColor = (workstreamId: string, newColor: string) => {
    const workstream = localRoadmap.workstreams.find(
      (w: RoadmapWorkstream) => w.id === workstreamId,
    );
    if (workstream) {
      workstream.color = newColor;
      localRoadmap = { ...localRoadmap };
    }
  };

  // Ajouter une activité
  const addActivity = (workstreamId: string) => {
    const workstream = localRoadmap.workstreams.find(
      (w: RoadmapWorkstream) => w.id === workstreamId,
    );
    if (workstream) {
      const newActivity: RoadmapActivity = {
        id: `activity-${Date.now()}`,
        name: $t("common.nouvelleActivite"),
        startDate: new Date().toISOString().split("T")[0],
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0],
        startQuarter: "Q1 2026",
        endQuarter: "Q1 2026",
        status: "planned",
        createdAt: new Date().toISOString(),
        createdBy: "current-user",
      };
      workstream.activities = [...workstream.activities, newActivity];
      localRoadmap = { ...localRoadmap };
    }
  };

  // Supprimer une activité
  const deleteActivity = (workstreamId: string, activityId: string) => {
    const workstream = localRoadmap.workstreams.find(
      (w: RoadmapWorkstream) => w.id === workstreamId,
    );
    if (workstream) {
      workstream.activities = workstream.activities.filter(
        (a: RoadmapActivity) => a.id !== activityId,
      );
      localRoadmap = { ...localRoadmap };
    }
  };

  // Ajouter un milestone
  const addMilestone = (workstreamId: string) => {
    const workstream = localRoadmap.workstreams.find(
      (w: RoadmapWorkstream) => w.id === workstreamId,
    );
    if (workstream) {
      const newMilestone: RoadmapMilestone = {
        id: `milestone-${Date.now()}`,
        name: "Nouveau milestone",
        date: new Date().toISOString().split("T")[0],
        quarter: "Q1 2026",
        status: "planned",
        metric: "",
        createdAt: new Date().toISOString(),
        createdBy: "current-user",
      };
      workstream.milestones = [...workstream.milestones, newMilestone];
      localRoadmap = { ...localRoadmap };
    }
  };

  // Supprimer un milestone
  const deleteMilestone = (workstreamId: string, milestoneId: string) => {
    const workstream = localRoadmap.workstreams.find(
      (w: RoadmapWorkstream) => w.id === workstreamId,
    );
    if (workstream) {
      workstream.milestones = workstream.milestones.filter(
        (m: RoadmapMilestone) => m.id !== milestoneId,
      );
      localRoadmap = { ...localRoadmap };
    }
  };

  // Sauvegarder les modifications
  const handleSave = async () => {
    isSaving = true;
    saveError = "";

    try {
      await onSave({
        startQuarter: localRoadmap.startQuarter,
        endQuarter: localRoadmap.endQuarter,
        workstreams: localRoadmap.workstreams,
      });
    } catch (error) {
      logger.error($t("states.erreurLorsDeLaSauvegarde"), error);
      saveError = $t("states.erreurLorsDeLaSauvegardeVeuillezReessayer");
    } finally {
      isSaving = false;
    }
  };

  // Grouper les trimestres par année pour l'affichage
  const getQuartersByYear = () => {
    const result: { [year: string]: string[] } = {};
    quarters.forEach((quarter) => {
      const year = quarter.split(" ")[1];
      if (!result[year]) result[year] = [];
      result[year].push(quarter);
    });
    return result;
  };

  $: quartersByYear = getQuartersByYear();

  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;
  let actions: any[] = [];
  export const className: string = "";
</script>

<div class="space-y-6">
  <!-- Configuration de la période -->
  <div class="card bg-base-100 shadow-xl">
    <div class="card-body">
      <h2 class="card-title">Configuration de la période</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="form-control">
          <label class="label" for="start-quarter">
            <span class="label-text">Trimestre de début</span>
          </label>
          <input
            id="start-quarter"
            type="text"
            class="input input-bordered"
            bind:value={localRoadmap.startQuarter}
            readonly
          />
        </div>
        <div class="form-control">
          <label class="label" for="end-quarter">
            <span class="label-text">Trimestre de fin</span>
          </label>
          <input
            id="end-quarter"
            type="text"
            class="input input-bordered"
            bind:value={localRoadmap.endQuarter}
            readonly
          />
        </div>
      </div>
    </div>
  </div>

  <!-- Gestion des chantiers -->
  <div class="card bg-base-100 shadow-xl">
    <div class="card-body">
      <div class="flex justify-between items-center mb-4">
        <h2 class="card-title">Chantiers</h2>
        <button
          aria-label={$_("domains.common.form.ajouterUnChantier")}
          class="btn btn-primary btn-sm"
          on:click={addWorkstream}
        >
          <Icon name="plus" size="sm" />
          Ajouter un chantier
        </button>
      </div>

      <div class="space-y-4">
        {#each localRoadmap.workstreams as workstream (workstream.id)}
          <div class="border border-base-300 rounded-lg p-4">
            <div class="flex items-center justify-between mb-4">
              <div class="flex items-center gap-3">
                <input
                  type="color"
                  class="w-8 h-8 rounded border-0"
                  bind:value={workstream.color}
                  on:change={(e: any) =>
                    updateWorkstreamColor(
                      workstream.id,
                      (e.target as HTMLInputElement).value,
                    )}
                />
                <input
                  type="text"
                  class="input input-bordered input-sm flex-1"
                  bind:value={workstream.name}
                  on:blur={(e: any) =>
                    updateWorkstreamName(
                      workstream.id,
                      (e.target as HTMLInputElement).value,
                    )}
                />
              </div>
              <button
                aria-label={$_("domains.common.form.supprimerLeChantierWorkstre")}
                class="btn btn-error btn-sm"
                on:click={() => deleteWorkstream(workstream.id)}
              >
                <Icon name="trash" size="sm" />
              </button>
            </div>

            <!-- Activités -->
            <div class="mb-4">
              <div class="flex justify-between items-center mb-2">
                <h4 class="font-medium">Activités</h4>
                <button
                  aria-label="Action"
                  class="btn btn-outline btn-xs"
                  on:click={() => addActivity(workstream.id)}
                >
                  <Icon name="plus" size="sm" />
                  Ajouter
                </button>
              </div>
              <div class="space-y-2">
                {#each workstream.activities as activity (activity.id)}
                  <div class="flex items-center gap-2 p-2 bg-base-200 rounded">
                    <input
                      type="text"
                      class="input input-bordered input-xs flex-1"
                      bind:value={activity.name}
                    />
                    <input
                      type="date"
                      class="input input-bordered input-xs"
                      bind:value={activity.startDate}
                    />
                    <span class="text-xs">→</span>
                    <input
                      type="date"
                      class="input input-bordered input-xs"
                      bind:value={activity.endDate}
                    />
                    <button
                      aria-label="Action"
                      class="btn btn-error btn-xs"
                      on:click={() =>
                        deleteActivity(workstream.id, activity.id)}
                    >
                      <Icon name="x" size="sm" />
                    </button>
                  </div>
                {/each}
              </div>
            </div>

            <!-- Milestones -->
            <div>
              <div class="flex justify-between items-center mb-2">
                <h4 class="font-medium">Milestones</h4>
                <button
                  aria-label="Action"
                  class="btn btn-outline btn-xs"
                  on:click={() => addMilestone(workstream.id)}
                >
                  <Icon name="plus" size="sm" />
                  Ajouter
                </button>
              </div>
              <div class="space-y-2">
                {#each workstream.milestones as milestone (milestone.id)}
                  <div class="flex items-center gap-2 p-2 bg-base-200 rounded">
                    <Icon name="star" size="sm" className="text-yellow-500" />
                    <input
                      type="text"
                      class="input input-bordered input-xs flex-1"
                      bind:value={milestone.name}
                    />
                    <input
                      type="date"
                      class="input input-bordered input-xs"
                      bind:value={milestone.date}
                    />
                    <input
                      type="text"
                      class="input input-bordered input-xs w-24"
                      placeholder={$t("common.metrique")}
                      bind:value={milestone.metric}
                    />
                    <button
                      aria-label="Action"
                      class="btn btn-error btn-xs"
                      on:click={() =>
                        deleteMilestone(workstream.id, milestone.id)}
                    >
                      <Icon name="x" size="sm" />
                    </button>
                  </div>
                {/each}
              </div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>

  <!-- Actions -->
  <div class="card bg-base-100 shadow-xl">
    <div class="card-body">
      {#if saveError}
        <div class="alert alert-error mb-4">
          <div>
            <Icon name="error" />
            <span>{saveError}</span>
          </div>
        </div>
      {/if}

      <div class="card-actions justify-end">
        <button
          aria-label="Action"
          class="btn btn-outline"
          on:click={onCancel}
          disabled={isSaving}
        >
          Annuler
        </button>
        <button
          aria-label="Action"
          class="btn btn-primary"
          on:click={handleSave}
          disabled={isSaving}
        >
          {#if isSaving}
            <span class="loading loading-spinner loading-sm"></span>
            Sauvegarde...
          {:else}
            <Icon name="check-circle" size="sm" />
            Sauvegarder
          {/if}
        </button>
      </div>
    </div>
  </div>
</div>
