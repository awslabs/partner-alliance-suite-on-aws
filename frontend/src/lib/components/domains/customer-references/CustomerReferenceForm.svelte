<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type {
    CustomerReference,
    CreateCustomerReferenceRequest,
    UpdateCustomerReferenceRequest,
    CustomerReferenceStatus,
  } from "$lib/types/domains.types";
  import { _ } from "$lib/i18n";
  import { t } from "$lib/i18n";
  import { get } from "svelte/store";

  // Helper function to get translation
  const getTranslation = (key: string) => get(t)(key);

  const dispatch = createEventDispatcher();

  // Props
  export let reference: CustomerReference | null = null;
  export let loading: boolean = false;
  export let error: string | null = null;
  export let showActions: boolean = true;

  // Form data
  let formData: CreateCustomerReferenceRequest = {
    clientName: reference?.clientName || "",
    projectName: reference?.projectName || "",
    description: reference?.description || "",
    industry: reference?.industry || "",
    region: reference?.region || "",
    services: reference?.services || [],
    outcomes: reference?.outcomes || [],
    testimonial: reference?.testimonial || "",
    contactPerson: reference?.contactPerson || {
      name: "",
      title: "",
      email: "",
      phone: "",
    },
    status: reference?.status || "active",
    isPublic: reference?.isPublic || true,
    publishedDate: reference?.publishedDate || "",
    tags: reference?.tags || [],
    logoUrl: reference?.logoUrl || "",
    caseStudyUrl: reference?.caseStudyUrl || "",
  };

  // Validation errors
  let validationErrors: Record<string, string> = {};

  // AWS Services options (could be fetched from API)
  const awsServicesOptions = [
    "EC2",
    "S3",
    "RDS",
    "Lambda",
    "API Gateway",
    "CloudFront",
    "Route 53",
    "VPC",
    "IAM",
    "CloudWatch",
    "CloudFormation",
    "ECS",
    "EKS",
    "DynamoDB",
    "SQS",
    "SNS",
    "SES",
    "Cognito",
    "ElastiCache",
    "Redshift",
    "EMR",
    "Kinesis",
    "Glue",
    "Athena",
    "QuickSight",
    "SageMaker",
    "Rekognition",
    "Comprehend",
    "Translate",
    "Polly",
    "Lex",
    "Connect",
  ];

  // Industry options
  const industryOptions = [
    {
      value: "technology",
      label: $_("domains.customerReferences.industries.technology"),
    },
    {
      value: "finance",
      label: $_("domains.customerReferences.industries.finance"),
    },
    {
      value: "healthcare",
      label: $_("domains.customerReferences.industries.healthcare"),
    },
    {
      value: "ecommerce",
      label: $_("domains.customerReferences.industries.ecommerce"),
    },
    {
      value: "education",
      label: $_("domains.customerReferences.industries.education"),
    },
    {
      value: "media",
      label: $_("domains.customerReferences.industries.media"),
    },
    {
      value: "automotive",
      label: $_("domains.customerReferences.industries.automotive"),
    },
    {
      value: "energy",
      label: $_("domains.customerReferences.industries.energy"),
    },
    {
      value: "telecommunications",
      label: $_("domains.customerReferences.industries.telecommunications"),
    },
    {
      value: "government",
      label: $_("domains.customerReferences.industries.government"),
    },
    {
      value: "retail",
      label: $_("domains.customerReferences.industries.retail"),
    },
    {
      value: "manufacturing",
      label: $_("domains.customerReferences.industries.manufacturing"),
    },
    {
      value: "realEstate",
      label: $_("domains.customerReferences.industries.realEstate"),
    },
    {
      value: "transport",
      label: $_("domains.customerReferences.industries.transport"),
    },
    {
      value: "agriculture",
      label: $_("domains.customerReferences.industries.agriculture"),
    },
    {
      value: "other",
      label: $_("domains.customerReferences.industries.other"),
    },
  ];

  // Status options
  const statusOptions: { value: CustomerReferenceStatus; label: string }[] = [
    { value: "active", label: $_("domains.customerReferences.status.active") },
    {
      value: "inactive",
      label: $_("domains.customerReferences.status.inactive"),
    },
    {
      value: "pending",
      label: $_("domains.customerReferences.status.pending"),
    },
    {
      value: "archived",
      label: $_("domains.customerReferences.status.archived"),
    },
  ];

  let selectedAwsServices: string[] = [...formData.services];
  let newAwsService = "";

  // Variables pour gérer les champs texte qui doivent être convertis en tableaux
  let outcomesText = formData.outcomes.join("\n");
  let tagsText = formData.tags.join(", ");

  const validateForm = (): boolean => {
    validationErrors = {};

    // Required fields
    if (!formData.clientName.trim()) {
      validationErrors.clientName = $_(
        "domains.customerReferences.form.validation.clientNameRequired",
      );
    }

    if (!formData.projectName.trim()) {
      validationErrors.projectName = $_(
        "domains.customerReferences.form.validation.projectNameRequired",
      );
    }

    if (!formData.description.trim()) {
      validationErrors.description = $_(
        "domains.customerReferences.form.validation.descriptionRequired",
      );
    } else if (formData.description.trim().length < 10) {
      validationErrors.description = $_(
        "domains.customerReferences.form.validation.descriptionMinLength",
      );
    } else if (formData.description.trim().length > 2000) {
      validationErrors.description = $_(
        "domains.customerReferences.form.validation.descriptionMaxLength",
      );
    }

    if (!formData.industry.trim()) {
      validationErrors.industry = $_(
        "domains.customerReferences.form.validation.industryRequired",
      );
    }

    if (!formData.region.trim()) {
      validationErrors.region = $_(
        "domains.customerReferences.form.validation.regionRequired",
      );
    }

    if (!formData.status) {
      validationErrors.status = $_(
        "domains.customerReferences.form.validation.statusRequired",
      );
    }

    if (selectedAwsServices.length === 0) {
      validationErrors.services = $_(
        "domains.customerReferences.form.validation.servicesRequired",
      );
    }

    // Validation des outcomes
    const outcomes = outcomesText
      .split("\n")
      .map((line: any) => line.trim())
      .filter((line: any) => line.length > 0);

    if (outcomes.length === 0) {
      validationErrors.outcomes = $_(
        "domains.customerReferences.form.validation.outcomesRequired",
      );
    }

    // Optional validations
    if (formData.logoUrl && !isValidUrl(formData.logoUrl)) {
      validationErrors.logoUrl = $_(
        "domains.customerReferences.form.validation.logoUrlInvalid",
      );
    }

    if (formData.caseStudyUrl && !isValidUrl(formData.caseStudyUrl)) {
      validationErrors.caseStudyUrl = $_(
        "domains.customerReferences.form.validation.caseStudyUrlInvalid",
      );
    }

    // Validation du contact (si fourni)
    if (formData.contactPerson && formData.contactPerson.name.trim()) {
      if (!formData.contactPerson.email.trim()) {
        validationErrors.contactEmail = $_(
          "domains.customerReferences.form.validation.contactEmailRequired",
        );
      } else if (!isValidEmail(formData.contactPerson.email)) {
        validationErrors.contactEmail = $_(
          "domains.customerReferences.form.validation.contactEmailInvalid",
        );
      }

      if (!formData.contactPerson.title.trim()) {
        validationErrors.contactTitle = $_(
          "domains.customerReferences.form.validation.contactTitleRequired",
        );
      }
    }

    return Object.keys(validationErrors).length === 0;
  };

  const isValidUrl = (url: string): boolean => {
    try {
      new URL(url);
      return true;
    } catch (error) {
      return false;
    }
  };

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = () => {
    // Convertir les textes en tableaux
    formData.services = selectedAwsServices;
    formData.outcomes = outcomesText
      .split("\n")
      .map((line: any) => line.trim())
      .filter((line: any) => line.length > 0);
    formData.tags = tagsText
      .split(",")
      .map((tag: any) => tag.trim())
      .filter((tag: any) => tag.length > 0);

    // Nettoyer les données de contact si elles sont vides
    if (formData.contactPerson && !formData.contactPerson.name.trim()) {
      formData.contactPerson = undefined;
    }

    if (validateForm()) {
      if (reference) {
        // Update mode
        const updateData: UpdateCustomerReferenceRequest = {
          ...formData,
          id: reference.id,
        };
        dispatch("update", { id: reference.id, data: updateData });
      } else {
        // Create mode
        dispatch("create", formData);
      }
    }
  };

  const handleCancel = () => {
    dispatch("cancel");
  };

  // Expose a method to submit the form externally
  export const submitForm = () => {
    handleSubmit();
  };

  const addAwsService = () => {
    if (
      newAwsService.trim() &&
      !selectedAwsServices.includes(newAwsService.trim())
    ) {
      selectedAwsServices = [...selectedAwsServices, newAwsService.trim()];
      newAwsService = "";
    }
  };

  const removeAwsService = (service: string) => {
    selectedAwsServices = selectedAwsServices.filter((s: any) => s !== service);
  };

  const toggleAwsService = (service: string) => {
    if (selectedAwsServices.includes(service)) {
      removeAwsService(service);
    } else {
      selectedAwsServices = [...selectedAwsServices, service];
    }
  };
