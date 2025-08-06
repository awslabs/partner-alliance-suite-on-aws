<script lang="ts">
  import { onMount } from 'svelte';
  import { marked } from 'marked';
  import DOMPurify from 'dompurify';
  import type { 
    Narrative, 
    NarrativeMetadata, 
    NarrativeSource,
    NarrativeResponse
  } from '../../../shared-types';
  import { narrativeService } from '../../services/narrative.service';
  import { bedrockService, type BedrockModel } from '../../services/bedrock.service';

  // Variables pour le prompt
  let promptContent = '';
  let showPrompt = false;
  let loadingPrompt = false;

  // Props du composant
  export let sourceType: NarrativeSource; // 'solution-matrix' ou 'cvp'
  export let sourceId: string;            // ID de la matrice de solutions ou du CVP
  export let sourceName: string;          // Nom de la source pour l'affichage
  
  // Callbacks optionnels
  export let onNarrativeGenerated: ((narrative: Narrative) => void) | undefined = undefined;
  export const onNarrativeUpdated: ((narrative: Narrative) => void) | undefined = undefined;
  export let onNarrativeDeleted: (() => void) | undefined = undefined;

  // État local
  let loading = false;
  let error: string | null = null;
  let generating = false;
  let narrativeResponse: NarrativeResponse | null = null;
  let currentNarrative: Narrative | null = null;
  let versions: NarrativeMetadata[] = [];
  let selectedVersionIndex = 0;
  
  // Variables pour la gestion des modèles Bedrock
  let availableModels: BedrockModel[] = [];
  let selectedModel: BedrockModel | null = null;
  let loadingModels = false;

  // Fonction pour charger les modèles disponibles
  async function loadAvailableModels() {
    loadingModels = true;
    try {
      availableModels = await bedrockService.getAvailableModels();
      // Sélectionner le modèle par défaut si aucun n'est sélectionné
      if (!selectedModel && availableModels.length > 0) {
        selectedModel = availableModels[0]; // Claude 3 Haiku par défaut
      }
    } catch (error) {
      console.error('Erreur lors du chargement des modèles:', error);
      // Utiliser le modèle par défaut en cas d'erreur
      selectedModel = bedrockService.getDefaultModel();
      availableModels = [selectedModel];
    } finally {
      loadingModels = false;
    }
  }

  // Fonction pour charger les narratives
  async function loadNarratives() {
    loading = true;
    error = null;
    
    try {
      const response = await narrativeService.getNarrativesBySourceType(sourceType, sourceId);
      versions = response.narratives;
      
      if (versions.length > 0) {
        // Trier les versions par numéro décroissant pour s'assurer que la plus récente est en premier
        versions.sort((a, b) => b.version - a.version);
        
        // Charger la version la plus récente (index 0 après tri)
        await loadNarrativeVersion(versions[0].id, versions[0].version);
        selectedVersionIndex = 0;
      } else {
        currentNarrative = null;
        narrativeResponse = null;
      }
    } catch (err) {
      console.error('Erreur lors du chargement des narratives:', err);
      error = 'Impossible de charger les narratives. Veuillez réessayer.';
      currentNarrative = null;
      narrativeResponse = null;
    } finally {
      loading = false;
    }
  }

  // Fonction pour charger une version spécifique d'un narrative
  async function loadNarrativeVersion(id: string, version: number) {
    loading = true;
    error = null;
    
    try {
      narrativeResponse = await narrativeService.getNarrativeVersion(id, version);
      currentNarrative = narrativeResponse.narrative;
      versions = narrativeResponse.versions;
    } catch (err) {
      console.error('Erreur lors du chargement de la version du narrative:', err);
      error = 'Impossible de charger cette version du narrative. Veuillez réessayer.';
    } finally {
      loading = false;
    }
  }

  // Fonction pour générer un nouveau narrative
  async function generateNarrative() {
    if (!selectedModel) {
      error = 'Veuillez sélectionner un modèle IA avant de générer.';
      return;
    }

    generating = true;
    error = null;
    
    try {
      // Préparer le contexte avec le contenu existant si disponible
      let contextualPrompt = '';
      if (currentNarrative && currentNarrative.content.trim()) {
        contextualPrompt = `\n\nContenu existant à améliorer ou étendre :\n${currentNarrative.content}`;
      }

      const request = {
        userId: 'current-user', // À remplacer par l'ID de l'utilisateur actuel
        modelId: selectedModel.id,
        contextualPrompt, // Nouveau paramètre pour le contexte
        ...(sourceType === 'solution-matrix' ? { solutionMatrixId: sourceId } : { cvpId: sourceId })
      };
      
      narrativeResponse = await narrativeService.generateNarrative(request);
      
      if (narrativeResponse.narrative) {
        currentNarrative = narrativeResponse.narrative;
        versions = narrativeResponse.versions || [];
        
        console.log('🔍 FRONTEND DEBUG - Versions avant tri:', versions.length, versions.map(v => v.version));
        
        // Trier les versions par numéro décroissant
        versions.sort((a, b) => b.version - a.version);
        selectedVersionIndex = 0; // La nouvelle version est maintenant en première position
        
        
        if (onNarrativeGenerated && currentNarrative) {
          onNarrativeGenerated(currentNarrative);
        }
      }
    } catch (err) {
      console.error('Erreur lors de la génération du narrative:', err);
      error = `Impossible de générer le narrative avec ${selectedModel.name}. Veuillez vérifier que toutes les données requises sont complètes.`;
    } finally {
      generating = false;
    }
  }

  // État pour la suppression
  let deletingNarrative = false;
  
  // Fonction pour supprimer un narrative
  async function deleteNarrative() {
    if (!currentNarrative) return;
    
    // Confirmation native du navigateur
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce narrative et toutes ses versions ? Cette action est irréversible.')) {
      return;
    }
    
    deletingNarrative = true;
    error = null;
    
    try {
      await narrativeService.deleteNarrative(currentNarrative.id);
      currentNarrative = null;
      narrativeResponse = null;
      versions = [];
      
      if (onNarrativeDeleted) {
        onNarrativeDeleted();
      }
    } catch (err) {
      console.error('Erreur lors de la suppression du narrative:', err);
      error = 'Impossible de supprimer le narrative. Veuillez réessayer.';
    } finally {
      deletingNarrative = false;
    }
  }

  // État pour le téléchargement DOCX
  let downloadingDocx = false;
  
  // Fonction pour télécharger le narrative au format DOCX
  async function downloadDocx() {
    if (!currentNarrative) return;
    
    downloadingDocx = true;
    error = null;
    
    try {
      await narrativeService.downloadDocx(currentNarrative, sourceName);
    } catch (err) {
      console.error('Erreur lors du téléchargement du DOCX:', err);
      error = 'Impossible de télécharger le document DOCX. Veuillez réessayer.';
    } finally {
      downloadingDocx = false;
    }
  }

  // Fonction pour naviguer vers la page d'édition
  function navigateToEdit() {
    if (!currentNarrative) return;
    
    // Utiliser la navigation SvelteKit pour aller à la page d'édition
    // Cette implémentation dépendra de la structure de routage de l'application
    const editUrl = `/narrative/edit/${currentNarrative.id}`;
    window.location.href = editUrl;
  }

  // Fonction pour changer de version
  function handleVersionChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    const index = parseInt(select.value);
    selectedVersionIndex = index;
    
    if (versions[index]) {
      const version = versions[index];
      loadNarrativeVersion(version.id, version.version);
    }
  }
  
  // Fonction pour naviguer vers la version précédente
  function goToPreviousVersion() {
    if (selectedVersionIndex < versions.length - 1) {
      selectedVersionIndex += 1;
      const version = versions[selectedVersionIndex];
      loadNarrativeVersion(version.id, version.version);
    }
  }
  
  // Fonction pour naviguer vers la version suivante
  function goToNextVersion() {
    if (selectedVersionIndex > 0) {
      selectedVersionIndex -= 1;
      const version = versions[selectedVersionIndex];
      loadNarrativeVersion(version.id, version.version);
    }
  }

  // Fonction pour rendre le Markdown en HTML sécurisé
  function renderMarkdown(markdown: string): string {
    if (!markdown) return '';
    const html = marked.parse(markdown) as string;
    return DOMPurify.sanitize(html);
  }

  // Gestionnaire d'événements clavier pour les raccourcis
  function handleKeydown(event: KeyboardEvent) {
    // Ne pas traiter les événements si un élément de formulaire a le focus
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement).tagName)) {
      return;
    }
    
    // Raccourcis clavier
    if (currentNarrative) {
      // Alt+E pour modifier
      if (event.altKey && event.key === 'e') {
        event.preventDefault();
        navigateToEdit();
      }
      
      // Alt+D pour télécharger DOCX
      if (event.altKey && event.key === 'd') {
        event.preventDefault();
        downloadDocx();
      }
    }
  }
  
  // Fonction pour recharger les narratives (utile après modification)
  export function reloadNarratives() {
    loadNarratives();
  }
  
  // Charger les narratives au montage du composant
  onMount(() => {
    loadNarratives();
    loadAvailableModels();
    
    // Ajouter l'écouteur d'événements clavier
    window.addEventListener('keydown', handleKeydown);
    
    // Nettoyer l'écouteur lors du démontage
    return () => {
      window.removeEventListener('keydown', handleKeydown);
    };
  });
  // Fonction pour récupérer et afficher le prompt
  async function fetchAndShowPrompt() {
    if (loadingPrompt || !currentNarrative) return;
    
    loadingPrompt = true;
    showPrompt = !showPrompt;
    
    if (showPrompt && !promptContent) {
      try {
        // Passer l'ID du narrative pour récupérer le prompt spécifique
        promptContent = await narrativeService.getLastPrompt(currentNarrative.id);
      } catch (err) {
        console.error('Erreur lors de la récupération du prompt:', err);
        promptContent = "Erreur lors de la récupération du prompt. Veuillez réessayer.";
      }
    }
    
    loadingPrompt = false;
  }
