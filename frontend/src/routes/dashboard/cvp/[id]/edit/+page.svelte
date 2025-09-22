<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import CVPForm from '$lib/components/domains/cvp/CVPForm.svelte';
  import { 
    selectedCVP, 
    cvpOperations,
    cvpActions 
  } from '$lib/stores/cvp';
  import type { UpdateCVPRequest } from '$lib/types/domains.types';
  import { _ } from '$lib/i18n';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createEditActions } from '$lib/components/ui/ActionBar/actions.js';

  $: cvpId = $page.params.id;

  let loading: boolean = false;
  let error: string | null = null;

  onMount(() => {
    if (cvpId) {
      cvpActions.loadCVP(cvpId);
    }
  });

  const handleUpdate = async (event: CustomEvent<{id: string, data: UpdateCVPRequest}>) => {
    loading = true;
    error = null;

    try {
      const updatedCVP = await cvpActions.updateCVP(
        event.detail.id, 
        event.detail.data
      );
      
      if (updatedCVP) {
        // Rediriger vers la page de détail
        goto(`/dashboard/cvp/${updatedCVP.id}`);
      } else {
        error = $_('domains.cvp.messages.updateError');
      }
    } catch (err: any) {
      error = err.message || $_('domains.cvp.messages.updateError');
    } finally {
      loading = false;
    }
  };

  const handleCancel = () => {
    if ($selectedCVP) {
      goto(`/dashboard/cvp/${$selectedCVP.id}`);
    } else {
      goto('/dashboard/cvp');
    }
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
    { label: $_('navigation.plan.cvp'), href: '/dashboard/cvp' },
    ...$selectedCVP ? [{ label: $selectedCVP.title, href: `/dashboard/cvp/${$selectedCVP.id}` }] : [],
    { label: $_('domains.cvp.edit.title') }
  ];
</script>

<svelte:head>
  <title>
    {$selectedCVP ? `Édition CVP - ${$selectedCVP.title}` : 'Édition CVP'} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

<PageHeader 
  title={$selectedCVP ? $_('domains.cvp.edit.titleWithName').replace('{name}', $selectedCVP.title) : $_('domains.cvp.edit.title')}
  subtitle={$_('domains.cvp.edit.subtitle')}
  {actions}
  {breadcrumbItems}
/>
<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">

  {#if $cvpOperations.loadingMetadata && !$selectedCVP}
    <div class="loading-container">
      <div class="flex flex-col items-center justify-center py-16 gap-4">
        <div class="loading loading-spinner loading-lg"></div>
        <p class="text-lg text-gray-600">{$_('domains.cvp.edit.loading')}</p>
      </div>
    </div>
  {:else if error}
    <div class="error-container">
      <div class="alert alert-error mb-6">
        <span>{error}</span>
      </div>
      <div class="error-actions">
        <button class="btn btn-outline" on:click={() => goto('/dashboard/cvp')} aria-label="Action">
          {$_('domains.cvp.edit.backToList')}
        </button>
        <button class="btn btn-primary" on:click={() => cvpActions.loadCVP(cvpId)} aria-label="Action">
          {$_('domains.cvp.edit.retry')}
        </button>
      </div>
    </div>
  {:else if $selectedCVP}
    <!-- Main Content -->
    <CVPForm
      cvp={$selectedCVP}
      {loading}
      {error}
      on:update={handleUpdate}
      on:cancel={handleCancel}
    />
  {:else}
    <div class="not-found-container">
      <div class="text-center py-16">
        <h2 class="text-2xl font-bold text-gray-900 mb-4">{$_('domains.cvp.edit.notFound')}</h2>
        <p>{$_('domains.cvp.edit.notFoundDescription')}</p>
        <button class="btn btn-primary" on:click={() => goto('/dashboard/cvp')} aria-label="Action">
          {$_('domains.cvp.edit.backToList')}
        </button>
      </div>
    </div>
  {/if}
  </div>
</main>