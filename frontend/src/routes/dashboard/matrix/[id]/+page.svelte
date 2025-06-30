<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { solutionMatrixStore, currentMatrix, isLoading, matrixError } from '$lib/stores/solution-matrix';
  import MatrixGrid from '$lib/components/solution-matrix/MatrixGrid.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';

  $: matrixId = $page.params.id;

  onMount(() => {
    if (matrixId) {
      solutionMatrixStore.loadMatrix(matrixId);
    }
  });

  const handleBack = () => {
    goto('/dashboard/matrix');
  };

  const handleEdit = () => {
    if ($currentMatrix) {
      goto(`/dashboard/matrix/${$currentMatrix.id}/edit`);
    }
  };

  const handleDelete = async () => {
    if (!$currentMatrix) return;
    
    if (confirm(`Êtes-vous sûr de vouloir supprimer la matrice "${$currentMatrix.name}" ?`)) {
      try {
        await solutionMatrixStore.deleteMatrix($currentMatrix.id);
        goto('/dashboard/matrix');
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
      }
    }
  };

  function getStatusLabel(status: string) {
    switch (status) {
      case 'draft': return 'Brouillon';
      case 'active': return 'Actif';
      case 'archived': return 'Archivé';
      default: return status;
    }
  }

  function getStatusClass(status: string) {
    switch (status) {
      case 'draft': return 'status-draft';
      case 'active': return 'status-active';
      case 'archived': return 'status-archived';
      default: return '';
    }
  }
</script>

<svelte:head>
  <title>
    {$currentMatrix
      ? `${$currentMatrix.name} - Matrice de Solutions`
      : 'Matrice de Solutions'} - Churros Machine
  </title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/matrix">Matrices de Solutions</a></li>
        <li>
          {$currentMatrix ? $currentMatrix.name : 'Détail'}
        </li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Détails de la matrice de solutions
    </h1>
    <div class="flex justify-end gap-2">
      <button class="btn btn-outline" on:click={handleBack}>
        <Icon name="back" />
        Retour à la liste
      </button>
      {#if $currentMatrix}
        <button class="btn btn-outline btn-error" on:click={handleDelete}>
          <Icon name="trash" />
          Supprimer
        </button>
        <button class="btn btn-primary shadow-none" on:click={handleEdit}>
          <Icon name="pencil" />
          Modifier
        </button>
      {/if}
    </div>
  </div>
</header>

<main>
  {#if $isLoading}
    <div class="loading-container">
      <div class="loading loading-spinner loading-lg"></div>
      <p>Chargement de la matrice...</p>
    </div>
  {:else if $matrixError}
    <div class="error-container">
      <div class="alert alert-error">
        <div>
          <h3>Erreur de chargement</h3>
          <p>{$matrixError}</p>
        </div>
      </div>
      <div class="error-actions">
        <button class="btn btn-outline" on:click={handleBack}>
          Retour à la liste
        </button>
        <button
          class="btn btn-primary"
          on:click={() => solutionMatrixStore.loadMatrix(matrixId)}
        >
          Réessayer
        </button>
      </div>
    </div>
  {:else if $currentMatrix}
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <!-- Informations générales -->
      <div class="matrix-info-card">
        <div class="card-header">
          <h2>Informations générales</h2>
        </div>
        <div class="card-content">
          <div class="info-grid">
            <div class="info-item">
              <label>Nom de la matrice</label>
              <p>{$currentMatrix.name}</p>
            </div>
            
            {#if $currentMatrix.description}
              <div class="info-item">
                <label>Description</label>
                <p>{$currentMatrix.description}</p>
              </div>
            {/if}
            
            <div class="info-item">
              <label>Statut</label>
              <span class="status {getStatusClass($currentMatrix.status)}">
                {getStatusLabel($currentMatrix.status)}
              </span>
            </div>
            
            <div class="info-item">
              <label>Dimensions</label>
              <p>{$currentMatrix.verticals.length} × {$currentMatrix.horizontals.length}</p>
            </div>
            
            <div class="info-item">
              <label>Créé le</label>
              <p>{new Date($currentMatrix.createdAt).toLocaleDateString('fr-FR')}</p>
            </div>
            
            <div class="info-item">
              <label>Modifié le</label>
              <p>{new Date($currentMatrix.updatedAt).toLocaleDateString('fr-FR')}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Matrice -->
      <div class="matrix-display-card">
        <div class="card-header">
          <h2>Matrice de solutions</h2>
        </div>
        <div class="card-content">
          <MatrixGrid
            matrix={$currentMatrix}
            readonly={true}
          />
        </div>
      </div>
    </div>
  {:else}
    <div class="not-found-container">
      <div class="not-found-content">
        <div class="not-found-icon">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        </div>
        <h3>Matrice non trouvée</h3>
        <p>La matrice de solutions demandée n'existe pas ou a été supprimée.</p>
        <button class="btn btn-primary" on:click={handleBack}>
          Retour à la liste
        </button>
      </div>
    </div>
  {/if}
</main>

<style>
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

  .matrix-info-card,
  .matrix-display-card {
    background: white;
    border-radius: 0.5rem;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    margin-bottom: 2rem;
  }

  .card-header {
    padding: 1.5rem 1.5rem 0 1.5rem;
    border-bottom: 1px solid #e5e7eb;
    margin-bottom: 1.5rem;
  }

  .card-header h2 {
    font-size: 1.25rem;
    font-weight: 600;
    color: #1f2937;
    margin: 0 0 1.5rem 0;
  }

  .card-content {
    padding: 0 1.5rem 1.5rem 1.5rem;
  }

  .info-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 1.5rem;
  }

  .info-item {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .info-item label {
    font-size: 0.875rem;
    font-weight: 500;
    color: #6b7280;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .info-item p {
    font-size: 1rem;
    color: #1f2937;
    margin: 0;
    word-break: break-word;
  }

  .status {
    display: inline-flex;
    align-items: center;
    padding: 0.375rem 0.875rem;
    border-radius: 9999px;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    width: fit-content;
    min-height: 1.75rem;
    border: 1px solid transparent;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  }

  .status-draft {
    background-color: #fef3c7;
    color: #92400e;
    border-color: #fbbf24;
  }

  .status-active {
    background-color: #d1fae5;
    color: #065f46;
    border-color: #10b981;
  }

  .status-archived {
    background-color: #fee2e2;
    color: #991b1b;
    border-color: #ef4444;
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
    .info-grid {
      grid-template-columns: 1fr;
    }
  }
</style>