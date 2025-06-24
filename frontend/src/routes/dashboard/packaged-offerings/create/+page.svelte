<script lang="ts">
  import { goto } from "$app/navigation";
  import PackagedOfferingForm from "$lib/components/domains/packaged-offerings/PackagedOfferingForm.svelte";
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
</script>

<svelte:head>
  <title>Nouvelle offre packagée - Churros Machine</title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li>
          <a href="/dashboard/packaged-offerings">Offres Packagées</a>
        </li>
        <li>Nouvelle offre</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Nouvelle offre packagée
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      Créez une nouvelle offre de services standardisée
    </h2>
  </div>
</header>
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