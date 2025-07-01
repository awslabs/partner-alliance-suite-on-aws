<script lang="ts">
  import type { RoadmapConfig, RoadmapWorkstream, RoadmapActivity, RoadmapMilestone, ActivityConfig, MilestoneConfig, WorkstreamConfig } from '$lib/types/solution-matrix';
  import { SolutionMatrixService } from '$lib/services/solution-matrix.service';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { createEventDispatcher } from 'svelte';

  export let roadmap: RoadmapConfig;
  export let readonly = false;
  export let matrixId: string = '';

  const dispatch = createEventDispatcher();

  // États pour l'édition
  let editingWorkstream: string | null = null;
  let editingActivity: string | null = null;
  let editingMilestone: string | null = null;
  let newWorkstreamName = '';
  let showAddWorkstreamForm = false;

  // Générer la liste des trimestres entre start et end
  const generateQuarters = (startQuarter: string, endQuarter: string): string[] => {
    const quarters = [];
    const startYear = parseInt(startQuarter.split(' ')[1]);
    const startQ = parseInt(startQuarter.split(' ')[0].substring(1));
    const endYear = parseInt(endQuarter.split(' ')[1]);
    const endQ = parseInt(endQuarter.split(' ')[0].substring(1));

    for (let year = startYear; year <= endYear; year++) {
      const startQuarterForYear = year === startYear ? startQ : 1;
      const endQuarterForYear = year === endYear ? endQ : 4;
      
      for (let quarter = startQuarterForYear; quarter <= endQuarterForYear; quarter++) {
        quarters.push(`Q${quarter} ${year}`);
      }
    }
    return quarters;
  };

  $: quarters = generateQuarters(roadmap.startQuarter, roadmap.endQuarter);
  $: years = [...new Set(quarters.map(q => q.split(' ')[1]))];

  // Calculer la position d'une activité ou milestone dans la grille
  const getPositionInGrid = (date: string): { quarterIndex: number; position: number } => {
    const [year, month, day] = date.split('-').map(Number);
    const quarter = Math.ceil(month / 3);
    const quarterString = `Q${quarter} ${year}`;
    const quarterIndex = quarters.indexOf(quarterString);
    
    // Position dans le trimestre (0-100%)
    const monthInQuarter = ((month - 1) % 3) + 1;
    const daysInMonth = new Date(year, month, 0).getDate();
    const position = ((monthInQuarter - 1) * 100 / 3) + ((day - 1) * 100 / 3 / daysInMonth);
    
    return { quarterIndex, position };
  };

  // Calculer la largeur d'une activité
  const getActivityWidth = (activity: RoadmapActivity | ActivityConfig): { startPos: number; width: number } => {
    // Pour ActivityConfig, utiliser les trimestres si les dates ne sont pas disponibles
    let startDate: string, endDate: string;
    
    if ('startDate' in activity && activity.startDate) {
      startDate = activity.startDate;
      endDate = activity.endDate!;
    } else {
      // Convertir les trimestres en dates approximatives
      const activityConfig = activity as ActivityConfig;
      startDate = quarterToDate(activityConfig.startQuarter, true);
      endDate = quarterToDate(activityConfig.endQuarter, false);
    }
    
    const startPos = getPositionInGrid(startDate);
    const endPos = getPositionInGrid(endDate);
    
    const totalQuarters = quarters.length;
    const startPercent = (startPos.quarterIndex + startPos.position / 100) / totalQuarters * 100;
    const endPercent = (endPos.quarterIndex + endPos.position / 100) / totalQuarters * 100;
    
    return {
      startPos: startPercent,
      width: endPercent - startPercent
    };
  };

  // Calculer la position d'un milestone
  const getMilestonePosition = (milestone: RoadmapMilestone | MilestoneConfig): number => {
    let date: string;
    
    if ('date' in milestone && milestone.date) {
      date = milestone.date;
    } else {
      // Convertir le trimestre en date approximative
      const milestoneConfig = milestone as MilestoneConfig;
      date = quarterToDate(milestoneConfig.quarter, true);
    }
    
    const pos = getPositionInGrid(date);
    const totalQuarters = quarters.length;
    return (pos.quarterIndex + pos.position / 100) / totalQuarters * 100;
  };

  // Fonction pour convertir un trimestre en date
  function quarterToDate(quarter: string, isStart: boolean = true): string {
    const [q, year] = quarter.split(' ');
    const quarterNum = parseInt(q.substring(1));
    const yearNum = parseInt(year);
    
    if (isStart) {
      // Date de début du trimestre
      const month = (quarterNum - 1) * 3 + 1;
      return `${yearNum}-${month.toString().padStart(2, '0')}-01`;
    } else {
      // Date de fin du trimestre
      const month = quarterNum * 3;
      const lastDay = new Date(yearNum, month, 0).getDate();
      return `${yearNum}-${month.toString().padStart(2, '0')}-${lastDay}`;
    }
  }

  // Grouper les trimestres par année pour l'affichage
  const getQuartersByYear = () => {
    const result: { [year: string]: string[] } = {};
    quarters.forEach(quarter => {
      const year = quarter.split(' ')[1];
      if (!result[year]) result[year] = [];
      result[year].push(quarter);
    });
    return result;
  };

  $: quartersByYear = getQuartersByYear();

  // Fonction pour calculer les conflits de superposition des activités
  function calculateActivityLayers(activities: (RoadmapActivity | ActivityConfig)[]): Map<string, number> {
    const layers = new Map<string, number>();
    const sortedActivities = [...activities].sort((a, b) => {
      let aStart: number, bStart: number;
      
      if ('startDate' in a && a.startDate) {
        const aPos = getPositionInGrid(a.startDate);
        aStart = aPos.quarterIndex;
      } else {
        const aConfig = a as ActivityConfig;
        aStart = quarters.findIndex(q => q === aConfig.startQuarter);
      }
      
      if ('startDate' in b && b.startDate) {
        const bPos = getPositionInGrid(b.startDate);
        bStart = bPos.quarterIndex;
      } else {
        const bConfig = b as ActivityConfig;
        bStart = quarters.findIndex(q => q === bConfig.startQuarter);
      }
      
      return aStart - bStart;
    });

    sortedActivities.forEach(activity => {
      let startIndex: number, endIndex: number;
      
      if ('startDate' in activity && activity.startDate) {
        const startPos = getPositionInGrid(activity.startDate);
        const endPos = getPositionInGrid(activity.endDate!);
        startIndex = startPos.quarterIndex;
        endIndex = endPos.quarterIndex;
      } else {
        const activityConfig = activity as ActivityConfig;
        startIndex = quarters.findIndex(q => q === activityConfig.startQuarter);
        endIndex = quarters.findIndex(q => q === activityConfig.endQuarter);
      }
      
      // Trouver la première couche disponible
      let layer = 0;
      let layerAvailable = false;
      
      while (!layerAvailable) {
        layerAvailable = true;
        
        // Vérifier si cette couche est libre pour toute la durée de l'activité
        for (const [otherActivityId, otherLayer] of layers.entries()) {
          if (otherLayer === layer) {
            const otherActivity = activities.find(a => a.id === otherActivityId);
            if (otherActivity) {
              let otherStartIndex: number, otherEndIndex: number;
              
              if ('startDate' in otherActivity && otherActivity.startDate) {
                const otherStartPos = getPositionInGrid(otherActivity.startDate);
                const otherEndPos = getPositionInGrid(otherActivity.endDate!);
                otherStartIndex = otherStartPos.quarterIndex;
                otherEndIndex = otherEndPos.quarterIndex;
              } else {
                const otherConfig = otherActivity as ActivityConfig;
                otherStartIndex = quarters.findIndex(q => q === otherConfig.startQuarter);
                otherEndIndex = quarters.findIndex(q => q === otherConfig.endQuarter);
              }
              
              // Vérifier s'il y a chevauchement
              if (!(endIndex < otherStartIndex || startIndex > otherEndIndex)) {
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

  // Fonction pour calculer les couches des jalons (alignement global)
  function calculateMilestoneLayers(allWorkstreams: (RoadmapWorkstream | WorkstreamConfig)[]): Map<string, number> {
    const layers = new Map<string, number>();
    const allMilestones: { milestone: RoadmapMilestone | MilestoneConfig, workstreamId: string }[] = [];
    
    // Collecter tous les jalons de tous les chantiers
    allWorkstreams.forEach(workstream => {
      workstream.milestones.forEach(milestone => {
        allMilestones.push({ milestone, workstreamId: workstream.id });
      });
    });

    // Trier par trimestre/date
    const sortedMilestones = allMilestones.sort((a, b) => {
      let aQuarter: string, bQuarter: string;
      
      if ('date' in a.milestone && a.milestone.date) {
        const aPos = getPositionInGrid(a.milestone.date);
        aQuarter = quarters[aPos.quarterIndex] || '';
      } else {
        aQuarter = (a.milestone as MilestoneConfig).quarter;
      }
      
      if ('date' in b.milestone && b.milestone.date) {
        const bPos = getPositionInGrid(b.milestone.date);
        bQuarter = quarters[bPos.quarterIndex] || '';
      } else {
        bQuarter = (b.milestone as MilestoneConfig).quarter;
      }
      
      const aQuarterIndex = quarters.indexOf(aQuarter);
      const bQuarterIndex = quarters.indexOf(bQuarter);
      return aQuarterIndex - bQuarterIndex;
    });

    // Assigner les couches globalement
    sortedMilestones.forEach(({ milestone }) => {
      let quarterIndex: number;
      
      if ('date' in milestone && milestone.date) {
        const pos = getPositionInGrid(milestone.date);
        quarterIndex = pos.quarterIndex;
      } else {
        const milestoneConfig = milestone as MilestoneConfig;
        quarterIndex = quarters.indexOf(milestoneConfig.quarter);
      }
      
      // Trouver la première couche disponible pour ce trimestre
      let layer = 0;
      let layerAvailable = false;
      
      while (!layerAvailable) {
        layerAvailable = true;
        
        // Vérifier si cette couche est libre dans ce trimestre
        for (const [otherMilestoneId, otherLayer] of layers.entries()) {
          if (otherLayer === layer) {
            const otherMilestone = allMilestones.find(m => m.milestone.id === otherMilestoneId)?.milestone;
            if (otherMilestone) {
              let otherQuarterIndex: number;
              
              if ('date' in otherMilestone && otherMilestone.date) {
                const otherPos = getPositionInGrid(otherMilestone.date);
                otherQuarterIndex = otherPos.quarterIndex;
              } else {
                const otherConfig = otherMilestone as MilestoneConfig;
                otherQuarterIndex = quarters.indexOf(otherConfig.quarter);
              }
              
              // Si même trimestre, conflit
              if (quarterIndex === otherQuarterIndex) {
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
      
      layers.set(milestone.id, layer);
    });

    return layers;
  }

  // Variables réactives pour l'alignement des jalons
  $: milestoneLayers = calculateMilestoneLayers(roadmap.workstreams);
  $: maxMilestoneLayer = Math.max(0, ...Array.from(milestoneLayers.values()));

  // Fonctions d'édition
  const handleAddWorkstream = async () => {
    if (!newWorkstreamName.trim() || !matrixId) return;

    try {
      await SolutionMatrixService.createWorkstream(matrixId, {
        name: newWorkstreamName.trim()
      });
      dispatch('roadmapUpdated');
      newWorkstreamName = '';
      showAddWorkstreamForm = false;
    } catch (error) {
      console.error('Erreur lors de l\'ajout du chantier:', error);
      alert('Erreur lors de l\'ajout du chantier');
    }
  };

  const handleUpdateWorkstreamName = async (workstreamId: string, newName: string) => {
    if (!matrixId || !newName.trim()) return;

    try {
      await SolutionMatrixService.updateWorkstream(matrixId, workstreamId, {
        name: newName.trim()
      });
      dispatch('roadmapUpdated');
      editingWorkstream = null;
    } catch (error) {
      console.error('Erreur lors de la modification du chantier:', error);
      alert('Erreur lors de la modification du chantier');
    }
  };

  const handleDeleteWorkstream = async (workstreamId: string) => {
    if (!matrixId || !confirm('Êtes-vous sûr de vouloir supprimer ce chantier ?')) return;

    try {
      await SolutionMatrixService.deleteWorkstream(matrixId, workstreamId);
      dispatch('roadmapUpdated');
    } catch (error) {
      console.error('Erreur lors de la suppression du chantier:', error);
      alert('Erreur lors de la suppression du chantier');
    }
  };

  const handleAddActivity = async (workstreamId: string) => {
    if (!matrixId) return;

    const name = prompt('Nom de l\'activité:');
    if (!name) return;

    const startDate = prompt('Date de début (YYYY-MM-DD):');
    if (!startDate) return;

    const endDate = prompt('Date de fin (YYYY-MM-DD):');
    if (!endDate) return;

    try {
      await SolutionMatrixService.createActivity(matrixId, workstreamId, {
        name,
        startDate,
        endDate
      });
      dispatch('roadmapUpdated');
    } catch (error) {
      console.error('Erreur lors de l\'ajout de l\'activité:', error);
      alert('Erreur lors de l\'ajout de l\'activité');
    }
  };

  const handleAddMilestone = async (workstreamId: string) => {
    if (!matrixId) return;

    const name = prompt('Nom du milestone:');
    if (!name) return;

    const date = prompt('Date (YYYY-MM-DD):');
    if (!date) return;

    const metric = prompt('Métrique (optionnel):') || undefined;

    try {
      await SolutionMatrixService.createMilestone(matrixId, workstreamId, {
        name,
        date,
        metric
      });
      dispatch('roadmapUpdated');
    } catch (error) {
      console.error('Erreur lors de l\'ajout du milestone:', error);
      alert('Erreur lors de l\'ajout du milestone');
    }
  };
</script>

<div class="roadmap-container overflow-x-auto">
  <div class="roadmap-grid min-w-max">
    <!-- En-tête avec les années et trimestres -->
    <div class="roadmap-header bg-base-200 sticky top-0 z-10">
      <!-- Ligne des années -->
      <div class="year-row flex border-b border-base-300">
        <div class="workstream-column w-48 p-3 font-semibold border-r border-base-300">
          Chantiers
        </div>
        {#each years as year}
          <div 
            class="year-header text-center font-semibold p-3 border-r border-base-300"
            style="width: {quartersByYear[year].length * 150}px;"
          >
            {year}
          </div>
        {/each}
      </div>
      
      <!-- Ligne des trimestres -->
      <div class="quarter-row flex border-b-2 border-base-300">
        <div class="workstream-column w-48 border-r border-base-300"></div>
        {#each quarters as quarter}
          <div class="quarter-header text-center p-2 border-r border-base-300 text-sm" style="width: 150px;">
            {quarter.split(' ')[0]}
          </div>
        {/each}
      </div>
    </div>

    <!-- Corps de la roadmap -->
    <div class="roadmap-body">
      {#each roadmap.workstreams as workstream, index}
        {@const activityLayers = calculateActivityLayers(workstream.activities)}
        {@const maxLayers = Math.max(1, activityLayers.size > 0 ? Math.max(...Array.from(activityLayers.values()).map(v => Number(v))) + 1 : 1)}
        {@const milestoneMinHeight = Math.max(76, maxMilestoneLayer * 26 + 78)}
        {@const minHeight = Math.max(64, Math.max(maxLayers * 32 + 16, milestoneMinHeight))}
        <div class="workstream-row flex border-b border-base-300" style="background-color: {workstream.color}10; min-height: {minHeight}px;">
          <!-- Colonne du nom du chantier -->
          <div class="workstream-name w-48 p-3 border-r border-base-300 flex items-center justify-between">
            <div class="flex items-center flex-1">
              {#if editingWorkstream === workstream.id && !readonly}
                <input
                  type="text"
                  class="input input-bordered input-xs flex-1"
                  value={workstream.name}
                  on:blur={(e) => handleUpdateWorkstreamName(workstream.id, (e.target as HTMLInputElement).value)}
                  on:keydown={(e) => {
                    if (e.key === 'Enter') {
                      handleUpdateWorkstreamName(workstream.id, (e.target as HTMLInputElement).value);
                    } else if (e.key === 'Escape') {
                      editingWorkstream = null;
                    }
                  }}
                />
              {:else}
                <span
                  class="font-medium cursor-pointer flex-1"
                  role="button"
                  tabindex="0"
                  on:click={() => !readonly && (editingWorkstream = workstream.id)}
                  on:keydown={(e) => e.key === 'Enter' && !readonly && (editingWorkstream = workstream.id)}
                >
                  {workstream.name}
                </span>
              {/if}
            </div>
            {#if !readonly}
              <div class="flex gap-1">
                <button
                  class="btn btn-ghost btn-xs"
                  on:click={() => editingWorkstream = workstream.id}
                  title="Modifier le nom"
                >
                  <Icon name="pencil" />
                </button>
                <button
                  class="btn btn-ghost btn-xs"
                  on:click={() => handleAddActivity(workstream.id)}
                  title="Ajouter une activité"
                >
                  <Icon name="plus" />
                </button>
                <button
                  class="btn btn-ghost btn-xs"
                  on:click={() => handleAddMilestone(workstream.id)}
                  title="Ajouter un milestone"
                >
                  <Icon name="star" />
                </button>
                <button
                  class="btn btn-ghost btn-xs btn-error"
                  on:click={() => handleDeleteWorkstream(workstream.id)}
                  title="Supprimer le chantier"
                >
                  <Icon name="trash" />
                </button>
              </div>
            {/if}
          </div>
          
          <!-- Zone des activités et milestones -->
          <div class="activities-zone relative flex-1" style="width: {quarters.length * 150}px;">
            <!-- Lignes de séparation des trimestres -->
            {#each quarters as _, qIndex}
              <div 
                class="quarter-separator absolute top-0 bottom-0 border-r border-base-300"
                style="left: {(qIndex + 1) * 150}px;"
              ></div>
            {/each}
            
            <!-- Activités -->
            {#each workstream.activities as activity}
              {@const activityPos = getActivityWidth(activity)}
              {@const layer = activityLayers.get(activity.id) || 0}
              {@const verticalOffset = layer * 34} <!-- Décalage vertical basé sur la couche avec plus d'espace -->
              <div
                class="activity absolute h-8 rounded-l-md rounded-r-none bg-opacity-80 flex items-center px-2 text-white text-xs font-medium shadow-sm"
                style="
                  left: calc({activityPos.startPos}% + 2px);
                  width: calc({activityPos.width}% - 4px);
                  top: {10 + verticalOffset}px;
                  background-color: {workstream.color};
                  clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 0 100%);
                "
                title="{activity.name} ({('startDate' in activity && activity.startDate) ? activity.startDate + ' - ' + activity.endDate : activity.startQuarter + ' - ' + activity.endQuarter})"
              >
                <span class="truncate">{activity.name}</span>
              </div>
            {/each}
            
            <!-- Milestones superposés sur les activités -->
            {#each workstream.milestones as milestone}
              {@const milestonePos = getMilestonePosition(milestone)}
              {@const milestoneLayer = milestoneLayers.get(milestone.id) || 0}
              {@const milestoneVerticalOffset = milestoneLayer * 26} <!-- Décalage basé sur la couche globale -->
              <div
                class="milestone absolute w-6 h-6 flex items-center justify-center z-20"
                style="left: calc({milestonePos}% - 12px); top: {10 + milestoneVerticalOffset}px;"
                title="{milestone.name} - {('date' in milestone && milestone.date) ? milestone.date : milestone.quarter}{milestone.metric ? ` (${milestone.metric})` : ''}"
              >
                <span class="text-amber-500 text-xl cursor-pointer hover:scale-110 transition-transform">★</span>
              </div>
            {/each}
          </div>
        </div>
      {/each}

      <!-- Ligne pour ajouter un nouveau chantier -->
      {#if !readonly}
        <div class="workstream-row flex border-b border-base-300 min-h-16 bg-base-100">
          <div class="workstream-name w-48 p-3 border-r border-base-300 flex items-center justify-between">
            {#if showAddWorkstreamForm}
              <div class="flex items-center flex-1">
                <input
                  type="text"
                  class="input input-bordered input-xs flex-1"
                  placeholder="Nom du nouveau chantier"
                  bind:value={newWorkstreamName}
                  on:keydown={(e) => {
                    if (e.key === 'Enter') {
                      handleAddWorkstream();
                    } else if (e.key === 'Escape') {
                      showAddWorkstreamForm = false;
                      newWorkstreamName = '';
                    }
                  }}
                />
              </div>
              <div class="flex gap-1">
                <button
                  class="btn btn-ghost btn-xs btn-success"
                  on:click={handleAddWorkstream}
                  disabled={!newWorkstreamName.trim()}
                >
                  <Icon name="check-circle" />
                </button>
                <button
                  class="btn btn-ghost btn-xs"
                  on:click={() => {
                    showAddWorkstreamForm = false;
                    newWorkstreamName = '';
                  }}
                >
                  <Icon name="x" />
                </button>
              </div>
            {:else}
              <button
                class="btn btn-ghost btn-sm w-full justify-start"
                on:click={() => showAddWorkstreamForm = true}
              >
                <Icon name="plus" />
                Ajouter un chantier
              </button>
            {/if}
          </div>
          <div class="flex-1" style="width: {quarters.length * 150}px;">
            <!-- Zone vide pour l'alignement -->
          </div>
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .roadmap-container {
    max-height: 70vh;
  }
  
  .activity {
    transition: all 0.2s ease;
  }
  
  .activity:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  }
  
  .milestone {
    transition: all 0.2s ease;
  }
  
  .milestone:hover {
    transform: scale(1.1);
  }
  
  .quarter-separator {
    pointer-events: none;
  }
</style>