</script>

<div class="narrative-block bg-white rounded-lg shadow-md p-6 my-4">
  <div class="flex justify-between items-center mb-4">
    <h2 class="text-xl font-semibold text-gray-800">Narratives</h2>
    
    <div class="flex items-center space-x-3">
      <!-- Sélection du modèle IA -->
      <div class="flex items-center gap-2">
        <label for="model-select" class="text-sm text-gray-600">Modèle IA:</label>
        <select 
          id="model-select"
          bind:value={selectedModel}
          class="select select-bordered select-sm max-w-xs"
          disabled={loadingModels || generating}
          title="Sélectionner le modèle IA pour la génération"
        >
          {#if loadingModels}
            <option>Chargement des modèles...</option>
          {:else}
            {#each availableModels as model}
              <option value={model}>
                {model.name} ({model.provider})
              </option>
            {/each}
          {/if}
        </select>
      </div>
      
      <button 
        class="btn btn-primary shadow-none" 
        on:click={generateNarrative} 
        disabled={generating || !selectedModel}
      >
        {#if generating}
          <span class="loading loading-spinner loading-sm"></span>
        {:else}
          <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        {/if}
        {versions.length > 0 ? 'Régénérer' : 'Générer'}
      </button>
    </div>
  </div>
  
  {#if error}
    <div class="alert alert-error mb-4">
      <svg xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span>{error}</span>
    </div>
  {/if}
  
  {#if loading}
    <div class="flex justify-center items-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
    </div>
  {:else if currentNarrative}
    <div class="mb-4 flex justify-between items-center">
      <div class="flex items-center version-selector">
        <span class="mr-2 text-sm text-gray-600">Version:</span>
        <div class="version-navigation flex items-center">
          <button 
            class="btn btn-sm btn-circle btn-ghost shadow-none" 
            on:click={goToPreviousVersion} 
            disabled={selectedVersionIndex >= versions.length - 1}
            title="Version précédente"
            aria-label="Version précédente"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          
          <div class="relative mx-1">
            <select 
              class="select select-bordered select-sm bg-white" 
              value={selectedVersionIndex} 
              on:change={handleVersionChange}
              aria-label="Sélectionner une version"
            >
              {#each versions as version, i}
                <option value={i}>
                  v{version.version} - {new Date(version.createdAt).toLocaleDateString()} 
                  {version.isGenerated ? '(IA)' : '(Manuel)'}
                </option>
              {/each}
            </select>
            <div class="version-count absolute -top-2 -right-2 bg-primary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
              {versions.length}
            </div>
          </div>
          
          <button 
            class="btn btn-sm btn-circle btn-ghost shadow-none" 
            on:click={goToNextVersion} 
            disabled={selectedVersionIndex <= 0}
            title="Version suivante"
            aria-label="Version suivante"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        
        <div class="ml-2 text-xs text-gray-500 hidden sm:block">
          {#if currentNarrative}
            <span title="Date de création">
              {new Date(currentNarrative.createdAt).toLocaleDateString()} à {new Date(currentNarrative.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </span>
            <span class="ml-1 px-1.5 py-0.5 rounded-full {currentNarrative.isGenerated ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}">
              {currentNarrative.isGenerated ? 'IA' : 'Manuel'}
            </span>
          {/if}
        </div>
      </div>
      
      <div class="flex space-x-2">
        <div class="tooltip tooltip-bottom" data-tip="Modifier le narrative">
          <button 
            class="btn btn-outline btn-sm shadow-none" 
            on:click={navigateToEdit}
            title="Modifier"
            aria-label="Modifier le narrative"
            data-test-id="edit-narrative-button"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            <span class="hidden sm:inline">Modifier</span>
          </button>
        </div>
        
        <div class="tooltip tooltip-bottom" data-tip="Supprimer le narrative et toutes ses versions">
          <button 
            class="btn btn-outline btn-sm btn-error shadow-none" 
            on:click={deleteNarrative}
            title="Supprimer"
            aria-label="Supprimer le narrative"
            data-test-id="delete-narrative-button"
            disabled={deletingNarrative}
          >
            {#if deletingNarrative}
              <span class="loading loading-spinner loading-xs"></span>
            {:else}
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            {/if}
            <span class="hidden sm:inline">{deletingNarrative ? 'Suppression...' : 'Supprimer'}</span>
          </button>
        </div>
        
        <div class="tooltip tooltip-bottom" data-tip="Télécharger au format Word">
          <button
            class="btn btn-outline btn-sm shadow-none"
            on:click={downloadDocx}
            title="Télécharger Word"
            aria-label="Télécharger le narrative au format Word"
            data-test-id="download-docx-button"
            disabled={downloadingDocx}
          >
            {#if downloadingDocx}
              <span class="loading loading-spinner loading-xs"></span>
            {:else}
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            {/if}
            <span class="hidden sm:inline">{downloadingDocx ? 'Téléchargement...' : 'Télécharger (Word)'}</span>
          </button>
        </div>

        <div class="tooltip tooltip-bottom" data-tip="Afficher/masquer le prompt utilisé pour la génération">
          <button
            class="btn btn-outline btn-sm btn-info shadow-none"
            on:click={fetchAndShowPrompt}
            disabled={loadingPrompt || !currentNarrative}
            title={showPrompt ? "Masquer le prompt" : "Afficher le prompt utilisé pour la génération"}
            aria-label={showPrompt ? "Masquer le prompt" : "Afficher le prompt"}
            data-test-id="view-prompt-button"
          >
            {#if loadingPrompt}
              <span class="loading loading-spinner loading-xs"></span>
            {:else}
              <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            {/if}
            <span class="hidden sm:inline">Prompt</span>
          </button>
        </div>
      </div>
    </div>
    
    <!-- One-pager display with enhanced styling -->
    <div class="narrative-one-pager">
      <div class="narrative-header">
        <h1 class="narrative-title">{sourceName}</h1>
        <div class="narrative-meta">
          <span class="narrative-version">Version {currentNarrative.version}</span>
          <span class="narrative-date">{new Date(currentNarrative.createdAt).toLocaleDateString()}</span>
        </div>
      </div>
      
      <div class="narrative-content prose max-w-none">
        {@html renderMarkdown(currentNarrative.content)}
      </div>
      
      <div class="narrative-footer">
        <div class="narrative-info">
          {currentNarrative.isGenerated ? 'Généré automatiquement' : 'Modifié manuellement'} 
          le {new Date(currentNarrative.createdAt).toLocaleDateString()} 
          à {new Date(currentNarrative.createdAt).toLocaleTimeString()}
        </div>
      </div>
      
      <!-- Section pour afficher le prompt -->
      {#if showPrompt}
        <div class="mt-8 border-t pt-6">
          <div class="flex justify-between items-center mb-4">
            <h3 class="text-lg font-semibold text-gray-800">
              Prompt utilisé pour la génération
            </h3>
          </div>
          
          {#if loadingPrompt}
            <div class="flex justify-center items-center py-12">
              <span class="loading loading-spinner loading-lg"></span>
            </div>
          {:else if promptContent.includes("Erreur")}
            <div class="alert alert-warning">
              <svg xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>Impossible de récupérer le prompt. Veuillez réessayer plus tard.</span>
            </div>
          {:else}
            <div class="bg-gray-50 p-4 rounded-md border border-gray-200">
              <pre class="whitespace-pre-wrap font-mono text-sm overflow-x-auto">{promptContent}</pre>
            </div>
            
            <div class="mt-4 text-sm text-gray-600">
              <p>Ce prompt est utilisé par le modèle Bedrock pour générer le narrative. Il contient les instructions de formatage et les règles de génération.</p>
              <p class="mt-2">Les modifications apportées au prompt sont reflétées dans les narratives générés.</p>
            </div>
          {/if}
        </div>
      {/if}
    </div>
  {:else}
    <div class="py-8 text-center text-gray-500">
      <p class="mb-4">Aucun narrative n'a encore été généré pour {sourceName}.</p>
      <p>Cliquez sur "Générer" pour créer un narrative basé sur les données actuelles.</p>
    </div>
  {/if}
  

</div>

<style>
  .narrative-block {
    border: 1px solid #e5e7eb;
  }
  
  /* Version selector styling */
  .version-selector {
    position: relative;
  }
  
  .version-selector select {
    min-width: 200px;
    cursor: pointer;
  }
  
  .version-count {
    font-size: 0.65rem;
    font-weight: 600;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  }
  
  .version-navigation {
    display: flex;
    align-items: center;
    background-color: #f9fafb;
    border-radius: 0.375rem;
    padding: 0.125rem;
  }
  
  .version-navigation button {
    color: #4b5563;
    transition: color 0.2s ease, background-color 0.2s ease;
  }
  
  .version-navigation button:hover:not(:disabled) {
    color: #1f2937;
    background-color: #e5e7eb;
  }
  
  .version-navigation button:disabled {
    color: #d1d5db;
    cursor: not-allowed;
  }
  
  /* One-pager styling */
  .narrative-one-pager {
    background-color: white;
    border-radius: 0.5rem;
    box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
    padding: 1.5rem;
    margin-top: 1rem;
    font-family: 'Calibri', 'Segoe UI', sans-serif;
    font-size: 1rem;
    line-height: 1.5;
    color: #1f2937;
    max-width: 100%;
    overflow-x: hidden;
  }
  
  .narrative-header {
    border-bottom: 2px solid #2563eb;
    padding-bottom: 1rem;
    margin-bottom: 1.5rem;
  }
  
  .narrative-title {
    font-size: 1.5rem;
    font-weight: 600;
    color: #1f2937;
    margin-bottom: 0.5rem;
  }
  
  .narrative-meta {
    display: flex;
    justify-content: space-between;
    font-size: 0.875rem;
    color: #6b7280;
  }
  
  .narrative-footer {
    margin-top: 2rem;
    padding-top: 1rem;
    border-top: 1px solid #e5e7eb;
    font-size: 0.75rem;
    color: #6b7280;
    text-align: right;
  }
  
  /* Markdown content styling */
  .narrative-content :global(h1) {
    font-size: 1.5rem;
    margin-top: 1.5rem;
    margin-bottom: 0.75rem;
    font-weight: 600;
    color: #1f2937;
    border-bottom: 1px solid #e5e7eb;
    padding-bottom: 0.25rem;
  }
  
  .narrative-content :global(h2) {
    font-size: 1.25rem;
    margin-top: 1.25rem;
    margin-bottom: 0.5rem;
    font-weight: 600;
    color: #1f2937;
  }
  
  .narrative-content :global(h3) {
    font-size: 1.125rem;
    margin-top: 1rem;
    margin-bottom: 0.5rem;
    font-weight: 600;
    color: #1f2937;
  }
  
  .narrative-content :global(p) {
    margin-bottom: 1rem;
    line-height: 1.6;
  }
  
  .narrative-content :global(ul), 
  .narrative-content :global(ol) {
    margin-bottom: 1rem;
    padding-left: 1.5rem;
  }
  
  .narrative-content :global(ul) {
    list-style-type: disc;
  }
  
  .narrative-content :global(ol) {
    list-style-type: decimal;
  }
  
  .narrative-content :global(li) {
    margin-bottom: 0.25rem;
  }
  
  .narrative-content :global(blockquote) {
    border-left: 4px solid #3b82f6;
    padding: 0.5rem 0 0.5rem 1rem;
    font-style: italic;
    margin: 1rem 0;
    color: #4b5563;
    background-color: #f3f4f6;
    border-radius: 0 0.25rem 0.25rem 0;
  }
  
  .narrative-content :global(code) {
    background-color: #f3f4f6;
    padding: 0.2rem 0.4rem;
    border-radius: 0.25rem;
    font-size: 0.875rem;
    font-family: 'Consolas', 'Monaco', monospace;
  }
  
  .narrative-content :global(pre) {
    background-color: #f3f4f6;
    padding: 1rem;
    border-radius: 0.25rem;
    overflow-x: auto;
    margin: 1rem 0;
  }
  
  .narrative-content :global(a) {
    color: #2563eb;
    text-decoration: underline;
    transition: color 0.2s ease;
  }
  
  .narrative-content :global(a:hover) {
    color: #1d4ed8;
  }
  
  .narrative-content :global(table) {
    width: 100%;
    border-collapse: collapse;
    margin: 1rem 0;
  }
  
  .narrative-content :global(th),
  .narrative-content :global(td) {
    border: 1px solid #e5e7eb;
    padding: 0.5rem;
    text-align: left;
  }
  
  .narrative-content :global(th) {
    background-color: #f9fafb;
    font-weight: 600;
  }
  
  .narrative-content :global(hr) {
    border: 0;
    border-top: 1px solid #e5e7eb;
    margin: 1.5rem 0;
  }
  
  .narrative-content :global(img) {
    max-width: 100%;
    height: auto;
    border-radius: 0.25rem;
    margin: 1rem 0;
  }
  
  /* Action buttons styling */
  .btn-outline {
    transition: all 0.2s ease-in-out;
  }
  
  .btn-outline:hover {
    transform: translateY(-1px);
    /* Removed box-shadow to comply with design requirements */
  }
  
  .btn-outline.btn-error:hover {
    background-color: #fee2e2;
  }
  
  /* Add a subtle animation for the download button */
  @keyframes pulse {
    0% { transform: scale(1); }
    50% { transform: scale(1.05); }
    100% { transform: scale(1); }
  }
  
  button[data-test-id="download-docx-button"]:active svg {
    animation: pulse 0.3s ease-in-out;
  }
  
  /* Print-friendly styles */
  @media print {
    .narrative-one-pager {
      box-shadow: none;
      padding: 0;
    }
    
    .narrative-content {
      font-size: 11pt;
      line-height: 1.4;
    }
    
    .narrative-content :global(h1) {
      font-size: 16pt;
    }
    
    .narrative-content :global(h2) {
      font-size: 14pt;
    }
    
    .narrative-content :global(h3) {
      font-size: 12pt;
    }
    
    /* Hide action buttons when printing */
    button[data-test-id="edit-narrative-button"],
    button[data-test-id="delete-narrative-button"],
    button[data-test-id="download-docx-button"] {
      display: none;
    }
  }
</style>