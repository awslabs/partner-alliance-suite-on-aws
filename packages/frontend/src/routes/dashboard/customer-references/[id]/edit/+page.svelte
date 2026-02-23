<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import CustomerReferenceForm from "$lib/components/domains/customer-references/CustomerReferenceForm.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createEditActions } from "$lib/components/ui/ActionBar/contexts.js";
  import {
    currentCustomerReference,
    customerReferencesLoading,
    customerReferencesError,
    customerReferencesActions,
  } from "$lib/stores/customer-references";
  import type { UpdateCustomerReferenceRequest } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _, t } from "$lib/i18n";

  $: referenceId = $page.params.id;

  let saveLoading: boolean = false;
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
      goto("/dashboard/customer-references");
    }
  };

  const handleUpdate = async (
    event: CustomEvent<{ id: string; data: UpdateCustomerReferenceRequest }>,
  ) => {
    saveLoading = true;
    error = null;

    try {
      const updatedReference =
        await customerReferencesActions.updateCustomerReference(
          event.detail.id,
          event.detail.data,
        );

      if (updatedReference) {
        // Rediriger vers la page de détail
        goto(`/dashboard/customer-references/${updatedReference.id}`);
      } else {
        error = $_("domains.customerReferences.messages.updateError");
      }
    } catch (err: any) {
      error =
        err.message || $_("domains.customerReferences.messages.updateError");
    } finally {
      saveLoading = false;
    }
  };

  // Declare variables first
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // Configuration des actions pour le contexte édition
  $: actions = createEditActions(handleCancel, handleSave, { saveLoading });

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
    {
      label: $_("domains.customerReferences.title"),
      href: "/dashboard/customer-references",
    },
    ...($currentCustomerReference
      ? [
          {
            label: $currentCustomerReference.clientName,
            href: `/dashboard/customer-references/${$currentCustomerReference.id}`,
          },
        ]
      : []),
    { label: $_("navigation.breadcrumbs.edit") },
  ];

  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
</script>

<svelte:head>
  <title>
    {$currentCustomerReference
      ? $_("common.domains.customerReferences.detail.editTitle", {
          values: { name: $currentCustomerReference.clientName },
        })
      : $_("domains.customerReferences.edit")} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

<PageHeader
  title={$currentCustomerReference
    ? $_("common.domains.customerReferences.detail.editTitle", {
        values: { name: $currentCustomerReference.clientName },
      })
    : $_("domains.customerReferences.edit")}
  subtitle={$_("common.domains.customerReferences.detail.editSubtitle")}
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
        <div class="form-container">
          <CustomerReferenceForm
            bind:this={formRef}
            reference={$currentCustomerReference}
            loading={saveLoading}
            {error}
            showActions={false}
            on:update={handleUpdate}
            on:cancel={handleCancel}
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
