<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { 
    APNDesignation, 
    CreateAPNDesignationRequest, 
    UpdateAPNDesignationRequest,
    APNDesignationType,
    APNDesignationStatus
  } from '$lib/types/domains.types';
  import { 
    APN_DESIGNATION_TYPES,
    APN_DESIGNATION_STATUSES,
    AVAILABLE_DESIGNATIONS
  } from '$lib/types/domains.types';

  // Props
  export let designation: APNDesignation | null = null;
  export let loading = false;
  export let error: string | null = null;

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    submit: { data: CreateAPNDesignationRequest | UpdateAPNDesignationRequest };
    cancel: void;
  }>();

  // Fonction pour initialiser/réinitialiser le formulaire
  const initializeFormData = (designationData: APNDesignation | null) => {
    return {
      nom: designationData?.nom || "",
      type: designationData?.type || "Competency" as APNDesignationType,
      designation: designationData?.designation || "",
      statut: designationData?.statut || "à démarrer" as APNDesignationStatus,
      dateObtention: designationData?.dateObtention 
        ? designationData.dateObtention.split("T")[0] 
        : "",
      dateRenouvellement: designationData?.dateRenouvellement 
        ? designationData.dateRenouvellement.split("T")[0] 
        : ""
    };
  };

  // Form data - initialisé avec des valeurs par défaut
  let formData = initializeFormData(null);

  // Variable pour éviter la réinitialisation en boucle
  let lastDesignationId: string | null = null;

  // Réactivité : mettre à jour formData seulement quand designation change vraiment
  $: {
    if (designation && designation.id !== lastDesignationId) {
      console.log('🔄 Formulaire mis à jour avec:', designation);
      formData = initializeFormData(designation);
      lastDesignationId = designation.id;
    } else if (!designation && lastDesignationId !== null) {
      // Mode création - réinitialiser une seule fois
      console.log('🆕 Mode création - initialisation du formulaire');
      formData = initializeFormData(null);
      lastDesignationId = null;
    }
  }

  // Validation errors
  let validationErrors: Record<string, string> = {};

  // Désignations disponibles pour le type sélectionné
  $: availableDesignations = AVAILABLE_DESIGNATIONS[formData.type] || [];

  // Réinitialiser la désignation si le type change
  $: if (formData.type && !availableDesignations.includes(formData.designation)) {
    formData.designation = availableDesignations[0] || "";
  }

  const validateForm = (): boolean => {
    validationErrors = {};

    // Required fields
    if (!formData.nom.trim()) {
      validationErrors.nom = "Le nom de la désignation est requis";
    } else if (formData.nom.trim().length < 2) {
      validationErrors.nom = "Le nom doit contenir au moins 2 caractères";
    } else if (formData.nom.trim().length > 200) {
      validationErrors.nom = "Le nom ne peut pas dépasser 200 caractères";
    }

    if (!formData.type) {
      validationErrors.type = "Le type est requis";
    }

    if (!formData.designation) {
      validationErrors.designation = "La désignation est requise";
    }

    if (!formData.statut) {
      validationErrors.statut = "Le statut est requis";
    }

    // Validation des dates si fournies
    if (formData.dateObtention && formData.dateRenouvellement) {
      const dateObtention = new Date(formData.dateObtention);
      const dateRenouvellement = new Date(formData.dateRenouvellement);
      if (dateRenouvellement <= dateObtention) {
        validationErrors.dateRenouvellement = "La date de renouvellement doit être postérieure à la date d'obtention";
      }
    }

    // Validation logique du statut et des dates
    if (formData.statut === 'passée' && !formData.dateObtention) {
      validationErrors.dateObtention = "Une date d'obtention est requise pour une désignation passée";
    }

    return Object.keys(validationErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      const cleanData = {
        nom: formData.nom.trim(),
        type: formData.type,
        designation: formData.designation,
        statut: formData.statut,
        dateObtention: formData.dateObtention || undefined,
        dateRenouvellement: formData.dateRenouvellement || undefined
      };

      if (designation) {
        // Update mode
        const updateData: UpdateAPNDesignationRequest = {
          ...cleanData,
          id: designation.id,
        };
        dispatch("submit", { data: updateData });
      } else {
        // Create mode
        const createData: CreateAPNDesignationRequest = cleanData;
        dispatch("submit", { data: createData });
      }
    }
  };

  const handleCancel = () => {
    dispatch("cancel");
  };

  // Obtenir la classe CSS pour un statut
  function getStatusBadgeClass(status: APNDesignationStatus): string {
    const statusConfig = APN_DESIGNATION_STATUSES.find(s => s.value === status);
    const color = statusConfig?.color || 'gray';
    
    const colorMap: Record<string, string> = {
      gray: 'badge-neutral',
      blue: 'badge-info',
      yellow: 'badge-warning',
      green: 'badge-success',
      red: 'badge-error'
    };
    
    return colorMap[color] || 'badge-neutral';
  }
