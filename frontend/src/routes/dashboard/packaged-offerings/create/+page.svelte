<script lang="ts">
  import { goto } from "$app/navigation";
  import PackagedOfferingForm from "$lib/components/domains/packaged-offerings/PackagedOfferingForm.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createPackagedOfferingActions } from "$lib/components/ui/ActionBar/contexts.js";
  import { packagedOfferingsActions } from "$lib/stores/packaged-offerings";
  import type { CreatePackagedOfferingRequest } from "$lib/types/domains.types";

  let loading = false;
  let error: string | null = null;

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
        error = "Erreur lors de la création de l'offre packagée";
      }
    } catch (err: any) {
      error =
        err.message || "Erreur lors de la création de l'offre packagée";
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
  const breadcrumbItems = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Offres Packagées', href: '/dashboard/packaged-offerings' },
    { label: 'Nouvelle offre' }
  ];
</script>

<svelte:head>
  <title>Nouvelle offre packagée - Partner Alliance Suite on AWS</title>
</svelte:head>

<PageHeader
  title="Nouvelle offre packagée"
  subtitle="Créez une nouvelle offre de services standardisée"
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