<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import CVPForm from "$lib/components/domains/cvp/CVPForm.svelte";
  import { cvpActions } from "$lib/stores/cvp";
  import { requireEnterprise } from "$lib/utils/enterprise-guard";
  import type { CreateCVPRequest } from "$lib/types/domains.types";

  let loading = false;
  let error: string | null = null;

  const handleCreate = async (
    event: CustomEvent<CreateCVPRequest>,
  ) => {
    loading = true;
    error = null;

    try {
      const newCVP = await cvpActions.createCVP(event.detail);

      if (newCVP) {
        // Rediriger vers la page de détail de la nouvelle CVP
        goto(`/dashboard/cvp/${newCVP.id}`);
      } else {
        error = "Erreur lors de la création de la CVP";
      }
    } catch (err: any) {
      error = err.message || "Erreur lors de la création de la CVP";
    } finally {
      loading = false;
    }
  };

  const handleCancel = () => {
    goto("/dashboard/cvp");
  };

  onMount(async () => {
    // Vérifier que l'entreprise est configurée
    const hasEnterprise = await requireEnterprise(
      '/dashboard/cvp/create',
      'Configurez votre entreprise pour créer une CVP'
    );

    if (!hasEnterprise) {
      // L'utilisateur sera redirigé automatiquement
      return;
    }
  });
</script>

<svelte:head>
  <title>Nouvelle CVP - Partner Alliance Suite on AWS</title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li>
          <a href="/dashboard/cvp">CVP</a>
        </li>
        <li>Nouvelle CVP</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Nouvelle CVP
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      Créez une nouvelle Customer Value Proposition
    </h2>
  </div>
</header>
<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">

  <!-- Main Content -->
  <CVPForm
    {loading}
    {error}
    on:create={handleCreate}
    on:cancel={handleCancel}
  />
  </div>
</main>