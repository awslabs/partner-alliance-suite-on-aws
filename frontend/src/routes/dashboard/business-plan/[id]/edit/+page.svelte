<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { 
    businessPlanStore, 
    currentBusinessPlan, 
    isLoading, 
    businessPlanError 
  } from '$lib/stores/business-plan';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { logger } from "$lib/utils/logger";

  // Get the business plan ID from the URL
  $: businessPlanId = $page.params.id;

  let title = '';
  let date = '';
  let errors: { title?: string; date?: string } = {};
  let isSaving = false;

  onMount(() => {
    if (businessPlanId) {
      businessPlanStore.loadBusinessPlan(businessPlanId);
    }
  });

  // Update form fields when business plan is loaded
  $: if ($currentBusinessPlan) {
    title = $currentBusinessPlan.title;
    date = $currentBusinessPlan.date;
  }

  const validateForm = () => {
    errors = {};
    
    if (!title.trim()) {
      errors.title = 'Le titre est obligatoire';
    }
    
    if (!date) {
      errors.date = 'La date est obligatoire';
    }
    
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !$currentBusinessPlan) return;
    
    isSaving = true;
    
    try {
      await businessPlanStore.updateBusinessPlan($currentBusinessPlan.id, {
        title: title.trim(),
        date
      });
      
      // Redirect back to the business plan details
      goto(`/dashboard/business-plan/${$currentBusinessPlan.id}`);
    } catch (error) {
      logger.error("Erreur lors de la mise à jour:", error);
    } finally {
      isSaving = false;
    }
  };

  const handleCancel = () => {
    if ($currentBusinessPlan) {
      goto(`/dashboard/business-plan/${$currentBusinessPlan.id}`);
    } else {
      goto('/dashboard/business-plan');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };
</script>

<svelte:head>
  <title>
    Modifier {$currentBusinessPlan ? $currentBusinessPlan.title : 'Business Plan'} - Churros Machine
  </title>
</svelte:head>

{#if $isLoading}
  <div class="flex flex-col items-center justify-center min-h-96">
    <span class="loading loading-spinner loading-lg"></span>
    <p class="mt-4 text-base-content/70">Chargement du Business Plan...</p>
  </div>
{:else if $businessPlanError}
  <div class="alert alert-error max-w-2xl mx-auto mt-8">
    <Icon name="exclamation-triangle" size="lg" />
    <div>
      <h3 class="font-bold">Erreur de chargement</h3>
      <div class="text-xs">{$businessPlanError}</div>
    </div>
    <a href="/dashboard/business-plan" class="btn btn-sm btn-outline">
      Retour à la liste
    </a>
  </div>
{:else if $currentBusinessPlan}
  <!-- Header -->
  <header class="bg-white shadow-sm">
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div class="breadcrumbs text-sm">
        <ul>
          <li><a href="/dashboard">Dashboard</a></li>
          <li><a href="/dashboard/business-plan">Business Plans</a></li>
          <li><a href="/dashboard/business-plan/{$currentBusinessPlan.id}">{$currentBusinessPlan.title}</a></li>
          <li>Modifier</li>
        </ul>
      </div>
      
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold tracking-tight text-gray-900">
            Modifier le Business Plan
          </h1>
          <div class="flex items-center gap-4 mt-2">
            <div class="flex items-center text-base-content/70">
              <Icon name="clock" size="sm" className="mr-1" />
              <span class="text-sm">Créé le {formatDate($currentBusinessPlan.createdAt)}</span>
            </div>
            <div class="flex items-center text-base-content/70">
              <Icon name="pencil" size="sm" className="mr-1" />
              <span class="text-sm">Modifié le {formatDate($currentBusinessPlan.updatedAt)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
    <div class="card bg-base-100 shadow">
      <div class="card-body">
        <form on:submit|preventDefault={handleSubmit}>
          <!-- Titre -->
          <div class="form-control w-full mb-6">
            <label class="label" for="title">
              <span class="label-text text-base font-medium">Titre du Business Plan <span class="text-error">*</span></span>
            </label>
            <input
              id="title"
              type="text"
              placeholder="Ex: Plan Stratégique 2024"
              class="input input-bordered w-full"
              class:input-error={errors.title}
              bind:value={title}
              disabled={isSaving}
            />
            {#if errors.title}
              <div class="label">
                <span class="label-text-alt text-error">{errors.title}</span>
              </div>
            {/if}
          </div>

          <!-- Date -->
          <div class="form-control w-full mb-8">
            <label class="label" for="date">
              <span class="label-text text-base font-medium">Date <span class="text-error">*</span></span>
            </label>
            <input
              id="date"
              type="date"
              class="input input-bordered w-full"
              class:input-error={errors.date}
              bind:value={date}
              disabled={isSaving}
            />
            {#if errors.date}
              <div class="label">
                <span class="label-text-alt text-error">{errors.date}</span>
              </div>
            {/if}
          </div>

          <!-- Actions -->
          <div class="flex justify-end gap-3">
            <button 
              type="button" 
              class="btn btn-outline" 
              on:click={handleCancel}
              disabled={isSaving}
            >
              Annuler
            </button>
            <button 
              type="submit" 
              class="btn btn-primary"
              disabled={isSaving}
            >
              {#if isSaving}
                <span class="loading loading-spinner loading-sm"></span>
              {:else}
                <Icon name="check" size="sm" />
              {/if}
              Enregistrer
            </button>
          </div>
        </form>
      </div>
    </div>
  </main>
{:else}
  <div class="alert alert-warning max-w-2xl mx-auto mt-8">
    <Icon name="exclamation-triangle" size="lg" />
    <div>
      <h3 class="font-bold">Business Plan non trouvé</h3>
      <div class="text-xs">Le Business Plan demandé n'existe pas ou a été supprimé.</div>
    </div>
    <a href="/dashboard/business-plan" class="btn btn-sm btn-outline">
      Retour à la liste
    </a>
  </div>
{/if}