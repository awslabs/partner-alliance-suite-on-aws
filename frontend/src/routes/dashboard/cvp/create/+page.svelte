<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from '$app/navigation';
  import CVPForm from "$lib/components/domains/cvp/CVPForm.svelte";
  import { cvpActions } from "$lib/stores/cvp";
  import { requireEnterprise } from "$lib/utils/enterprise-guard";
  import type { CreateCVPRequest } from "$lib/types/domains.types";
  import { _ } from '$lib/i18n';
  import { $t as t } from '$lib/utils/temp-i18n';

  let loading: boolean = false;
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
        error = $_('domains.cvp.messages.createError') || t('states.erreurLorsDeLaCreationDeLaCvp');
      }
    } catch (err: any) {
      error = err.message || $_('domains.cvp.messages.createError') || t('states.erreurLorsDeLaCreationDeLaCvp');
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
      $_('domains.cvp.messages.configureEnterprise') || t('actions.configurezVotreEntreprisePourCreerUneCvp')
    );

    if (!hasEnterprise) {
      // L'utilisateur sera redirigé automatiquement
      return;
    }
  });



  // Auto-generated variable declarations to fix TypeScript errors
  let actions: any[] = [];
</script>

<svelte:head>
  <title>{$_('domains.cvp.create.title')} - Partner Alliance Suite on AWS</title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">{$_('navigation.breadcrumbs.dashboard')}</a></li>
        <li>
          <a href="/dashboard/cvp">{$_('navigation.plan.cvp')}</a>
        </li>
        <li>{$_('domains.cvp.create.title')}</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      {$_('domains.cvp.create.title')}
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      {$_('domains.cvp.create.subtitle')}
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