<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import CustomerReferenceCard from "$lib/components/domains/customer-references/CustomerReferenceCard.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createDetailActions } from "$lib/components/ui/ActionBar/contexts.js";
  import {
    currentCustomerReference,
    customerReferencesLoading,
    customerReferencesError,
    customerReferencesActions,
  } from "$lib/stores/customer-references";
  import Icon from "$lib/components/ui/Icon.svelte";

  $: referenceId = $page.params.id;

  onMount(() => {
    if (referenceId) {
      customerReferencesActions.loadCustomerReference(referenceId);
    }
  });

  const handleBack = () => {
    goto("/dashboard/customer-references");
  };

  const handleEdit = () => {
    if ($currentCustomerReference) {
      goto(`/dashboard/customer-references/${$currentCustomerReference.id}/edit`);
    }
  };

  // État de chargement pour la suppression
  let deleteLoading = false;

  const handleDelete = async () => {
    if ($currentCustomerReference) {
      const confirmed = confirm(
        `Êtes-vous sûr de vouloir supprimer la référence "${$currentCustomerReference.clientName}" ?`
      );
      
      if (confirmed) {
        deleteLoading = true;
        try {
          const success = await customerReferencesActions.deleteCustomerReference(
            $currentCustomerReference.id
          );
          if (success) {
            goto("/dashboard/customer-references");
          }
        } finally {
          deleteLoading = false;
        }
      }
    }
  };

  // Configuration des actions pour le contexte détails
  $: actions = createDetailActions(
    handleBack,
    handleEdit,
    handleDelete,
    { deleteLoading }
  );

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Références Clients', href: '/dashboard/customer-references' },
    { 
      label: $currentCustomerReference 
        ? $currentCustomerReference.clientName 
        : 'Détail' 
    }
  ];
</script>

<svelte:head>
  <title>
    {$currentCustomerReference
      ? `${$currentCustomerReference.clientName} - Customer References`
      : "Customer Reference"} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

<PageHeader 
  title="Détails de la référence client"
  {actions}
  {breadcrumbItems}
/>
<main>
  <!-- Main Content -->
  {#if $customerReferencesLoading}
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
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <CustomerReferenceCard
        reference={$currentCustomerReference}
        showActions={false}
      />
    </div>
  {:else}
    <div class="alert alert-warning max-w-2xl mx-auto mt-8">
      <Icon name="error" size="lg" />
      <div>
        <h3 class="font-bold">Référence client non trouvée</h3>
        <div class="text-xs">La référence client demandée n'existe pas ou a été supprimée.</div>
      </div>
    </div>
  {/if}
</main>
