<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import MatrixEditor from '$lib/components/solution-matrix/MatrixEditor.svelte';
  import { solutionMatrixStore, currentMatrix, isLoading, matrixError } from '$lib/stores/solution-matrix';
  import type { SolutionMatrix } from '$lib/types/solution-matrix';

  $: matrixId = $page.params.id;

  let loading = false;
  let error: string | null = null;

  onMount(() => {
    if (matrixId) {
      solutionMatrixStore.loadMatrix(matrixId);
    }
  });

  async function handleSave() {
    if (!$currentMatrix) return;
    
    loading = true;
    error = null;

    try {
      const savedMatrix = await solutionMatrixStore.updateMatrix($currentMatrix.id, $currentMatrix);
      console.log('Matrice sauvegardée:', savedMatrix);
      // Rediriger vers la vue de la matrice après sauvegarde
      goto(`/dashboard/matrix/${savedMatrix.id}`);
    } catch (err: any) {
      error = err.message || 'Erreur lors de la sauvegarde de la matrice';
    } finally {
      loading = false;
    }
  }

  function handleMatrixCancel() {
    // Retourner à la vue de la matrice
    if ($currentMatrix) {
      goto(`/dashboard/matrix/${$currentMatrix.id}`);
    } else {
      goto('/dashboard/matrix');
    }
  }

</script>

<svelte:head>
  <title>
    {$currentMatrix ? `Modifier ${$currentMatrix.name}` : 'Modifier matrice'} - Churros Machine
  </title>
</svelte:head>

