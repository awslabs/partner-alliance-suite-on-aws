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
  import { _, t } from "$lib/i18n";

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
      goto(
        `/dashboard/customer-references/${$currentCustomerReference.id}/edit`,
      );
    }
  };

  // État de chargement pour la suppression
  let deleteLoading: boolean = false;

  const handleDelete = async () => {
    if ($currentCustomerReference) {
      const confirmed = confirm(
        $_("domains.customerReferences.messages.deleteConfirmWithName", {
          values: { name: $currentCustomerReference.clientName },
        }),
      );

      if (confirmed) {
        deleteLoading = true;
        try {
          const success =
            await customerReferencesActions.deleteCustomerReference(
              $currentCustomerReference.id,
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

  // Declare variables first
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // Configuration des actions pour le contexte détails
  $: actions = createDetailActions(handleBack, handleEdit, handleDelete, {
    deleteLoading,
  });

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
    {
      label: $_("domains.customerReferences.title"),
      href: "/dashboard/customer-references",
    },
    {
      label: $currentCustomerReference
        ? $currentCustomerReference.clientName
        : $_("navigation.breadcrumbs.detail"),
    },
  ];

  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;
</script>

<svelte:head>
  <title>
    {$currentCustomerReference
      ? `${$currentCustomerReference.clientName} - ${$_("domains.customerReferences.title")}`
      : $_("domains.customerReferences.title")} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

<PageHeader
  title={$_("common.domains.customerReferences.detail.title")}
  {actions}
  {breadcrumbItems}
/>
<main>
  <!-- Main Content -->
  {#if $customerReferencesLoading}
    <div class="flex flex-col items-center justify-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
      <p class="mt-4 text-base-content/70">
        {$_("domains.customerReferences.messages.loadingReference")}
      </p>
    </div>
  {:else if $customerReferencesError}
    <div class="alert alert-error max-w-2xl mx-auto mt-8">
      <Icon name="error" size="lg" />
      <div>
        <h3 class="font-bold">
          {$_("domains.customerReferences.messages.loadingError")}
        </h3>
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
        <h3 class="font-bold">
          {$_("domains.customerReferences.messages.notFound")}
        </h3>
        <div class="text-xs">
          {$_("domains.customerReferences.messages.notFoundDescription")}
        </div>
      </div>
    </div>
  {/if}
</main>
