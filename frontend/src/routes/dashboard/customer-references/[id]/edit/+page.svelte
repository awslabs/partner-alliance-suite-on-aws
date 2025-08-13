<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import CustomerReferenceForm from '$lib/components/domains/customer-references/CustomerReferenceForm.svelte';
  import { 
    currentCustomerReference, 
    customerReferencesLoading, 
    customerReferencesError,
    customerReferencesActions 
  } from '$lib/stores/customer-references';
  import type { UpdateCustomerReferenceRequest } from '$lib/types/domains.types';
  import Icon from '../../../../../lib/components/ui/Icon.svelte';

  $: referenceId = $page.params.id;

  let loading = false;
  let error: string | null = null;

  onMount(() => {
    if (referenceId) {
      customerReferencesActions.loadCustomerReference(referenceId);
    }
  });

  const handleUpdate = async (event: CustomEvent<{id: string, data: UpdateCustomerReferenceRequest}>) => {
    loading = true;
    error = null;

    try {
      const updatedReference = await customerReferencesActions.updateCustomerReference(
        event.detail.id, 
        event.detail.data
      );
      
      if (updatedReference) {
        // Rediriger vers la page de détail
        goto(`/dashboard/customer-references/${updatedReference.id}`);
      } else {
        error = 'Erreur lors de la mise à jour de la référence client';
      }
    } catch (err: any) {
      error = err.message || 'Erreur lors de la mise à jour de la référence client';
    } finally {
      loading = false;
    }
  };

  const handleCancel = () => {
    if ($currentCustomerReference) {
      goto(`/dashboard/customer-references/${$currentCustomerReference.id}`);
    } else {
      goto('/dashboard/customer-references');
    }
  };
</script>

<svelte:head>
  <title>
    {$currentCustomerReference ? `Modifier ${$currentCustomerReference.clientName}` : 'Modifier référence'} - Churros Machine
  </title>
</svelte:head>

<div class="page-container">
  <!-- Breadcrumbs -->
  <nav class="breadcrumbs">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/customer-references">Customer References</a></li>
        {#if $currentCustomerReference}
          <li><a href="/dashboard/customer-references/{$currentCustomerReference.id}">{$currentCustomerReference.clientName}</a></li>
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
            {$currentCustomerReference ? `Modifier ${$currentCustomerReference.clientName}` : 'Modifier la référence client'}
          </h1>
          <p>Modifiez les informations de la référence client</p>
        </div>
      </div>
    </div>
  </div>

  <!-- Main Content -->
  <div class="page-content">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    {#if $customerReferencesLoading && !$currentCustomerReference}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">Chargement de la référence client...</p>
      </div>
    {:else if $customerReferencesError}
      <div class="error-container">
        <div class="alert alert-error">
          <Icon name="warning-triangle-5" className="w-6 h-6" />
          <div>
            <h3>Erreur de chargement</h3>
            <p>{$customerReferencesError}</p>
          </div>
        </div>
        <div class="error-actions">
          <button class="btn btn-outline" on:click={() => goto('/dashboard/customer-references')}>
            Retour à la liste
          </button>
          <button class="btn btn-primary" on:click={() => customerReferencesActions.loadCustomerReference(referenceId)}>
            Réessayer
          </button>
        </div>
      </div>
    {:else if $currentCustomerReference}
      <div class="form-container">
        <CustomerReferenceForm
          reference={$currentCustomerReference}
          loading={loading}
          error={error}
          on:update={handleUpdate}
          on:cancel={handleCancel}
        />
      </div>
    {:else}
      <div class="not-found-container">
        <div class="not-found-content">
          <div class="not-found-icon">
            <Icon name="document-not-found-6" />
          </div>
          <h3>Référence client non trouvée</h3>
          <p>La référence client que vous tentez de modifier n'existe pas ou a été supprimée.</p>
          <button class="btn btn-primary" on:click={() => goto('/dashboard/customer-references')}>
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

  .page-content {
    padding: 2rem 0;
  }

  /* Styles loading-container supprimés - remplacés par Tailwind */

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
    max-width: 900px;
    margin: 0 auto;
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
</style>