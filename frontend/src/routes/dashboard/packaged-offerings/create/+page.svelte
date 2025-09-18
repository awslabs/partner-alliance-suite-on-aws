<script lang="ts">
  import { goto } from '$app/navigation';
  import PackagedOfferingForm from "$lib/components/domains/packaged-offerings/PackagedOfferingForm.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createPackagedOfferingActions } from "$lib/components/ui/ActionBar/contexts.js";
  import { _, translate } from '$lib/i18n';
  import { packagedOfferingsActions } from "$lib/stores/packaged-offerings";
  import type { CreatePackagedOfferingRequest } from "$lib/types/domains.types";

  let loading: boolean = false;
  let error: string | null = null;
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  const handleCreate = async (
    event: CustomEvent<CreatePackagedOfferingRequest>,
  ) => {
    loading = true;
    error = null;

    try {
      const newOffering =
        await packagedOfferingsActions.createPackagedOffering(event.detail);

      if (newOffering) {
        // Rediriger vers la page de détail de la nouvelle offre
        goto(`/dashboard/packaged-offerings/${newOffering.id}`);
      } else {
        error = $_('domains.packagedOfferings.messages.createError');
      }
    } catch (err: any) {
      error =
        err.message || $_('domains.packagedOfferings.messages.createError');
    } finally {
      loading = false;
    }
  };

  const handleCancel = () => {
    goto("/dashboard/packaged-offerings");
  };

  const handleSave = async (event: CustomEvent<CreatePackagedOfferingRequest>) => {
    await handleCreate(event);
  };

  // Configuration des actions pour le contexte création (similaire à édition)
  $: actions = createPackagedOfferingActions('edit', {
    onCancel: handleCancel,
    onSave: () => {} // La sauvegarde est gérée par le formulaire
  }, {
    saveLoading: loading
  });

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
    { label: $_('domains.packagedOfferings.title'), href: '/dashboard/packaged-offerings' },
    { label: $_('domains.packagedOfferings.create') }
  ];




</script>

<svelte:head>
  <title>{$_('domains.packagedOfferings.create.title')} - Partner Alliance Suite on AWS</title>
</svelte:head>

<PageHeader
  title={$_('domains.packagedOfferings.create.title')}
  subtitle={$_('domains.packagedOfferings.create.subtitle')}
  {actions}
  breadcrumbItems={breadcrumbItems}
/>
<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">

  <!-- Main Content -->
  <PackagedOfferingForm
    {loading}
    {error}
    on:create={handleCreate}
    on:cancel={handleCancel}
  />
  </div>
</main>