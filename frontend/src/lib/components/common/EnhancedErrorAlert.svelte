<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { EnrichedError } from '$lib/services/error-handler.service';

  export let error: EnrichedError | null = null;
  export let title: string = '';
  export let dismissible = true;
  export let showRetryButton = true;
  export let showDetails = false;

  const dispatch = createEventDispatcher<{
    dismiss: void;
    retry: void;
    action: { actionType: string };
  }>();

  let visible = true;
  let detailsExpanded = false;

  function dismiss() {
    visible = false;
    dispatch('dismiss');
  }

  function handleRetry() {
    dispatch('retry');
  }

  function handleAction() {
    if (error?.actionLabel) {
      dispatch('action', { actionType: error.actionLabel.toLowerCase() });
    }
  }

  function toggleDetails() {
    detailsExpanded = !detailsExpanded;
  }

  function formatTimestamp(date: Date): string {
    return date.toLocaleTimeString('fr-FR', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  }

  $: alertType = error?.type === 'NETWORK_ERROR' ? 'warning' : 'error';
</script>

{#if visible && error}
  <div class="alert alert-{alertType}" role="alert">
    <div class="alert-content">
      <div class="alert-icon">
        {#if error.type === 'NETWORK_ERROR'}
          <i class="fas fa-wifi" title="Erreur réseau"></i>
        {:else if error.type === 'NOT_FOUND'}
          <i class="fas fa-search" title="Non trouvé"></i>
        {:else if error.type === 'UNAUTHORIZED'}
          <i class="fas fa-lock" title="Non autorisé"></i>
        {:else if error.type === 'VALIDATION_ERROR'}
          <i class="fas fa-exclamation-triangle" title="Erreur de validation"></i>
        {:else if error.type === 'SERVER_ERROR'}
          <i class="fas fa-server" title="Erreur serveur"></i>
        {:else}
          <i class="fas fa-exclamation-circle" title="Erreur"></i>
        {/if}
      </div>
      
      <div class="alert-body">
        {#if title}
          <div class="alert-title">{title}</div>
        {/if}
        
        <div class="alert-message">
          {error.userMessage}
        </div>

        {#if showDetails && (error.context.operation || error.context.tabType)}
          <div class="alert-context">
            {#if error.context.operation}
              <span class="context-tag">Opération: {error.context.operation}</span>
            {/if}
            {#if error.context.tabType}
              <span class="context-tag">Onglet: {error.context.tabType}</span>
            {/if}
            <span class="context-tag">
              {formatTimestamp(error.timestamp)}
            </span>
          </div>
        {/if}

        {#if showDetails && detailsExpanded}
          <div class="alert-details">
            <div class="details-header">
              <strong>Détails techniques:</strong>
            </div>
            <div class="details-content">
              <div><strong>Type:</strong> {error.type}</div>
              <div><strong>Message original:</strong> {error.message}</div>
              {#if error.context.retryCount !== undefined}
                <div><strong>Tentatives:</strong> {error.context.retryCount}/{error.context.maxRetries}</div>
              {/if}
            </div>
          </div>
        {/if}
      </div>
      
      <div class="alert-actions">
        {#if error.canRetry && showRetryButton}
          <button 
            class="btn btn-sm btn-outline" 
            on:click={handleRetry}
            title="Réessayer l'opération"
          >
            <i class="fas fa-redo"></i>
            Réessayer
          </button>
        {/if}

        {#if error.actionLabel && !error.canRetry}
          <button 
            class="btn btn-sm btn-primary" 
            on:click={handleAction}
            title={error.actionLabel}
          >
            <i class="fas fa-plus"></i>
            {error.actionLabel}
          </button>
        {/if}

        {#if showDetails}
          <button 
            class="btn btn-sm btn-ghost" 
            on:click={toggleDetails}
            aria-label={detailsExpanded ? 'Masquer les détails' : 'Afficher les détails'}
            title={detailsExpanded ? 'Masquer les détails' : 'Afficher les détails'}
          >
            <i class="fas fa-{detailsExpanded ? 'chevron-up' : 'chevron-down'}"></i>
          </button>
        {/if}

        {#if dismissible}
          <button 
            class="alert-dismiss" 
            on:click={dismiss} 
            aria-label="Fermer"
            title="Fermer"
          >
            <i class="fas fa-times"></i>
          </button>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .alert {
    padding: 1rem;
    margin-bottom: 1rem;
    border: 1px solid transparent;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    animation: slideIn 0.3s ease-out;
  }

  @keyframes slideIn {
    from {
      opacity: 0;
      transform: translateY(-10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .alert-content {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
  }

  .alert-icon {
    flex-shrink: 0;
    font-size: 1.25rem;
    margin-top: 0.125rem;
  }

  .alert-body {
    flex: 1;
    min-width: 0;
  }

  .alert-title {
    font-weight: 600;
    font-size: 0.875rem;
    margin-bottom: 0.25rem;
  }

  .alert-message {
    font-size: 0.875rem;
    line-height: 1.4;
    margin-bottom: 0.5rem;
  }

  .alert-context {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
  }

  .context-tag {
    background-color: rgba(0,0,0,0.1);
    padding: 0.125rem 0.375rem;
    border-radius: 4px;
    font-size: 0.75rem;
    color: rgba(0,0,0,0.7);
  }

  .alert-details {
    margin-top: 0.75rem;
    padding: 0.75rem;
    background-color: rgba(0,0,0,0.05);
    border-radius: 4px;
    border-left: 3px solid rgba(0,0,0,0.2);
  }

  .details-header {
    margin-bottom: 0.5rem;
    font-size: 0.8125rem;
  }

  .details-content {
    font-size: 0.75rem;
    line-height: 1.4;
  }

  .details-content > div {
    margin-bottom: 0.25rem;
  }

  .alert-actions {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    flex-shrink: 0;
  }

  .btn {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.375rem 0.75rem;
    border: 1px solid transparent;
    border-radius: 4px;
    font-size: 0.8125rem;
    font-weight: 500;
    text-decoration: none;
    cursor: pointer;
    transition: all 0.2s;
    white-space: nowrap;
    box-shadow: none;
  }

  .btn-sm {
    padding: 0.25rem 0.5rem;
    font-size: 0.75rem;
  }

  .btn-outline {
    border-color: currentColor;
    background-color: transparent;
  }

  .btn-outline:hover {
    background-color: currentColor;
    color: white;
  }

  .btn-primary {
    background-color: #007bff;
    border-color: #007bff;
    color: white;
  }

  .btn-primary:hover {
    background-color: #0056b3;
    border-color: #0056b3;
  }

  .btn-ghost {
    background-color: transparent;
    border-color: transparent;
    color: rgba(0,0,0,0.6);
  }

  .btn-ghost:hover {
    background-color: rgba(0,0,0,0.1);
  }

  .alert-dismiss {
    background: none;
    border: none;
    cursor: pointer;
    padding: 0.25rem;
    border-radius: 4px;
    transition: background-color 0.2s;
    font-size: 1rem;
    color: rgba(0,0,0,0.5);
  }

  .alert-dismiss:hover {
    background-color: rgba(0,0,0,0.1);
    color: rgba(0,0,0,0.7);
  }

  /* Styles spécifiques par type d'alerte */
  .alert-error {
    background-color: #f8d7da;
    border-color: #f5c6cb;
    color: #721c24;
  }

  .alert-error .alert-icon {
    color: #dc3545;
  }

  .alert-error .context-tag {
    background-color: rgba(114, 28, 36, 0.1);
    color: #721c24;
  }

  .alert-warning {
    background-color: #fff3cd;
    border-color: #ffeaa7;
    color: #856404;
  }

  .alert-warning .alert-icon {
    color: #ffc107;
  }

  .alert-warning .context-tag {
    background-color: rgba(133, 100, 4, 0.1);
    color: #856404;
  }

  /* Responsive */
  @media (max-width: 640px) {
    .alert-content {
      flex-direction: column;
      align-items: stretch;
    }

    .alert-actions {
      flex-direction: row;
      justify-content: flex-end;
    }

    .context-tag {
      font-size: 0.6875rem;
    }
  }
</style>