<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";
  import type {
    APNDesignation,
    CreateAPNDesignationRequest,
    UpdateAPNDesignationRequest,
    APNDesignationType,
    APNDesignationStatus,
    CustomerReference,
    PackagedOffering,
  } from "$lib/types/domains.types";
  import {
    APN_DESIGNATION_TYPES,
    APN_DESIGNATION_STATUSES,
    AVAILABLE_DESIGNATIONS,
  } from "$lib/types/domains.types";
  import { customerReferencesService } from "$lib/services/customer-references.service";
  import { packagedOfferingsService } from "$lib/services/packaged-offerings.service";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _, t } from "$lib/i18n";

  // Props
  export let designation: APNDesignation | null = null;
  export let loading: boolean = false;
  export let error: string | null = null;
  export let showActions: boolean = true;

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    submit: { data: CreateAPNDesignationRequest | UpdateAPNDesignationRequest };
    cancel: void;
  }>();

  // Fonction pour initialiser/réinitialiser le formulaire
  const initializeFormData = (designationData: APNDesignation | null) => {
    return {
      nom: designationData?.nom || "",
      type: designationData?.type || ("Competency" as APNDesignationType),
      designation: designationData?.designation || "",
      statut:
        designationData?.statut ||
        ("à démarrer" as APNDesignationStatus),
      dateObtention: designationData?.dateObtention
        ? designationData.dateObtention.split("T")[0]
        : "",
      dateRenouvellement: designationData?.dateRenouvellement
        ? designationData.dateRenouvellement.split("T")[0]
        : "",
      customerReferenceIds: designationData?.customerReferenceIds || [],
      packagedOfferingId: designationData?.packagedOfferingId || "",
    };
  };

  // Form data - initialisé avec des valeurs par défaut
  let formData = initializeFormData(null);

  // Variable pour éviter la réinitialisation en boucle
  let lastDesignationId: string | null = null;

  // Réactivité : mettre à jour formData seulement quand designation change vraiment
  $: {
    if (designation && designation.id !== lastDesignationId) {
      formData = initializeFormData(designation);
      lastDesignationId = designation.id;
    } else if (!designation && lastDesignationId !== null) {
      // Mode création - réinitialiser une seule fois
      formData = initializeFormData(null);
      lastDesignationId = null;
    }
  }

  // Validation errors
  let validationErrors: Record<string, string> = {};

  // Désignations disponibles pour le type sélectionné
  $: availableDesignations = AVAILABLE_DESIGNATIONS[formData.type] || [];

  // Réinitialiser la désignation si le type change
  $: if (
    formData.type &&
    !availableDesignations.includes(formData.designation)
  ) {
    formData.designation = availableDesignations[0] || "";
  }

  // Variables pour les références clients et offres packagées
  let customerReferences: CustomerReference[] = [];
  let packagedOfferings: PackagedOffering[] = [];
  let loadingCustomerReferences: boolean = false;
  let loadingPackagedOfferings: boolean = false;
  let customerReferencesError: string | null = null;
  let packagedOfferingsError: string | null = null;

  // Charger les données au montage du composant
  onMount(async () => {
    await Promise.all([loadCustomerReferences(), loadPackagedOfferings()]);
  });

  const loadCustomerReferences = async () => {
    try {
      loadingCustomerReferences = true;
      customerReferencesError = null;
      const response = await customerReferencesService.getCustomerReferences({
        limit: 100,
      });
      customerReferences = response.data || (response as any).items || [];
    } catch (error) {
      customerReferencesError = $t(
        "common.impossibleDeChargerLesReferencesClients",
      );
      customerReferences = [];
    } finally {
      loadingCustomerReferences = false;
    }
  };

  const loadPackagedOfferings = async () => {
    try {
      loadingPackagedOfferings = true;
      packagedOfferingsError = null;
      const response = await packagedOfferingsService.getPackagedOfferings({
        limit: 100,
      });
      packagedOfferings = response.data || (response as any).items || [];
    } catch (error) {
      packagedOfferingsError = $t(
        "common.impossibleDeChargerLesOffresPackagees",
      );
      packagedOfferings = [];
    } finally {
      loadingPackagedOfferings = false;
    }
  };

  const validateForm = (): boolean => {
    validationErrors = {};

    // Required fields
    if (!formData.nom.trim()) {
      validationErrors.nom = $t("forms.leNomDeLaDesignationEstRequis");
    } else if (formData.nom.trim().length < 2) {
      validationErrors.nom = $t("forms.leNomDoitContenirAuMoins2Caracteres");
    } else if (formData.nom.trim().length > 200) {
      validationErrors.nom = $t("forms.leNomNePeutPasDepasser200Caracteres");
    }

    if (!formData.type) {
      validationErrors.type = $_("domains.apnDesignations.form.typeRequired");
    }

    if (!formData.designation) {
      validationErrors.designation = $_("domains.apnDesignations.form.designationRequired");
    }

    if (!formData.statut) {
      validationErrors.statut = $_("domains.apnDesignations.form.statusRequired");
    }

    // Validation des dates si fournies
    if (formData.dateObtention && formData.dateRenouvellement) {
      const dateObtention = new Date(formData.dateObtention);
      const dateRenouvellement = new Date(formData.dateRenouvellement);
      if (dateRenouvellement <= dateObtention) {
        validationErrors.dateRenouvellement = $t(
          "forms.laDateDeRenouvellementDoitEtrePosterieureALaDateDObtention",
        );
      }
    }

    // Validation logique du statut et des dates
    if (formData.statut === "passée" && !formData.dateObtention) {
      validationErrors.dateObtention = $_("common.forms.uneDateDObtentionEstRequisePourUneDesignationPassee");
    }

    // Validation des références clients (maximum 4)
    if ((formData.customerReferenceIds || []).length > 4) {
      validationErrors.customerReferenceIds = $t(
        "common.maximum4ReferencesClientsAutorisees",
      );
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
        dateRenouvellement: formData.dateRenouvellement || undefined,
        customerReferenceIds: formData.customerReferenceIds || [],
        packagedOfferingId: formData.packagedOfferingId || undefined,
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
    const statusConfig = APN_DESIGNATION_STATUSES.find(
      (s) => s.value === status,
    );
    const color = statusConfig?.color || "gray";

    const colorMap: Record<string, string> = {
      gray: "badge-neutral",
      blue: "badge-info",
      yellow: "badge-warning",
      green: "badge-success",
      red: "badge-error",
    };

    return colorMap[color] || "badge-neutral";
  }

  // Fonctions pour gérer les références clients
  const addCustomerReference = (referenceId: string) => {
    if (
      referenceId &&
      !formData.customerReferenceIds.includes(referenceId) &&
      formData.customerReferenceIds.length < 4
    ) {
      formData.customerReferenceIds = [
        ...formData.customerReferenceIds,
        referenceId,
      ];
    }
  };

  const removeCustomerReference = (referenceId: string) => {
    formData.customerReferenceIds = formData.customerReferenceIds.filter(
      (id) => id !== referenceId,
    );
  };

  // Méthode publique pour soumettre le formulaire depuis l'extérieur
  export const submitForm = () => {
    handleSubmit();
  };
</script>

<form on:submit|preventDefault={handleSubmit} class="mx-auto w-md">
  <!-- Informations générales -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">{$_("domains.apnDesignations.form.generalInfo")}</h3>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">{$_("domains.apnDesignations.form.designationName")}*</span>
          <input
            id="nom"
            type="text"
            class:input-error={validationErrors.nom}
            bind:value={formData.nom}
            placeholder={$_("domains.apnDesignations.form.exAwsSolutionsArchitectPro")}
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
          <span class="label w-64">{$_("common.fields.type")}*</span>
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
          <span class="label w-64">{$_("common.fields.designation")}*</span>
          <select
            id="designation"
            class:select-error={validationErrors.designation}
            bind:value={formData.designation}
            disabled={loading}
          >
            <option value="">{$_("domains.apnDesignations.form.selectDesignation")}</option>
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
            {$_("domains.apnDesignations.form.designationsAvailable", { 
              values: { 
                count: availableDesignations.length,
                plural: availableDesignations.length > 1 ? "s" : ""
              }
            })}
          </span>
        </div>
      </div>

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64">{$_("common.fields.status")}*</span>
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


      </div>
    </div>
  </div>

  <!-- Dates importantes -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">{$_("domains.apnDesignations.form.importantDates")}</h3>

      <div class="space-y-4 mt-4">
        <!-- Date d'obtention -->
        <div class="mt-2">
          <label class="input w-full">
            <span class="label w-64"
              >{$_("domains.apnDesignations.form.obtentionDate")}{#if formData.statut === "passée"}*{/if}</span
            >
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
            <span class="label w-64">{$_("domains.apnDesignations.form.renewalDate")}</span>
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

      {#if formData.statut === "passée" && !formData.dateObtention}
        <div class="alert alert-warning mt-4">
          <Icon name="error" size="lg" className="shrink-0" />
          <span class="text-sm">
            <strong>{$_("common.attention")} :</strong> {$_("domains.apnDesignations.form.attentionDateRequired")}
          </span>
        </div>
      {/if}
    </div>
  </div>

  <!-- Références clients -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">{$_("domains.apnDesignations.form.clientReferences")}</h3>
      <p class="text-sm text-gray-600 mb-4">
        {$_("domains.apnDesignations.form.clientReferencesDescription")}
      </p>

      {#if customerReferencesError}
        <div role="alert" class="mb-4 alert alert-soft alert-error">
          {customerReferencesError}
          <button
            type="button"
            class="btn btn-sm btn-outline ml-2"
            on:click={loadCustomerReferences}
          >
            {$_("common.actions.retry")}
          </button>
        </div>
      {/if}

      {#if validationErrors.customerReferenceIds}
        <div role="alert" class="mb-4 alert alert-soft alert-error">
          {validationErrors.customerReferenceIds}
        </div>
      {/if}

      <!-- Références sélectionnées -->
      {#if formData.customerReferenceIds.length > 0}
        <div class="mb-4">
          <h4 class="font-semibold mb-2">
            {$_("domains.apnDesignations.form.selectedReferences", { values: { count: formData.customerReferenceIds.length } })} :
          </h4>
          <div class="space-y-2">
            {#each formData.customerReferenceIds as referenceId}
              {@const reference = customerReferences.find(
                (ref) => ref.id === referenceId,
              )}
              {#if reference}
                <div
                  class="flex items-center justify-between p-3 bg-base-200 rounded-lg"
                >
                  <div class="flex-1">
                    <div class="font-medium">
                      {reference.clientName} - {reference.projectName}
                    </div>
                    <div class="text-sm text-gray-600">
                      {reference.industry} • {reference.region}
                    </div>
                    {#if reference.services.length > 0}
                      <div class="text-sm text-gray-500 mt-1">
                        {$_("common.services")}: {reference.services
                          .slice(0, 3)
                          .join(", ")}{reference.services.length > 3
                          ? "..."
                          : ""}
                      </div>
                    {/if}
                  </div>
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm text-error"
                    on:click={() => removeCustomerReference(referenceId)}
                    disabled={loading}
                  >
                    ×
                  </button>
                </div>
              {:else}
                <div
                  class="flex items-center justify-between p-3 bg-error/10 rounded-lg"
                >
                  <div class="text-error">
                    {$_("domains.apnDesignations.form.referenceNotFound", { values: { id: referenceId } })}
                  </div>
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm text-error"
                    on:click={() => removeCustomerReference(referenceId)}
                    disabled={loading}
                  >
                    ×
                  </button>
                </div>
              {/if}
            {/each}
          </div>
        </div>
      {/if}

      <!-- Ajouter une référence -->
      {#if formData.customerReferenceIds.length < 4}
        <div class="mt-4">
          <label class="select w-full">
            <span class="label w-64">{$_("domains.apnDesignations.form.addClientReference")}</span>
            <select
              disabled={loadingCustomerReferences || loading}
              on:change={(e: any) => {
                const referenceId = e.currentTarget.value;
                if (referenceId) {
                  addCustomerReference(referenceId);
                  e.currentTarget.value = "";
                }
              }}
            >
              <option value="">{$_("domains.apnDesignations.form.selectReference")}</option>
              {#if loadingCustomerReferences}
                <option disabled>{$_("domains.apnDesignations.form.loadingReferences")}</option>
              {:else}
                {#each customerReferences.filter((ref) => !formData.customerReferenceIds.includes(ref.id)) as reference}
                  <option value={reference.id}>
                    {reference.clientName} - {reference.projectName} ({reference.industry})
                  </option>
                {/each}
              {/if}
            </select>
          </label>
        </div>
      {:else}
        <div class="alert alert-info">
          <Icon name="info" size="lg" className="shrink-0" />
          <span>{$_("domains.apnDesignations.form.maxReferencesReached")}</span>
        </div>
      {/if}
    </div>
  </div>

  <!-- Offre packagée associée -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">{$_("domains.apnDesignations.form.associatedPackagedOffering")}</h3>
      <p class="text-sm text-gray-600 mb-4">
        {$_("domains.apnDesignations.form.associatedPackagedOfferingDescription")}
      </p>

      {#if packagedOfferingsError}
        <div role="alert" class="mb-4 alert alert-soft alert-error">
          {packagedOfferingsError}
          <button
            type="button"
            class="btn btn-sm btn-outline ml-2"
            on:click={loadPackagedOfferings}
          >
            {$_("common.actions.retry")}
          </button>
        </div>
      {/if}

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64">{$_("domains.apnDesignations.form.packagedOffering")}</span>
          <select
            id="packagedOfferingId"
            bind:value={formData.packagedOfferingId}
            disabled={loadingPackagedOfferings || loading}
          >
            <option value="">{$_("domains.apnDesignations.form.noOfferingSelected")}</option>
            {#if loadingPackagedOfferings}
              <option disabled>{$_("domains.apnDesignations.form.loadingOfferings")}</option>
            {:else}
              {#each packagedOfferings as offering}
                <option value={offering.id}>
                  {offering.name} ({offering.category})
                </option>
              {/each}
            {/if}
          </select>
        </label>

        {#if formData.packagedOfferingId}
          {@const selectedOffering = packagedOfferings.find(
            (off) => off.id === formData.packagedOfferingId,
          )}
          {#if selectedOffering}
            <div class="mt-3 p-3 bg-base-200 rounded-lg">
              <h4 class="font-semibold text-sm mb-2">
                {$_("domains.apnDesignations.form.selectedOfferingPreview")}
              </h4>
              <div class="text-sm space-y-1">
                <p><strong>{$_("common.fields.name")} :</strong> {selectedOffering.name}</p>
                <p><strong>{$_("common.fields.category")} :</strong> {selectedOffering.category}</p>
                <p><strong>{$_("common.fields.status")} :</strong> {selectedOffering.status}</p>
                {#if selectedOffering.description}
                  <p>
                    <strong>{$_("common.fields.description")} :</strong>
                    {selectedOffering.description.substring(
                      0,
                      150,
                    )}{selectedOffering.description.length > 150 ? "..." : ""}
                  </p>
                {/if}
                {#if selectedOffering.services.length > 0}
                  <p>
                    <strong>{$_("domains.apnDesignations.form.awsServices")} :</strong>
                    {selectedOffering.services
                      .slice(0, 5)
                      .join(", ")}{selectedOffering.services.length > 5
                      ? "..."
                      : ""}
                  </p>
                {/if}
              </div>
            </div>
          {/if}
        {/if}
      </div>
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
        <h4 class="font-semibold mb-2">{$_("domains.apnDesignations.form.validationErrors")}</h4>
        <ul class="list-disc list-inside space-y-1">
          {#each Object.entries(validationErrors) as [field, message]}
            <li class="text-sm">{message}</li>
          {/each}
        </ul>
      </div>
    </div>
  {/if}

  <!-- Actions -->
  {#if showActions}
    <div class="flex justify-end">
      <button
        type="button"
        class="btn btn-outline mx-2"
        on:click={handleCancel}
        disabled={loading}
      >
        {$_("common.actions.cancel")}
      </button>
      <button type="submit" class="btn btn-primary" disabled={loading}>
        {#if loading}
          <span class="loading loading-spinner loading-sm"></span>
        {/if}
        {designation ? $_("common.actions.update") : $_("common.actions.create")} {$_("domains.apnDesignations.title").toLowerCase()}
      </button>
    </div>
  {/if}
</form>
