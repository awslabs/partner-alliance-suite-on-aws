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

<div class="container mx-auto px-4 py-8">
  <!-- Breadcrumb -->
  <div class="breadcrumbs text-sm mb-6">
    <ul>
      <li><a href="/dashboard" class="link link-hover">Dashboard</a></li>
      <li><a href="/dashboard/apn-designations" class="link link-hover">Désignations APN</a></li>
      <li>Nouvelle désignation</li>
    </ul>
  </div>

  <!-- En-tête -->
  <div class="mb-8">
    <h1 class="text-3xl font-bold mb-2">
      Nouvelle désignation APN
    </h1>
    <p class="text-base-content/70">
      Créez une nouvelle désignation AWS Partner Network
    </p>
  </div>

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
      mode="create"
      loading={creating}
      on:submit={handleSubmit}
      on:cancel={handleCancel}
    />
  </div>
</div>

<style>
  .container {
    @apply max-w-7xl;
  }
</style>