<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from '$app/navigation';
  import CVPForm from "$lib/components/domains/cvp/CVPForm.svelte";
  import { cvpActions } from "$lib/stores/cvp";
  import { requireEnterprise } from "$lib/utils/enterprise-guard";
  import type { CreateCVPRequest } from "$lib/types/domains.types";
  import { _ } from '$lib/i18n';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createEditActions } from '$lib/components/ui/ActionBar/actions.js';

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
        error = $_('domains.cvp.messages.createError');
      }
    } catch (err: any) {
      error = err.message || $_('domains.cvp.messages.createError');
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
      $_('domains.cvp.messages.configureEnterprise')
    );

    if (!hasEnterprise) {
      // L'utilisateur sera redirigé automatiquement
      return;
    }
  });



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
    { label: $_('navigation.plan.cvp'), href: '/dashboard/cvp' },
    { label: $_('domains.cvp.create.title') }
  ];
</script>

<svelte:head>
  <title>{$_('domains.cvp.create.title')} - Partner Alliance Suite on AWS</title>
</svelte:head>

<PageHeader 
  title={$_('domains.cvp.create.title')}
  subtitle={$_('domains.cvp.create.subtitle')}
  {actions}
  {breadcrumbItems}
/>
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