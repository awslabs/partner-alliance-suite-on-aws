<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import { WorkingBackwardsExportService, type WorkingBackwardsExportOptions } from '$lib/services/working-backwards-export.service';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { logger } from '$lib/utils/logger';

  // Props
  export let isOpen = false;
  export let analysis: WorkingBackwardsAnalysis | null = null;
  export let postIts: WorkingBackwardsPostIt[] = [];
  export let cvpId: string;

  // Events
  const dispatch = createEventDispatcher<{
    close: void;
    exported: { fileName: string };
  }>();

  // État local
  let isExporting = false;
  let exportOptions: WorkingBackwardsExportOptions = {
    customTitle: '',
    includeVotes: true,
    includeConnections: true
  };

  // Réactivité pour initialiser le titre personnalisé
  $: if (analysis && !exportOptions.customTitle) {
    exportOptions.customTitle = analysis.title;
  }

  // Statistiques pour l'aperçu
  $: postItStats = {
    total: postIts.length,
    byQuestion: postIts.reduce((acc, postIt) => {
      acc[postIt.question] = (acc[postIt.question] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
    totalVotes: postIts.reduce((sum, postIt) => sum + (postIt.votes || 0), 0),
    connectionsCount: postIts.reduce((sum, postIt) => 
      sum + (postIt.connectionsRight?.length || 0), 0
    )
  };

  // Estimation de la taille du fichier
  $: estimatedSize = WorkingBackwardsExportService.estimateFileSize(analysis || undefined, postIts);

  // Fermer le modal
  function closeModal() {
    isOpen = false;
    dispatch('close');
  }

  // Gérer l'export
  async function handleExport() {
    if (!analysis) return;

    try {
      isExporting = true;
      
      logger.debug('Démarrage export PPTX Working Backwards', {
        analysisId: analysis.id,
        cvpId,
        options: exportOptions,
        postItsCount: postIts.length
      });

      await WorkingBackwardsExportService.exportToPptx(cvpId, exportOptions);
      
      // Générer le nom de fichier pour l'événement
      const fileName = `Working_Backwards_${analysis.title.replace(/[^a-zA-Z0-9\-_]/g, '_')}_${new Date().toISOString().split('T')[0]}.pptx`;
      
      dispatch('exported', { fileName });
      closeModal();
      
    } catch (error: any) {
      logger.error('Erreur lors de l\'export PPTX', error);
      alert('Erreur lors de l\'export PPTX: ' + error.message);
    } finally {
      isExporting = false;
    }
  }

  // Gérer les raccourcis clavier
  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      closeModal();
    } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      handleExport();
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

{#if isOpen}
  <!-- Overlay -->
  <div 
    class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
    on:click={closeModal}
    on:keydown={handleKeydown}
    role="dialog"
    aria-modal="true"
    aria-labelledby="export-modal-title"
    tabindex="-1"
  >
    <!-- Modal -->
    <div 
      class="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
      role="document"
    >
      <!-- Header -->
      <div class="flex items-center justify-between p-6 border-b border-gray-200">
        <div class="flex items-center gap-3">
          <div class="p-2 bg-blue-100 rounded-lg">
            <Icon name="download" size="lg" className="text-blue-600" />
          </div>
          <div>
            <h2 id="export-modal-title" class="text-xl font-semibold text-gray-900">
              Export PowerPoint
            </h2>
            <p class="text-sm text-gray-600">
              Générer une présentation de votre analyse Working Backwards
            </p>
          </div>
        </div>
        <button
          class="btn btn-ghost btn-sm btn-circle"
          on:click={closeModal}
          aria-label="Fermer"
        >
          <Icon name="x" size="sm" />
        </button>
      </div>

      <!-- Contenu -->
      <div class="p-6 space-y-6">
        <!-- Aperçu de l'analyse -->
        <div class="bg-gray-50 rounded-lg p-4">
          <h3 class="font-medium text-gray-900 mb-3 flex items-center gap-2">
            <Icon name="file-text" size="sm" />
            Aperçu de l'analyse
          </h3>
          
          {#if analysis}
            <div class="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span class="text-gray-600">Titre:</span>
                <span class="ml-2 font-medium">{analysis.title}</span>
              </div>
              <div>
                <span class="text-gray-600">Étape actuelle:</span>
                <span class="ml-2 font-medium capitalize">{analysis.currentStep}</span>
              </div>
              <div>
                <span class="text-gray-600">Post-its:</span>
                <span class="ml-2 font-medium">{postItStats.total}</span>
              </div>
              <div>
                <span class="text-gray-600">Votes totaux:</span>
                <span class="ml-2 font-medium">{postItStats.totalVotes}</span>
              </div>
              <div>
                <span class="text-gray-600">Connexions:</span>
                <span class="ml-2 font-medium">{postItStats.connectionsCount}</span>
              </div>
              <div>
                <span class="text-gray-600">Taille estimée:</span>
                <span class="ml-2 font-medium">{estimatedSize} MB</span>
              </div>
            </div>

            {#if analysis.description}
              <div class="mt-3 pt-3 border-t border-gray-200">
                <span class="text-gray-600 text-sm">Description:</span>
                <p class="mt-1 text-sm text-gray-800">{analysis.description}</p>
              </div>
            {/if}
          {/if}
        </div>

        <!-- Options d'export -->
        <div class="space-y-4">
          <h3 class="font-medium text-gray-900 flex items-center gap-2">
            <Icon name="settings" size="sm" />
            Options d'export
          </h3>

          <!-- Titre personnalisé -->
          <div class="form-control">
            <label class="label" for="custom-title">
              <span class="label-text font-medium">Titre de la présentation</span>
              <span class="label-text-alt text-gray-500">Optionnel</span>
            </label>
            <input
              id="custom-title"
              type="text"
              class="input input-bordered w-full"
              bind:value={exportOptions.customTitle}
              placeholder="Titre personnalisé pour la présentation..."
              maxlength="100"
              aria-describedby="custom-title-help"
            />
            <div id="custom-title-help" class="label">
              <span class="label-text-alt text-gray-500">
                Laissez vide pour utiliser le titre de l'analyse
              </span>
            </div>
          </div>

          <!-- Options d'inclusion -->
          <div class="space-y-3">
            <div class="form-control">
              <label class="label cursor-pointer justify-start gap-3">
                <input
                  type="checkbox"
                  class="checkbox checkbox-primary"
                  bind:checked={exportOptions.includeVotes}
                />
                <div>
                  <span class="label-text font-medium">Inclure les votes</span>
                  <div class="text-xs text-gray-500">
                    Afficher le nombre de votes pour chaque post-it
                  </div>
                </div>
              </label>
            </div>

            <div class="form-control">
              <label class="label cursor-pointer justify-start gap-3">
                <input
                  type="checkbox"
                  class="checkbox checkbox-primary"
                  bind:checked={exportOptions.includeConnections}
                />
                <div>
                  <span class="label-text font-medium">Inclure les connexions</span>
                  <div class="text-xs text-gray-500">
                    Afficher les liens entre les post-its (fonctionnalité future)
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>

        <!-- Répartition par question -->
        {#if Object.keys(postItStats.byQuestion).length > 0}
          <div class="bg-blue-50 rounded-lg p-4">
            <h4 class="font-medium text-blue-900 mb-3 flex items-center gap-2">
              <Icon name="bar-chart" size="sm" />
              Répartition par question
            </h4>
            <div class="grid grid-cols-1 gap-2 text-sm">
              {#each Object.entries(postItStats.byQuestion) as [question, count]}
                {@const questionLabel = {
                  'customer': 'Qui est le client?',
                  'problem': 'Quel est le problème?',
                  'big_idea': 'Quelle est la grande idée?',
                  'validation': 'Comment sait-on ce que veut le client?',
                  'experience': 'À quoi ressemble l\'expérience client?'
                }[question] || question}
                
                <div class="flex justify-between items-center">
                  <span class="text-blue-800">{questionLabel}</span>
                  <span class="font-medium text-blue-900">{count} post-it{count > 1 ? 's' : ''}</span>
                </div>
              {/each}
            </div>
          </div>
        {/if}

        <!-- Informations sur le format -->
        <div class="bg-amber-50 rounded-lg p-4">
          <h4 class="font-medium text-amber-900 mb-2 flex items-center gap-2">
            <Icon name="info" size="sm" />
            Format de sortie
          </h4>
          <ul class="text-sm text-amber-800 space-y-1">
            <li>• Format PowerPoint (.pptx) compatible avec Office et LibreOffice</li>
            <li>• Layout en colonnes avec les 5 questions Working Backwards</li>
            <li>• Post-its triés par nombre de votes (décroissant)</li>
            <li>• Couleurs distinctes par colonne pour une meilleure lisibilité</li>
          </ul>
        </div>
      </div>

      <!-- Footer -->
      <div class="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
        <div class="text-sm text-gray-600">
          {#if estimatedSize > 0}
            Taille estimée: <span class="font-medium">{estimatedSize} MB</span>
          {/if}
        </div>
        
        <div class="flex items-center gap-3">
          <button
            class="btn btn-ghost"
            on:click={closeModal}
            disabled={isExporting}
          >
            Annuler
          </button>
          
          <button
            class="btn btn-primary"
            on:click={handleExport}
            disabled={isExporting || !analysis}
          >
            {#if isExporting}
              <span class="loading loading-spinner loading-sm"></span>
              Génération...
            {:else}
              <Icon name="download" size="sm" />
              Exporter PPTX
            {/if}
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}

<!-- Styles gérés par Tailwind CSS -->