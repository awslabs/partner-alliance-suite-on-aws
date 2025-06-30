<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import MatrixEditor from '$lib/components/solution-matrix/MatrixEditor.svelte';
  import { solutionMatrixStore, matrices, isLoading } from '$lib/stores/solution-matrix';
  import type { SolutionMatrix } from '$lib/types/solution-matrix';

  // État local
  let currentView: 'list' | 'create' | 'edit' | 'view' = 'list';
  let selectedMatrixId: string | null = null;
  let searchQuery = '';
  let statusFilter = '';

  // Charger les matrices au montage
  onMount(() => {
    loadMatrices();
  });

  async function loadMatrices() {
    try {
      await solutionMatrixStore.loadMatrices({
        search: searchQuery || undefined,
        status: statusFilter || undefined
      });
    } catch (error) {
      console.error('Erreur lors du chargement des matrices:', error);
    }
  }

  function handleSearch() {
    loadMatrices();
  }

  function createMatrix() {
    goto('/dashboard/matrix/create');
  }

  function editMatrix(matrix: SolutionMatrix) {
    goto(`/dashboard/matrix/${matrix.id}/edit`);
  }

  function viewMatrix(matrix: SolutionMatrix) {
    goto(`/dashboard/matrix/${matrix.id}`);
  }


  function getStatusBadgeClass(status: string) {
    switch (status) {
      case 'draft': return 'badge-warning';
      case 'published': return 'badge-success';
      case 'archived': return 'badge-secondary';
      default: return 'badge-secondary';
    }
  }

  function getStatusLabel(status: string) {
    switch (status) {
      case 'draft': return 'Brouillon';
      case 'published': return 'Publié';
      case 'archived': return 'Archivé';
      default: return status;
    }
  }
</script>

<svelte:head>
  <title>Matrices de Solutions - Churros Machine</title>
</svelte:head>

