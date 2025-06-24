<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from '$app/navigation';
  import type { APNDesignation } from '$lib/types/domains.types';
  import ApnDesignationsList from "$lib/components/domains/apn-designations/ApnDesignationsList.svelte";
  import {
    apnDesignationsActions
  } from "$lib/stores/apn-designations";

  onMount(async () => {
    console.log('🚀 Chargement des désignations APN depuis l\'API...');
    
    // Charger les désignations APN depuis l'API
    await apnDesignationsActions.loadApnDesignations();
  });

  // Gestionnaires d'événements
  function handleEdit(event: CustomEvent<{ designation: APNDesignation }>) {
    const { designation } = event.detail;
    goto(`/dashboard/apn-designations/${designation.id}/edit`);
  }

  function handleView(event: CustomEvent<{ designation: APNDesignation }>) {
    const { designation } = event.detail;
    goto(`/dashboard/apn-designations/${designation.id}`);
  }

  function handleRefresh() {
    apnDesignationsActions.loadApnDesignations();
  }

  function handleCreate() {
    goto('/dashboard/apn-designations/create');
  }
</script>

<svelte:head>
  <title>Désignations APN - Churros Machine</title>
  <meta name="description" content="Gérez vos désignations AWS Partner Network et certifications" />
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li>Désignations APN</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Désignations APN
    </h1>
    <div class="flex justify-end gap-2">
      <button
        class="btn btn-primary shadow-none"
        on:click={handleCreate}
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Nouvelle désignation
      </button>
    </div>
  </div>
</header>
<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">


    <!-- Liste des désignations -->
    <ApnDesignationsList
      on:edit={handleEdit}
      on:view={handleView}
      on:refresh={handleRefresh}
    />
  </div>
</main>

