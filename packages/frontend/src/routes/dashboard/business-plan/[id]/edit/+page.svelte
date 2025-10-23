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
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createEditActions } from '$lib/components/ui/ActionBar/contexts';
  import { logger } from "$lib/utils/logger";
  import { _ } from '$lib/i18n';

  // Get the business plan ID from the URL
  $: businessPlanId = $page.params.id;

  let title: string = '';
  let date: string = '';
  let errors: { title?: string; date?: string } = {};
  let isSaving: boolean = false;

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
      errors.title = $_('common.forms.required');
    }
    
    if (!date) {
      errors.date = $_('common.forms.required');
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
      logger.error($_('domains.businessPlan.errors.updateError'), error);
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

  // Declare variables first
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // Actions pour la barre d'actions standardisée
  $: actions = createEditActions(
    handleCancel,
    handleSubmit,
    {
      saveLoading: isSaving,
      saveDisabled: !title.trim() || !date || isSaving
    }
  );

  // Breadcrumb items
  $: breadcrumbItems = $currentBusinessPlan ? [
    { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
    { label: $_('domains.businessPlan.title'), href: '/dashboard/business-plan' },
    { label: $currentBusinessPlan.title, href: `/dashboard/business-plan/${$currentBusinessPlan.id}` },
    { label: $_('navigation.breadcrumbs.edit') }
  ] : [];



  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
</script>

<svelte:head>
  <title>
    {$_('domains.businessPlan.edit')} {$currentBusinessPlan ? $currentBusinessPlan.title : $_('domains.businessPlan.title')} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

{#if $isLoading}
  <div class="flex flex-col items-center justify-center min-h-96">
    <span class="loading loading-spinner loading-lg"></span>
    <p class="mt-4 text-base-content/70">{$_('domains.businessPlan.messages.loadingPlans')}</p>
  </div>
{:else if $businessPlanError}
  <div class="alert alert-error max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">{$_('common.messages.serverError')}</h3>
      <div class="text-xs">{$businessPlanError}</div>
    </div>
    <div class="mt-4">
      <button class="btn btn-sm btn-outline" on:click={() => goto('/dashboard/business-plan')} aria-label="Action">
        <Icon name="arrow-left" size="sm" />
        {$_('common.actions.back')}
      </button>
    </div>
  </div>
{:else if $currentBusinessPlan}
  <!-- Header avec ActionBar standardisée -->
  <PageHeader 
    title={$_('domains.businessPlan.edit')}
    subtitle={`Créé le ${$currentBusinessPlan ? formatDate($currentBusinessPlan.createdAt) : ''} - Modifié le ${$currentBusinessPlan ? formatDate($currentBusinessPlan.updatedAt) : ''}`}
    {actions}
    {breadcrumbItems}
  />

  <main class="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
    <div class="card bg-base-100 shadow">
      <div class="card-body">
        <form on:submit|preventDefault={handleSubmit}>
          <!-- Titre -->
          <div class="form-control w-full mb-6">
            <label class="label" for="title">
              <span class="label-text text-base font-medium">{$_('domains.businessPlan.fields.title')} <span class="text-error">*</span></span>
            </label>
            <input
              id="title"
              type="text"
              placeholder={$_('domains.businessPlan.placeholders.titleExample')}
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
              <span class="label-text text-base font-medium">{$_('domains.businessPlan.fields.createdAt')} <span class="text-error">*</span></span>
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


        </form>
      </div>
    </div>
  </main>
{:else}
  <div class="alert alert-warning max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">{$_('common.states.notFound')}</h3>
      <div class="text-xs">Le Business Plan demandé n'existe pas ou a été supprimé.</div>
    </div>
    <div class="mt-4">
      <button class="btn btn-sm btn-outline" on:click={() => goto('/dashboard/business-plan')} aria-label="Action">
        <Icon name="arrow-left" size="sm" />
        {$_('common.actions.back')}
      </button>
    </div>
  </div>
{/if}