<!--
  Composant EnterpriseForm - Formulaire de création/modification d'entreprise
  
  Ce composant gère la saisie et la validation des informations d'entreprise
  avec intégration du pré-peuplement IA et validation côté client.
-->
<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import LoadingSpinner from "$lib/components/ui/LoadingSpinner.svelte";
  import type {
    Enterprise,
    EnterpriseFormState,
    EnterpriseFormErrors,
    EnterpriseFormMode,
    CreateEnterpriseRequest,
    UpdateEnterpriseRequest,
    EnterpriseSize,
  } from "$lib/types/enterprise.types";
  import {
    ENTERPRISE_SIZES,
    ENTERPRISE_SECTORS,
    ENTERPRISE_FORM_CONSTANTS,
  } from "$lib/types/enterprise.types";
  import { enterpriseService } from "$lib/services/enterprise.service";
  import { enterpriseAIService } from "$lib/services/enterprise-ai.service";
  import { _ } from "$lib/i18n";
  import { loadDomainTranslations, TranslationDomain } from "$lib/i18n/lazy-loader";
  import { locale } from "svelte-i18n";
  import { translateCharacterCount } from "$lib/utils/translation-fix";

  // Props
  export let mode: EnterpriseFormMode = "create";
  export let enterprise: Enterprise | null = null;
  export let loading: boolean = false;
  export let className: string = "";
  export let prefilledData: any = null;

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    submit: CreateEnterpriseRequest | UpdateEnterpriseRequest;
    cancel: void;
    "ai-populate": { companyName: string; data: any };
  }>();

  // État du formulaire
  let formState: EnterpriseFormState = {
    name: "",
    sector: "",
    size: "",
    revenue: "",
    revenueCurrency: "EUR",
    employeeCount: "",
    headquarters: "",
    website: "",
    description: "",
    strategy: "",
    isLoading: false,
    isSubmitting: false,
    isDirty: false,
    errors: {},
    aiPopulateLoading: false,
    aiGeneratedFields: [],
    aiNotFoundFields: [],
    showAIIndicators: true,
  };

  // Variables réactives
  $: isEditMode = mode === "edit";
  $: isCreateMode = mode === "create";
  $: canSubmit =
    formState.name.trim().length >= 2 && !formState.isSubmitting && !loading;

  // Charger les traductions quand la langue change
  $: if ($locale) {
    loadDomainTranslations(TranslationDomain.ENTERPRISE, $locale);
  }

  // Réactivité pour les données pré-remplies
  $: if (prefilledData && isCreateMode) {
    applyPrefilledData();
  }

  // Initialisation du formulaire
  onMount(() => {
    initializeForm();
    loadFormDraft();
    applyPrefilledData();
  });

  /**
   * Initialiser le formulaire avec les données existantes
   */
  function initializeForm(): void {
    if (enterprise && isEditMode) {
      formState = {
        ...formState,
        name: enterprise.name || "",
        sector: enterprise.sector || "",
        size: enterprise.size || "",
        revenue: enterprise?.revenue?.toString() || "",
        revenueCurrency: enterprise.revenueCurrency || "EUR",
        employeeCount: enterprise?.employeeCount?.toString() || "",
        headquarters: enterprise.headquarters || "",
        website: enterprise.website || "",
        description: enterprise.description || "",
        strategy: enterprise.strategy || "",
        aiGeneratedFields: enterprise.aiGeneratedFields || [],
        isDirty: false,
      };
    }
  }

  /**
   * Charger un brouillon sauvegardé
   */
  function loadFormDraft(): void {
    if (isCreateMode) {
      const draft = enterpriseService.loadFormDraft();
      if (draft) {
        formState = {
          ...formState,
          name: draft.name || "",
          sector: draft.sector || "",
          size: draft.size || "",
          revenue: draft?.revenue?.toString() || "",
          revenueCurrency: draft.revenueCurrency || "EUR",
          employeeCount: draft?.employeeCount?.toString() || "",
          headquarters: draft.headquarters || "",
          website: draft.website || "",
          description: draft.description || "",
          strategy: draft.strategy || "",
          isDirty: true,
        };
      }
    }
  }

  /**
   * Appliquer les données pré-remplies
   */
  function applyPrefilledData(): void {
    if (prefilledData && isCreateMode) {
      formState = {
        ...formState,
        name: prefilledData.name || "",
        sector: prefilledData.sector || "",
        size: prefilledData.size || "",
        revenue: prefilledData.revenue || "",
        employeeCount: prefilledData.employeeCount || "",
        website: prefilledData.website || "",
        description: prefilledData.description || "",
        strategy: prefilledData.strategy || "",
        headquarters: prefilledData.headquarters || "",
        aiGeneratedFields: prefilledData.aiGeneratedFields || [],
        aiNotFoundFields: prefilledData.aiNotFoundFields || [],
        isDirty: true,
      };
    }
  }

  /**
   * Sauvegarder le brouillon automatiquement
   */
  function saveFormDraft(): void {
    if (isCreateMode && formState.isDirty) {
      const draftData = createRequestFromForm();
      enterpriseService.saveFormDraft(draftData);
    }
  }

  /**
   * Gérer les changements de champs
   */
  function handleFieldChange(fieldName: string, value: string): void {
    // Type assertion pour les champs string
    if (
      fieldName in formState &&
      typeof formState[fieldName as keyof EnterpriseFormState] === "string"
    ) {
      (formState as any)[fieldName] = value;
      formState.isDirty = true;
    }

    // Nettoyer l'erreur du champ modifié
    const errorKey = fieldName as keyof EnterpriseFormErrors;
    if (formState.errors[errorKey]) {
      delete formState.errors[errorKey];
      formState.errors = { ...formState.errors };
    }

    // Retirer l'indicateur IA si le champ est modifié manuellement
    if (formState.aiGeneratedFields.includes(fieldName)) {
      formState.aiGeneratedFields = formState.aiGeneratedFields.filter(
        (f) => f !== fieldName,
      );
    }

    // Validation en temps réel
    const error = validateField(fieldName as keyof EnterpriseFormState, value);
    if (error) {
      formState.errors[errorKey] = error;
      formState.errors = { ...formState.errors };
    }

    // Sauvegarder le brouillon avec debounce
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(
      saveFormDraft,
      ENTERPRISE_FORM_CONSTANTS.FORM_SAVE_DEBOUNCE,
    );
  }

  let saveTimeout: NodeJS.Timeout;

  /**
   * Valider un champ individuel
   */
  function validateField(
    fieldName: keyof EnterpriseFormState,
    value: string,
  ): string | undefined {
    switch (fieldName) {
      case "name":
        if (!value.trim()) return $_("domains.enterprise.form.sections.general.fields.name.required");
        if (value.trim().length < 2)
          return $_("domains.enterprise.form.sections.general.fields.name.minLength");
        if (value.length > ENTERPRISE_FORM_CONSTANTS.MAX_NAME_LENGTH) {
          return $_("domains.enterprise.form.sections.general.fields.name.maxLength", { max: ENTERPRISE_FORM_CONSTANTS.MAX_NAME_LENGTH });
        }
        break;

      case "website":
        if (value && !ENTERPRISE_FORM_CONSTANTS.URL_PATTERN.test(value)) {
          return $_("domains.enterprise.form.sections.contact.fields.website.validation.url");
        }
        break;

      case "description":
        if (value.length > ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH) {
          return $_("domains.enterprise.form.sections.description.fields.description.maxLength", { max: ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH });
        }
        break;

      case "strategy":
        if (value.length > ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH) {
          return $_("domains.enterprise.form.sections.description.fields.strategy.maxLength", { max: ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH });
        }
        break;

      case "sector":
        if (value.length > ENTERPRISE_FORM_CONSTANTS.MAX_SECTOR_LENGTH) {
          return $_("domains.enterprise.form.sections.general.fields.sector.maxLength", { max: ENTERPRISE_FORM_CONSTANTS.MAX_SECTOR_LENGTH });
        }
        break;

      case "headquarters":
        if (value.length > ENTERPRISE_FORM_CONSTANTS.MAX_HEADQUARTERS_LENGTH) {
          return $_("domains.enterprise.form.sections.contact.fields.headquarters.maxLength", { max: ENTERPRISE_FORM_CONSTANTS.MAX_HEADQUARTERS_LENGTH });
        }
        break;

      case "revenue":
        if (value) {
          const numValue = parseFloat(value);
          if (isNaN(numValue) || numValue < 0) {
            return $_("domains.enterprise.form.sections.financial.fields.revenue.validation.positive");
          }
          if (numValue > ENTERPRISE_FORM_CONSTANTS.MAX_REVENUE) {
            return $_("domains.enterprise.form.sections.financial.fields.revenue.validation.max", { max: ENTERPRISE_FORM_CONSTANTS.MAX_REVENUE });
          }
        }
        break;

      case "employeeCount":
        if (value) {
          const numValue = parseInt(value);
          if (isNaN(numValue) || numValue < 1) {
            return $_("domains.enterprise.form.sections.financial.fields.employeeCount.validation.positive");
          }
          if (numValue > ENTERPRISE_FORM_CONSTANTS.MAX_EMPLOYEES) {
            return $_("domains.enterprise.form.sections.financial.fields.employeeCount.validation.max", { max: ENTERPRISE_FORM_CONSTANTS.MAX_EMPLOYEES });
          }
        }
        break;
    }
    return undefined;
  }

  /**
   * Valider tout le formulaire
   */
  function validateForm(): boolean {
    const errors: EnterpriseFormErrors = {};

    // Valider tous les champs
    const fieldsToValidate = [
      "name",
      "sector",
      "size",
      "revenue",
      "revenueCurrency",
      "employeeCount",
      "headquarters",
      "website",
      "description",
      "strategy",
    ];

    fieldsToValidate.forEach((key) => {
      const fieldName = key as keyof EnterpriseFormState;
      const value = formState[fieldName] as string;
      const error = validateField(fieldName, value);
      if (error) {
        const errorKey = key as keyof EnterpriseFormErrors;
        errors[errorKey] = error;
      }
    });

    formState.errors = errors;
    return Object.keys(errors).length === 0;
  }

  /**
   * Créer la requête à partir du formulaire
   */
  function createRequestFromForm():
    | CreateEnterpriseRequest
    | UpdateEnterpriseRequest {
    const baseData = {
      name: formState.name.trim(),
      sector: formState.sector.trim() || undefined,
      size: (formState.size as EnterpriseSize) || undefined,
      revenue: formState?.revenue ? parseFloat(formState.revenue) : undefined,
      revenueCurrency: formState.revenueCurrency || undefined,
      employeeCount: formState?.employeeCount
        ? parseInt(formState.employeeCount)
        : undefined,
      headquarters: formState.headquarters.trim() || undefined,
      website: formState.website.trim() || undefined,
      description: formState.description.trim() || undefined,
      strategy: formState?.strategy.trim() || undefined,
    };

    return baseData;
  }

  /**
   * Gérer la soumission du formulaire
   */
  async function handleSubmit(): Promise<void> {
    if (!canSubmit) return;

    formState.isSubmitting = true;
    formState.errors = {};

    try {
      // Valider le formulaire
      if (!validateForm()) {
        return;
      }

      // Créer la requête
      const requestData = createRequestFromForm();

      // Dispatcher l'événement
      dispatch("submit", requestData);

      // Nettoyer le brouillon en cas de succès
      if (isCreateMode) {
        enterpriseService.clearFormDraft();
      }
    } catch (error: any) {
      formState.errors.general = error.message || "Une erreur est survenue";
    } finally {
      formState.isSubmitting = false;
    }
  }

  /**
   * Gérer l'annulation
   */
  function handleCancel(): void {
    if (formState.isDirty) {
      const confirmCancel = confirm($_("domains.enterprise.confirmations.unsavedChanges"));
      if (!confirmCancel) return;
    }

    dispatch("cancel");
  }

  /**
   * Vérifier si un champ a été trouvé par l'IA (bleu)
   */
  function isFieldAIGenerated(fieldName: string): boolean {
    return (
      formState.showAIIndicators &&
      formState.aiGeneratedFields.includes(fieldName)
    );
  }

  /**
   * Vérifier si un champ n'a pas été trouvé par l'IA (jaune)
   */
  function isFieldAINotFound(fieldName: string): boolean {
    return (
      formState.showAIIndicators &&
      formState.aiNotFoundFields.includes(fieldName)
    );
  }

  /**
   * Vérifier si un champ a été sollicité par l'IA (trouvé ou non)
   */
  function isFieldAISolicited(fieldName: string): boolean {
    return isFieldAIGenerated(fieldName) || isFieldAINotFound(fieldName);
  }

  /**
   * Obtenir les classes CSS pour un champ
   */
  function getFieldClasses(fieldName: string, baseClasses = ""): string {
    let classes = baseClasses || "input input-bordered w-full";

    const errorKey = fieldName as keyof EnterpriseFormErrors;
    if (formState.errors[errorKey]) {
      classes += " input-error";
    } else if (isFieldAIGenerated(fieldName)) {
      classes += " input-info"; // Bleu pour champs trouvés
    } else if (isFieldAINotFound(fieldName)) {
      classes += " input-warning"; // Jaune pour champs non trouvés
    }

    return classes;
  }

  /**
   * Options de taille d'entreprise (valeurs numériques universelles)
   * Pas besoin de traductions car les nombres sont universels
   */
  $: sizeOptions = ENTERPRISE_SIZES;

  /**
   * Obtenir le label d'une taille d'entreprise (simplifié)
   */
  function getSizeLabel(size: EnterpriseSize): string {
    const sizeOption = ENTERPRISE_SIZES.find((s) => s.value === size);
    return sizeOption ? sizeOption.label : size;
  }

  /**
   * Obtenir la description d'une taille d'entreprise (simplifié)
   */
  function getSizeDescription(size: EnterpriseSize): string {
    const sizeOption = ENTERPRISE_SIZES.find((s) => s.value === size);
    return sizeOption ? sizeOption.description : "";
  }
