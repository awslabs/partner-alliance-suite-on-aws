<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import CustomerReferenceForm from '$lib/components/domains/customer-references/CustomerReferenceForm.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createEditActions } from '$lib/components/ui/ActionBar/contexts.js';
  import { 
    currentCustomerReference, 
    customerReferencesLoading, 
    customerReferencesError,
    customerReferencesActions 
  } from '$lib/stores/customer-references';
  import type { UpdateCustomerReferenceRequest } from '$lib/types/domains.types';
  import Icon from '$lib/components/ui/Icon.svelte';

  $: referenceId = $page.params.id;

  let saveLoading = false;
  let error: string | null = null;
  let formRef: CustomerReferenceForm;

  onMount(() => {
    if (referenceId) {
      customerReferencesActions.loadCustomerReference(referenceId);
    }
  });

  const handleSave = async () => {
    if (formRef) {
      formRef.submitForm();
    }
  };

  const handleCancel = () => {
    if ($currentCustomerReference) {
      goto(`/dashboard/customer-references/${$currentCustomerReference.id}`);
    } else {
      goto('/dashboard/customer-references');
    }
  };

  const handleUpdate = async (event: CustomEvent<{id: string, data: UpdateCustomerReferenceRequest}>) => {
    saveLoading = true;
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
      saveLoading = false;
    }
  };

  // Configuration des actions pour le contexte édition
  $: actions = createEditActions(
    handleCancel,
    handleSave,
    { saveLoading }
  );

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Références Clients', href: '/dashboard/customer-references' },
    ...$currentCustomerReference ? [
      { 
        label: $currentCustomerReference.clientName, 
        href: `/dashboard/customer-references/${$currentCustomerReference.id}` 
      }
    ] : [],
    { label: 'Modifier' }
  ];
</script>

<svelte:head>
  <title>
    {$currentCustomerReference ? `Modifier ${$currentCustomerReference.clientName}` : 'Modifier référence'} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

<PageHeader 
  title={$currentCustomerReference ? `Modifier ${$currentCustomerReference.clientName}` : 'Modifier la référence client'}
  subtitle="Modifiez les informations de la référence client"
  {actions}
  {breadcrumbItems}
/>

<div class="page-container">

  <!-- Main Content -->
  <div class="page-content">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    {#if $customerReferencesLoading && !$currentCustomerReference}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">Chargement de la référence client...</p>
      </div>
    {:else if $customerReferencesError}
      <div class="alert alert-error max-w-2xl mx-auto mt-8">
        <Icon name="error" size="lg" />
        <div>
          <h3 class="font-bold">Erreur de chargement</h3>
          <div class="text-xs">{$customerReferencesError}</div>
        </div>
      </div>
    {:else if $currentCustomerReference}
      <div class="form-container">
        <CustomerReferenceForm
          bind:this={formRef}
          reference={$currentCustomerReference}
          loading={saveLoading}
          error={error}
          showActions={false}
          on:update={handleUpdate}
          on:cancel={handleCancel}
        />
      </div>
    {:else}
      <div class="alert alert-warning max-w-2xl mx-auto mt-8">
        <Icon name="error" size="lg" />
        <div>
          <h3 class="font-bold">Référence client non trouvée</h3>
          <div class="text-xs">La référence client que vous tentez de modifier n'existe pas ou a été supprimée.</div>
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

  .page-content {
    padding: 2rem 0;
  }

  .form-container {
    max-width: 900px;
    margin: 0 auto;
  }

  /* Responsive */
  @media (max-width: 768px) {
    .page-content {
      padding: 1rem 0;
    }

    .form-container {
      padding: 0 1rem;
    }
  }
</style>