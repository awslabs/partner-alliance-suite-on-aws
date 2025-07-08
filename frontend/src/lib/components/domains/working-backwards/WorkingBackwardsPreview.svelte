<script lang="ts">
  import { onMount } from 'svelte';
  import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import { WORKING_BACKWARDS_QUESTIONS } from '$lib/types/domains.types';
  import { workingBackwardsActions, workingBackwardsStore } from '$lib/stores/working-backwards';
  import PostItComponent from './WorkingBackwardsPostIt.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Props
  export let cvpId: string;

  // État local
  let hasLoaded = false;

  // Réactivité
  $: store = $workingBackwardsStore;
  $: postIts = store.postIts;
  $: analysis = store.currentAnalysis;
  $: loading = store.loading;
  $: error = store.error;
  
  // Réinitialiser quand la CVP change
  $: if (cvpId && store.loadedCvpId && store.loadedCvpId !== cvpId) {
    console.log('🔄 CVP changée, réinitialisation Working Backwards');
    workingBackwardsActions.resetForNewCvp();
    hasLoaded = false;
  }
  
  // Éviter les appels multiples
  $: if (cvpId && !hasLoaded && !loading && store.loadedCvpId !== cvpId) {
    loadAnalysis();
  }

  // Obtenir les post-its d'une question
  function getPostItsByQuestion(question: string): WorkingBackwardsPostIt[] {
    return postIts.filter(postIt => postIt.question === question);
  }

  // Obtenir les post-its les plus votés d'une question (max 3)
  function getTopPostItsByQuestion(question: string): WorkingBackwardsPostIt[] {
    return getPostItsByQuestion(question)
      .sort((a, b) => b.votes - a.votes)
      .slice(0, 3);
  }

  // Charger les données
  onMount(async () => {
    if (!hasLoaded) {
      await loadAnalysis();
    }
  });

  async function loadAnalysis() {
    if (hasLoaded) return;
    
    console.log('🔄 Chargement analyse Working Backwards pour CVP:', cvpId);
    await workingBackwardsActions.loadAnalysisByCvpId(cvpId);
    hasLoaded = true;
  }
</script>

