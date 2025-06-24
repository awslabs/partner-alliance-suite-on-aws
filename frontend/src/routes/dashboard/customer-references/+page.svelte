<script lang="ts">
  import { onMount } from "svelte";
  import CustomerReferencesList from "$lib/components/domains/customer-references/CustomerReferencesList.svelte";
  import {
    customerReferences,
    customerReferencesLoading,
    customerReferencesError,
    customerReferencesActions
  } from "$lib/stores/customer-references";

  // Debug pour voir l'état du store
  $: console.log('Store state:', {
    references: $customerReferences,
    loading: $customerReferencesLoading,
    error: $customerReferencesError
  });

  onMount(() => {
    console.log('Page mounted, loading customer references...');
    // Forcer le chargement des données
    customerReferencesActions.loadCustomerReferences();
  });

  const handleRefresh = () => {
    console.log('Refresh requested');
    customerReferencesActions.loadCustomerReferences();
  };

  const handleDelete = async (event: CustomEvent<{ id: string }>) => {
    const { id } = event.detail;
    console.log('Delete requested for:', id);
    await customerReferencesActions.deleteCustomerReference(id);
  };
</script>

<svelte:head>
  <title>Références Clients - Churros Machine</title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li>Références Clients</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Références clients
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      Gérez vos références clients et témoignages de réussite
    </h2>
  </div>
</header>
<main>
  <!-- Page Content -->
  <div class="mt-8 w-full">
    <CustomerReferencesList
      customerReferences={$customerReferences}
      loading={$customerReferencesLoading}
      error={$customerReferencesError}
      on:refresh={handleRefresh}
      on:delete={handleDelete}
    />
  </div>
</main>
