<!--
  Composant EnterpriseForm - Formulaire de création/modification d'entreprise
  
  Ce composant gère la saisie et la validation des informations d'entreprise
  avec intégration du pré-peuplement IA et validation côté client.
-->
<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import AIPopulateButton from './AIPopulateButton.svelte';
  import type {
    Enterprise,
    EnterpriseFormState,
    EnterpriseFormErrors,
    EnterpriseFormMode,
    CreateEnterpriseRequest,
    UpdateEnterpriseRequest,
    EnterpriseSize
  } from '$lib/types/enterprise.types';
  import {
    ENTERPRISE_SIZES,
    ENTERPRISE_SECTORS,
    ENTERPRISE_FORM_CONSTANTS
  } from '$lib/types/enterprise.types';
  import { enterpriseService } from '$lib/services/enterprise.service';
  import { enterpriseAIService } from '$lib/services/enterprise-ai.service';

  // Props
  export let mode: EnterpriseFormMode = 'create';
  export let enterprise: Enterprise | null = null;
  export let loading = false;
  export let className = '';

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    submit: CreateEnterpriseRequest | UpdateEnterpriseRequest;
    cancel: void;
    'ai-populate': { companyName: string; data: any };
  }>();

  // État du formulaire
  let formState: EnterpriseFormState = {
    name: '',
    sector: '',
    size: '',
    revenue: '',
    revenueCurrency: 'EUR',
    employeeCount: '',
    headquarters: '',
    website: '',
    description: '',
    isLoading: false,
    isSubmitting: false,
    isDirty: false,
    errors: {},
    aiPopulateLoading: false,
    aiGeneratedFields: [],
    showAIIndicators: true
  };

  // Variables réactives
  $: isEditMode = mode === 'edit';
  $: isCreateMode = mode === 'create';
  $: canSubmit = formState.name.trim().length >= 2 && !formState.isSubmitting && !loading;
  $: canUseAI = formState.name.trim().length >= 2 && !formState.aiPopulateLoading;

  // Initialisation du formulaire
  onMount(() => {
    initializeForm();
    loadFormDraft();
  });

  /**
   * Initialiser le formulaire avec les données existantes
   */
  function initializeForm(): void {
    if (enterprise && isEditMode) {
      formState = {
        ...formState,
        name: enterprise.name || '',
        sector: enterprise.sector || '',
        size: enterprise.size || '',
        revenue: enterprise.revenue?.toString() || '',
        revenueCurrency: enterprise.revenueCurrency || 'EUR',
        employeeCount: enterprise.employeeCount?.toString() || '',
        headquarters: enterprise.headquarters || '',
        website: enterprise.website || '',
        description: enterprise.description || '',
        aiGeneratedFields: enterprise.aiGeneratedFields || [],
        isDirty: false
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
          name: draft.name || '',
          sector: draft.sector || '',
          size: draft.size || '',
          revenue: draft.revenue?.toString() || '',
          revenueCurrency: draft.revenueCurrency || 'EUR',
          employeeCount: draft.employeeCount?.toString() || '',
          headquarters: draft.headquarters || '',
          website: draft.website || '',
          description: draft.description || '',
          isDirty: true
        };
      }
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
    if (fieldName in formState && typeof formState[fieldName as keyof EnterpriseFormState] === 'string') {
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
      formState.aiGeneratedFields = formState.aiGeneratedFields.filter(f => f !== fieldName);
    }

    // Validation en temps réel
    const error = validateField(fieldName as keyof EnterpriseFormState, value);
    if (error) {
      formState.errors[errorKey] = error;
      formState.errors = { ...formState.errors };
    }

    // Sauvegarder le brouillon avec debounce
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(saveFormDraft, ENTERPRISE_FORM_CONSTANTS.FORM_SAVE_DEBOUNCE);
  }

  let saveTimeout: NodeJS.Timeout;

  /**
   * Valider un champ individuel
   */
  function validateField(fieldName: keyof EnterpriseFormState, value: string): string | undefined {
    switch (fieldName) {
      case 'name':
        if (!value.trim()) return 'Le nom de l\'entreprise est obligatoire';
        if (value.trim().length < 2) return 'Le nom doit faire au moins 2 caractères';
        if (value.length > ENTERPRISE_FORM_CONSTANTS.MAX_NAME_LENGTH) {
          return `Le nom ne peut pas dépasser ${ENTERPRISE_FORM_CONSTANTS.MAX_NAME_LENGTH} caractères`;
        }
        break;

      case 'website':
        if (value && !ENTERPRISE_FORM_CONSTANTS.URL_PATTERN.test(value)) {
          return 'L\'URL doit commencer par http:// ou https://';
        }
        break;

      case 'description':
        if (value.length > ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH) {
          return `La description ne peut pas dépasser ${ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH} caractères`;
        }
        break;

      case 'sector':
        if (value.length > ENTERPRISE_FORM_CONSTANTS.MAX_SECTOR_LENGTH) {
          return `Le secteur ne peut pas dépasser ${ENTERPRISE_FORM_CONSTANTS.MAX_SECTOR_LENGTH} caractères`;
        }
        break;

      case 'headquarters':
        if (value.length > ENTERPRISE_FORM_CONSTANTS.MAX_HEADQUARTERS_LENGTH) {
          return `Le siège social ne peut pas dépasser ${ENTERPRISE_FORM_CONSTANTS.MAX_HEADQUARTERS_LENGTH} caractères`;
        }
        break;

      case 'revenue':
        if (value) {
          const numValue = parseFloat(value);
          if (isNaN(numValue) || numValue < 0) {
            return 'Le chiffre d\'affaires doit être un nombre positif';
          }
          if (numValue > ENTERPRISE_FORM_CONSTANTS.MAX_REVENUE) {
            return `Le chiffre d\'affaires ne peut pas dépasser ${ENTERPRISE_FORM_CONSTANTS.MAX_REVENUE}`;
          }
        }
        break;

      case 'employeeCount':
        if (value) {
          const numValue = parseInt(value);
          if (isNaN(numValue) || numValue < 1) {
            return 'Le nombre d\'employés doit être un nombre entier positif';
          }
          if (numValue > ENTERPRISE_FORM_CONSTANTS.MAX_EMPLOYEES) {
            return `Le nombre d\'employés ne peut pas dépasser ${ENTERPRISE_FORM_CONSTANTS.MAX_EMPLOYEES}`;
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
    const fieldsToValidate = ['name', 'sector', 'size', 'revenue', 'revenueCurrency', 'employeeCount', 'headquarters', 'website', 'description'];
    
    fieldsToValidate.forEach(key => {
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
  function createRequestFromForm(): CreateEnterpriseRequest | UpdateEnterpriseRequest {
    const baseData = {
      name: formState.name.trim(),
      sector: formState.sector.trim() || undefined,
      size: (formState.size as EnterpriseSize) || undefined,
      revenue: formState.revenue ? parseFloat(formState.revenue) : undefined,
      revenueCurrency: formState.revenueCurrency || undefined,
      employeeCount: formState.employeeCount ? parseInt(formState.employeeCount) : undefined,
      headquarters: formState.headquarters.trim() || undefined,
      website: formState.website.trim() || undefined,
      description: formState.description.trim() || undefined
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
      dispatch('submit', requestData);

      // Nettoyer le brouillon en cas de succès
      if (isCreateMode) {
        enterpriseService.clearFormDraft();
      }
    } catch (error: any) {
      formState.errors.general = error.message || 'Une erreur est survenue';
    } finally {
      formState.isSubmitting = false;
    }
  }

  /**
   * Gérer l'annulation
   */
  function handleCancel(): void {
    if (formState.isDirty) {
      const confirmCancel = confirm('Vous avez des modifications non sauvegardées. Voulez-vous vraiment annuler ?');
      if (!confirmCancel) return;
    }

    dispatch('cancel');
  }

  /**
   * Gérer le pré-peuplement IA
   */
  async function handleAIPopulate(): Promise<void> {
    if (!canUseAI) return;

    formState.aiPopulateLoading = true;
    formState.errors = {};

    try {
      const response = await enterpriseAIService.populateEnterpriseData(formState.name);

      if (response.success && response.data) {
        // Pré-remplir les champs avec les données IA
        const aiData = response.data;
        const fieldsPopulated: string[] = [];

        if (aiData.sector && !formState.sector) {
          formState.sector = aiData.sector;
          fieldsPopulated.push('sector');
        }

        if (aiData.size && !formState.size) {
          formState.size = aiData.size;
          fieldsPopulated.push('size');
        }

        if (aiData.description && !formState.description) {
          formState.description = aiData.description;
          fieldsPopulated.push('description');
        }

        if (aiData.website && !formState.website) {
          formState.website = aiData.website;
          fieldsPopulated.push('website');
        }

        if (aiData.estimatedRevenue && !formState.revenue) {
          formState.revenue = aiData.estimatedRevenue.toString();
          fieldsPopulated.push('revenue');
        }

        if (aiData.estimatedEmployees && !formState.employeeCount) {
          formState.employeeCount = aiData.estimatedEmployees.toString();
          fieldsPopulated.push('employeeCount');
        }

        // Marquer les champs comme générés par l'IA
        formState.aiGeneratedFields = [...formState.aiGeneratedFields, ...fieldsPopulated];
        formState.isDirty = true;

        // Dispatcher l'événement
        dispatch('ai-populate', { companyName: formState.name, data: aiData });
      } else {
        formState.errors.general = response.error || 'Aucune information trouvée pour cette entreprise';
      }
    } catch (error: any) {
      formState.errors.general = error.message || 'Erreur lors du pré-peuplement IA';
    } finally {
      formState.aiPopulateLoading = false;
    }
  }

  /**
   * Vérifier si un champ a été généré par l'IA
   */
  function isFieldAIGenerated(fieldName: string): boolean {
    return formState.showAIIndicators && formState.aiGeneratedFields.includes(fieldName);
  }

  /**
   * Obtenir les classes CSS pour un champ
   */
  function getFieldClasses(fieldName: string, baseClasses = ''): string {
    let classes = baseClasses || 'input input-bordered w-full';
    
    const errorKey = fieldName as keyof EnterpriseFormErrors;
    if (formState.errors[errorKey]) {
      classes += ' input-error';
    } else if (isFieldAIGenerated(fieldName)) {
      classes += ' border-blue-300 bg-blue-50';
    }
    
    return classes;
  }

  /**
   * Obtenir les options de taille d'entreprise
   */
  function getSizeOptions() {
    return ENTERPRISE_SIZES;
  }

  /**
   * Obtenir le label d'une taille d'entreprise
   */
  function getSizeLabel(size: EnterpriseSize): string {
    const labels: Record<EnterpriseSize, string> = {
      'TPE': 'Très Petite Entreprise (TPE)',
      'PME': 'Petite et Moyenne Entreprise (PME)',
      'ETI': 'Entreprise de Taille Intermédiaire (ETI)',
      'Grande Entreprise': 'Grande Entreprise'
    };
    return labels[size] || size;
  }

  /**
   * Obtenir la description d'une taille d'entreprise
   */
  function getSizeDescription(size: EnterpriseSize): string {
    const descriptions: Record<EnterpriseSize, string> = {
      'TPE': 'Moins de 10 salariés',
      'PME': '10 à 249 salariés',
      'ETI': '250 à 4999 salariés',
      'Grande Entreprise': '5000 salariés et plus'
    };
    return descriptions[size] || '';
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
        Informations générales
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- Nom de l'entreprise -->
        <div class="form-control md:col-span-2">
          <label class="label" for="enterprise-name">
            <span class="label-text font-medium">
              Nom de l'entreprise
              <span class="text-error">*</span>
            </span>
            {#if isFieldAIGenerated('name')}
              <span class="label-text-alt text-blue-600">
                <Icon name="lightbulb" size="xs" />
                Généré par IA
              </span>
            {/if}
          </label>
          <div class="flex gap-2">
            <input
              id="enterprise-name"
              type="text"
              class={getFieldClasses('name')}
              placeholder="Ex: Ma Super Entreprise"
              bind:value={formState.name}
              on:input={(e) => handleFieldChange('name', e.currentTarget.value)}
              disabled={formState.isSubmitting || loading}
              required
            />
            <AIPopulateButton
              companyName={formState.name}
              onPopulate={handleAIPopulate}
              loading={formState.aiPopulateLoading}
              disabled={!canUseAI}
            />
          </div>
          {#if formState.errors.name}
            <label class="label">
              <span class="label-text-alt text-error">{formState.errors.name}</span>
            </label>
          {/if}
        </div>

        <!-- Secteur d'activité -->
        <div class="form-control">
          <label class="label" for="enterprise-sector">
            <span class="label-text font-medium">Secteur d'activité</span>
            {#if isFieldAIGenerated('sector')}
              <span class="label-text-alt text-blue-600">
                <Icon name="lightbulb" size="xs" />
                Généré par IA
              </span>
            {/if}
          </label>
          <input
            id="enterprise-sector"
            type="text"
            class={getFieldClasses('sector')}
            placeholder="Ex: Technologies de l'information"
            bind:value={formState.sector}
            on:input={(e) => handleFieldChange('sector', e.currentTarget.value)}
            disabled={formState.isSubmitting || loading}
            list="sectors-list"
          />
          <datalist id="sectors-list">
            {#each ENTERPRISE_SECTORS as sector}
              <option value={sector}></option>
            {/each}
          </datalist>
          {#if formState.errors.sector}
            <label class="label">
              <span class="label-text-alt text-error">{formState.errors.sector}</span>
            </label>
          {/if}
        </div>

        <!-- Taille de l'entreprise -->
        <div class="form-control">
          <label class="label" for="enterprise-size">
            <span class="label-text font-medium">Taille de l'entreprise</span>
            {#if isFieldAIGenerated('size')}
              <span class="label-text-alt text-blue-600">
                <Icon name="lightbulb" size="xs" />
                Généré par IA
              </span>
            {/if}
          </label>
          <select
            id="enterprise-size"
            class={getFieldClasses('size', 'select select-bordered w-full')}
            bind:value={formState.size}
            on:change={(e) => handleFieldChange('size', e.currentTarget.value)}
            disabled={formState.isSubmitting || loading}
          >
            <option value="">Sélectionner une taille</option>
            {#each getSizeOptions() as option}
              <option value={option.value} title={option.description}>
                {option.label}
              </option>
            {/each}
          </select>
          {#if formState.errors.size}
            <label class="label">
              <span class="label-text-alt text-error">{formState.errors.size}</span>
            </label>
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
        Données financières
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- Chiffre d'affaires -->
        <div class="form-control">
          <label class="label" for="enterprise-revenue">
            <span class="label-text font-medium">Chiffre d'affaires annuel</span>
            {#if isFieldAIGenerated('revenue')}
              <span class="label-text-alt text-blue-600">
                <Icon name="lightbulb" size="xs" />
                Généré par IA
              </span>
            {/if}
          </label>
          <div class="join">
            <input
              id="enterprise-revenue"
              type="number"
              class={getFieldClasses('revenue', 'input input-bordered join-item flex-1')}
              placeholder="Ex: 1000000"
              min="0"
              step="1000"
              bind:value={formState.revenue}
              on:input={(e) => handleFieldChange('revenue', e.currentTarget.value)}
              disabled={formState.isSubmitting || loading}
            />
            <select
              class="select select-bordered join-item"
              bind:value={formState.revenueCurrency}
              on:change={(e) => handleFieldChange('revenueCurrency', e.currentTarget.value)}
              disabled={formState.isSubmitting || loading}
            >
              <option value="EUR">€</option>
              <option value="USD">$</option>
              <option value="GBP">£</option>
            </select>
          </div>
          {#if formState.errors.revenue}
            <label class="label">
              <span class="label-text-alt text-error">{formState.errors.revenue}</span>
            </label>
          {/if}
        </div>

        <!-- Nombre d'employés -->
        <div class="form-control">
          <label class="label" for="enterprise-employees">
            <span class="label-text font-medium">Nombre d'employés</span>
            {#if isFieldAIGenerated('employeeCount')}
              <span class="label-text-alt text-blue-600">
                <Icon name="lightbulb" size="xs" />
                Généré par IA
              </span>
            {/if}
          </label>
          <input
            id="enterprise-employees"
            type="number"
            class={getFieldClasses('employeeCount')}
            placeholder="Ex: 50"
            min="1"
            step="1"
            bind:value={formState.employeeCount}
            on:input={(e) => handleFieldChange('employeeCount', e.currentTarget.value)}
            disabled={formState.isSubmitting || loading}
          />
          {#if formState.errors.employeeCount}
            <label class="label">
              <span class="label-text-alt text-error">{formState.errors.employeeCount}</span>
            </label>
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
        Contact et localisation
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- Siège social -->
        <div class="form-control">
          <label class="label" for="enterprise-headquarters">
            <span class="label-text font-medium">Siège social</span>
            {#if isFieldAIGenerated('headquarters')}
              <span class="label-text-alt text-blue-600">
                <Icon name="lightbulb" size="xs" />
                Généré par IA
              </span>
            {/if}
          </label>
          <textarea
            id="enterprise-headquarters"
            class={getFieldClasses('headquarters', 'textarea textarea-bordered')}
            placeholder="Ex: 123 Rue de la Paix, 75001 Paris, France"
            rows="2"
            bind:value={formState.headquarters}
            on:input={(e) => handleFieldChange('headquarters', e.currentTarget.value)}
            disabled={formState.isSubmitting || loading}
          ></textarea>
          {#if formState.errors.headquarters}
            <label class="label">
              <span class="label-text-alt text-error">{formState.errors.headquarters}</span>
            </label>
          {/if}
        </div>

        <!-- Site web -->
        <div class="form-control">
          <label class="label" for="enterprise-website">
            <span class="label-text font-medium">Site web</span>
            {#if isFieldAIGenerated('website')}
              <span class="label-text-alt text-blue-600">
                <Icon name="lightbulb" size="xs" />
                Généré par IA
              </span>
            {/if}
          </label>
          <input
            id="enterprise-website"
            type="url"
            class={getFieldClasses('website')}
            placeholder="https://www.monentreprise.com"
            bind:value={formState.website}
            on:input={(e) => handleFieldChange('website', e.currentTarget.value)}
            disabled={formState.isSubmitting || loading}
          />
          {#if formState.errors.website}
            <label class="label">
              <span class="label-text-alt text-error">{formState.errors.website}</span>
            </label>
          {/if}
        </div>
      </div>
    </div>
  </div>

  <!-- Section Description -->
  <div class="card bg-base-100 shadow-sm">
    <div class="card-body">
      <h3 class="card-title text-lg mb-4">
        <Icon name="document" size="sm" className="text-warning" />
        Description
      </h3>

      <div class="form-control">
        <label class="label" for="enterprise-description">
          <span class="label-text font-medium">Description de l'entreprise</span>
          {#if isFieldAIGenerated('description')}
            <span class="label-text-alt text-blue-600">
              <Icon name="lightbulb" size="xs" />
              Généré par IA
            </span>
          {/if}
        </label>
        <textarea
          id="enterprise-description"
          class={getFieldClasses('description', 'textarea textarea-bordered')}
          placeholder="Décrivez votre entreprise, ses activités, sa mission..."
          rows="4"
          maxlength={ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH}
          bind:value={formState.description}
          on:input={(e) => handleFieldChange('description', e.currentTarget.value)}
          disabled={formState.isSubmitting || loading}
        ></textarea>
        <label class="label">
          <span class="label-text-alt">
            {formState.description.length} / {ENTERPRISE_FORM_CONSTANTS.MAX_DESCRIPTION_LENGTH} caractères
          </span>
          {#if formState.errors.description}
            <span class="label-text-alt text-error">{formState.errors.description}</span>
          {/if}
        </label>
      </div>
    </div>
  </div>

  <!-- Actions du formulaire -->
  <div class="flex justify-end gap-3 pt-4">
    <button
      type="button"
      class="btn btn-ghost"
      on:click={handleCancel}
      disabled={formState.isSubmitting || loading}
    >
      <Icon name="x" size="sm" />
      Annuler
    </button>

    <button
      type="submit"
      class="btn btn-primary"
      disabled={!canSubmit}
    >
      {#if formState.isSubmitting || loading}
        <LoadingSpinner size="sm" />
      {:else}
        <Icon name="save" size="sm" />
      {/if}
      {isEditMode ? 'Mettre à jour' : 'Créer l\'entreprise'}
    </button>
  </div>
</form>