<div class="working-backwards-preview">
  {#if loading}
    <!-- État de chargement -->
    <div class="flex items-center justify-center py-8">
      <span class="loading loading-spinner loading-md"></span>
      <span class="ml-3 text-gray-600">Chargement de l'analyse Working Backwards...</span>
    </div>
  {:else if error}
    <!-- État d'erreur -->
    <div class="alert alert-error">
      <Icon name="exclamation-triangle" size="lg" />
      <div>
        <h4 class="font-bold">Erreur de chargement</h4>
        <div class="text-xs">{error}</div>
      </div>
    </div>
  {:else if analysis}
    <!-- Prévisualisation de l'analyse -->
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex justify-between items-start">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">{analysis.title}</h3>
          {#if analysis.description}
            <p class="text-sm text-gray-600 mt-1">{analysis.description}</p>
          {/if}
          <div class="flex items-center gap-2 mt-2">
            <span class="badge badge-sm {analysis.isCompleted ? 'badge-success' : 'badge-warning'}">
              {analysis.isCompleted ? 'Terminée' : 'En cours'}
            </span>
            <span class="text-xs text-gray-500">
              Dernière modification : {new Date(analysis.updatedAt).toLocaleDateString('fr-FR')}
            </span>
          </div>
        </div>
        
        <div class="flex items-center gap-2">
          <a 
            href="/dashboard/cvp/{cvpId}/working-backwards" 
            class="btn btn-sm btn-outline"
          >
            <Icon name="pencil" size="sm" />
            Modifier
          </a>
          <button class="btn btn-sm btn-primary">
            <Icon name="download" size="sm" />
            Exporter
          </button>
        </div>
      </div>

      <!-- Grille des questions avec aperçu des post-its -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {#each WORKING_BACKWARDS_QUESTIONS as question}
          {@const questionPostIts = getTopPostItsByQuestion(question.value)}
          
          <div class="bg-gray-50 rounded-lg p-4 border">
            <!-- Header de la question -->
            <div class="mb-3">
              <div class="flex items-center gap-2 mb-1">
                <span class="w-6 h-6 rounded-full bg-primary text-primary-content text-xs font-bold flex items-center justify-center">
                  {question.order}
                </span>
                <h4 class="font-medium text-sm text-gray-900 leading-tight">
                  {question.label}
                </h4>
              </div>
              <p class="text-xs text-gray-500">{question.description}</p>
            </div>

            <!-- Post-its de la question -->
            <div class="space-y-2">
              {#if questionPostIts.length > 0}
                {#each questionPostIts as postIt}
                  <div class="bg-white rounded p-2 border text-xs shadow-sm">
                    <div class="flex justify-between items-start mb-1">
                      <span class="flex-1 text-gray-800 leading-relaxed">
                        {postIt.content.length > 60 ? postIt.content.substring(0, 60) + '...' : postIt.content}
                      </span>
                      {#if postIt.votes > 0}
                        <span class="bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 ml-2 font-bold">
                          {postIt.votes}
                        </span>
                      {/if}
                    </div>
                  </div>
                {/each}
                
                <!-- Indicateur s'il y a plus de post-its -->
                {@const totalPostIts = getPostItsByQuestion(question.value).length}
                {#if totalPostIts > 3}
                  <div class="text-center">
                    <span class="text-xs text-gray-500">
                      +{totalPostIts - 3} autre{totalPostIts - 3 > 1 ? 's' : ''} idée{totalPostIts - 3 > 1 ? 's' : ''}
                    </span>
                  </div>
                {/if}
              {:else}
                <div class="text-center py-4">
                  <Icon name="lightbulb" size="md" className="mx-auto text-gray-300 mb-1" />
                  <p class="text-xs text-gray-400">Aucune idée</p>
                </div>
              {/if}
            </div>
          </div>
        {/each}
      </div>

      <!-- Statistiques rapides -->
      <div class="bg-white border rounded-lg p-4">
        <h4 class="font-medium text-gray-900 mb-3">Statistiques de l'analyse</h4>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div class="text-center">
            <div class="text-2xl font-bold text-blue-600">{postIts.length}</div>
            <div class="text-xs text-gray-500">Idées totales</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-green-600">
              {postIts.reduce((sum, postIt) => sum + postIt.votes, 0)}
            </div>
            <div class="text-xs text-gray-500">Votes totaux</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-purple-600">
              {WORKING_BACKWARDS_QUESTIONS.filter(q => getPostItsByQuestion(q.value).length > 0).length}
            </div>
            <div class="text-xs text-gray-500">Questions traitées</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-orange-600">
              {Math.round((WORKING_BACKWARDS_QUESTIONS.filter(q => getPostItsByQuestion(q.value).length > 0).length / WORKING_BACKWARDS_QUESTIONS.length) * 100)}%
            </div>
            <div class="text-xs text-gray-500">Complétude</div>
          </div>
        </div>
      </div>
    </div>
  {:else}
    <!-- Aucune analyse -->
    <div class="text-center py-12">
      <Icon name="lightbulb" size="xl" className="mx-auto text-gray-300 mb-4" />
      <h3 class="text-lg font-medium text-gray-900 mb-2">
        Aucune analyse Working Backwards
      </h3>
      <p class="text-gray-600 mb-6">
        Créez une analyse Working Backwards pour structurer votre réflexion sur cette CVP.
      </p>
      <a
        href="/dashboard/cvp/{cvpId}/working-backwards"
        class="btn btn-primary shadow-none"
      >
        <Icon name="plus" size="sm" />
        Créer une analyse
      </a>
    </div>
  {/if}
</div>

<style>
  .working-backwards-preview {
    background: white;
    border-radius: 0.5rem;
    padding: 1.5rem;
    border: 1px solid #e5e7eb;
  }
</style>