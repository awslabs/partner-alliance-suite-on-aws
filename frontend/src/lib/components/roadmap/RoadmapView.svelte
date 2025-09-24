<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import WorkstreamActions from "./WorkstreamActions.svelte";
  import ActivityActions from "./ActivityActions.svelte";
  import { _, translate } from "$lib/i18n";
  import type {
    RoadmapConfig,
    RoadmapWorkstream,
    RoadmapActivity,
    RoadmapMilestone,
  } from "$lib/types/solution-matrix";
  import { t } from "$lib/i18n";

  export let roadmap: RoadmapConfig;
  export let readonly: boolean = false;
  export let quarterOptions: string[] = [];
  export let years: string[] = [];
  export let quartersByYear: { [year: string]: string[] } = {};

  const dispatch = createEventDispatcher();

  // États pour l'édition (uniquement si pas readonly)
  let editingWorkstream: string | null = null;
  let newWorkstreamName: string = "";
  let showAddWorkstream: boolean = false;

  // Convertir ActivityConfig vers RoadmapActivity
  const convertActivity = (activity: any): RoadmapActivity => ({
    id: activity.id,
    name: activity.name,
    description: activity.description,
    startDate: activity.startDate || "",
    endDate: activity.endDate || "",
    startQuarter: activity.startQuarter,
    endQuarter: activity.endQuarter,
    status: activity.status,
    createdAt: activity.createdAt || new Date().toISOString(),
    createdBy: activity.createdBy || "system",
  });

  // Convertir MilestoneConfig vers RoadmapMilestone
  const convertMilestone = (milestone: any): RoadmapMilestone => ({
    id: milestone.id,
    name: milestone.name,
    description: milestone.description,
    date: milestone.date || "",
    quarter: milestone.quarter,
    status: milestone.status,
    createdAt: milestone.createdAt || new Date().toISOString(),
    createdBy: milestone.createdBy || "system",
  });

  // Convertir WorkstreamConfig vers RoadmapWorkstream
  const convertWorkstream = (workstream: any): RoadmapWorkstream => ({
    id: workstream.id,
    name: workstream.name,
    color: workstream.color,
    order: workstream.order,
    activities: workstream.activities.map(convertActivity),
    milestones: workstream.milestones.map(convertMilestone),
  });

  // Calculer la largeur d'une activité en pourcentage
  const getActivityWidth = (
    activity: RoadmapActivity | any,
  ): { startPos: number; width: number } => {
    if (quarterOptions.length === 0) {
      return { startPos: 0, width: 100 };
    }

    const startIndex = quarterOptions.indexOf(activity.startQuarter);
    const endIndex = quarterOptions.indexOf(activity.endQuarter);
    const totalQuarters = quarterOptions.length;

    // Si les trimestres ne sont pas trouvés, utiliser des valeurs par défaut
    const safeStartIndex = startIndex >= 0 ? startIndex : 0;
    const safeEndIndex = endIndex >= 0 ? endIndex : safeStartIndex;

    const startPercent = (safeStartIndex / totalQuarters) * 100;
    const endPercent = ((safeEndIndex + 1) / totalQuarters) * 100;

    return {
      startPos: startPercent,
      width: Math.max(endPercent - startPercent, 100 / totalQuarters), // Largeur minimale d'un trimestre
    };
  };

  // Calculer la position d'un milestone en pourcentage
  const getMilestonePosition = (milestone: RoadmapMilestone | any): number => {
    if (quarterOptions.length === 0) {
      return 50; // Position au centre par défaut
    }

    const quarterIndex = quarterOptions.indexOf(milestone.quarter);
    const totalQuarters = quarterOptions.length;

    // Si le trimestre n'est pas trouvé, utiliser une valeur par défaut
    const safeQuarterIndex = quarterIndex >= 0 ? quarterIndex : 0;

    return ((safeQuarterIndex + 0.5) / totalQuarters) * 100; // Centré dans le trimestre
  };

  // Fonction pour calculer les conflits de superposition des activités
  function calculateActivityLayers(
    activities: RoadmapActivity[] | any[],
  ): Map<string, number> {
    const layers = new Map<string, number>();

    if (quarterOptions.length === 0) {
      // Si pas de trimestres, assigner des couches séquentielles
      activities.forEach((activity, index) => {
        layers.set(activity.id, index);
      });
      return layers;
    }

    const sortedActivities = [...activities].sort((a, b) => {
      const aStart = quarterOptions.indexOf(a.startQuarter);
      const bStart = quarterOptions.indexOf(b.startQuarter);
      return aStart - bStart;
    });

    sortedActivities.forEach((activity) => {
      const startIndex = quarterOptions.indexOf(activity.startQuarter);
      const endIndex = quarterOptions.indexOf(activity.endQuarter);

      // Utiliser des valeurs sûres si les trimestres ne sont pas trouvés
      const safeStartIndex = startIndex >= 0 ? startIndex : 0;
      const safeEndIndex = endIndex >= 0 ? endIndex : safeStartIndex;

      // Trouver la première couche disponible
      let layer: number = 0;
      let layerAvailable: boolean = false;

      while (!layerAvailable) {
        layerAvailable = true;

        // Vérifier si cette couche est libre pour toute la durée de l'activité
        for (const [otherActivityId, otherLayer] of layers.entries()) {
          if (otherLayer === layer) {
            const otherActivity = activities.find(
              (a) => a.id === otherActivityId,
            );
            if (otherActivity) {
              const otherStartIndex = quarterOptions.indexOf(
                otherActivity.startQuarter,
              );
              const otherEndIndex = quarterOptions.indexOf(
                otherActivity.endQuarter,
              );
              const safeOtherStartIndex =
                otherStartIndex >= 0 ? otherStartIndex : 0;
              const safeOtherEndIndex =
                otherEndIndex >= 0 ? otherEndIndex : safeOtherStartIndex;

              // Vérifier s'il y a chevauchement
              if (
                !(
                  safeEndIndex < safeOtherStartIndex ||
                  safeStartIndex > safeOtherEndIndex
                )
              ) {
                layerAvailable = false;
                break;
              }
            }
          }
        }

        if (!layerAvailable) {
          layer++;
        }
      }

      layers.set(activity.id, layer);
    });

    return layers;
  }

  // Fonctions d'édition (uniquement si pas readonly)
  function startEditWorkstream(workstreamId: string): void {
    if (readonly) return;
    editingWorkstream = workstreamId;
    const workstream = roadmap.workstreams.find((w) => w.id === workstreamId);
    if (workstream) {
      newWorkstreamName = workstream.name;
    }
  }

  function saveWorkstreamName(workstreamId: string): void {
    if (readonly) return;
    if (!newWorkstreamName.trim()) {
      cancelEditWorkstream();
      return;
    }
    dispatch("updateWorkstream", {
      workstreamId,
      name: newWorkstreamName.trim(),
    });
    editingWorkstream = null;
    newWorkstreamName = "";
  }

  function cancelEditWorkstream(): void {
    editingWorkstream = null;
    newWorkstreamName = "";
  }

  function addWorkstream(): void {
    if (readonly || !newWorkstreamName.trim()) return;
    dispatch("addWorkstream", { name: newWorkstreamName.trim() });
    showAddWorkstream = false;
    newWorkstreamName = "";
  }

  function removeWorkstream(workstreamId: string): void {
    if (readonly) return;
    if (confirm(translate("actions.etesVousSurDeVouloirSupprimerCeChantier"))) {
      dispatch("removeWorkstream", { workstreamId });
    }
  }

  // Gestionnaires d'événements pour les activités
  function handleEditActivity(event: CustomEvent): void {
    const { workstreamId, activity } = event.detail;
    dispatch("openActivityModal", { workstreamId, activity });
  }

  function handleDeleteActivity(event: CustomEvent): void {
    const { workstreamId, activityId } = event.detail;
    if (
      confirm(translate("actions.etesVousSurDeVouloirSupprimerCetteActivite"))
    ) {
      dispatch("deleteActivity", { workstreamId, activityId });
    }
  }

  // Gestionnaires d'événements pour les chantiers
  function handleDeleteWorkstream(event: CustomEvent): void {
    removeWorkstream(event.detail.workstreamId);
  }

  function handleEditWorkstream(event: CustomEvent): void {
    startEditWorkstream(event.detail.workstreamId);
  }

  function handleAddActivity(event: CustomEvent): void {
    openActivityModal(event.detail.workstreamId);
  }

  function handleAddMilestone(event: CustomEvent): void {
    openMilestoneModal(event.detail.workstreamId);
  }

  // Gestionnaires d'événements globaux
  function handleAddWorkstream(): void {
    showAddWorkstream = true;
  }

  function handleShowHelp(): void {
    dispatch("showHelp");
  }

  function openActivityModal(
    workstreamId: string,
    activity?: RoadmapActivity,
  ): void {
    if (readonly) return;
    dispatch("openActivityModal", { workstreamId, activity });
  }

  function openMilestoneModal(
    workstreamId: string,
    milestone?: RoadmapMilestone,
  ): void {
    if (readonly) return;
    dispatch("openMilestoneModal", { workstreamId, milestone });
  }

  // Fonction pour obtenir les classes CSS selon le statut de l'activité
  function getActivityClasses(activity: RoadmapActivity): any {
    switch (activity.status) {
      case "completed":
        return {
          bgClass: "bg-gray-400",
          textClass: "text-white",
          opacityClass: "opacity-70",
          borderClass: "",
          extraClasses: "saturate-50",
        };

      case "blocked":
        return {
          bgClass: "bg-white",
          textClass: "text-error",
          opacityClass: "opacity-100",
          borderClass: "border-2 border-dashed border-error",
          extraClasses: "",
        };

      case "in-progress":
        return {
          bgClass: "", // Sera défini par la couleur du workstream
          textClass: "text-white",
          opacityClass: "opacity-90",
          borderClass: "border-2 border-solid",
          extraClasses: "ring-2 ring-opacity-50",
        };

      case "planned":
      default:
        return {
          bgClass: "", // Sera défini par la couleur du workstream
          textClass: "text-white",
          opacityClass: "opacity-80",
          borderClass: "",
          extraClasses: "",
        };
    }
  }

  // Fonction pour obtenir les classes CSS selon le statut du jalon
  function getMilestoneClasses(milestone: RoadmapMilestone): string {
    switch (milestone.status) {
      case "completed":
        return "text-success opacity-100";

      case "blocked":
        return "text-error opacity-100";

      case "in-progress":
        return "text-warning opacity-100";

      case "planned":
      default:
        return "text-warning opacity-80";
    }
  }

  // Fonction pour obtenir la couleur de fond selon le workstream (pour les activités normales)
  function getWorkstreamBgClass(color: string): string {
    // Mapping des couleurs hex vers les classes Tailwind
    const colorMap: { [key: string]: string } = {
      "#3B82F6": "bg-blue-500",
      "#10B981": "bg-emerald-500",
      "#8B5CF6": "bg-violet-500",
      "#F59E0B": "bg-amber-500",
      "#EF4444": "bg-red-500",
      "#6B7280": "bg-gray-500",
      "#EC4899": "bg-pink-500",
      "#14B8A6": "bg-teal-500",
    };

    return colorMap[color] || "bg-blue-500";
  }

  // Fonction pour obtenir le label du statut
  function getStatusLabel(status: string): string {
    switch (status) {
      case "completed":
        return translate("common.states.completed");
      case "in-progress":
        return translate("common.states.inProgress");
      case "planned":
        return translate("common.planifie");
      case "blocked":
        return translate("common.bloque");
      default:
        return status;
    }
  }

  // Action pour focus automatique sur les inputs
  function focusOnMount(node: HTMLElement): void {
    // Utiliser setTimeout pour s'assurer que l'élément est bien rendu
    setTimeout(() => {
      node.focus();
      if (node instanceof HTMLInputElement) {
        node.select();
      }
    }, 10);
  }

  // Auto-generated variable declarations to fix TypeScript errors
  let error: string | null = null;
  let actions: any[] = [];