<div class="solution-matrix-page">
  <div class="page-header">
    <div class="header-content">
      <h1>Matrices de Solutions</h1>
      <p class="page-description">
        Gérez vos matrices de solutions croisant horizontal dimensions et vertical dimensions.
      </p>
    </div>

    <div class="header-actions">
      <button on:click={createMatrix} class="btn btn-primary">
        <i class="fas fa-plus"></i>
        Nouvelle Matrice
      </button>
    </div>
  </div>

  <div class="page-content">
      <!-- Vue liste -->
      <div class="list-view">
        <!-- Filtres et recherche -->
        <div class="filters-section">
          <div class="search-box">
            <input
              type="text"
              bind:value={searchQuery}
              on:input={handleSearch}
              placeholder="Rechercher une matrice..."
              class="search-input"
            />
            <i class="fas fa-search search-icon"></i>
          </div>

          <select bind:value={statusFilter} on:change={handleSearch} class="status-filter">
            <option value="">Tous les statuts</option>
            <option value="draft">Brouillon</option>
            <option value="published">Publié</option>
            <option value="archived">Archivé</option>
          </select>
        </div>

        <!-- Liste des matrices -->
        {#if $isLoading}
          <div class="loading-state">
            <div class="spinner"></div>
            <p>Chargement des matrices...</p>
          </div>
        {:else if $matrices.length === 0}
          <div class="empty-state">
            <i class="fas fa-table fa-3x"></i>
            <h3>Aucune matrice trouvée</h3>
            <p>Créez votre première matrice de solutions pour commencer.</p>
            <button on:click={createMatrix} class="btn btn-primary">
              <i class="fas fa-plus"></i>
              Créer une matrice
            </button>
          </div>
        {:else}
          <div class="matrices-grid">
            {#each $matrices as matrix}
              <div class="matrix-card">
                <div class="card-header">
                  <h3 class="matrix-name">{matrix.name}</h3>
                  <span class="status-badge {getStatusBadgeClass(matrix.status)}">
                    {getStatusLabel(matrix.status)}
                  </span>
                </div>

                {#if matrix.description}
                  <p class="matrix-description">{matrix.description}</p>
                {/if}

                <div class="matrix-stats">
                  <div class="stat">
                    <i class="fas fa-arrows-alt-h"></i>
                    {matrix.horizontals.length} horizontal dimensions
                  </div>
                  <div class="stat">
                    <i class="fas fa-arrows-alt-v"></i>
                    {matrix.verticals.length} vertical dimensions
                  </div>
                  <div class="stat">
                    <i class="fas fa-th"></i>
                    {matrix.verticals.length * matrix.horizontals.length} cellules
                  </div>
                </div>

                <div class="matrix-meta">
                  <small>
                    Modifié le {new Date(matrix.updatedAt).toLocaleDateString('fr-FR')}
                  </small>
                </div>

                <div class="card-actions">
                  <button on:click={() => viewMatrix(matrix)} class="btn btn-sm btn-outline-primary">
                    <i class="fas fa-eye"></i>
                    Voir
                  </button>
                  <button on:click={() => editMatrix(matrix)} class="btn btn-sm btn-primary">
                    <i class="fas fa-edit"></i>
                    Éditer
                  </button>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </div>
  </div>
</div>

<style>
  .solution-matrix-page {
    height: 100vh;
    display: flex;
    flex-direction: column;
    background-color: #f8f9fa;
  }

  .page-header {
    background: white;
    border-bottom: 1px solid #dee2e6;
    padding: 1.5rem 2rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .header-content h1 {
    margin: 0 0 0.5rem 0;
    font-size: 1.75rem;
    font-weight: 600;
    color: #212529;
  }

  .page-description {
    margin: 0;
    color: #6c757d;
    font-size: 0.95rem;
  }

  .breadcrumb {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.95rem;
  }

  .breadcrumb-link {
    background: none;
    border: none;
    color: #007bff;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.25rem;
    border-radius: 4px;
    transition: background-color 0.2s;
  }

  .breadcrumb-link:hover {
    background-color: #f8f9fa;
  }

  .breadcrumb-separator {
    color: #6c757d;
  }

  .breadcrumb-current {
    color: #495057;
    font-weight: 500;
  }

  .header-actions {
    display: flex;
    gap: 0.5rem;
  }

  .page-content {
    flex: 1;
    overflow: hidden;
    padding: 2rem;
  }

  .list-view {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .filters-section {
    display: flex;
    gap: 1rem;
    align-items: center;
  }

  .search-box {
    position: relative;
    flex: 1;
    max-width: 400px;
  }

  .search-input {
    width: 100%;
    padding: 0.75rem 1rem 0.75rem 2.5rem;
    border: 1px solid #ced4da;
    border-radius: 8px;
    font-size: 0.875rem;
  }

  .search-input:focus {
    outline: none;
    border-color: #007bff;
    box-shadow: 0 0 0 2px rgba(0,123,255,0.25);
  }

  .search-icon {
    position: absolute;
    left: 0.75rem;
    top: 50%;
    transform: translateY(-50%);
    color: #6c757d;
  }

  .status-filter {
    padding: 0.75rem;
    border: 1px solid #ced4da;
    border-radius: 8px;
    font-size: 0.875rem;
    background: white;
  }

  .loading-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 300px;
    gap: 1rem;
  }

  .spinner {
    width: 2rem;
    height: 2rem;
    border: 3px solid #f3f3f3;
    border-top: 3px solid #007bff;
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 400px;
    text-align: center;
    color: #6c757d;
    gap: 1rem;
  }

  .empty-state h3 {
    margin: 0;
    color: #495057;
  }

  .matrices-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
    gap: 1.5rem;
    flex: 1;
    overflow-y: auto;
  }

  .matrix-card {
    background: white;
    border-radius: 12px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    padding: 1.5rem;
    transition: all 0.2s;
    height: fit-content;
  }

  .matrix-card:hover {
    box-shadow: 0 4px 16px rgba(0,0,0,0.15);
    transform: translateY(-2px);
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 1rem;
    gap: 1rem;
  }

  .matrix-name {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 600;
    color: #212529;
    flex: 1;
  }

  .status-badge {
    padding: 0.25rem 0.75rem;
    border-radius: 12px;
    font-size: 0.75rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .badge-warning {
    background-color: #fff3cd;
    color: #856404;
  }

  .badge-success {
    background-color: #d4edda;
    color: #155724;
  }

  .badge-secondary {
    background-color: #e2e3e5;
    color: #383d41;
  }

  .matrix-description {
    margin: 0 0 1rem 0;
    color: #6c757d;
    font-size: 0.875rem;
    line-height: 1.4;
  }

  .matrix-stats {
    display: flex;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .stat {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.875rem;
    color: #6c757d;
  }

  .matrix-meta {
    margin-bottom: 1rem;
    padding-top: 1rem;
    border-top: 1px solid #e9ecef;
  }

  .matrix-meta small {
    color: #6c757d;
  }

  .card-actions {
    display: flex;
    gap: 0.5rem;
  }

  .editor-view {
    height: 100%;
    overflow: hidden;
  }

  .btn {
    padding: 0.5rem 1rem;
    border: 1px solid transparent;
    border-radius: 6px;
    cursor: pointer;
    font-size: 0.875rem;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    transition: all 0.2s;
    text-decoration: none;
  }

  .btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .btn-sm {
    padding: 0.375rem 0.75rem;
    font-size: 0.8125rem;
  }

  .btn-primary {
    background-color: #007bff;
    border-color: #007bff;
    color: white;
  }

  .btn-primary:hover:not(:disabled) {
    background-color: #0056b3;
    border-color: #0056b3;
  }

  .btn-outline-primary {
    color: #007bff;
    border-color: #007bff;
    background-color: transparent;
  }

  .btn-outline-primary:hover:not(:disabled) {
    background-color: #007bff;
    color: white;
  }
</style>