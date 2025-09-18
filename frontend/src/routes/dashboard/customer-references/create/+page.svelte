<script lang="ts">
  import { goto } from '$app/navigation';
  import CustomerReferenceForm from "$lib/components/domains/customer-references/CustomerReferenceForm.svelte";
  import { customerReferencesActions } from "$lib/stores/customer-references";
  import type { CreateCustomerReferenceRequest } from "$lib/types/domains.types";
  import { _ } from '$lib/i18n';

  let loading: boolean = false;
  let error: string | null = null;

  const handleCreate = async (
    event: CustomEvent<CreateCustomerReferenceRequest>,
  ) => {
    loading = true;
    error = null;

    try {
      const newReference =
        await customerReferencesActions.createCustomerReference(event.detail);

      if (newReference) {
        // Rediriger vers la page de détail de la nouvelle référence
        goto(`/dashboard/customer-references/${newReference.id}`);
      } else {
        error = $_('domains.customerReferences.messages.createError');
      }
    } catch (err: any) {
      error =
        err.message || $_('domains.customerReferences.messages.createError');
    } finally {
      loading = false;
    }
  };

  const handleCancel = () => {
    goto("/dashboard/customer-references");
  };


</script>

<svelte:head>
  <title>{$_('domains.customerReferences.create.title')} - Partner Alliance Suite on AWS</title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">{$_('navigation.breadcrumbs.dashboard')}</a></li>
        <li>
          <a href="/dashboard/customer-references">{$_('domains.customerReferences.title')}</a>
        </li>
        <li>{$_('domains.customerReferences.create')}</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      {$_('domains.customerReferences.create.title')}
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      {$_('domains.customerReferences.create.subtitle')}
    </h2>
  </div>
</header>
<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">

  <!-- Main Content -->
  <CustomerReferenceForm
    {loading}
    {error}
    on:create={handleCreate}
    on:cancel={handleCancel}
  />
  </div>
</main>
