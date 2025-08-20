<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type {
    CustomerReference,
    CreateCustomerReferenceRequest,
    UpdateCustomerReferenceRequest,
    CustomerReferenceStatus,
  } from "$lib/types/domains.types";

  const dispatch = createEventDispatcher();

  // Props
  export let reference: CustomerReference | null = null;
  export let loading = false;
  export let error: string | null = null;
  export let showActions = true;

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
      phone: ""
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
    "Technologie",
    "Finance",
    "Santé",
    "E-commerce",
    "Éducation",
    "Média",
    "Automobile",
    "Énergie",
    "Télécommunications",
    "Gouvernement",
    "Retail",
    "Manufacturing",
    "Immobilier",
    "Transport",
    "Agriculture",
    "Autre",
  ];

  // Status options
  const statusOptions: { value: CustomerReferenceStatus; label: string }[] = [
    { value: "active", label: "Actif" },
    { value: "inactive", label: "Inactif" },
    { value: "pending", label: "En attente" },
    { value: "archived", label: "Archivé" },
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
      validationErrors.clientName = "Le nom du client est requis";
    }

    if (!formData.projectName.trim()) {
      validationErrors.projectName = "Le nom du projet est requis";
    }

    if (!formData.description.trim()) {
      validationErrors.description = "La description du projet est requise";
    } else if (formData.description.trim().length < 10) {
      validationErrors.description =
        "La description doit contenir au moins 10 caractères";
    } else if (formData.description.trim().length > 2000) {
      validationErrors.description =
        "La description ne peut pas dépasser 2000 caractères";
    }

    if (!formData.industry.trim()) {
      validationErrors.industry = "L'industrie est requise";
    }

    if (!formData.region.trim()) {
      validationErrors.region = "La région est requise";
    }

    if (!formData.status) {
      validationErrors.status = "Le statut est requis";
    }

    if (selectedAwsServices.length === 0) {
      validationErrors.services =
        "Au moins un service AWS doit être sélectionné";
    }

    // Validation des outcomes
    const outcomes = outcomesText
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (outcomes.length === 0) {
      validationErrors.outcomes = "Au moins un résultat doit être spécifié";
    }

    // Optional validations
    if (formData.logoUrl && !isValidUrl(formData.logoUrl)) {
      validationErrors.logoUrl = "URL du logo invalide";
    }

    if (formData.caseStudyUrl && !isValidUrl(formData.caseStudyUrl)) {
      validationErrors.caseStudyUrl = "URL de l'étude de cas invalide";
    }

    // Validation du contact (si fourni)
    if (formData.contactPerson && formData.contactPerson.name.trim()) {
      if (!formData.contactPerson.email.trim()) {
        validationErrors.contactEmail = "L'email du contact est requis";
      } else if (!isValidEmail(formData.contactPerson.email)) {
        validationErrors.contactEmail = "Format d'email invalide";
      }
      
      if (!formData.contactPerson.title.trim()) {
        validationErrors.contactTitle = "Le titre du contact est requis";
      }
    }

    return Object.keys(validationErrors).length === 0;
  };

  const isValidUrl = (url: string): boolean => {
    try {
      new URL(url);
      return true;
    } catch {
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
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    formData.tags = tagsText
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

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
    selectedAwsServices = selectedAwsServices.filter((s) => s !== service);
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
      <h3 class="card-title">Informations de l'entreprise</h3>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">Nom du client*</span>
          <input
            id="clientName"
            type="text"
            class:input-error={validationErrors.clientName}
            bind:value={formData.clientName}
            placeholder="Ex: Acme Corporation"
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
          <span class="label w-64"> Industrie *</span>
          <select
            id="industry"
            class:select-error={validationErrors.industry}
            bind:value={formData.industry}
          >
            <option value="">Sélectionnez une industrie</option>
            {#each industryOptions as industry}
              <option value={industry}>{industry}</option>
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
          <span class="label w-64">URL du Logo</span>
          <input
            id="logoUrl"
            type="url"
            class:input-error={validationErrors.logoUrl}
            bind:value={formData.logoUrl}
            placeholder="https://example.com/logo.png"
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
          <span class="label w-64"> URL de l'étude de cas </span>
          <input
            id="caseStudyUrl"
            type="url"
            class:input-error={validationErrors.caseStudyUrl}
            bind:value={formData.caseStudyUrl}
            placeholder="https://example.com/case-study"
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
      <h3 class="card-title">Informations de contact</h3>
      <p class="text-sm text-gray-600 mb-4">
        Contact référent chez le client (optionnel)
      </p>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">Nom complet</span>
          <input
            id="contactName"
            type="text"
            bind:value={formData.contactPerson!.name}
            placeholder="Ex: Jean Dupont"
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
            placeholder="Ex: CTO, IT Director, Chef de projet"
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
            placeholder="Ex: jean.dupont@entreprise.com"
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
            placeholder="Ex: +33 1 23 45 67 89"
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
            placeholder="Ex: Migration vers AWS"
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
          placeholder="Décrivez le projet et les solutions mises en place... (minimum 10 caractères)"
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
          placeholder="Témoignage ou citation du client..."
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
          placeholder="Ex: Réduction des coûts de 30%&#10;Amélioration des performances de 50%&#10;Migration réussie en 3 mois"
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
          placeholder="Ex: migration, cloud, aws, modernisation"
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
            id="publishedDate"
            type="date"
            bind:value={formData.publishedDate}
            placeholder="Date de publication de la référence"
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
            placeholder="Ajouter un service AWS..."
            on:keydown={(e) => e.key === "Enter" && addAwsService()}
          />
        </label>
        <button
          type="button"
          class="btn btn-outline join-item"
          on:click={addAwsService}
          disabled={!newAwsService.trim()}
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
      >
        Annuler
      </button>
      <button type="submit" class="btn btn-primary" disabled={loading}>
        {#if loading}
          <span class="loading loading-spinner loading-sm"></span>
        {/if}
        {reference ? "Mettre à jour" : "Créer"} la référence
      </button>
    </div>
  {/if}
</form>