</script>

<form on:submit|preventDefault={handleSubmit} class="mx-auto w-md">
  <!-- Informations de l'entreprise -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">
        {$_("domains.customerReferences.form.sections.companyInfo")}
      </h3>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64"
            >{$_("domains.customerReferences.fields.clientName")}*</span
          >
          <input
            id="clientName"
            type="text"
            class:input-error={validationErrors.clientName}
            bind:value={formData.clientName}
            placeholder={$_(
              "domains.customerReferences.form.placeholders.clientName",
            )}
          />
        </label>
        {#if validationErrors.clientName}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.clientName}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64"
            >{$_("domains.customerReferences.fields.industry")} *</span
          >
          <select
            id="industry"
            class:select-error={validationErrors.industry}
            bind:value={formData.industry}
          >
            <option value=""
              >{$_(
                "domains.customerReferences.form.labels.selectIndustry",
              )}</option
            >
            {#each industryOptions as industry}
              <option value={industry.value}>{industry.label}</option>
            {/each}
          </select>
        </label>
        {#if validationErrors.industry}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.industry}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64"
            >{$_("domains.customerReferences.fields.logoUrl")}</span
          >
          <input
            id="logoUrl"
            type="url"
            class:input-error={validationErrors.logoUrl}
            bind:value={formData.logoUrl}
            placeholder={$_(
              "domains.customerReferences.form.placeholders.logoUrl",
            )}
          />
        </label>
        {#if validationErrors.logoUrl}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.logoUrl}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64"
            >{$_("domains.customerReferences.fields.caseStudyUrl")}</span
          >
          <input
            id="caseStudyUrl"
            type="url"
            class:input-error={validationErrors.caseStudyUrl}
            bind:value={formData.caseStudyUrl}
            placeholder={$_(
              "domains.customerReferences.form.placeholders.caseStudyUrl",
            )}
          />
        </label>
        {#if validationErrors.caseStudyUrl}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.caseStudyUrl}
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- Informations de contact -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">
        {$_("domains.customerReferences.form.sections.contactInfo")}
      </h3>
      <p class="text-sm text-gray-600 mb-4">
        {$_("domains.customerReferences.form.labels.contactOptional")}
      </p>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">Nom complet</span>
          <input
            id="contactName"
            type="text"
            bind:value={formData.contactPerson!.name}
            placeholder={$_("domains.customerReferences.form.exJeanDupont")}
          />
        </label>
      </div>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">Titre/Poste</span>
          <input
            id="contactTitle"
            type="text"
            class:input-error={validationErrors.contactTitle}
            bind:value={formData.contactPerson!.title}
            placeholder={$_("domains.customerReferences.form.exCtoItDirectorChefDePro")}
          />
        </label>
        {#if validationErrors.contactTitle}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.contactTitle}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">Email</span>
          <input
            id="contactEmail"
            type="email"
            class:input-error={validationErrors.contactEmail}
            bind:value={formData.contactPerson!.email}
            placeholder={$_("domains.customerReferences.form.exJeanDupontEntrepriseCom")}
          />
        </label>
        {#if validationErrors.contactEmail}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.contactEmail}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">Téléphone</span>
          <input
            id="contactPhone"
            type="tel"
            bind:value={formData.contactPerson!.phone}
            placeholder={$_("domains.customerReferences.form.ex_33_1_23_45_67_89")}
          />
        </label>
      </div>
    </div>
  </div>

  <!-- Informations du projet -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Informations du projet</h3>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">Nom du projet *</span>
          <input
            id="projectName"
            type="text"
            class:input-error={validationErrors.projectName}
            bind:value={formData.projectName}
            placeholder={$_("domains.customerReferences.form.exMigrationVersAws")}
          />
        </label>
        {#if validationErrors.projectName}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.projectName}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64"> Région * </span>
          <select
            id="region"
            class:select-error={validationErrors.region}
            bind:value={formData.region}
          >
            <option value="">Sélectionnez une région</option>
            <option value="North America">Amérique du Nord</option>
            <option value="Europe">Europe</option>
            <option value="Asia Pacific">Asie-Pacifique</option>
            <option value="Latin America">Amérique Latine</option>
            <option value="Middle East">Moyen-Orient</option>
            <option value="Africa">Afrique</option>
            <option value="Global">Global</option>
          </select>
        </label>
        {#if validationErrors.region}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            <span class="form-error">{validationErrors.region}</span>
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64"> Statut * </span>
          <select
            id="status"
            class:select-error={validationErrors.status}
            bind:value={formData.status}
          >
            <option value="">Sélectionnez un statut</option>
            {#each statusOptions as statusOption}
              <option value={statusOption.value}>{statusOption.label}</option>
            {/each}
          </select>
        </label>
        {#if validationErrors.status}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            <span class="form-error">{validationErrors.status}</span>
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- Description du projet -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Description du projet</h3>

      <div class="mt-2">
        <textarea
          id="description"
          class="textarea textarea-bordered w-full"
          class:textarea-error={validationErrors.description}
          bind:value={formData.description}
          placeholder={getTranslation(
            "common.decrivezLeProjetEtLesSolutionsMisesEnPlaceMinimum10Caracteres",
          )}
          rows="7"
          maxlength="2000"
        ></textarea>

        <div class="flex justify-between items-center mb-2">
          <span class="text-sm text-gray-500">
            {formData.description.length}/2000 caractères
            {#if formData.description.length < 10}
              <span class="text-orange-500">(minimum 10)</span>
            {/if}
          </span>
        </div>

        {#if validationErrors.description}
          <div role="alert" class="mt-2 alert alert-soft alert-error">
            <span class="form-error">{validationErrors.description}</span>
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <textarea
          id="testimonial"
          class="textarea textarea-bordered w-full"
          bind:value={formData.testimonial}
          placeholder={getTranslation("common.temoignageOuCitationDuClient")}
          rows="7"
        ></textarea>
      </div>

      <div class="mt-2">
        <label for="outcomes" class="label">
          <span class="label-text">Résultats obtenus *</span>
          <span class="label-text-alt">Un résultat par ligne</span>
        </label>
        <textarea
          id="outcomes"
          class="textarea textarea-bordered w-full"
          bind:value={outcomesText}
          placeholder={getTranslation(
            "common.exReductionDesCoutsDe3010AmeliorationDesPerformancesDe5010MigrationReussieEn3Mois",
          )}
          rows="7"
        ></textarea>
        {#if validationErrors.outcomes}
          <div role="alert" class="mt-2 alert alert-soft alert-error">
            <span>{validationErrors.outcomes}</span>
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label for="tags" class="label">
          <span class="label-text">Tags</span>
          <span class="label-text-alt">Séparez par des virgules</span>
        </label>
        <input
          id="tags"
          type="text"
          class="input input-bordered w-full"
          bind:value={tagsText}
          placeholder={$_("domains.customerReferences.form.exMigrationCloudAwsModerni")}
        />
      </div>

      <div class="mt-2">
        <label class="form-label">
          <input
            type="checkbox"
            class="checkbox checkbox-primary mr-2"
            bind:checked={formData.isPublic}
          />
          Référence publique (visible dans les études de cas)
        </label>
      </div>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">Date de publication</span>
          <input
            id={getTranslation("forms.publisheddate")}
            type="date"
            bind:value={formData.publishedDate}
            placeholder={getTranslation("forms.dateDePublicationDeLaReference")}
          />
        </label>
        <div class="text-sm text-gray-500 mt-1">
          Date à laquelle cette référence a été ou sera publiée (optionnel)
        </div>
      </div>
    </div>
  </div>

  <!-- Services AWS -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Services AWS utilisés *</h3>

      {#if validationErrors.services}
        <div role="alert" class="mt-4 alert alert-soft alert-error">
          <span>{validationErrors.services}</span>
        </div>
      {/if}

      <!-- Services sélectionnés -->
      {#if selectedAwsServices.length > 0}
        <div>
          <h4 class="mb-2">Services sélectionnés:</h4>
          <div class="mb-2">
            {#each selectedAwsServices as service}
              <div class="badge badge-primary badge-lg m-1">
                {service}
                <button
                  type="button"
                  class="btn btn-ghost btn-xs ml-1"
                  on:click={() => removeAwsService(service)}
                  aria-label={$_("domains.customerReferences.form.supprimerService")}
                >
                  ×
                </button>
              </div>
            {/each}
          </div>
        </div>
      {/if}

      <!-- Ajouter un service personnalisé -->
      <div class="join w-full">
        <label class="input validator join-item">
          <input
            type="text"
            bind:value={newAwsService}
            placeholder={$_("domains.customerReferences.form.ajouterUnServiceAws")}
            on:keydown={(e: any) => e.key === "Enter" && addAwsService()}
          />
        </label>
        <button
          type="button"
          class="btn btn-outline join-item"
          on:click={addAwsService}
          disabled={!newAwsService.trim()}
          aria-label={$_("domains.customerReferences.form.ajouterLeServiceAws")}
        >
          Ajouter
        </button>
      </div>

      <!-- Services prédéfinis -->

      <div class="flex flex-wrap items-stretch mt-4">
        {#each awsServicesOptions as service}
          <div class="basis-1/3 h-12">
            <label>
              <input
                type="checkbox"
                class="checkbox checkbox-sm mr-2"
                checked={selectedAwsServices.includes(service)}
                on:change={() => toggleAwsService(service)}
              />
              <span class="service-name">{service}</span>
            </label>
          </div>
        {/each}
      </div>
    </div>

    <!-- Messages d'erreur globaux -->
    {#if error}
      <div role="alert" class="mt-4 alert alert-soft alert-error">
        {error}
      </div>
    {/if}
  </div>

  <!-- Actions (conditionally shown) -->
  {#if showActions}
    <div class="flex justify-end">
      <button
        type="button"
        class="btn btn-outline mx-2"
        on:click={handleCancel}
        disabled={loading}
        aria-label={$_("domains.customerReferences.form.actions.cancel")}
      >
        {$_("domains.customerReferences.form.actions.cancel")}
      </button>
      <button
        type="submit"
        class="btn btn-primary"
        disabled={loading}
        aria-label={reference
          ? $_("domains.customerReferences.form.actions.update")
          : $_("domains.customerReferences.form.actions.create")}
      >
        {#if loading}
          <span class="loading loading-spinner loading-sm"></span>
        {/if}
        {reference
          ? $_("domains.customerReferences.form.actions.update")
          : $_("domains.customerReferences.form.actions.create")}
      </button>
    </div>
  {/if}
</form>
