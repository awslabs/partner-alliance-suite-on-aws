<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import type {
    CVP,
    CreateCVPRequest,
    UpdateCVPRequest,
    CVPStatus,
    PackagedOffering,
  } from '$lib/types/domains.types';
  import { CVP_STATUSES } from '$lib/types/domains.types';
  import { packagedOfferingsService } from '$lib/services/packaged-offerings.service';
  import { _ } from '$lib/i18n';
  import { t } from '$lib/utils/temp-i18n';

  const dispatch = createEventDispatcher();

  // Props
  export let cvp: CVP | null = null;
  export let loading: boolean = false;
  export let error: string | null = null;

  // Form data
  let formData: CreateCVPRequest = {
    title: cvp?.title || "",
    packagedOfferingId: cvp?.packagedOfferingId || "",
    status: cvp?.status || "draft",
  };

  // Validation errors
  let validationErrors: Record<string, string> = {};
  let packagedOfferings: PackagedOffering[] = [];
  let loadingPackagedOfferings: boolean = false;

  // Charger les offres packagées au montage
  onMount(async () => {
    await loadPackagedOfferings();
  });

  async function loadPackagedOfferings(): Promise<void> {
    try {
      loadingPackagedOfferings = true;
      const response = await packagedOfferingsService.getPackagedOfferings({
        limit: 100,
        status: 'active'
      });

      if (response.success && response.data) {
        packagedOfferings = response.data;
      }
    } catch (error) {
      console.error('Erreur lors du chargement des offres packagées:', error);
    } finally {
      loadingPackagedOfferings = false;
    }
  }

  const validateForm = (): boolean => {
    validationErrors = {};

    // Required fields
    if (!formData.title.trim()) {
      validationErrors.title = $_('domains.cvp.form.titleRequired');
    } else if (formData.title.trim().length < 3) {
      validationErrors.title = $_('domains.cvp.form.titleTooShort');
    } else if (formData.title.trim().length > 200) {
      validationErrors.title = $_('domains.cvp.form.titleTooLong');
    }

    if (!formData.status) {
      validationErrors.status = $_('domains.cvp.form.statusRequired');
    }

    return Object.keys(validationErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      // Nettoyer les données avant envoi
      const cleanedData = {
        ...formData,
        packagedOfferingId: formData.packagedOfferingId || undefined,
      };

      if (cvp) {
        // Update mode
        const updateData: UpdateCVPRequest = {
          ...cleanedData,
          id: cvp.id,
        };
        dispatch("update", { id: cvp.id, data: updateData });
      } else {
        // Create mode
        dispatch("create", cleanedData);
      }
    }
  };

  const handleCancel = () => {
    dispatch("cancel");
  };


</script>

<form on:submit|preventDefault={handleSubmit} class="mx-auto w-md">
  <!-- Informations de base -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">{$_('domains.cvp.form.basicInfo')}</h3>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">{$_('domains.cvp.form.title')}*</span>
          <input
            id="title"
            type="text"
            class:input-error={validationErrors.title}
            bind:value={formData.title}
            placeholder={$_('domains.cvp.form.titlePlaceholder')}
            maxlength="200"
          />
        </label>
        {#if validationErrors.title}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.title}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64">{$_('domains.cvp.form.status')} *</span>
          <select
            id="status"
            class:select-error={validationErrors.status}
            bind:value={formData.status}
          >
            {#each CVP_STATUSES as status}
              <option value={status.value}>{status.label}</option>
            {/each}
          </select>
        </label>
        {#if validationErrors.status}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.status}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64">{$_('domains.cvp.form.packagedOffering')}</span>
          <select
            id="packagedOffering"
            bind:value={formData.packagedOfferingId}
            disabled={loadingPackagedOfferings}
          >
            <option value="">{$_('domains.cvp.form.noOfferingSelected')}</option>
            {#if loadingPackagedOfferings}
              <option disabled>{$_('domains.cvp.form.loadingOfferings')}</option>
            {:else}
              {#each packagedOfferings as offering}
                <option value={offering.id}>
                  {offering.name} - {offering.category}
                </option>
              {/each}
            {/if}
          </select>
        </label>
      </div>
    </div>

    <!-- Messages d'erreur globaux -->
    {#if error}
      <div role="alert" class="mt-4 alert alert-soft alert-error">
        {error}
      </div>
    {/if}
  </div>

  <!-- Actions -->
  <div class="flex justify-end">
    <button 
      type="button"
      class="btn btn-outline mx-2"
      on:click={handleCancel}
      disabled={loading}
      aria-label={$_('domains.cvp.form.cancel')}
    >
      {$_('domains.cvp.form.cancel')}
    </button>
    <button 
      type="submit" 
      class="btn btn-primary" 
      disabled={loading}
      aria-label={cvp ? $_('domains.cvp.form.update') : $_('domains.cvp.form.create')}
    >
      {#if loading}
        <span class="loading loading-spinner loading-sm"></span>
      {/if}
      {cvp ? $_('domains.cvp.form.update') : $_('domains.cvp.form.create')}
    </button>
  </div>
</form>

<style>
  /* Styles pour les alertes soft */
  .alert-soft {
    background-color: rgba(0, 0, 0, 0.1);
    border-color: rgba(0, 0, 0, 0.2);
  }
</style>