</script>

<div class="overflow-x-auto max-h-[70vh]">
  <div class="roadmap-grid min-w-max">
    <!-- En-tête avec les années et trimestres -->
    <div class="roadmap-header bg-base-200 sticky top-0 z-10">
      <!-- Ligne des années -->
      <div class="year-row flex border-b border-base-300">
        <div
          class="workstream-column w-48 p-3 font-semibold border-r border-base-300 flex items-center justify-between"
        >
          <span>Chantiers</span>
          {#if !readonly}
            <button
              aria-label={$_("domains.common.general.ajouterUnChantier")}
              class="btn btn-ghost btn-xs opacity-50 hover:opacity-100"
              on:click={() => (showAddWorkstream = true)}
              title={$_("domains.common.general.ajouterUnChantier")}
            >
              <Icon name="plus" />
            </button>
          {/if}
        </div>
        {#each years as year}
          <div
            class="year-header text-center font-semibold p-3 border-r border-base-300"
            style="width: {quartersByYear[year]
              ? quartersByYear[year].length * 150
              : 150}px;"
          >
            {year}
          </div>
        {/each}
      </div>

      <!-- Ligne des trimestres -->
      <div class="quarter-row flex border-b-2 border-base-300">
        <div class="workstream-column w-48 border-r border-base-300"></div>
        {#each quarterOptions as quarter}
          <div
            class="quarter-header text-center p-2 border-r border-base-300 text-sm w-[150px]"
          >
            {quarter.split(" ")[0]}
          </div>
        {/each}
      </div>
    </div>

    <!-- Corps de la roadmap -->
    <div class="roadmap-body">
      {#each roadmap?.workstreams || [] as workstream (workstream.id)}
        {@const activityLayers = calculateActivityLayers(workstream.activities)}
        {@const maxLayers = Math.max(
          1,
          activityLayers.size > 0
            ? Math.max(
                ...Array.from(activityLayers.values()).map((v) => Number(v)),
              ) + 1
            : 1,
        )}
        {@const milestonesZoneHeight = 50}
        <!-- Hauteur fixe pour les milestones -->
        {@const activitiesZoneHeight = Math.max(60, maxLayers * 34 + 20)}
        {@const minHeight = milestonesZoneHeight + activitiesZoneHeight}
        <!-- Zone jalons + zone activités -->
        <div
          class="workstream-row flex border-b border-base-300 {readonly
            ? ''
            : 'hover group'}"
          style="background-color: {workstream.color ||
            '#3B82F6'}10; min-height: {minHeight}px;"
        >
          <!-- Colonne du nom du chantier -->
          <div
            class="workstream-name w-48 p-3 border-r border-base-300 flex flex-col gap-2"
          >
            <div class="flex items-center">
              {#if editingWorkstream === workstream.id && !readonly}
                <input
                  type="text"
                  class="input input-bordered input-xs flex-1"
                  bind:value={newWorkstreamName}
                  use:focusOnMount
                  on:blur={(e: any) => {
                    // Ne sauvegarder que si on est encore en mode édition
                    // (évite le double appel après Enter)
                    if (editingWorkstream === workstream.id) {
                      saveWorkstreamName(workstream.id);
                    }
                  }}
                  on:keydown={(e: any) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      saveWorkstreamName(workstream.id);
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      cancelEditWorkstream();
                    }
                  }}
                  on:click={(e: any) => e.stopPropagation()}
                />
              {:else if readonly}
                <span class="font-medium flex-1">
                  {workstream.name}
                </span>
              {:else}
                <span
                  class="font-medium cursor-pointer flex-1 hover:bg-gray-100 px-1 py-0.5 rounded"
                  role="button"
                  tabindex="0"
                  on:click={(e: any) => {
                    e.stopPropagation();
                    startEditWorkstream(workstream.id);
                  }}
                  on:keydown={(e: any) => {
                    if (e.key === "Enter") {
                      e.stopPropagation();
                      startEditWorkstream(workstream.id);
                    }
                  }}
                >
                  {workstream.name}
                </span>
              {/if}
            </div>

            <!-- Actions standardisées pour le chantier -->
            {#if !readonly}
              <WorkstreamActions
                workstream={convertWorkstream(workstream)}
                {readonly}
                isEditing={editingWorkstream === workstream.id}
                on:deleteWorkstream={handleDeleteWorkstream}
                on:editWorkstream={handleEditWorkstream}
                on:addActivity={handleAddActivity}
                on:addMilestone={handleAddMilestone}
              />
            {/if}
          </div>

          <!-- Zone principale divisée en deux parties -->
          <div
            class="main-zone relative flex-1"
            style="width: {quarterOptions.length * 150}px;"
          >
            <!-- Lignes de séparation des trimestres -->
            {#each quarterOptions as _, qIndex}
              <div
                class="absolute top-0 bottom-0 border-r border-base-300 pointer-events-none"
                style="left: {(qIndex + 1) * 150}px;"
              ></div>
            {/each}

            <!-- Zone des activités (partie haute) -->
            <div
              class="activities-zone absolute top-0 left-0 right-0 border-b border-gray-200"
              style="height: {activitiesZoneHeight}px;"
            >
              {#each workstream.activities as activity}
                {@const activityPos = getActivityWidth(activity)}
                {@const layer = activityLayers.get(activity.id) || 0}
                {@const verticalOffset = layer * 34}
                {@const activityClasses = getActivityClasses(
                  convertActivity(activity),
                )}
                {@const workstreamBgClass = getWorkstreamBgClass(
                  workstream.color || "#3B82F6",
                )}
                {#if readonly}
                  <div
                    class="absolute h-8 rounded-l-md rounded-r-none flex items-center px-2 text-xs font-medium shadow-sm transition-all duration-200 {activityClasses.textClass} {activityClasses.opacityClass} {activityClasses.borderClass} {activityClasses.extraClasses} {activityClasses.bgClass ||
                      workstreamBgClass}"
                    style="
                      left: calc({activityPos.startPos}% + 2px);
                      width: calc({activityPos.width}% - 4px);
                      top: {10 + verticalOffset}px;
                      clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 0 100%);
                      {activityClasses.borderClass &&
                    activity.status === 'in-progress'
                      ? `border-color: ${workstream.color || '#3B82F6'};`
                      : ''}
                    "
                    title="{activity.name} ({activity.startQuarter} - {activity.endQuarter}) - {getStatusLabel(
                      activity.status,
                    )}"
                  >
                    <span class="truncate">{activity.name}</span>
                  </div>
                {:else}
                  <div
                    class="absolute h-8 rounded-l-md rounded-r-none flex items-center px-2 text-xs font-medium shadow-sm transition-all duration-200 cursor-pointer hover:shadow-md hover:-translate-y-0.5 group {activityClasses.textClass} {activityClasses.opacityClass} {activityClasses.borderClass} {activityClasses.extraClasses} {activityClasses.bgClass ||
                      workstreamBgClass}"
                    style="
                      left: calc({activityPos.startPos}% + 2px);
                      width: calc({activityPos.width}% - 4px);
                      top: {10 + verticalOffset}px;
                      clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 0 100%);
                      {activityClasses.borderClass &&
                    activity.status === 'in-progress'
                      ? `border-color: ${workstream.color || '#3B82F6'};`
                      : ''}
                    "
                    role="button"
                    tabindex="0"
                    title="{activity.name} ({activity.startQuarter} - {activity.endQuarter}) - {getStatusLabel(
                      activity.status,
                    )}"
                    on:click={() =>
                      openActivityModal(
                        workstream.id,
                        convertActivity(activity),
                      )}
                    on:keydown={(e: any) =>
                      e.key === "Enter" &&
                      openActivityModal(
                        workstream.id,
                        convertActivity(activity),
                      )}
                  >
                    <span class="truncate">{activity.name}</span>

                    <!-- Actions pour l'activité -->
                    <ActivityActions
                      activity={convertActivity(activity)}
                      workstreamId={workstream.id}
                      {readonly}
                      on:editActivity={handleEditActivity}
                      on:deleteActivity={handleDeleteActivity}
                    />
                  </div>
                {/if}
              {/each}
            </div>

            <!-- Zone des jalons (partie basse) - hauteur fixe -->
            <div
              class="milestones-zone absolute left-0 right-0 bottom-0"
              style="height: {milestonesZoneHeight}px; background-color: {workstream.color ||
                '#3B82F6'}05;"
            >
              <!-- Ligne de référence pour les jalons -->
              <div
                class="absolute w-full border-t border-gray-300 opacity-20 pointer-events-none top-[25px]"
              ></div>

              <!-- Jalons de ce chantier -->
              {#each workstream.milestones as milestone}
                {@const milestonePos = getMilestonePosition(milestone)}
                {@const milestoneClasses = getMilestoneClasses(
                  convertMilestone(milestone),
                )}
                {#if readonly}
                  <div
                    class="absolute flex items-center justify-center"
                    style="left: {milestonePos}%; top: 15px; width: 24px; height: 24px; transform: translateX(-50%);"
                    title="{milestone.name} - {milestone.quarter} - {getStatusLabel(
                      milestone.status,
                    )}"
                  >
                    <span
                      class="text-xl hover:scale-110 transition-transform drop-shadow-sm {milestoneClasses}"
                      >★</span
                    >
                  </div>
                {:else}
                  <div
                    class="absolute flex items-center justify-center"
                    style="left: {milestonePos}%; top: 15px; width: 24px; height: 24px; transform: translateX(-50%);"
                    role="button"
                    tabindex="0"
                    title="{milestone.name} - {milestone.quarter} - {getStatusLabel(
                      milestone.status,
                    )}"
                    on:click={() =>
                      openMilestoneModal(
                        workstream.id,
                        convertMilestone(milestone),
                      )}
                    on:keydown={(e: any) =>
                      e.key === "Enter" &&
                      openMilestoneModal(
                        workstream.id,
                        convertMilestone(milestone),
                      )}
                  >
                    <span
                      class="text-xl cursor-pointer hover:scale-110 transition-transform drop-shadow-sm {milestoneClasses}"
                      >★</span
                    >
                  </div>
                {/if}
              {/each}
            </div>
          </div>
        </div>
      {/each}

      <!-- Ligne pour ajouter un nouveau chantier -->
      {#if !readonly && showAddWorkstream}
        <div
          class="workstream-row flex border-b border-base-300 min-h-16 bg-base-100"
        >
          <div
            class="workstream-name w-48 p-3 border-r border-base-300 flex flex-col gap-2"
          >
            <div class="flex items-center">
              <input
                type="text"
                class="input input-bordered input-xs flex-1"
                placeholder={translate("forms.nomDuNouveauChantier")}
                bind:value={newWorkstreamName}
                use:focusOnMount
                on:keydown={(e: any) => {
                  if (e.key === "Enter") {
                    addWorkstream();
                  } else if (e.key === "Escape") {
                    showAddWorkstream = false;
                    newWorkstreamName = "";
                  }
                }}
              />
            </div>
            <div class="flex gap-1">
              <button
                aria-label={$_("domains.common.general.confirmerLAjoutDuChantier")}
                class="btn btn-ghost btn-xs btn-success"
                on:click={addWorkstream}
                disabled={!newWorkstreamName.trim()}
              >
                <Icon name="check-circle" />
              </button>
              <button
                aria-label={$_("domains.common.general.annulerLAjoutDuChantier")}
                class="btn btn-ghost btn-xs"
                on:click={() => {
                  showAddWorkstream = false;
                  newWorkstreamName = "";
                }}
              >
                <Icon name="x" />
              </button>
            </div>
          </div>
          <div class="flex-1" style="width: {quarterOptions.length * 150}px;">
            <!-- Zone vide pour l'alignement -->
          </div>
        </div>
      {/if}
    </div>
  </div>
</div>
