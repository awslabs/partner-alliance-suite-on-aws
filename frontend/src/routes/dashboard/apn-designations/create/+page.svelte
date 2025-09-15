<script lang="ts">
  import { goto } from '$app/navigation';
  import type { CreateAPNDesignationRequest, UpdateAPNDesignationRequest } from '$lib/types/domains.types';
  import { apnDesignationsActions, apnDesignationsOperations } from '$lib/stores/apn-designations';
  import ApnDesignationForm from '$lib/components/domains/apn-designations/ApnDesignationForm.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { logger } from "$lib/utils/logger";

  // État local
  let error: string | null = null;

  // Réactivité aux stores
  $: creating = $apnDesignationsOperations.creating;

  // Gérer la soumission du formulaire
  async function handleSubmit(event: CustomEvent<{ data: CreateAPNDesignationRequest | UpdateAPNDesignationRequest }>) {
    try {
      error = null;
      // En mode création, on sait que c'est un CreateAPNDesignationRequest
      const createData = event.detail.data as CreateAPNDesignationRequest;
      await apnDesignationsActions.createApnDesignation(createData);
      
      // Rediriger vers la liste après succès
      await goto('/dashboard/apn-designations');
    } catch (err) {
      logger.error("Erreur création désignation:", err);
      error = err instanceof Error ? err.message : 'Erreur lors de la création';
    }
  }

  // Gérer l'annulation
  function handleCancel() {
    goto('/dashboard/apn-designations');
  }
</script>

<svelte:head>
  <title>Nouvelle désignation APN - Partner Alliance Suite on AWS</title>
  <meta name="description" content="Créer une nouvelle désignation AWS Partner Network" />
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/apn-designations">Désignations APN</a></li>
        <li>Nouvelle désignation</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Nouvelle désignation APN
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      Créez une nouvelle désignation AWS Partner Network
    </h2>
  </div>
</header>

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