</script>

<!-- Formulaire principal -->
<form on:submit|preventDefault={handleSubmit} class="space-y-6 {className}">
  <!-- Erreur générale -->
  {#if formState.errors.general}
    <div class="alert alert-error">
      <Icon name="x-circle" size="sm" />
      <span>{formState.errors.general}</span>
    </div>
  {/if}

  <!-- Section Informations générales -->
  <div class="card bg-base-100 shadow-sm">
    <div class="card-body">
      <h3 class="card-title text-lg mb-4">
        <Icon name="company" size="sm" className="text-primary" />
        {$_("domains.enterprise.form.sections.general.title")}
      </h3>

      <div class="space-y-4">
        <!-- Nom de l'entreprise -->
        <div class="form-control">
          <div class="flex items-center gap-2">
            <label
              class="input input-bordered flex items-center gap-2 flex-1 {formState
                .errors?.name
                ? 'input-error'
                : ''} {isFieldAIGenerated('name')
                ? 'input-info'
                : ''} {isFieldAINotFound('name') ? 'input-warning' : ''}"
            >
              <span class="label-text whitespace-nowrap min-w-48"
                >{$_("domains.enterprise.form.sections.general.fields.name.label")}</span
              >
              <input
                type="text"
                class="grow"
                placeholder={$_("domains.enterprise.form.sections.general.fields.name.placeholder")}
                bind:value={formState.name}
                on:input={(e: any) =>
                  handleFieldChange("name", e.currentTarget.value)}
                disabled={formState.isSubmitting || loading}
                required
              />
            </label>
            {#if isFieldAIGenerated("name")}
              <Icon name="lightbulb" size="xs" className="text-info" />
            {:else if isFieldAINotFound("name")}
              <Icon name="lightbulb" size="xs" className="text-warning" />
            {/if}
          </div>
          {#if formState.errors.name}
            <div class="label">
              <span class="label-text-alt text-error"
                >{formState.errors.name}</span
              >
            </div>
          {/if}
        </div>

        <!-- Secteur d'activité -->
        <div class="form-control">
          <div class="flex items-center gap-2">
            <label
              class="input input-bordered flex items-center gap-2 flex-1 {formState
                .errors?.sector
                ? 'input-error'
                : ''} {isFieldAIGenerated('sector')
                ? 'input-info'
                : ''} {isFieldAINotFound('sector') ? 'input-warning' : ''}"
            >
              <span class="label-text whitespace-nowrap min-w-48"
                >{$_("domains.enterprise.form.sections.general.fields.sector.label")}</span
              >
              <input
                type="text"
                class="grow"
                placeholder={$_("domains.enterprise.form.sections.general.fields.sector.placeholder")}
                bind:value={formState.sector}
                on:input={(e: any) =>
                  handleFieldChange("sector", e.currentTarget.value)}
                disabled={formState.isSubmitting || loading}
                list="sectors-list"
              />
            </label>
            {#if isFieldAIGenerated("sector")}
              <Icon name="lightbulb" size="xs" className="text-info" />
            {:else if isFieldAINotFound("sector")}
              <Icon name="lightbulb" size="xs" className="text-warning" />
            {/if}
          </div>
          <datalist id="sectors-list">
            {#each ENTERPRISE_SECTORS as sector}
              <option value={sector}></option>
            {/each}
          </datalist>
          {#if formState.errors.sector}
            <div class="label">
              <span class="label-text-alt text-error"
                >{formState.errors.sector}</span
              >
            </div>
          {/if}
        </div>

        <!-- Taille de l'entreprise -->
        <div class="form-control">
          <div class="flex items-center gap-2">
            <label
              class="select select-bordered flex-1 {formState.errors?.size
                ? 'select-error'
                : ''} {isFieldAIGenerated('size')
                ? 'select-info'
                : ''} {isFieldAINotFound('size') ? 'select-warning' : ''}"
            >
              <span class="label-text whitespace-nowrap min-w-48"
                >{$_("domains.enterprise.form.sections.general.fields.size.label")}</span
              >
              <select
                bind:value={formState.size}
                on:change={(e: any) =>
                  handleFieldChange("size", e.currentTarget.value)}
                disabled={formState.isSubmitting || loading}
              >
                <option value="">{$_("domains.enterprise.form.sections.general.fields.size.placeholder")}</option>
                {#each sizeOptions as option}
                  <option value={option.value} title={option.description}>
                    {option.label}
                  </option>
                {/each}
              </select>
            </label>
            {#if isFieldAIGenerated("size")}
              <Icon name="lightbulb" size="xs" className="text-info" />
            {:else if isFieldAINotFound("size")}
              <Icon name="lightbulb" size="xs" className="text-warning" />
            {/if}
          </div>
          {#if formState.errors.size}
            <div class="label">
              <span class="label-text-alt text-error"
                >{formState.errors.size}</span
              >
            </div>
          {/if}
        </div>
      </div>
    </div>
  </div>

  <!-- Section Données financières -->
  <div class="card bg-base-100 shadow-sm">
    <div class="card-body">
      <h3 class="card-title text-lg mb-4">
        <Icon name="chart-bar" size="sm" className="text-success" />
        {$_("domains.enterprise.form.sections.financial.title")}
      </h3>

      <div class="space-y-4">
        <!-- Chiffre d'affaires -->
        <div class="form-control">
          <div class="flex items-center gap-2">
            <div class="join flex-1">
              <label
                class="input input-bordered join-item flex items-center gap-2 flex-1 {formState
                  .errors?.revenue
                  ? 'input-error'
                  : ''} {isFieldAIGenerated('revenue')
                  ? 'input-info'
                  : ''} {isFieldAINotFound('revenue') ? 'input-warning' : ''}"
              >
                <span class="label-text whitespace-nowrap min-w-48"
                  >{$_("domains.enterprise.form.sections.financial.fields.revenue.label")}</span
                >
                <input
                  type="number"
                  class="grow"
                  placeholder={$_("domains.enterprise.form.sections.financial.fields.revenue.placeholder")}
                  min="0"
                  step="1000"
                  bind:value={formState.revenue}
                  on:input={(e: any) =>
                    handleFieldChange("revenue", e.currentTarget.value)}
                  disabled={formState.isSubmitting || loading}
                />
              </label>
              <select
                class="select select-bordered join-item w-20"
                bind:value={formState.revenueCurrency}
                on:change={(e: any) =>
                  handleFieldChange("revenueCurrency", e.currentTarget.value)}
                disabled={formState.isSubmitting || loading}
              >
                <option value="EUR">€</option>
                <option value="USD">$</option>
                <option value="GBP">£</option>
              </select>
            </div>
            {#if isFieldAIGenerated("revenue")}
              <Icon name="lightbulb" size="xs" className="text-info" />
            {:else if isFieldAINotFound("revenue")}
              <Icon name="lightbulb" size="xs" className="text-warning" />
            {/if}
          </div>
          {#if formState.errors.revenue}
            <div class="label">
              <span class="label-text-alt text-error"
                >{formState.errors.revenue}</span
              >
            </div>
          {/if}
        </div>

        <!-- Nombre d'employés -->
        <div class="form-control">
          <div class="flex items-center gap-2">
            <label
              class="input input-bordered flex items-center gap-2 flex-1 {formState
                .errors?.employeeCount
                ? 'input-error'
                : ''} {isFieldAIGenerated('employeeCount')
                ? 'input-info'
                : ''} {isFieldAINotFound('employeeCount')
                ? 'input-warning'
                : ''}"
            >
              <span class="label-text whitespace-nowrap min-w-48"
                >{$_("domains.enterprise.form.sections.financial.fields.employeeCount.label")}</span
              >
              <input
                type="number"
                class="grow"
                placeholder={$_("domains.enterprise.form.sections.financial.fields.employeeCount.placeholder")}
                min="1"
                step="1"
                bind:value={formState.employeeCount}
                on:input={(e: any) =>
                  handleFieldChange("employeeCount", e.currentTarget.value)}
                disabled={formState.isSubmitting || loading}
              />
            </label>
            {#if isFieldAIGenerated("employeeCount")}
              <Icon name="lightbulb" size="xs" className="text-info" />
            {:else if isFieldAINotFound("employeeCount")}
              <Icon name="lightbulb" size="xs" className="text-warning" />
            {/if}
          </div>
          {#if formState.errors.employeeCount}
            <div class="label">
              <span class="label-text-alt text-error"
                >{formState.errors.employeeCount}</span
              >
            </div>
          {/if}
        </div>
      </div>
    </div>
  </div>

  <!-- Section Contact et localisation -->
  <div class="card bg-base-100 shadow-sm">
    <div class="card-body">
      <h3 class="card-title text-lg mb-4">
        <Icon name="mail" size="sm" className="text-info" />
        {$_("domains.enterprise.form.sections.contact.title")}
      </h3>

      <div class="space-y-4">
        <!-- Siège social -->
        <div class="form-control">
          <div class="flex items-start gap-2">
            <label
              class="textarea textarea-bordered flex items-start gap-2 flex-1 {formState
                .errors?.headquarters
                ? 'textarea-error'
                : ''} {isFieldAIGenerated('headquarters')
                ? 'textarea-info'
                : ''} {isFieldAINotFound('headquarters')
                ? 'textarea-warning'
                : ''}"
            >
              <span class="label-text whitespace-nowrap min-w-48 mt-1"
                >{$_("domains.enterprise.form.sections.contact.fields.headquarters.label")}</span
              >
              <textarea
                class="grow resize-none"
                placeholder={$_("domains.enterprise.form.sections.contact.fields.headquarters.placeholder")}
                rows="2"
                bind:value={formState.headquarters}
                on:input={(e: any) =>
                  handleFieldChange("headquarters", e.currentTarget.value)}
                disabled={formState.isSubmitting || loading}
              ></textarea>
            </label>
            {#if isFieldAIGenerated("headquarters")}
              <Icon name="lightbulb" size="xs" className="text-info mt-3" />
            {:else if isFieldAINotFound("headquarters")}
              <Icon name="lightbulb" size="xs" className="text-warning mt-3" />
            {/if}
          </div>
          {#if formState.errors.headquarters}
            <div class="label">
              <span class="label-text-alt text-error"
                >{formState.errors.headquarters}</span
              >
            </div>
          {/if}
        </div>

        <!-- Site web -->
        <div class="form-control">
          <div class="flex items-center gap-2">
            <label
              class="input input-bordered flex items-center gap-2 flex-1 {formState
                .errors?.website
                ? 'input-error'
                : ''} {isFieldAIGenerated('website')
                ? 'input-info'
                : ''} {isFieldAINotFound('website') ? 'input-warning' : ''}"
            >
              <span class="label-text whitespace-nowrap min-w-48">{$_("domains.enterprise.form.sections.contact.fields.website.label")}</span
              >
              <input
                type="url"
                class="grow"
                placeholder={$_("domains.enterprise.form.sections.contact.fields.website.placeholder")}
                bind:value={formState.website}
                on:input={(e: any) =>
                  handleFieldChange("website", e.currentTarget.value)}
                disabled={formState.isSubmitting || loading}
              />
            </label>
            {#if isFieldAIGenerated("website")}
              <Icon name="lightbulb" size="xs" className="text-info" />
            {:else if isFieldAINotFound("website")}
              <Icon name="lightbulb" size="xs" className="text-warning" />
            {/if}
          </div>
          {#if formState.errors.website}
            <div class="label">
              <span class="label-text-alt text-error"
                >{formState.errors.website}</span
              >
            </div>
          {/if}
        </div>
      </div>
    </div>
  </div>

  <!-- Section Description et Stratégie -->
  <div class="card bg-base-100 shadow-sm">
    <div class="card-body">
      <h3 class="card-title text-lg mb-4">
        <Icon name="document" size="sm" className="text-warning" />
{$_("domains.enterprise.form.sections.description.title")}
      </h3>

      <div class="space-y-4">
        <!-- Description de l'entreprise -->
        <div class="form-control">
          <div class="flex items-start gap-2">
            <label
              class="textarea textarea-bordered flex items-start gap-2 flex-1 {formState
                .errors?.description
                ? 'textarea-error'
                : ''} {isFieldAIGenerated('description')
                ? 'textarea-info'
                : ''} {isFieldAINotFound('description')
                ? 'textarea-warning'
                : ''}"
            >
              <span class="label-text whitespace-nowrap min-w-48 mt-1"
                >{$_("domains.enterprise.form.sections.description.fields.description.label")}</span
              >
              <textarea
                class="grow resize-none"
                placeholder={$_("domains.enterprise.form.sections.description.fields.description.placeholder")}
                rows="3"
                maxlength={ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH}
                bind:value={formState.description}
                on:input={(e: any) =>
                  handleFieldChange("description", e.currentTarget.value)}
                disabled={formState.isSubmitting || loading}
              ></textarea>
            </label>
            {#if isFieldAIGenerated("description")}
              <Icon name="lightbulb" size="xs" className="text-info mt-3" />
            {:else if isFieldAINotFound("description")}
              <Icon name="lightbulb" size="xs" className="text-warning mt-3" />
            {/if}
          </div>
          <div class="label">
            <span class="label-text-alt">
              {translateCharacterCount(
                formState?.description?.length ?? 0, 
                ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH
              )}
            </span>
            {#if formState.errors.description}
              <span class="label-text-alt text-error"
                >{formState.errors.description}</span
              >
            {/if}
          </div>
        </div>

        <!-- Stratégie d'entreprise -->
        <div class="form-control">
          <div class="flex items-start gap-2">
            <label
              class="textarea textarea-bordered flex items-start gap-2 flex-1 {formState
                .errors?.strategy
                ? 'textarea-error'
                : ''} {isFieldAIGenerated('strategy')
                ? 'textarea-info'
                : ''} {isFieldAINotFound('strategy') ? 'textarea-warning' : ''}"
            >
              <span class="label-text whitespace-nowrap min-w-48 mt-1"
                >{$_("domains.enterprise.form.sections.description.fields.strategy.label")}</span
              >
              <textarea
                class="grow resize-none"
                placeholder={$_("domains.enterprise.form.sections.description.fields.strategy.placeholder")}
                rows="3"
                maxlength={ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH}
                bind:value={formState.strategy}
                on:input={(e: any) =>
                  handleFieldChange("strategy", e.currentTarget.value)}
                disabled={formState.isSubmitting || loading}
              ></textarea>
            </label>
            {#if isFieldAIGenerated("strategy")}
              <Icon name="lightbulb" size="xs" className="text-info mt-3" />
            {:else if isFieldAINotFound("strategy")}
              <Icon name="lightbulb" size="xs" className="text-warning mt-3" />
            {/if}
          </div>
          <div class="label">
            <span class="label-text-alt">
              {translateCharacterCount(
                formState?.strategy?.length ?? 0, 
                ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH
              )}
            </span>
            {#if formState.errors.strategy}
              <span class="label-text-alt text-error"
                >{formState.errors.strategy}</span
              >
            {/if}
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Actions du formulaire -->
  <div class="flex justify-end gap-3 pt-4">
    <button
      type="button"
      class="btn btn-ghost shadow-none"
      on:click={handleCancel}
      disabled={formState.isSubmitting || loading}
      aria-label={$_("domains.common.form.annuler")}
    >
      Annuler
    </button>

    <button
      type="submit"
      class="btn btn-primary shadow-none"
      disabled={!canSubmit}
      aria-label={isEditMode ? $_("domains.common.form.modifierLEntreprise") : $_("domains.common.form.crErLEntreprise")}
    >
      {#if formState.isSubmitting || loading}
        <LoadingSpinner size="sm" />
      {/if}
      {isEditMode ? $_("common.actions.edit") : $_("common.actions.create")}
    </button>
  </div>
</form>
