<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { marked } from 'marked';
  import DOMPurify from 'dompurify';
  import type { Narrative, NarrativeResponse } from '$lib/types';
  import { narrativeService } from '$lib/services/narrative.service';

  import type { NarrativeValidation } from '$lib/types';

  // État local
  let loading = true;
  let saving = false;
  let error: string | null = null;
  let narrative: Narrative | null = null;
  let narrativeResponse: NarrativeResponse | null = null;
  let content = '';
  let originalContent = '';
  let previewMode = false;
  let sourceType: 'solution-matrix' | 'cvp' = 'solution-matrix';
  let sourceId = '';
  let sourceName = '';
  let hasUnsavedChanges = false;
  let autoSaveTimeout: NodeJS.Timeout | null = null;
  let lastSavedAt: Date | null = null;
  let editorElement: HTMLTextAreaElement;
  let previewElement: HTMLDivElement;
  
  // Variables pour le prompt
  let promptContent = '';
  let showPrompt = false;
  let loadingPrompt = false;


  // Récupérer l'ID du narrative depuis l'URL
  const narrativeId = $page.params.id;

  // Fonction pour charger le narrative
  async function loadNarrative() {
    if (!narrativeId) {
      error = 'ID du narrative non spécifié';
      loading = false;
      return;
    }

    loading = true;
    error = null;

    try {
      // Récupérer la dernière version du narrative (version = 1)
      const response = await narrativeService.getNarrativeVersion(narrativeId, 1);
      narrativeResponse = response;
      narrative = response.narrative;
      if (narrative) {
        content = narrative.content;
        originalContent = narrative.content;
      }
      sourceType = response.sourceType;
      sourceId = sourceType === 'solution-matrix' ? (narrative?.solutionMatrixId || 'unknown') : (narrative?.cvpId || 'unknown');
      sourceName = response.sourceName;
    } catch (err) {
      console.error('Erreur lors du chargement du narrative:', err);
      error = 'Impossible de charger le narrative. Veuillez réessayer.';
    } finally {
      loading = false;
    }
  }

  // Fonction pour sauvegarder les modifications
  async function saveNarrative() {
    if (!narrative) return;

    saving = true;
    error = null;

    try {
      const request = {
        id: narrative.id,
        content: content,
        userId: 'current-user' // À remplacer par l'ID de l'utilisateur actuel
      };

      const response = await narrativeService.updateNarrative(request);
      narrativeResponse = response;
      if (response.narrative) {
        narrative = response.narrative;
      }
      originalContent = content;
      hasUnsavedChanges = false;
      lastSavedAt = new Date();

      // Afficher un message de succès temporaire
      const successMessage = document.getElementById('success-message');
      if (successMessage) {
        successMessage.classList.remove('hidden');
        setTimeout(() => {
          successMessage.classList.add('hidden');
        }, 3000);
      }
    } catch (err) {
      console.error('Erreur lors de la sauvegarde du narrative:', err);
      error = 'Impossible de sauvegarder le narrative. Veuillez réessayer.';
    } finally {
      saving = false;
    }
  }

  // Fonction pour annuler les modifications et revenir à la page précédente
  function cancelEdit() {
    // Demander confirmation si le contenu a été modifié
    if (hasUnsavedChanges) {
      const confirmMessage = `Vous avez des modifications non sauvegardées.\n\nContenu modifié: ${Math.abs(content.length - originalContent.length)} caractères de différence.\n\nÊtes-vous sûr de vouloir quitter sans sauvegarder ?`;
      if (!confirm(confirmMessage)) {
        return;
      }
    }

    // Nettoyer les timeouts
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout);
    }

    // Retourner à la page appropriée
    if (sourceType === 'solution-matrix') {
      // Rediriger vers les business plans car les matrices sont maintenant intégrées
      goto(`/dashboard/business-plan`);
    } else {
      goto(`/dashboard/cvp/${sourceId}`);
    }
  }

  // Fonction pour réinitialiser le contenu
  function resetContent() {
    if (hasUnsavedChanges) {
      if (confirm('Êtes-vous sûr de vouloir annuler toutes les modifications et revenir à la version sauvegardée ?')) {
        content = originalContent;
        hasUnsavedChanges = false;
        if (autoSaveTimeout) {
          clearTimeout(autoSaveTimeout);
        }
      }
    }
  }

  // Fonction pour détecter les changements
  function handleContentChange() {
    hasUnsavedChanges = content !== originalContent;
    
    // Auto-save après 3 secondes d'inactivité (augmenté pour éviter trop de requêtes)
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout);
    }
    
    autoSaveTimeout = setTimeout(() => {
      if (hasUnsavedChanges && !saving && content.trim() !== '') {
        autoSave();
      }
    }, 3000);
  }

  // Fonction pour estimer la taille du document basée sur le contenu
  function estimateContentSize() {
    if (!content) return '0 KB';
    
    // Estimation basée sur la taille en caractères
    const sizeInBytes = new Blob([content]).size;
    
    if (sizeInBytes < 1024) {
      return `${sizeInBytes} B`;
    } else if (sizeInBytes < 1024 * 1024) {
      return `${(sizeInBytes / 1024).toFixed(1)} KB`;
    } else {
      return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
    }
  }

  // Fonction pour obtenir le statut de validation du contenu
  function getContentValidation() {
    const length = content.length;
    const maxLength = 3500; // NarrativeValidation.content.maxLength
    
    return {
      isValid: length <= maxLength,
      length,
      maxLength,
      percentage: Math.round((length / maxLength) * 100),
      remaining: maxLength - length
    };
  }

  // Fonction d'auto-sauvegarde
  async function autoSave() {
    if (!narrative || !hasUnsavedChanges || saving) return;
    
    const validation = getContentValidation();
    if (!validation.isValid) {
      console.warn('Auto-sauvegarde annulée: contenu trop long');
      return;
    }
    
    try {
      await saveNarrative();
      console.log('Auto-sauvegarde réussie');
    } catch (error) {
      console.warn('Échec de l\'auto-sauvegarde:', error);
      // Ne pas afficher d'erreur pour l'auto-save, juste logger
    }
  }

  // Fonction pour formater la taille du fichier
  function formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  // Fonction pour estimer la taille du document final
  function estimateDocumentSize(): string {
    if (!narrative) return '0 KB';
    const estimatedBytes = narrativeService.estimateFileSize(narrative);
    return formatFileSize(estimatedBytes);
  }

  // Fonction pour insérer du texte à la position du curseur
  function insertTextAtCursor(text: string) {
    if (!editorElement) return;
    
    const start = editorElement.selectionStart;
    const end = editorElement.selectionEnd;
    const before = content.substring(0, start);
    const after = content.substring(end);
    
    content = before + text + after;
    handleContentChange();
    
    // Repositionner le curseur après le texte inséré
    setTimeout(() => {
      editorElement.selectionStart = editorElement.selectionEnd = start + text.length;
      editorElement.focus();
    }, 0);
  }

  // Fonctions d'aide pour le formatage Markdown
  function insertBold() {
    const selectedText = getSelectedText();
    insertTextAtCursor(`**${selectedText || 'texte en gras'}**`);
  }

  function insertItalic() {
    const selectedText = getSelectedText();
    insertTextAtCursor(`*${selectedText || 'texte en italique'}*`);
  }

  function insertHeading(level: number = 2) {
    const selectedText = getSelectedText();
    const hashes = '#'.repeat(level);
    insertTextAtCursor(`\n${hashes} ${selectedText || 'Titre'}\n`);
  }

  function insertList() {
    insertTextAtCursor('\n- Élément de liste\n- Autre élément\n');
  }

  function insertNumberedList() {
    insertTextAtCursor('\n1. Premier élément\n2. Deuxième élément\n');
  }

  function insertLink() {
    const selectedText = getSelectedText();
    insertTextAtCursor(`[${selectedText || 'texte du lien'}](https://exemple.com)`);
  }

  function insertCode() {
    const selectedText = getSelectedText();
    insertTextAtCursor(`\`${selectedText || 'code'}\``);
  }

  function insertCodeBlock() {
    const selectedText = getSelectedText();
    insertTextAtCursor(`\n\`\`\`\n${selectedText || 'votre code ici'}\n\`\`\`\n`);
  }

  function insertQuote() {
    const selectedText = getSelectedText();
    insertTextAtCursor(`\n> ${selectedText || 'Citation'}\n`);
  }

  function insertTable() {
    insertTextAtCursor('\n| Colonne 1 | Colonne 2 | Colonne 3 |\n|-----------|-----------|----------|\n| Cellule 1 | Cellule 2 | Cellule 3 |\n| Cellule 4 | Cellule 5 | Cellule 6 |\n');
  }

  function insertHorizontalRule() {
    insertTextAtCursor('\n---\n');
  }

  // Fonction pour récupérer le texte sélectionné
  function getSelectedText(): string {
    if (!editorElement) return '';
    const start = editorElement.selectionStart;
    const end = editorElement.selectionEnd;
    return content.substring(start, end);
  }

  // Fonction pour synchroniser le scroll entre l'éditeur et l'aperçu
  function syncScroll(source: 'editor' | 'preview') {
    if (!editorElement || !previewElement) return;
    
    if (source === 'editor') {
      const scrollPercentage = editorElement.scrollTop / (editorElement.scrollHeight - editorElement.clientHeight);
      previewElement.scrollTop = scrollPercentage * (previewElement.scrollHeight - previewElement.clientHeight);
    } else {
      const scrollPercentage = previewElement.scrollTop / (previewElement.scrollHeight - previewElement.clientHeight);
      editorElement.scrollTop = scrollPercentage * (editorElement.scrollHeight - editorElement.clientHeight);
    }
  }

  // Fonction pour basculer entre l'édition et l'aperçu
  function togglePreview() {
    previewMode = !previewMode;
  }

  // Fonction pour régénérer le contenu avec l'IA
  async function regenerateWithAI() {
    if (!narrative) return;

    // Demander confirmation avant de régénérer
    const confirmMessage = `Êtes-vous sûr de vouloir régénérer le contenu ?\n\nCela remplacera le contenu actuel. Les modifications non sauvegardées seront perdues.`;
    if (!confirm(confirmMessage)) {
      return;
    }

    saving = true;
    error = null;

    try {
      console.log('Régénération du narrative');
      
      const request = {
        solutionMatrixId: narrative?.solutionMatrixId,
        cvpId: narrative?.cvpId,
        userId: 'current-user' // À remplacer par l'ID de l'utilisateur actuel
      };

      const response = await narrativeService.generateNarrative(request);
      
      // Mettre à jour le contenu avec le nouveau narrative généré
      if (response.narrative) {
        content = response.narrative.content;
        originalContent = response.narrative.content;
        narrative = response.narrative;
        narrativeResponse = response;
        hasUnsavedChanges = false;
        lastSavedAt = new Date();

        // Afficher un message de succès
        const successMessage = document.getElementById('success-message');
        if (successMessage) {
          successMessage.classList.remove('hidden');
          setTimeout(() => {
            successMessage.classList.add('hidden');
          }, 3000);
        }
      }
    } catch (err) {
      console.error('Erreur lors de la régénération:', err);
      error = `Impossible de régénérer le narrative. Veuillez réessayer.`;
    } finally {
      saving = false;
    }
  }

  // Fonction pour récupérer et afficher le prompt
  async function fetchAndShowPrompt() {
    if (loadingPrompt) return;
    
    loadingPrompt = true;
    showPrompt = !showPrompt;
    
    if (showPrompt && !promptContent && narrative) {
      try {
        // Passer l'ID du narrative pour récupérer le prompt spécifique
        promptContent = await narrativeService.getLastPrompt(narrative.id);
      } catch (err) {
        console.error('Erreur lors de la récupération du prompt:', err);
        promptContent = "Erreur lors de la récupération du prompt. Veuillez réessayer.";
      }
    }
    
    loadingPrompt = false;
  }

  // Fonction pour rendre le Markdown en HTML sécurisé
  function renderMarkdown(markdown: string): string {
    if (!markdown) return '';
    try {
      // Configuration de marked pour un rendu correct
      marked.setOptions({
        breaks: true,
        gfm: true
      });
      
      const html = marked.parse(markdown) as string;
      
      return DOMPurify.sanitize(html, {
        ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'strong', 'em', 'u', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'a', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'img'],
        ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class']
      });
    } catch (error) {
      console.error('Erreur lors du rendu Markdown:', error);
      return `<p class="text-red-500">Erreur de rendu Markdown: ${error instanceof Error ? error.message : 'Erreur inconnue'}</p>`;
    }
  }



  // Réactivité pour détecter les changements de contenu
  $: if (content !== undefined && originalContent !== undefined) {
    hasUnsavedChanges = content !== originalContent;
  }

  // Charger le narrative au montage du composant
  onMount(() => {
    loadNarrative();
    
    // Prévenir la fermeture accidentelle avec des changements non sauvegardés
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'Vous avez des modifications non sauvegardées. Êtes-vous sûr de vouloir quitter ?';
        return e.returnValue;
      }
    };
    
    // Gérer la navigation dans l'application
    const handlePopState = (e: PopStateEvent) => {
      if (hasUnsavedChanges) {
        const shouldLeave = confirm('Vous avez des modifications non sauvegardées. Êtes-vous sûr de vouloir quitter sans sauvegarder ?');
        if (!shouldLeave) {
          e.preventDefault();
          window.history.pushState(null, '', window.location.href);
        }
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
    };
  });

  // Nettoyage au démontage
  onDestroy(() => {
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout);
    }
  });

  // Raccourcis clavier
  function handleKeydown(event: KeyboardEvent) {
    // Ctrl+S ou Cmd+S pour sauvegarder
    if ((event.ctrlKey || event.metaKey) && event.key === 's') {
      event.preventDefault();
      saveNarrative();
    }

    // Ctrl+P ou Cmd+P pour basculer l'aperçu
    if ((event.ctrlKey || event.metaKey) && event.key === 'p') {
      event.preventDefault();
      togglePreview();
    }

    // Échap pour annuler l'édition
    if (event.key === 'Escape') {
      event.preventDefault();
      cancelEdit();
    }

    // Raccourcis de formatage (seulement si l'éditeur est focalisé)
    if (document.activeElement === editorElement) {
      // Ctrl+B pour gras
      if ((event.ctrlKey || event.metaKey) && event.key === 'b') {
        event.preventDefault();
        insertBold();
      }

      // Ctrl+I pour italique
      if ((event.ctrlKey || event.metaKey) && event.key === 'i') {
        event.preventDefault();
        insertItalic();
      }

      // Ctrl+K pour lien
      if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault();
        insertLink();
      }

      // Ctrl+Shift+C pour code
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'C') {
        event.preventDefault();
        insertCode();
      }

      // Ctrl+Shift+L pour liste
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'L') {
        event.preventDefault();
        insertList();
      }
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="narrative-edit-page bg-gray-50 min-h-screen">
  <div class="container mx-auto px-4 py-6">
    <!-- Header avec titre et actions principales -->
    <div class="flex flex-col lg:flex-row lg:justify-between lg:items-center mb-6 gap-4">
      <div>
        <h1 class="text-2xl font-semibold text-gray-800">Édition du Narrative</h1>
        {#if narrative}
          <p class="text-gray-600 mt-1">
            {sourceType === 'solution-matrix' ? 'Matrice de Solutions' : 'CVP'} - Version {narrative.version}
          </p>
          {#if lastSavedAt}
            <p class="text-sm text-gray-500 mt-1">
              Dernière sauvegarde: {lastSavedAt.toLocaleTimeString()}
            </p>
          {/if}
        {/if}
      </div>
      
      <div class="flex flex-wrap gap-2">
        <!-- Bouton pour afficher/masquer le prompt -->
        <button
          class="btn {showPrompt ? 'btn-info' : 'btn-outline btn-info'} btn-sm"
          on:click={fetchAndShowPrompt}
          disabled={loadingPrompt}
          title={showPrompt ? "Masquer le prompt" : "Afficher le prompt utilisé pour la génération"}
          aria-label={showPrompt ? "Masquer le prompt" : "Afficher le prompt"}
        >
          {#if loadingPrompt}
            <span class="loading loading-spinner loading-xs mr-1"></span>
          {:else}
            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          {/if}
          {showPrompt ? 'Masquer le prompt' : 'Voir le prompt'}
        </button>

        {#if hasUnsavedChanges}
          <button 
            class="btn btn-outline btn-warning btn-sm" 
            on:click={resetContent}
            title="Annuler les modifications et revenir à la version sauvegardée"
            aria-label="Réinitialiser le contenu"
          >
            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Réinitialiser
          </button>
        {/if}
        
        <button 
          class="btn btn-outline btn-error btn-sm" 
          on:click={cancelEdit}
          title="Quitter l'éditeur"
          aria-label="Quitter l'éditeur"
        >
          <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
          Quitter
        </button>
        
        <button 
          class="btn btn-primary btn-sm" 
          on:click={saveNarrative}
          disabled={saving || !narrative || !getContentValidation().isValid}
          title="Sauvegarder les modifications"
          aria-label="Sauvegarder les modifications"
        >
          {#if saving}
            <span class="loading loading-spinner loading-sm mr-1"></span>
          {:else}
            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          {/if}
          Sauvegarder
        </button>
      </div>
    </div>

    <!-- Barre de statut -->
    {#if narrative}
      {@const validation = getContentValidation()}
      <div class="bg-white rounded-lg shadow-sm border p-4 mb-4">
        <div class="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-3">
          <!-- Informations de base -->
          <div class="flex flex-wrap items-center gap-4 text-sm">
            <div class="flex items-center gap-2">
              <span class="text-gray-600">Caractères:</span>
              <span class="font-medium {validation.isValid ? 'text-gray-900' : 'text-red-600'}">
                {validation.length.toLocaleString()}
              </span>
              <span class="text-gray-400">/ {validation.maxLength.toLocaleString()}</span>
            </div>
            
            <div class="flex items-center gap-2">
              <span class="text-gray-600">Mots:</span>
              <span class="font-medium text-gray-900">
                {content.trim() ? content.trim().split(/\s+/).length.toLocaleString() : 0}
              </span>
            </div>
            
            <div class="flex items-center gap-2">
              <span class="text-gray-600">Lignes:</span>
              <span class="font-medium text-gray-900">
                {content.split('\n').length.toLocaleString()}
              </span>
            </div>

            <div class="flex items-center gap-2">
              <span class="text-gray-600">Taille estimée:</span>
              <span class="font-medium text-gray-900">
                {estimateContentSize()}
              </span>
            </div>
          </div>
          
          <!-- Statut et barre de progression -->
          <div class="flex flex-col sm:flex-row sm:items-center gap-3">
            <div class="flex items-center gap-2">
              {#if hasUnsavedChanges}
                <span class="badge badge-warning badge-sm unsaved-indicator">
                  <svg class="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
                  </svg>
                  Non sauvegardé
                </span>
              {:else}
                <span class="badge badge-success badge-sm">
                  <svg class="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                  </svg>
                  Sauvegardé
                </span>
              {/if}
              
              {#if saving}
                <span class="badge badge-info badge-sm">
                  <span class="loading loading-spinner loading-xs mr-1"></span>
                  Sauvegarde...
                </span>
              {/if}
            </div>
            
            <div class="flex items-center gap-3">
              <div class="w-32 bg-gray-200 rounded-full h-2.5">
                <div 
                  class="h-2.5 rounded-full transition-all duration-300 {validation.isValid ? (validation.percentage > 90 ? 'bg-orange-500' : 'bg-blue-500') : 'bg-red-500'}" 
                  style="width: {Math.min(validation.percentage, 100)}%"
                ></div>
              </div>
              
              <div class="text-right min-w-0">
                {#if !validation.isValid}
                  <div class="text-red-500 text-sm font-medium">
                    +{Math.abs(validation.remaining).toLocaleString()}
                  </div>
                  <div class="text-xs text-red-400">dépassement</div>
                {:else if validation.percentage > 90}
                  <div class="text-orange-500 text-sm font-medium">
                    {validation.remaining.toLocaleString()}
                  </div>
                  <div class="text-xs text-orange-400">restants</div>
                {:else}
                  <div class="text-blue-500 text-sm font-medium">
                    {validation.percentage}%
                  </div>
                  <div class="text-xs text-blue-400">utilisé</div>
                {/if}
              </div>
            </div>
          </div>
        </div>
      </div>
    {/if}
    
    <div id="success-message" class="alert alert-success mb-4 hidden">
      <svg xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span>Narrative sauvegardé avec succès!</span>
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
    {:else if narrative}
      <div class="bg-white rounded-lg shadow-md overflow-hidden">
        {#if previewMode}
          <!-- Mode aperçu -->
          <div class="narrative-preview p-6">
            <div class="narrative-one-pager">
              <div class="narrative-header">
                <h1 class="narrative-title">{sourceName}</h1>
                <div class="narrative-meta">
                  <span class="narrative-version">Version {narrative.version}</span>
                  <span class="narrative-date">{new Date(narrative.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
              
              <div class="narrative-content prose max-w-none">
                {@html renderMarkdown(content)}
              </div>
              
              <div class="narrative-footer">
                <div class="narrative-info">
                  Modifié manuellement le {new Date().toLocaleDateString()} 
                  à {new Date().toLocaleTimeString()}
                </div>
              </div>
            </div>
          </div>
        {:else}
          <!-- Mode édition avec aperçu live -->
          <div class="editor-container flex flex-col h-full">
            <!-- Toolbar Markdown -->
            <div class="toolbar bg-gray-50 border-b border-gray-200 p-3">
              <div class="flex flex-wrap gap-1">
                <!-- Formatage de base -->
                <div class="flex gap-1 mr-3">
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={insertBold}
                    title="Gras (Ctrl+B)"
                    aria-label="Texte en gras"
                  >
                    <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M3 5a1 1 0 011-1h5.5a2.5 2.5 0 010 5H4v2h4.5a2.5 2.5 0 010 5H4a1 1 0 01-1-1V5z"/>
                    </svg>
                  </button>
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={insertItalic}
                    title="Italique (Ctrl+I)"
                    aria-label="Texte en italique"
                  >
                    <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M8 5a1 1 0 000 2h1.5L7.5 13H6a1 1 0 000 2h4a1 1 0 000-2h-1.5L10.5 7H12a1 1 0 000-2H8z"/>
                    </svg>
                  </button>
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={insertCode}
                    title="Code inline"
                    aria-label="Code inline"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/>
                    </svg>
                  </button>
                </div>

                <!-- Titres -->
                <div class="flex gap-1 mr-3">
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={() => insertHeading(1)}
                    title="Titre H1"
                    aria-label="Titre niveau 1"
                  >
                    H1
                  </button>
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={() => insertHeading(2)}
                    title="Titre H2"
                    aria-label="Titre niveau 2"
                  >
                    H2
                  </button>
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={() => insertHeading(3)}
                    title="Titre H3"
                    aria-label="Titre niveau 3"
                  >
                    H3
                  </button>
                </div>

                <!-- Listes -->
                <div class="flex gap-1 mr-3">
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={insertList}
                    title="Liste à puces"
                    aria-label="Liste à puces"
                  >
                    <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 16a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"/>
                    </svg>
                  </button>
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={insertNumberedList}
                    title="Liste numérotée"
                    aria-label="Liste numérotée"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
                    </svg>
                  </button>
                </div>

                <!-- Autres éléments -->
                <div class="flex gap-1 mr-3">
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={insertLink}
                    title="Lien"
                    aria-label="Insérer un lien"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/>
                    </svg>
                  </button>
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={insertQuote}
                    title="Citation"
                    aria-label="Citation"
                  >
                    <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clip-rule="evenodd"/>
                    </svg>
                  </button>
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={insertCodeBlock}
                    title="Bloc de code"
                    aria-label="Bloc de code"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                    </svg>
                  </button>
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={insertTable}
                    title="Tableau"
                    aria-label="Insérer un tableau"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M3 14h18m-9-4v8m-7 0V4a1 1 0 011-1h16a1 1 0 011 1v16a1 1 0 01-1 1H5a1 1 0 01-1-1V10z"/>
                    </svg>
                  </button>
                  <button 
                    class="btn btn-ghost btn-xs" 
                    on:click={insertHorizontalRule}
                    title="Ligne horizontale"
                    aria-label="Ligne horizontale"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 12H4"/>
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <!-- Zone d'édition avec aperçu côte à côte -->
            <div class="editor-content flex flex-col lg:flex-row min-h-[600px]">
              <!-- Éditeur -->
              <div class="editor-wrapper flex-1 p-4">
                <div class="editor-header flex justify-between items-center mb-3">
                  <h3 class="text-lg font-medium text-gray-700">Éditeur Markdown</h3>
                  <div class="text-sm text-gray-500">
                    Raccourcis: Ctrl+S (sauvegarder), Ctrl+P (aperçu), Échap (annuler)
                  </div>
                </div>
                
                <textarea
                  bind:this={editorElement}
                  class="editor-textarea w-full h-[500px] p-4 border border-gray-300 rounded-md font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  bind:value={content}
                  on:input={handleContentChange}
                  on:scroll={() => syncScroll('editor')}
                  placeholder="Écrivez votre narrative en Markdown ici...

Exemple de structure:
# Introduction (Executive Summary)

## Contexte

## Solution Proposée

## Bénéfices

## Données de Support

## Roadmap

## Conclusion"
                  aria-label="Éditeur Markdown"
                ></textarea>
                
                <div class="markdown-tips mt-3 p-3 bg-blue-50 rounded-md">
                  <h4 class="text-sm font-medium text-blue-800 mb-2">Aide Markdown</h4>
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-blue-700">
                    <div><code># Titre</code> - Titre principal</div>
                    <div><code>## Sous-titre</code> - Sous-titre</div>
                    <div><code>**gras**</code> - Texte en gras</div>
                    <div><code>*italique*</code> - Texte en italique</div>
                    <div><code>[lien](url)</code> - Lien hypertexte</div>
                    <div><code>- liste</code> - Liste à puces</div>
                    <div><code>1. liste</code> - Liste numérotée</div>
                    <div><code>`code`</code> - Code inline</div>
                  </div>
                </div>
              </div>
              
              <!-- Aperçu -->
              <div class="preview-wrapper flex-1 p-4 border-t lg:border-t-0 lg:border-l border-gray-200">
                <div class="preview-header flex justify-end items-center mb-3">
                  <div class="text-sm text-gray-500">
                    Mise à jour automatique
                  </div>
                </div>
                <div 
                  bind:this={previewElement}
                  class="preview-content prose max-w-none h-[500px] overflow-auto p-4 bg-gray-50 rounded-md border"
                  on:scroll={() => syncScroll('preview')}
                >
                  {#if content.trim()}
                    {@html renderMarkdown(content)}
                  {:else}
                    <div class="text-gray-400 italic text-center py-8">
                      L'aperçu de votre narrative apparaîtra ici...
                    </div>
                  {/if}
                  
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
              </div>
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>

<style>
  /* Styles pour la page d'édition */
  .narrative-edit-page {
    font-family: 'Calibri', 'Segoe UI', sans-serif;
  }
  
  /* Styles pour la toolbar */
  .toolbar {
    border-radius: 0.5rem 0.5rem 0 0;
  }

  .toolbar button {
    transition: all 0.2s ease;
  }

  .toolbar button:hover {
    background-color: rgba(59, 130, 246, 0.1);
    color: #2563eb;
  }

  /* Styles pour l'éditeur */
  .editor-textarea {
    font-family: 'JetBrains Mono', 'Consolas', 'Monaco', monospace;
    line-height: 1.6;
    tab-size: 2;
    border-radius: 0.375rem;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }
  
  .editor-textarea:focus {
    border-color: #3b82f6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  }

  .editor-textarea::placeholder {
    color: #9ca3af;
    font-style: italic;
  }
  
  /* Styles pour l'aperçu */
  .preview-content {
    font-family: 'Calibri', 'Segoe UI', sans-serif;
    font-size: 1rem;
    line-height: 1.6;
    color: #1f2937;
    border-radius: 0.375rem;
    transition: all 0.2s ease;
  }

  /* Styles pour les éléments Markdown dans l'aperçu */
  .preview-content :global(h1) {
    font-size: 2rem;
    font-weight: 700;
    color: #1f2937;
    margin-top: 2rem;
    margin-bottom: 1rem;
    border-bottom: 2px solid #e5e7eb;
    padding-bottom: 0.5rem;
  }

  .preview-content :global(h2) {
    font-size: 1.5rem;
    font-weight: 600;
    color: #1f2937;
    margin-top: 1.5rem;
    margin-bottom: 0.75rem;
  }

  .preview-content :global(h3) {
    font-size: 1.25rem;
    font-weight: 600;
    color: #1f2937;
    margin-top: 1.25rem;
    margin-bottom: 0.5rem;
  }

  .preview-content :global(h4) {
    font-size: 1.125rem;
    font-weight: 600;
    color: #1f2937;
    margin-top: 1rem;
    margin-bottom: 0.5rem;
  }

  .preview-content :global(h5) {
    font-size: 1rem;
    font-weight: 600;
    color: #1f2937;
    margin-top: 1rem;
    margin-bottom: 0.5rem;
  }

  .preview-content :global(h6) {
    font-size: 0.875rem;
    font-weight: 600;
    color: #1f2937;
    margin-top: 1rem;
    margin-bottom: 0.5rem;
  }

  .preview-content :global(p) {
    margin-bottom: 1rem;
    line-height: 1.6;
  }

  .preview-content :global(strong) {
    font-weight: 700;
  }

  .preview-content :global(em) {
    font-style: italic;
  }

  .preview-content :global(ul), 
  .preview-content :global(ol) {
    margin-bottom: 1rem;
    padding-left: 1.5rem;
  }

  .preview-content :global(ul) {
    list-style-type: disc;
  }

  .preview-content :global(ol) {
    list-style-type: decimal;
  }

  .preview-content :global(li) {
    margin-bottom: 0.25rem;
  }

  .preview-content :global(blockquote) {
    border-left: 4px solid #3b82f6;
    padding: 0.5rem 0 0.5rem 1rem;
    font-style: italic;
    margin: 1rem 0;
    color: #4b5563;
    background-color: #f3f4f6;
    border-radius: 0 0.25rem 0.25rem 0;
  }

  .preview-content :global(code) {
    background-color: #f3f4f6;
    padding: 0.2rem 0.4rem;
    border-radius: 0.25rem;
    font-size: 0.875rem;
    font-family: 'JetBrains Mono', 'Consolas', 'Monaco', monospace;
  }

  .preview-content :global(pre) {
    background-color: #f3f4f6;
    padding: 1rem;
    border-radius: 0.25rem;
    overflow-x: auto;
    margin: 1rem 0;
  }

  .preview-content :global(pre code) {
    background-color: transparent;
    padding: 0;
  }

  .preview-content :global(a) {
    color: #2563eb;
    text-decoration: underline;
    transition: color 0.2s ease;
  }

  .preview-content :global(a:hover) {
    color: #1d4ed8;
  }

  .preview-content :global(hr) {
    border: 0;
    border-top: 1px solid #e5e7eb;
    margin: 1.5rem 0;
  }

  .preview-content:empty::before {
    content: "L'aperçu de votre narrative apparaîtra ici...";
    color: #9ca3af;
    font-style: italic;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
  }

  /* Synchronisation du scroll */
  .editor-textarea::-webkit-scrollbar,
  .preview-content::-webkit-scrollbar {
    width: 8px;
  }

  .editor-textarea::-webkit-scrollbar-track,
  .preview-content::-webkit-scrollbar-track {
    background: #f1f5f9;
    border-radius: 4px;
  }

  .editor-textarea::-webkit-scrollbar-thumb,
  .preview-content::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 4px;
  }

  .editor-textarea::-webkit-scrollbar-thumb:hover,
  .preview-content::-webkit-scrollbar-thumb:hover {
    background: #94a3b8;
  }

  /* Responsive design */
  @media (max-width: 1024px) {
    .editor-content {
      flex-direction: column;
    }
    
    .editor-wrapper,
    .preview-wrapper {
      min-height: 400px;
    }
    
    .editor-textarea,
    .preview-content {
      height: 350px;
    }
  }

  /* Animation pour les changements non sauvegardés */
  .unsaved-indicator {
    animation: pulse 2s infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
  }
  
  /* Styles pour le one-pager (repris du NarrativeBlock) */
  .narrative-one-pager {
    background-color: white;
    border-radius: 0.5rem;
    padding: 1.5rem;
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
  
  /* Styles pour le contenu Markdown (repris du NarrativeBlock) */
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
</style>