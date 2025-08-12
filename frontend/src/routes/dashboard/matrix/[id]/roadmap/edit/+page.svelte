<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { solutionMatrixStore, currentMatrix, isLoading, matrixError } from '$lib/stores/solution-matrix';
  import { SolutionMatrixService } from '$lib/services/solution-matrix.service';
  import Icon from '$lib/components/ui/Icon.svelte';
  import RoadmapView from '$lib/components/roadmap/RoadmapView.svelte';
  import { BusinessPlanService } from '$lib/services/business-plan.service';
  import type { RoadmapConfig, WorkstreamConfig, ActivityConfig, MilestoneConfig, ActivityStatus, MilestoneStatus } from '$lib/types/solution-matrix';

  $: matrixId = $page.params.id;

  // États de l'édition
  let roadmapData: RoadmapConfig | null = null;
  let businessPlanName: string = 'Business Plan'; // Valeur par défaut
  
  // Réactif : charger le nom du BP quand les paramètres changent
  $: {
    const returnTo = $page.url.searchParams.get('returnTo');
    const businessPlanId = $page.url.searchParams.get('businessPlanId');
    
    if (returnTo === 'business-plan' && businessPlanId && businessPlanName === 'Business Plan') {
      loadBusinessPlanName(businessPlanId);
    }
  }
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
    
    // Le chargement du nom du BP se fait maintenant via la déclaration réactive
  });

  // Initialiser les données de roadmap
  $: if ($currentMatrix && !roadmapData) {
    if ($currentMatrix.roadmap) {
      // Roadmap existante - la copier et convertir au format d'édition
      const existingRoadmap = $currentMatrix.roadmap;
      roadmapData = {
        startQuarter: existingRoadmap.startQuarter,
        endQuarter: existingRoadmap.endQuarter,
        workstreams: existingRoadmap.workstreams.map(ws => ({
          id: ws.id,
          name: ws.name,
          description: ws.description || '',
          color: ws.color || '#3B82F6',
          order: ws.order || 0,
          activities: ws.activities.map(activity => ({
            id: activity.id,
            name: activity.name,
            description: activity.description || '',
            startQuarter: activity.startQuarter || convertDateToQuarter(activity.startDate || ''),
            endQuarter: activity.endQuarter || convertDateToQuarter(activity.endDate || ''),
            status: activity.status,
            createdAt: activity.createdAt,
            createdBy: activity.createdBy
          })),
          milestones: ws.milestones.map(milestone => ({
            id: milestone.id,
            name: milestone.name,
            description: milestone.description || '',
            quarter: milestone.quarter || convertDateToQuarter(milestone.date || ''),
            metric: milestone.metric,
            status: milestone.status,
            createdAt: milestone.createdAt,
            createdBy: milestone.createdBy
          }))
        })),
        createdAt: existingRoadmap.createdAt,
        updatedAt: existingRoadmap.updatedAt
      };
    } else {
      // Nouvelle roadmap - créer une structure par défaut
      roadmapData = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q4 2025',
        workstreams: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      isModified = true;
    }
  }

  // Fonction pour convertir une date en trimestre
  function convertDateToQuarter(dateString: string): string {
    if (!dateString) return 'Q1 2024';
    
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = date.getMonth() + 1; // getMonth() retourne 0-11
    const quarter = Math.ceil(month / 3);
    
    return `Q${quarter} ${year}`;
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

  $: quarterOptions = roadmapData ? generateQuarterOptions() : [];
  $: yearGroups = roadmapData ? generateYearGroups() : [];
  $: years = quarterOptions.length > 0 ? [...new Set(quarterOptions.map(q => q.split(' ')[1]))] : [];

  // Grouper les trimestres par année pour l'affichage
  const getQuartersByYear = (quarters: string[]) => {
    if (!roadmapData || quarters.length === 0) return {};
    const result: { [year: string]: string[] } = {};
    quarters.forEach(quarter => {
      const year = quarter.split(' ')[1];
      if (!result[year]) result[year] = [];
      result[year].push(quarter);
    });
    return result;
  };

  $: quartersByYear = getQuartersByYear(quarterOptions);

  // Calculer la largeur d'une activité en pourcentage
  const getActivityWidth = (activity: ActivityConfig): { startPos: number; width: number } => {
    if (quarterOptions.length === 0) {
      return { startPos: 0, width: 100 };
    }
    
    const startIndex = quarterOptions.indexOf(activity.startQuarter);
    const endIndex = quarterOptions.indexOf(activity.endQuarter);
    const totalQuarters = quarterOptions.length;
    
    // Si les trimestres ne sont pas trouvés, utiliser des valeurs par défaut
    const safeStartIndex = startIndex >= 0 ? startIndex : 0;
    const safeEndIndex = endIndex >= 0 ? endIndex : safeStartIndex;
    
    const startPercent = safeStartIndex / totalQuarters * 100;
    const endPercent = (safeEndIndex + 1) / totalQuarters * 100;
    
    return {
      startPos: startPercent,
      width: Math.max(endPercent - startPercent, 100 / totalQuarters) // Largeur minimale d'un trimestre
    };
  };

  // Calculer la position d'un milestone en pourcentage
  const getMilestonePosition = (milestone: MilestoneConfig): number => {
    if (quarterOptions.length === 0) {
      return 50; // Position au centre par défaut
    }
    
    const quarterIndex = quarterOptions.indexOf(milestone.quarter);
    const totalQuarters = quarterOptions.length;
    
    // Si le trimestre n'est pas trouvé, utiliser une valeur par défaut
    const safeQuarterIndex = quarterIndex >= 0 ? quarterIndex : 0;
    
    return (safeQuarterIndex + 0.5) / totalQuarters * 100; // Centré dans le trimestre
  };

  // Fonction pour calculer les conflits de superposition des activités
  function calculateActivityLayers(activities: ActivityConfig[]): Map<string, number> {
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

    sortedActivities.forEach(activity => {
      const startIndex = quarterOptions.indexOf(activity.startQuarter);
      const endIndex = quarterOptions.indexOf(activity.endQuarter);
      
      // Utiliser des valeurs sûres si les trimestres ne sont pas trouvés
      const safeStartIndex = startIndex >= 0 ? startIndex : 0;
      const safeEndIndex = endIndex >= 0 ? endIndex : safeStartIndex;
      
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
              const safeOtherStartIndex = otherStartIndex >= 0 ? otherStartIndex : 0;
              const safeOtherEndIndex = otherEndIndex >= 0 ? otherEndIndex : safeOtherStartIndex;
              
              // Vérifier s'il y a chevauchement
              if (!(safeEndIndex < safeOtherStartIndex || safeStartIndex > safeOtherEndIndex)) {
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

  // Gestionnaires d'événements pour le composant RoadmapView
  function handleUpdateWorkstream(event: CustomEvent) {
    const { workstreamId, name } = event.detail;
    if (!roadmapData) return;
    
    const workstream = roadmapData.workstreams.find(w => w.id === workstreamId);
    if (workstream && workstream.name !== name) {
      workstream.name = name;
      isModified = true;
      // Force la réactivité
      roadmapData = roadmapData;
    }
  }

  function handleAddWorkstream(event: CustomEvent) {
    const { name } = event.detail;
    if (!roadmapData || !name.trim()) return;
    
    const newWorkstream: WorkstreamConfig = {
      id: `workstream-${Date.now()}`,
      name: name.trim(),
      description: '',
      activities: [],
      milestones: []
    };
    
    roadmapData.workstreams.push(newWorkstream);
    console.log('Nouveau chantier ajouté:', newWorkstream);
    console.log('Total chantiers:', roadmapData.workstreams.length);
    isModified = true;
    
    // Force la réactivité
    roadmapData = roadmapData;
  }

  function handleRemoveWorkstream(event: CustomEvent) {
    const { workstreamId } = event.detail;
    if (!roadmapData) return;
    
    roadmapData.workstreams = roadmapData.workstreams.filter(w => w.id !== workstreamId);
    isModified = true;
    // Force la réactivité
    roadmapData = roadmapData;
  }

  function handleOpenActivityModal(event: CustomEvent) {
    const { workstreamId, activity } = event.detail;
    openActivityModal(workstreamId, activity);
  }

  function handleOpenMilestoneModal(event: CustomEvent) {
    const { workstreamId, milestone } = event.detail;
    openMilestoneModal(workstreamId, milestone);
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
    
    // Vérifier les paramètres de retour
    const returnTo = $page.url.searchParams.get('returnTo');
    const businessPlanId = $page.url.searchParams.get('businessPlanId');
    const tab = $page.url.searchParams.get('tab');
    
    if (returnTo === 'business-plan' && businessPlanId) {
      goto(`/dashboard/business-plan/${businessPlanId}?tab=${tab || 'roadmap'}`);
    } else {
      goto(`/dashboard/matrix/${matrixId}`);
    }
  }

  async function loadBusinessPlanName(businessPlanId: string) {
    try {
      console.log('Loading business plan name for roadmap edit, ID:', businessPlanId);
      const businessPlan = await BusinessPlanService.getById(businessPlanId);
      console.log('Business plan loaded for roadmap:', businessPlan);
      businessPlanName = businessPlan.title || businessPlan.name || 'Business Plan';
    } catch (err) {
      console.error('Erreur lors du chargement du Business Plan pour roadmap:', err);
      businessPlanName = 'Business Plan';
    }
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
        {#if $page.url.searchParams.get('returnTo') === 'business-plan' && $page.url.searchParams.get('businessPlanId')}
          <li><a href="/dashboard/business-plan">Business Plans</a></li>
          <li><a href="/dashboard/business-plan/{$page.url.searchParams.get('businessPlanId')}">{businessPlanName}</a></li>
          <li><a href="/dashboard/business-plan/{$page.url.searchParams.get('businessPlanId')}?tab=roadmap">Roadmap</a></li>
        {:else}
          <li><a href="/dashboard/matrix">Matrices de Solutions</a></li>
          {#if $currentMatrix}
            <li><a href="/dashboard/matrix/{$currentMatrix.id}">{$currentMatrix.name}</a></li>
          {/if}
        {/if}
        <li>Édition</li>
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
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {#if saveError}
        <div class="alert alert-error mb-6">
          <Icon name="error" />
          <span>{saveError}</span>
        </div>
      {/if}

      <!-- Conteneur avec largeur limitée -->
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          <!-- Utiliser le composant RoadmapView centralisé -->
          {#if roadmapData}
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
            />
          {/if}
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