</script>

<form on:submit|preventDefault={handleSubmit} class="mx-auto w-md">
  <!-- Informations générales -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Informations générales</h3>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">Nom de la désignation*</span>
          <input
            id="nom"
            type="text"
            class:input-error={validationErrors.nom}
            bind:value={formData.nom}
            placeholder="Ex: AWS Solutions Architect Professional"
            disabled={loading}
            maxlength="200"
          />
        </label>
        {#if validationErrors.nom}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.nom}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64">Type*</span>
          <select
            id="type"
            class:select-error={validationErrors.type}
            bind:value={formData.type}
            disabled={loading}
          >
            {#each APN_DESIGNATION_TYPES as typeOption}
              <option value={typeOption.value}>{typeOption.label}</option>
            {/each}
          </select>
        </label>
        {#if validationErrors.type}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.type}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64">Désignation*</span>
          <select
            id="designation"
            class:select-error={validationErrors.designation}
            bind:value={formData.designation}
            disabled={loading}
          >
            <option value="">Sélectionnez une désignation</option>
            {#each availableDesignations as designationOption}
              <option value={designationOption}>{designationOption}</option>
            {/each}
          </select>
        </label>
        {#if validationErrors.designation}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.designation}
          </div>
        {/if}
        <div class="label">
          <span class="label-text-alt text-gray-500">
            {availableDesignations.length} désignation{availableDesignations.length > 1 ? 's' : ''} disponible{availableDesignations.length > 1 ? 's' : ''} pour ce type
          </span>
        </div>
      </div>

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64">Statut*</span>
          <select
            id="statut"
            class:select-error={validationErrors.statut}
            bind:value={formData.statut}
            disabled={loading}
          >
            {#each APN_DESIGNATION_STATUSES as statusOption}
              <option value={statusOption.value}>{statusOption.label}</option>
            {/each}
          </select>
        </label>
        {#if validationErrors.statut}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.statut}
          </div>
        {/if}
        
        <!-- Aperçu du statut -->
        <div class="mt-2">
          <div class="badge {getStatusBadgeClass(formData.statut)} badge-sm">
            {APN_DESIGNATION_STATUSES.find(s => s.value === formData.statut)?.label || formData.statut}
          </div>
          <p class="text-sm text-gray-500 mt-1">
            {APN_DESIGNATION_STATUSES.find(s => s.value === formData.statut)?.description}
          </p>
        </div>
      </div>
    </div>
  </div>

  <!-- Dates importantes -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Dates importantes</h3>

      <div class="space-y-4 mt-4">
        <!-- Date d'obtention -->
        <div class="mt-2">
          <label class="input w-full">
            <span class="label w-64">Date d'obtention{#if formData.statut === 'passée'}*{/if}</span>
            <input
              id="dateObtention"
              type="date"
              class:input-error={validationErrors.dateObtention}
              bind:value={formData.dateObtention}
              disabled={loading}
            />
          </label>
          {#if validationErrors.dateObtention}
            <div role="alert" class="mt-4 alert alert-soft alert-error">
              {validationErrors.dateObtention}
            </div>
          {/if}
        </div>

        <!-- Date de renouvellement -->
        <div class="mt-2">
          <label class="input w-full">
            <span class="label w-64">Date de renouvellement</span>
            <input
              id="dateRenouvellement"
              type="date"
              class:input-error={validationErrors.dateRenouvellement}
              bind:value={formData.dateRenouvellement}
              disabled={loading}
            />
          </label>
          {#if validationErrors.dateRenouvellement}
            <div role="alert" class="mt-4 alert alert-soft alert-error">
              {validationErrors.dateRenouvellement}
            </div>
          {/if}
        </div>
      </div>

      {#if formData.statut === 'passée' && !formData.dateObtention}
        <div class="alert alert-warning mt-4">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" class="stroke-current shrink-0 w-6 h-6">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 15.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <span class="text-sm">
            <strong>Attention :</strong> Une date d'obtention est requise pour une désignation passée.
          </span>
        </div>
      {/if}
    </div>
  </div>

  <!-- Messages d'erreur globaux -->
  {#if error}
    <div role="alert" class="mt-4 alert alert-soft alert-error">
      {error}
    </div>
  {/if}

  <!-- Résumé des erreurs de validation -->
  {#if Object.keys(validationErrors).length > 0}
    <div role="alert" class="mt-4 alert alert-soft alert-error">
      <div>
        <h4 class="font-semibold mb-2">Erreurs de validation :</h4>
        <ul class="list-disc list-inside space-y-1">
          {#each Object.entries(validationErrors) as [field, message]}
            <li class="text-sm">{message}</li>
          {/each}
        </ul>
      </div>
    </div>
  {/if}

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
      {designation ? "Mettre à jour" : "Créer"} la désignation
    </button>
  </div>
</form>
