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

  const dispatch = createEventDispatcher();

  // Props
  export let cvp: CVP | null = null;
  export let loading = false;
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
  let loadingPackagedOfferings = false;

  // Charger les offres packagées au montage
  onMount(async () => {
    await loadPackagedOfferings();
  });

  async function loadPackagedOfferings() {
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
      validationErrors.title = "Le titre est requis";
    } else if (formData.title.trim().length < 3) {
      validationErrors.title = "Le titre doit contenir au moins 3 caractères";
    } else if (formData.title.trim().length > 200) {
      validationErrors.title = "Le titre ne peut pas dépasser 200 caractères";
    }

    if (!formData.status) {
      validationErrors.status = "Le statut est requis";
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
      <h3 class="card-title">Informations de base</h3>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">Titre*</span>
          <input
            id="title"
            type="text"
            class:input-error={validationErrors.title}
            bind:value={formData.title}
            placeholder="Ex: CVP pour migration cloud"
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
          <span class="label w-64">Statut *</span>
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
          <span class="label w-64">Offre Packagée</span>
          <select
            id="packagedOffering"
            bind:value={formData.packagedOfferingId}
            disabled={loadingPackagedOfferings}
          >
            <option value="">Aucune offre sélectionnée</option>
            {#if loadingPackagedOfferings}
              <option disabled>Chargement des offres...</option>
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
    >
      Annuler
    </button>
    <button type="submit" class="btn btn-primary" disabled={loading}>
      {#if loading}
        <span class="loading loading-spinner loading-sm"></span>
      {/if}
      {cvp ? "Mettre à jour" : "Créer"} la CVP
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