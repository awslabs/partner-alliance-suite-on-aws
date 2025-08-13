<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import CustomerReferenceCard from "$lib/components/domains/customer-references/CustomerReferenceCard.svelte";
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

  const handleEdit = (event: CustomEvent<string>) => {
    goto(`/dashboard/customer-references/${event.detail}/edit`);
  };

  const handleDelete = async (
    event: CustomEvent<{ id: string; name: string }>,
  ) => {
    const { id, name } = event.detail;

    if (
      confirm(`Êtes-vous sûr de vouloir supprimer la référence "${name}" ?`)
    ) {
      const success =
        await customerReferencesActions.deleteCustomerReference(id);
      if (success) {
        goto("/dashboard/customer-references");
      }
    }
  };

  const handleBack = () => {
    goto("/dashboard/customer-references");
  };
</script>

<svelte:head>
  <title>
    {$currentCustomerReference
      ? `${$currentCustomerReference.clientName} - Customer References`
      : "Customer Reference"} - Churros Machine
  </title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/customer-references">Références clients</a></li>
        <li>
          {$currentCustomerReference
            ? $currentCustomerReference.clientName
            : "Détail"}
        </li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Détails de la référence client
    </h1>
    <div class="flex justify-end gap-2">
      <button class="btn btn-outline" on:click={handleBack}>
        <Icon name="back" />
        Retour à la liste
      </button>
      {#if $currentCustomerReference}
        <a
          href="/dashboard/customer-references/{$currentCustomerReference.id}/edit"
          class="btn btn-primary shadow-none"
        >
          <Icon name="pencil" />
          Modifier
        </a>
      {/if}
    </div>
  </div>
</header>
<main>
  <!-- Main Content -->
  {#if $customerReferencesLoading}
    <div class="flex flex-col items-center justify-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
      <p class="mt-4 text-base-content/70">Chargement de la référence client...</p>
    </div>
  {:else if $customerReferencesError}
    <div class="error-container">
      <div class="alert alert-error">
        <div>
          <h3>Erreur de chargement</h3>
          <p>{$customerReferencesError}</p>
        </div>
      </div>
      <div class="error-actions">
        <button class="btn btn-outline" on:click={handleBack}>
          Retour à la liste
        </button>
        <button
          class="btn btn-primary"
          on:click={() =>
            customerReferencesActions.loadCustomerReference(referenceId)}
        >
          Réessayer
        </button>
      </div>
    </div>
  {:else if $currentCustomerReference}
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <CustomerReferenceCard
        reference={$currentCustomerReference}
        showActions={true}
        on:edit={handleEdit}
        on:delete={handleDelete}
      />
    </div>
  {:else}
    <div class="not-found-container">
      <div class="not-found-content">
        <div class="not-found-icon">
          <Icon name="document-not-found-6" />
        </div>
        <h3>Référence client non trouvée</h3>
        <p>La référence client demandée n'existe pas ou a été supprimée.</p>
        <button class="btn btn-primary" on:click={handleBack}>
          Retour à la liste
        </button>
      </div>
    </div>
  {/if}
</main>
