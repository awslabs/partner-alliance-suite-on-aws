<script lang="ts">
  import { goto } from "$app/navigation";
  import type {
    CreateAPNDesignationRequest,
    UpdateAPNDesignationRequest,
  } from "$lib/types/domains.types";
  import {
    apnDesignationsActions,
    apnDesignationsOperations,
  } from "$lib/stores/apn-designations";
  import ApnDesignationForm from "$lib/components/domains/apn-designations/ApnDesignationForm.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { logger } from "$lib/utils/logger";
  import { _ } from "$lib/i18n";
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createEditActions } from '$lib/components/ui/ActionBar/actions.js';

  // État local
  let error: string | null = null;

  // Réactivité aux stores
  $: creating = $apnDesignationsOperations.creating;

  // Gérer la soumission du formulaire
  async function handleSubmit(event: CustomEvent): Promise<void> {
    try {
      error = null;
      // En mode création, on sait que c'est un CreateAPNDesignationRequest
      const createData = (
        event as CustomEvent<{ data: CreateAPNDesignationRequest }>
      ).detail.data;
      await apnDesignationsActions.createApnDesignation(createData);

      // Rediriger vers la liste après succès
      await goto("/dashboard/apn-designations");
    } catch (err) {
      logger.error($_("states.erreurCreationDesignation"), err);
      error =
        err instanceof Error
          ? err.message
          : $_("domains.apnDesignations.messages.createError");
    }
  }

  // Gérer l'annulation
  function handleCancel(): void {
    goto("/dashboard/apn-designations");
  }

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
    { label: $_('domains.apnDesignations.title'), href: '/dashboard/apn-designations' },
    { label: $_('domains.apnDesignations.create') }
  ];

  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
</script>

<svelte:head>
  <title
    >{$_("domains.apnDesignations.create.title")} - Partner Alliance Suite on AWS</title
  >
  <meta
    name="description"
    content={$_("domains.apnDesignations.create.subtitle")}
  />
</svelte:head>

<PageHeader 
  title={$_("domains.apnDesignations.create.title")}
  subtitle={$_("domains.apnDesignations.create.subtitle")}
  {actions}
  {breadcrumbItems}
/>

<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <!-- Message d'erreur -->
    {#if error}
      <div class="alert alert-error mb-6">
        <Icon name="x-circle" size="lg" className="shrink-0" />
        <span>{error}</span>
      </div>
    {/if}

    <!-- Formulaire -->
    <div class="max-w-4xl">
      <ApnDesignationForm
        loading={creating}
        on:submit={handleSubmit}
        on:cancel={handleCancel}
      />
    </div>
  </div>
</main>

<!-- Aucun style custom nécessaire - utilisation de Tailwind et Daisy UI uniquement -->