<div class="page-container">
  <!-- Breadcrumbs -->
  <nav class="breadcrumbs">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/matrix">Matrices de Solutions</a></li>
        {#if $currentMatrix}
          <li><a href="/dashboard/matrix/{$currentMatrix.id}">{$currentMatrix.name}</a></li>
        {/if}
        <li>Modifier</li>
      </ul>
    </div>
  </nav>

  <!-- Page Header -->
  <div class="page-header">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="header-content">
        <div class="header-text">
          <h1>
            {$currentMatrix ? `Modifier ${$currentMatrix.name}` : 'Modifier la matrice de solutions'}
          </h1>
          <p>Modifiez les informations et le contenu de la matrice de solutions</p>
        </div>
        {#if $currentMatrix}
          <div class="header-actions">
            <button
              class="btn btn-outline"
              on:click={handleMatrixCancel}
              disabled={loading}
            >
              Annuler
            </button>
            <button
              class="btn btn-primary"
              on:click={handleSave}
              disabled={loading}
            >
              {#if loading}
                <span class="loading loading-spinner loading-sm"></span>
              {:else}
                <i class="fas fa-save"></i>
              {/if}
              Sauvegarder
            </button>
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- Main Content -->
  <div class="page-content">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    {#if $isLoading && !$currentMatrix}
      <div class="loading-container">
        <div class="loading loading-spinner loading-lg"></div>
        <p>Chargement de la matrice...</p>
      </div>
    {:else if $matrixError}
      <div class="error-container">
        <div class="alert alert-error">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" class="w-6 h-6">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <div>
            <h3>Erreur de chargement</h3>
            <p>{$matrixError}</p>
          </div>
        </div>
        <div class="error-actions">
          <button class="btn btn-outline" on:click={() => goto('/dashboard/matrix')}>
            Retour à la liste
          </button>
          <button class="btn btn-primary" on:click={() => solutionMatrixStore.loadMatrix(matrixId)}>
            Réessayer
          </button>
        </div>
      </div>
    {:else if $currentMatrix}
      <div class="form-container">
        <!-- Formulaire d'édition des informations de base -->
        <div class="matrix-info-form">
          <div class="form-section">
            <h3>Informations générales</h3>
            
            <div class="form-group">
              <label for="matrix-name">Nom de la matrice</label>
              <input
                id="matrix-name"
                type="text"
                bind:value={$currentMatrix.name}
                class="form-input"
                placeholder="Nom de la matrice"
                on:input={() => solutionMatrixStore.markAsDirty()}
              />
            </div>

            <div class="form-group">
              <label for="matrix-description">Description</label>
              <textarea
                id="matrix-description"
                bind:value={$currentMatrix.description}
                class="form-textarea"
                placeholder="Description de la matrice"
                rows="3"
                on:input={() => solutionMatrixStore.markAsDirty()}
              ></textarea>
            </div>

            <div class="form-group">
              <label for="matrix-status">Statut</label>
              <select
                id="matrix-status"
                bind:value={$currentMatrix.status}
                class="form-select"
                on:change={() => solutionMatrixStore.markAsDirty()}
              >
                <option value="draft">Brouillon</option>
                <option value="active">Actif</option>
                <option value="archived">Archivé</option>
              </select>
            </div>
          </div>
        </div>

        <MatrixEditor
          {matrixId}
          mode="edit"
        />
      </div>
    {:else}
      <div class="not-found-container">
        <div class="not-found-content">
          <div class="not-found-icon">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3>Matrice non trouvée</h3>
          <p>La matrice de solutions que vous tentez de modifier n'existe pas ou a été supprimée.</p>
          <button class="btn btn-primary" on:click={() => goto('/dashboard/matrix')}>
            Retour à la liste
          </button>
        </div>
      </div>
    {/if}
    </div>
  </div>
</div>

<style>
  .page-container {
    min-height: 100vh;
    background: #f9fafb;
  }

  .breadcrumbs {
    padding: 1rem 0;
    border-bottom: 1px solid #e5e7eb;
    background: white;
  }

  .breadcrumbs ul {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    list-style: none;
    margin: 0;
    padding: 0;
    font-size: 0.875rem;
  }

  .breadcrumbs li {
    display: flex;
    align-items: center;
  }

  .breadcrumbs li:not(:last-child)::after {
    content: '/';
    margin-left: 0.5rem;
    color: #6b7280;
  }

  .breadcrumbs a {
    color: #3b82f6;
    text-decoration: none;
    transition: color 0.2s;
  }

  .breadcrumbs a:hover {
    color: #2563eb;
  }

  .breadcrumbs li:last-child {
    color: #6b7280;
  }

  .page-header {
    background: white;
    border-bottom: 1px solid #e5e7eb;
    padding: 2rem 0;
  }

  .header-content {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 2rem;
  }

  .header-text h1 {
    font-size: 2rem;
    font-weight: 700;
    color: #1f2937;
    margin: 0 0 0.5rem 0;
  }

  .header-text p {
    color: #6b7280;
    font-size: 1.125rem;
    margin: 0;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .header-actions .btn {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 1rem;
    border-radius: 0.375rem;
    font-size: 0.875rem;
    font-weight: 500;
    text-decoration: none;
    transition: all 0.2s;
    cursor: pointer;
    border: 1px solid transparent;
  }

  .header-actions .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .header-actions .btn-outline {
    color: #374151;
    border-color: #d1d5db;
    background: white;
  }

  .header-actions .btn-outline:hover:not(:disabled) {
    background: #f9fafb;
    border-color: #9ca3af;
  }


  .header-actions .btn-primary {
    color: white;
    background: #3b82f6;
    border-color: #3b82f6;
  }

  .header-actions .btn-primary:hover:not(:disabled) {
    background: #2563eb;
    border-color: #2563eb;
  }

  .page-content {
    padding: 2rem 0;
  }

  .loading-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 4rem 0;
    gap: 1rem;
  }

  .loading-container p {
    color: #6b7280;
    font-size: 1.125rem;
  }

  .error-container {
    max-width: 600px;
    margin: 2rem auto;
    text-align: center;
  }

  .error-actions {
    display: flex;
    justify-content: center;
    gap: 1rem;
    margin-top: 1.5rem;
  }

  .form-container {
    max-width: none;
    margin: 0 auto;
  }

  .matrix-info-form {
    background: white;
    border-radius: 0.5rem;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    margin-bottom: 2rem;
  }

  .form-section {
    padding: 1.5rem;
  }

  .form-section h3 {
    font-size: 1.125rem;
    font-weight: 600;
    color: #1f2937;
    margin: 0 0 1.5rem 0;
  }

  .form-group {
    margin-bottom: 1.5rem;
  }

  .form-group:last-child {
    margin-bottom: 0;
  }

  .form-group label {
    display: block;
    font-size: 0.875rem;
    font-weight: 500;
    color: #374151;
    margin-bottom: 0.5rem;
  }

  .form-input,
  .form-textarea,
  .form-select {
    width: 100%;
    padding: 0.75rem;
    border: 1px solid #d1d5db;
    border-radius: 0.375rem;
    font-size: 0.875rem;
    transition: border-color 0.2s, box-shadow 0.2s;
  }

  .form-input:focus,
  .form-textarea:focus,
  .form-select:focus {
    outline: none;
    border-color: #3b82f6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  }

  .form-textarea {
    resize: vertical;
    min-height: 80px;
  }

  .form-select {
    background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e");
    background-position: right 0.5rem center;
    background-repeat: no-repeat;
    background-size: 1.5em 1.5em;
    padding-right: 2.5rem;
    appearance: none;
    -webkit-appearance: none;
    -moz-appearance: none;
  }

  .not-found-container {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 400px;
  }

  .not-found-content {
    text-align: center;
    max-width: 400px;
  }

  .not-found-icon {
    width: 4rem;
    height: 4rem;
    color: #9ca3af;
    margin: 0 auto 1rem;
  }

  .not-found-content h3 {
    font-size: 1.5rem;
    font-weight: 600;
    color: #1f2937;
    margin-bottom: 0.5rem;
  }

  .not-found-content p {
    color: #6b7280;
    margin-bottom: 1.5rem;
  }

  /* Responsive */
  @media (max-width: 768px) {
    .header-content {
      flex-direction: column;
      align-items: stretch;
      gap: 1rem;
    }

    .header-actions {
      justify-content: flex-end;
    }

    .header-text h1 {
      font-size: 1.75rem;
    }

    .header-text p {
      font-size: 1rem;
    }

    .page-content {
      padding: 1rem 0;
    }

    .form-container {
      padding: 0 1rem;
    }

    .error-actions {
      flex-direction: column;
    }
  }

  @media (max-width: 480px) {
    .header-actions {
      flex-direction: column;
      gap: 0.5rem;
    }

    .header-actions .btn {
      width: 100%;
      justify-content: center;
    }
  }
</style>