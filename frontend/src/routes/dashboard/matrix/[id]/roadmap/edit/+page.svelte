<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { solutionMatrixStore, currentMatrix, isLoading, matrixError } from '$lib/stores/solution-matrix';
  import { SolutionMatrixService } from '$lib/services/solution-matrix.service';
  import Icon from '$lib/components/ui/Icon.svelte';
  import type { RoadmapConfig, WorkstreamConfig, ActivityConfig, MilestoneConfig, ActivityStatus, MilestoneStatus } from '$lib/types/solution-matrix';

  $: matrixId = $page.params.id;

  // États de l'édition
  let roadmapData: RoadmapConfig | null = null;
  let isModified = false;
  let isSaving = false;
  let saveError: string | null = null;

  // États pour l'édition des chantiers
  let editingWorkstream: string | null = null;
  let newWorkstreamName = '';
  let showAddWorkstream = false;

  // États pour l'édition des activités et milestones
  let showActivityModal = false;
  let showMilestoneModal = false;
  let currentWorkstreamId: string | null = null;
  let editingActivity: ActivityConfig | null = null;
  let editingMilestone: MilestoneConfig | null = null;

  // Formulaires modaux
  let activityForm = {
    name: '',
    description: '',
    startQuarter: '',
    endQuarter: '',
    status: 'planned' as ActivityStatus
  };

  let milestoneForm = {
    name: '',
    description: '',
    quarter: '',
    status: 'planned' as MilestoneStatus
  };

  onMount(() => {
    if (matrixId) {
      solutionMatrixStore.loadMatrix(matrixId);
    }
  });

  // Initialiser les données de roadmap
  $: if ($currentMatrix && !roadmapData) {
    if ($currentMatrix.roadmap) {
      // Roadmap existante - la copier
      roadmapData = JSON.parse(JSON.stringify($currentMatrix.roadmap));
      
      // Pré-remplir les chantiers par défaut s'ils n'existent pas
      if (roadmapData && (!roadmapData.workstreams || roadmapData.workstreams.length === 0)) {
        roadmapData.workstreams = getDefaultWorkstreams();
        isModified = true;
      }
    } else {
      // Nouvelle roadmap - créer une structure par défaut
      roadmapData = {
        startQuarter: 'Q1 2026',
        endQuarter: 'Q4 2027',
        workstreams: getDefaultWorkstreams(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      isModified = true;
    }
  }

  // Générer les chantiers par défaut basés sur la matrice
  function getDefaultWorkstreams(): WorkstreamConfig[] {
    if (!$currentMatrix) return [];

    const defaultWorkstreams: WorkstreamConfig[] = [
      {
        id: 'assessment',
        name: 'Évaluation et Audit',
        description: 'Phase d\'évaluation des besoins et audit de l\'existant',
        activities: [],
        milestones: [],
        color: '#3B82F6',
        order: 1
      },
      {
        id: 'design',
        name: 'Conception et Architecture',
        description: 'Conception de l\'architecture et des solutions',
        activities: [],
        milestones: [],
        color: '#10B981',
        order: 2
      },
      {
        id: 'implementation',
        name: 'Implémentation',
        description: 'Mise en œuvre des solutions',
        activities: [],
        milestones: [],
        color: '#F59E0B',
        order: 3
      },
      {
        id: 'testing',
        name: 'Tests et Validation',
        description: 'Phase de tests et validation des solutions',
        activities: [],
        milestones: [],
        color: '#8B5CF6',
        order: 4
      },
      {
        id: 'deployment',
        name: 'Déploiement',
        description: 'Déploiement en production',
        activities: [],
        milestones: [],
        color: '#EF4444',
        order: 5
      }
    ];

    return defaultWorkstreams;
  }

  // Générer les options de trimestres et années
  function generateQuarterOptions(): string[] {
    if (!roadmapData) return [];
    
    const startYear = parseInt(roadmapData.startQuarter.split(' ')[1]);
    const startQ = parseInt(roadmapData.startQuarter.split(' ')[0].substring(1));
    const endYear = parseInt(roadmapData.endQuarter.split(' ')[1]);
    const endQ = parseInt(roadmapData.endQuarter.split(' ')[0].substring(1));
    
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

  function generateYearGroups(): { year: string, quarters: string[], span: number }[] {
    if (!roadmapData) return [];
    
    const quarters = generateQuarterOptions();
    const yearGroups: { year: string, quarters: string[], span: number }[] = [];
    
    quarters.forEach(quarter => {
      const year = quarter.split(' ')[1];
      const existingGroup = yearGroups.find(g => g.year === year);
      
      if (existingGroup) {
        existingGroup.quarters.push(quarter);
        existingGroup.span++;
      } else {
        yearGroups.push({
          year,
          quarters: [quarter],
          span: 1
        });
      }
    });
    
    return yearGroups;
  }

  $: quarterOptions = generateQuarterOptions();
  $: yearGroups = generateYearGroups();
  $: years = [...new Set(quarterOptions.map(q => q.split(' ')[1]))];
  
  // Variables réactives pour l'alignement des jalons
  $: milestoneLayers = roadmapData ? calculateMilestoneLayers(roadmapData.workstreams) : new Map();
  $: maxMilestoneLayer = Math.max(0, ...Array.from(milestoneLayers.values()));

  // Grouper les trimestres par année pour l'affichage
  const getQuartersByYear = () => {
    if (!roadmapData) return {};
    const result: { [year: string]: string[] } = {};
    quarterOptions.forEach(quarter => {
      const year = quarter.split(' ')[1];
      if (!result[year]) result[year] = [];
      result[year].push(quarter);
    });
    return result;
  };

  $: quartersByYear = getQuartersByYear();

  // Calculer la largeur d'une activité en pourcentage
  const getActivityWidth = (activity: ActivityConfig): { startPos: number; width: number } => {
    const startIndex = quarterOptions.indexOf(activity.startQuarter);
    const endIndex = quarterOptions.indexOf(activity.endQuarter);
    const totalQuarters = quarterOptions.length;
    
    const startPercent = startIndex / totalQuarters * 100;
    const endPercent = (endIndex + 1) / totalQuarters * 100;
    
    return {
      startPos: startPercent,
      width: endPercent - startPercent
    };
  };

  // Calculer la position d'un milestone en pourcentage
  const getMilestonePosition = (milestone: MilestoneConfig): number => {
    const quarterIndex = quarterOptions.indexOf(milestone.quarter);
    const totalQuarters = quarterOptions.length;
    return (quarterIndex + 0.5) / totalQuarters * 100; // Centré dans le trimestre
  };

  // Fonction pour calculer les conflits de superposition des activités
  function calculateActivityLayers(activities: ActivityConfig[]): Map<string, number> {
    const layers = new Map<string, number>();
    const sortedActivities = [...activities].sort((a, b) => {
      const aStart = quarterOptions.indexOf(a.startQuarter);
      const bStart = quarterOptions.indexOf(b.startQuarter);
      return aStart - bStart;
    });

    sortedActivities.forEach(activity => {
      const startIndex = quarterOptions.indexOf(activity.startQuarter);
      const endIndex = quarterOptions.indexOf(activity.endQuarter);
      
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
              const otherStartIndex = quarterOptions.indexOf(otherActivity.startQuarter);
              const otherEndIndex = quarterOptions.indexOf(otherActivity.endQuarter);
              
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
  function calculateMilestoneLayers(allWorkstreams: WorkstreamConfig[]): Map<string, number> {
    const layers = new Map<string, number>();
    const allMilestones: { milestone: MilestoneConfig, workstreamId: string }[] = [];
    
    // Collecter tous les jalons de tous les chantiers
    allWorkstreams.forEach(workstream => {
      workstream.milestones.forEach(milestone => {
        allMilestones.push({ milestone, workstreamId: workstream.id });
      });
    });

    // Trier par trimestre
    const sortedMilestones = allMilestones.sort((a, b) => {
      const aQuarter = quarterOptions.indexOf(a.milestone.quarter);
      const bQuarter = quarterOptions.indexOf(b.milestone.quarter);
      return aQuarter - bQuarter;
    });

    // Assigner les couches globalement
    sortedMilestones.forEach(({ milestone }) => {
      const quarterIndex = quarterOptions.indexOf(milestone.quarter);
      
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
              const otherQuarterIndex = quarterOptions.indexOf(otherMilestone.quarter);
              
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

  // Gestion des chantiers
  function startEditWorkstream(workstreamId: string) {
    editingWorkstream = workstreamId;
    const workstream = roadmapData?.workstreams.find(w => w.id === workstreamId);
    if (workstream) {
      newWorkstreamName = workstream.name;
    }
  }

  function saveWorkstreamName(workstreamId: string) {
    if (!roadmapData || !newWorkstreamName.trim()) return;
    
    const workstream = roadmapData.workstreams.find(w => w.id === workstreamId);
    if (workstream && workstream.name !== newWorkstreamName.trim()) {
      workstream.name = newWorkstreamName.trim();
      isModified = true;
    }
    
    editingWorkstream = null;
    newWorkstreamName = '';
  }

  function cancelEditWorkstream() {
    editingWorkstream = null;
    newWorkstreamName = '';
  }

  function addWorkstream() {
    if (!roadmapData || !newWorkstreamName.trim()) return;
    
    const newWorkstream: WorkstreamConfig = {
      id: `workstream-${Date.now()}`,
      name: newWorkstreamName.trim(),
      description: '',
      activities: [],
      milestones: []
    };
    
    roadmapData.workstreams.push(newWorkstream);
    console.log('Nouveau chantier ajouté:', newWorkstream);
    console.log('Total chantiers:', roadmapData.workstreams.length);
    isModified = true;
    showAddWorkstream = false;
    newWorkstreamName = '';
    
    // Force la réactivité
    roadmapData = roadmapData;
  }

  function removeWorkstream(workstreamId: string) {
    if (!roadmapData) return;
    
    if (confirm('Êtes-vous sûr de vouloir supprimer ce chantier ?')) {
      roadmapData.workstreams = roadmapData.workstreams.filter(w => w.id !== workstreamId);
      isModified = true;
    }
  }

  // Gestion des activités
  function openActivityModal(workstreamId: string, activity?: ActivityConfig) {
    currentWorkstreamId = workstreamId;
    editingActivity = activity || null;
    
    if (activity) {
      activityForm = {
        name: activity.name,
        description: activity.description || '',
        startQuarter: activity.startQuarter,
        endQuarter: activity.endQuarter,
        status: activity.status
      };
    } else {
      activityForm = {
        name: '',
        description: '',
        startQuarter: quarterOptions[0] || '',
        endQuarter: quarterOptions[quarterOptions.length - 1] || '',
        status: 'planned'
      };
    }
    
    showActivityModal = true;
  }

  function saveActivity() {
    if (!roadmapData || !currentWorkstreamId || !activityForm.name.trim()) return;
    
    const workstream = roadmapData.workstreams.find(w => w.id === currentWorkstreamId);
    if (!workstream) return;
    
    if (editingActivity) {
      // Modifier l'activité existante
      const index = workstream.activities.findIndex(a => a.id === editingActivity!.id);
      if (index !== -1) {
        workstream.activities[index] = {
          ...editingActivity,
          ...activityForm
        };
      }
      console.log('Activité modifiée:', workstream.activities[index]);
    } else {
      // Ajouter une nouvelle activité
      const newActivity: ActivityConfig = {
        id: `activity-${Date.now()}`,
        ...activityForm
      };
      workstream.activities.push(newActivity);
      console.log('Nouvelle activité ajoutée:', newActivity);
      console.log('Total activités dans le chantier:', workstream.activities.length);
    }
    
    isModified = true;
    // Force la réactivité
    roadmapData = roadmapData;
    closeActivityModal();
  }

  function removeActivity(workstreamId: string, activityId: string) {
    if (!roadmapData) return;
    
    if (confirm('Êtes-vous sûr de vouloir supprimer cette activité ?')) {
      const workstream = roadmapData.workstreams.find(w => w.id === workstreamId);
      if (workstream) {
        workstream.activities = workstream.activities.filter(a => a.id !== activityId);
        console.log('Activité supprimée, activités restantes:', workstream.activities.length);
        isModified = true;
        // Force la réactivité
        roadmapData = roadmapData;
      }
    }
  }

  function closeActivityModal() {
    showActivityModal = false;
    currentWorkstreamId = null;
    editingActivity = null;
  }

  // Gestion des milestones
  function openMilestoneModal(workstreamId: string, milestone?: MilestoneConfig, defaultQuarter?: string) {
    currentWorkstreamId = workstreamId;
    editingMilestone = milestone || null;
    
    if (milestone) {
      milestoneForm = {
        name: milestone.name,
        description: milestone.description || '',
        quarter: milestone.quarter,
        status: milestone.status
      };
    } else {
      milestoneForm = {
        name: '',
        description: '',
        quarter: defaultQuarter || quarterOptions[0] || '',
        status: 'planned'
      };
    }
    
    showMilestoneModal = true;
  }

  function saveMilestone() {
    if (!roadmapData || !currentWorkstreamId || !milestoneForm.name.trim()) return;
    
    const workstream = roadmapData.workstreams.find(w => w.id === currentWorkstreamId);
    if (!workstream) return;
    
    if (editingMilestone) {
      // Modifier le milestone existant
      const index = workstream.milestones.findIndex(m => m.id === editingMilestone!.id);
      if (index !== -1) {
        workstream.milestones[index] = {
          ...editingMilestone,
          ...milestoneForm
        };
      }
      console.log('Jalon modifié:', workstream.milestones[index]);
    } else {
      // Ajouter un nouveau milestone
      const newMilestone: MilestoneConfig = {
        id: `milestone-${Date.now()}`,
        ...milestoneForm
      };
      workstream.milestones.push(newMilestone);
      console.log('Nouveau jalon ajouté:', newMilestone);
      console.log('Total jalons dans le chantier:', workstream.milestones.length);
    }
    
    isModified = true;
    // Force la réactivité
    roadmapData = roadmapData;
    closeMilestoneModal();
  }

  function removeMilestone(workstreamId: string, milestoneId: string) {
    if (!roadmapData) return;
    
    if (confirm('Êtes-vous sûr de vouloir supprimer ce jalon ?')) {
      const workstream = roadmapData.workstreams.find(w => w.id === workstreamId);
      if (workstream) {
        workstream.milestones = workstream.milestones.filter(m => m.id !== milestoneId);
        console.log('Jalon supprimé, jalons restants:', workstream.milestones.length);
        isModified = true;
        // Force la réactivité
        roadmapData = roadmapData;
      }
    }
  }

  function closeMilestoneModal() {
    showMilestoneModal = false;
    currentWorkstreamId = null;
    editingMilestone = null;
  }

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

  // Sauvegarde
  async function saveRoadmap() {
    if (!roadmapData || !matrixId) return;
    
    isSaving = true;
    saveError = null;
    
    try {
      // Convertir les WorkstreamConfig en format compatible avec l'API
      const updateData = {
        startQuarter: roadmapData.startQuarter,
        endQuarter: roadmapData.endQuarter,
        workstreams: roadmapData.workstreams.map(ws => ({
          id: ws.id,
          name: ws.name,
          color: ws.color || '#3B82F6',
          order: ws.order || 0,
          activities: ws.activities.map(activity => ({
            id: activity.id,
            name: activity.name,
            description: activity.description,
            startDate: quarterToDate(activity.startQuarter, true),
            endDate: quarterToDate(activity.endQuarter, false),
            startQuarter: activity.startQuarter,
            endQuarter: activity.endQuarter,
            status: activity.status,
            createdAt: activity.createdAt || new Date().toISOString(),
            createdBy: activity.createdBy || 'current-user'
          })),
          milestones: ws.milestones.map(milestone => ({
            id: milestone.id,
            name: milestone.name,
            description: milestone.description,
            date: quarterToDate(milestone.quarter, true),
            quarter: milestone.quarter,
            metric: milestone.metric,
            status: milestone.status,
            createdAt: milestone.createdAt || new Date().toISOString(),
            createdBy: milestone.createdBy || 'current-user'
          }))
        }))
      };
      
      if ($currentMatrix?.roadmap) {
        // Mise à jour d'une roadmap existante
        await SolutionMatrixService.updateRoadmap(matrixId, updateData);
      } else {
        // Création d'une nouvelle roadmap
        await SolutionMatrixService.createRoadmap(matrixId, {
          startQuarter: roadmapData.startQuarter,
          endQuarter: roadmapData.endQuarter
        });
      }
      await solutionMatrixStore.loadMatrix(matrixId);
      isModified = false;
      goto(`/dashboard/matrix/${matrixId}`);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      saveError = 'Erreur lors de la sauvegarde de la roadmap';
    } finally {
      isSaving = false;
    }
  }

  function handleCancel() {
    if (isModified && !confirm('Vous avez des modifications non sauvegardées. Êtes-vous sûr de vouloir quitter ?')) {
      return;
    }
    goto(`/dashboard/matrix/${matrixId}`);
  }

  function getStatusClass(status: string) {
    switch (status) {
      case 'completed': return 'badge-success';
      case 'in-progress': return 'badge-warning';
      case 'planned': return 'badge-info';
      case 'blocked': return 'badge-error';
      default: return 'badge-neutral';
    }
  }

  function getStatusLabel(status: string) {
    switch (status) {
      case 'completed': return 'Terminé';
      case 'in-progress': return 'En cours';
      case 'planned': return 'Planifié';
      case 'blocked': return 'Bloqué';
      default: return status;
    }
  }
</script>

<svelte:head>
  <title>
    {$currentMatrix ? `Édition Roadmap - ${$currentMatrix.name}` : 'Édition Roadmap'} - Churros Machine
  </title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/matrix">Matrices de Solutions</a></li>
        {#if $currentMatrix}
          <li><a href="/dashboard/matrix/{$currentMatrix.id}">{$currentMatrix.name}</a></li>
        {/if}
        <li>Édition Roadmap</li>
      </ul>
    </div>
    <div class="flex justify-between items-center">
      <h1 class="text-3xl font-bold tracking-tight text-gray-900">
        Édition de la roadmap
      </h1>
      <div class="flex gap-2">
        <button class="btn btn-outline" on:click={handleCancel}>
          <Icon name="back" />
          Annuler
        </button>
        <button
          class="btn btn-primary"
          on:click={saveRoadmap}
          disabled={!isModified || isSaving}
        >
          {#if isSaving}
            <span class="loading loading-spinner loading-sm"></span>
          {:else}
            <Icon name="save" />
          {/if}
          Sauvegarder
        </button>
      </div>
    </div>
  </div>
</header>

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
    <div class="mx-auto max-w-full px-4 py-6 sm:px-6 lg:px-8">
      {#if saveError}
        <div class="alert alert-error mb-6">
          <Icon name="error" />
          <span>{saveError}</span>
        </div>
      {/if}

      <!-- Roadmap avec design moderne -->
      <div class="roadmap-container overflow-x-auto">
        <div class="roadmap-grid min-w-max">
          <!-- En-tête avec les années et trimestres -->
          <div class="roadmap-header bg-base-200 sticky top-0 z-10">
            <!-- Ligne des années -->
            <div class="year-row flex border-b border-base-300">
              <div class="workstream-column w-48 p-3 font-semibold border-r border-base-300 flex items-center justify-between">
                <span>Chantiers</span>
                <button
                  class="btn btn-ghost btn-xs opacity-50 hover:opacity-100"
                  on:click={() => showAddWorkstream = true}
                  title="Ajouter un chantier"
                >
                  <Icon name="plus" />
                </button>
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
              {#each quarterOptions as quarter}
                <div class="quarter-header text-center p-2 border-r border-base-300 text-sm" style="width: 150px;">
                  {quarter.split(' ')[0]}
                </div>
              {/each}
            </div>
          </div>

          <!-- Corps de la roadmap -->
          <div class="roadmap-body">
            {#each roadmapData.workstreams as workstream (workstream.id)}
              {@const activityLayers = calculateActivityLayers(workstream.activities)}
              {@const maxLayers = Math.max(1, activityLayers.size > 0 ? Math.max(...Array.from(activityLayers.values()).map(v => Number(v))) + 1 : 1)}
              {@const milestoneMinHeight = Math.max(76, maxMilestoneLayer * 26 + 78)}
              {@const minHeight = Math.max(64, Math.max(maxLayers * 32 + 16, milestoneMinHeight))}
              <div class="workstream-row flex border-b border-base-300 hover group" style="background-color: {workstream.color || '#3B82F6'}10; min-height: {minHeight}px;">
                <!-- Colonne du nom du chantier -->
                <div class="workstream-name w-48 p-3 border-r border-base-300 flex flex-col gap-2">
                  <div class="flex items-center">
                    {#if editingWorkstream === workstream.id}
                      <input
                        type="text"
                        class="input input-bordered input-xs flex-1"
                        bind:value={newWorkstreamName}
                        on:blur={() => saveWorkstreamName(workstream.id)}
                        on:keydown={(e) => {
                          if (e.key === 'Enter') {
                            saveWorkstreamName(workstream.id);
                          } else if (e.key === 'Escape') {
                            cancelEditWorkstream();
                          }
                        }}
                      />
                    {:else}
                      <span
                        class="font-medium cursor-pointer flex-1"
                        role="button"
                        tabindex="0"
                        on:click={() => startEditWorkstream(workstream.id)}
                        on:keydown={(e) => e.key === 'Enter' && startEditWorkstream(workstream.id)}
                      >
                        {workstream.name}
                      </span>
                    {/if}
                  </div>
                  
                  <!-- Boutons de contrôle sous le titre -->
                  <div class="flex flex-wrap gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      class="btn btn-ghost p-1 h-6 min-h-6 text-xs"
                      on:click={() => startEditWorkstream(workstream.id)}
                      title="Modifier le nom"
                    >
                      <Icon name="pencil" className="w-3 h-3" />
                    </button>
                    <button
                      class="btn btn-ghost p-1 h-6 min-h-6 text-xs"
                      on:click={() => openActivityModal(workstream.id)}
                      title="Ajouter une activité"
                    >
                      <Icon name="plus" className="w-3 h-3" />
                    </button>
                    <button
                      class="btn btn-ghost p-1 h-6 min-h-6 text-xs"
                      on:click={() => openMilestoneModal(workstream.id)}
                      title="Ajouter un milestone"
                    >
                      <Icon name="star" className="w-3 h-3" />
                    </button>
                    <button
                      class="btn btn-ghost btn-error p-1 h-6 min-h-6 text-xs"
                      on:click={() => removeWorkstream(workstream.id)}
                      title="Supprimer le chantier"
                    >
                      <Icon name="trash" className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                
                <!-- Zone des activités et milestones -->
                <div class="activities-zone relative flex-1" style="width: {quarterOptions.length * 150}px;">
                  <!-- Lignes de séparation des trimestres -->
                  {#each quarterOptions as _, qIndex}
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
                      class="activity absolute h-8 rounded-l-md rounded-r-none bg-opacity-80 flex items-center px-2 text-white text-xs font-medium shadow-sm cursor-pointer"
                      style="
                        left: calc({activityPos.startPos}% + 2px);
                        width: calc({activityPos.width}% - 4px);
                        top: {10 + verticalOffset}px;
                        background-color: {workstream.color || '#3B82F6'};
                        clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 0 100%);
                      "
                      role="button"
                      tabindex="0"
                      title="{activity.name} ({activity.startQuarter} - {activity.endQuarter})"
                      on:click={() => openActivityModal(workstream.id, activity)}
                      on:keydown={(e) => e.key === 'Enter' && openActivityModal(workstream.id, activity)}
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
                      role="button"
                      tabindex="0"
                      title="{milestone.name} - {milestone.quarter}"
                      on:click={() => openMilestoneModal(workstream.id, milestone)}
                      on:keydown={(e) => e.key === 'Enter' && openMilestoneModal(workstream.id, milestone)}
                    >
                      <span class="text-amber-500 text-xl cursor-pointer hover:scale-110 transition-transform">★</span>
                    </div>
                  {/each}
                </div>
              </div>
            {/each}

            <!-- Ligne pour ajouter un nouveau chantier -->
            {#if showAddWorkstream}
              <div class="workstream-row flex border-b border-base-300 min-h-16 bg-base-100">
                <div class="workstream-name w-48 p-3 border-r border-base-300 flex items-center justify-between">
                  <div class="flex items-center flex-1">
                    <input
                      type="text"
                      class="input input-bordered input-xs flex-1"
                      placeholder="Nom du nouveau chantier"
                      bind:value={newWorkstreamName}
                      on:keydown={(e) => {
                        if (e.key === 'Enter') {
                          addWorkstream();
                        } else if (e.key === 'Escape') {
                          showAddWorkstream = false;
                          newWorkstreamName = '';
                        }
                      }}
                    />
                  </div>
                  <div class="flex gap-1">
                    <button
                      class="btn btn-ghost btn-xs btn-success"
                      on:click={addWorkstream}
                      disabled={!newWorkstreamName.trim()}
                    >
                      <Icon name="check-circle" />
                    </button>
                    <button
                      class="btn btn-ghost btn-xs"
                      on:click={() => {
                        showAddWorkstream = false;
                        newWorkstreamName = '';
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
    </div>
  {/if}
</main>

<!-- Modal Activité -->
{#if showActivityModal}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">
        {editingActivity ? 'Modifier l\'activité' : 'Ajouter une activité'}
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
            placeholder="Ex: Analyse des besoins"
          />
        </div>

        <div class="form-control w-full">
          <label class="label pb-1" for="activity-description">
            <span class="label-text font-medium">Description</span>
          </label>
          <textarea
            id="activity-description"
            class="textarea textarea-bordered w-full"
            bind:value={activityForm.description}
            placeholder="Description de l'activité..."
            rows="3"
          ></textarea>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="form-control w-full">
            <label class="label pb-1" for="activity-start-quarter">
              <span class="label-text font-medium">Trimestre de début</span>
            </label>
            <select id="activity-start-quarter" class="select select-bordered w-full" bind:value={activityForm.startQuarter}>
              {#each quarterOptions as quarter}
                <option value={quarter}>{quarter}</option>
              {/each}
            </select>
          </div>

          <div class="form-control w-full">
            <label class="label pb-1" for="activity-end-quarter">
              <span class="label-text font-medium">Trimestre de fin</span>
            </label>
            <select id="activity-end-quarter" class="select select-bordered w-full" bind:value={activityForm.endQuarter}>
              {#each quarterOptions as quarter}
                <option value={quarter}>{quarter}</option>
              {/each}
            </select>
          </div>
        </div>

        <div class="form-control w-full">
          <label class="label pb-1" for="activity-status">
            <span class="label-text font-medium">Statut</span>
          </label>
          <select id="activity-status" class="select select-bordered w-full" bind:value={activityForm.status}>
            <option value="planned">Planifié</option>
            <option value="in-progress">En cours</option>
            <option value="completed">Terminé</option>
            <option value="blocked">Bloqué</option>
          </select>
        </div>
      </div>

      <div class="modal-action">
        <button class="btn btn-outline" on:click={closeActivityModal}>
          Annuler
        </button>
        {#if editingActivity}
          <button
            class="btn btn-error"
            on:click={() => {
              if (currentWorkstreamId && editingActivity) {
                removeActivity(currentWorkstreamId, editingActivity.id);
                closeActivityModal();
              }
            }}
          >
            Supprimer
          </button>
        {/if}
        <button
          class="btn btn-primary"
          on:click={saveActivity}
          disabled={!activityForm.name.trim()}
        >
          {editingActivity ? 'Modifier' : 'Ajouter'}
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
        {editingMilestone ? 'Modifier le jalon' : 'Ajouter un jalon'}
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
            placeholder="Ex: Livraison de l'analyse"
          />
        </div>

        <div class="form-control w-full">
          <label class="label pb-1" for="milestone-description">
            <span class="label-text font-medium">Description</span>
          </label>
          <textarea
            id="milestone-description"
            class="textarea textarea-bordered w-full"
            bind:value={milestoneForm.description}
            placeholder="Description du jalon..."
            rows="3"
          ></textarea>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="form-control w-full">
            <label class="label pb-1" for="milestone-quarter">
              <span class="label-text font-medium">Trimestre</span>
            </label>
            <select id="milestone-quarter" class="select select-bordered w-full" bind:value={milestoneForm.quarter}>
              {#each quarterOptions as quarter}
                <option value={quarter}>{quarter}</option>
              {/each}
            </select>
          </div>

          <div class="form-control w-full">
            <label class="label pb-1" for="milestone-status">
              <span class="label-text font-medium">Statut</span>
            </label>
            <select id="milestone-status" class="select select-bordered w-full" bind:value={milestoneForm.status}>
              <option value="planned">Planifié</option>
              <option value="in-progress">En cours</option>
              <option value="completed">Terminé</option>
              <option value="blocked">Bloqué</option>
            </select>
          </div>
        </div>
      </div>

      <div class="modal-action">
        <button class="btn btn-outline" on:click={closeMilestoneModal}>
          Annuler
        </button>
        {#if editingMilestone}
          <button
            class="btn btn-error"
            on:click={() => {
              if (currentWorkstreamId && editingMilestone) {
                removeMilestone(currentWorkstreamId, editingMilestone.id);
                closeMilestoneModal();
              }
            }}
          >
            Supprimer
          </button>
        {/if}
        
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
        <button
          class="btn btn-primary"
          on:click={saveMilestone}
          disabled={!milestoneForm.name.trim()}
        >
          {editingMilestone ? 'Modifier' : 'Ajouter'}
        </button>
      </div>
    </div>
  </div>
{/if}