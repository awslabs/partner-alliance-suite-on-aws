<script lang="ts">
  import { goto } from '$app/navigation';
  import CustomerReferenceForm from "$lib/components/domains/customer-references/CustomerReferenceForm.svelte";
  import { customerReferencesActions } from "$lib/stores/customer-references";
  import type { CreateCustomerReferenceRequest } from "$lib/types/domains.types";
  import { _ } from '$lib/i18n';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createEditActions } from '$lib/components/ui/ActionBar/contexts';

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

  // Configuration des actions et breadcrumbs
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // Actions pour la barre d'actions - contexte édition simple
  $: actions = createEditActions(handleCancel, () => {
    // La sauvegarde se fait automatiquement via le formulaire
  });

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
    { label: $_('domains.customerReferences.title'), href: '/dashboard/customer-references' },
    { label: $_('navigation.breadcrumbs.create') }
  ];
</script>

<svelte:head>
  <title>{$_('common.domains.customerReferences.create.title')} - Partner Alliance Suite on AWS</title>
</svelte:head>

<PageHeader 
  title={$_('common.domains.customerReferences.create.title')}
  subtitle={$_('common.domains.customerReferences.create.subtitle')}
  {actions}
  {breadcrumbItems}
/>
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
