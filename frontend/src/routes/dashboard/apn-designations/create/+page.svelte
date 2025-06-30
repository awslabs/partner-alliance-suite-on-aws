<script lang="ts">
  import { goto } from '$app/navigation';
  import type { CreateAPNDesignationRequest, UpdateAPNDesignationRequest } from '$lib/types/domains.types';
  import { apnDesignationsActions, apnDesignationsOperations } from '$lib/stores/apn-designations';
  import ApnDesignationForm from '$lib/components/domains/apn-designations/ApnDesignationForm.svelte';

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
      console.error('Erreur création désignation:', err);
      error = err instanceof Error ? err.message : 'Erreur lors de la création';
    }
  }

  // Gérer l'annulation
  function handleCancel() {
    goto('/dashboard/apn-designations');
  }
</script>

<svelte:head>
  <title>Nouvelle désignation APN - Churros Machine</title>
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
        <svg class="stroke-current shrink-0 w-6 h-6" fill="none" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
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

<style>
  .container {
    max-width: 80rem;
  }
</style>