<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";
  import type {
    PackagedOffering,
    CreatePackagedOfferingRequest,
    UpdatePackagedOfferingRequest,
    PackagedOfferingStatus,
    CustomerReference,
  } from "$lib/types/domains.types";
  import { PACKAGED_OFFERING_CATEGORIES, PACKAGED_OFFERING_STATUSES } from "$lib/types/domains.types";
  import { customerReferencesService } from "$lib/services/customer-references.service";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _, t } from "$lib/i18n";

  const dispatch = createEventDispatcher();

  // Props
  export let offering: PackagedOffering | null = null;
  export let loading: boolean = false;
  export let error: string | null = null;

  // Type pour les données du formulaire avec apn requis
  interface FormData extends Omit<CreatePackagedOfferingRequest, "apn"> {
    apn: {
      ftr: boolean;
      fieldReadyKit: {
        salesKitUrl: string;
        techKitUrl: string;
      };
      solutionId: string;
    };
  }

  // Statuts autorisés par le backend (temporaire jusqu'au déploiement)
  const allowedStatuses = ['draft', 'active', 'deprecated', 'archived'];

  // Fonction pour initialiser/réinitialiser le formulaire
  const initializeFormData = (
    offeringData: PackagedOffering | null,
  ): FormData => {
    return {
      name: offeringData?.name || "",
      description: offeringData?.description || "",
      category: offeringData?.category || "",
      subcategory: offeringData?.subcategory || "",
      services: offeringData?.services || [],
      features: offeringData?.features || [],
      benefits: offeringData?.benefits || [],
      targetAudience: offeringData?.targetAudience || [],
      prerequisites: offeringData?.prerequisites || [],
      deliverables: offeringData?.deliverables || [],
      duration: offeringData?.duration || {
        min: 1,
        max: 4,
        unit: "weeks",
      },
      pricing: offeringData?.pricing || {
        model: "fixed",
        amount: 0,
        currency: "EUR",
      },
      status: (offeringData?.status && allowedStatuses.includes(offeringData.status)) 
        ? offeringData.status 
        : "draft", // Forcer "draft" si le statut n'est pas autorisé
      tags: offeringData?.tags || [],
      documentationUrl: offeringData?.documentationUrl || "",
      salesSheetUrl: offeringData?.salesSheetUrl || "",
      primaryCustomerReferenceId:
        offeringData?.primaryCustomerReferenceId || "",
      customerReferenceIds: offeringData?.customerReferenceIds || [],
      apn: {
        ftr: offeringData?.apn?.ftr || false,
        fieldReadyKit: {
          salesKitUrl: offeringData?.apn?.fieldReadyKit?.salesKitUrl || "",
          techKitUrl: offeringData?.apn?.fieldReadyKit?.techKitUrl || "",
        },
        solutionId: offeringData?.apn?.solutionId || "",
      },
    };
  };

  // Form data - initialisé avec des valeurs par défaut
  let formData: FormData = initializeFormData(null);

  // Variable pour éviter la réinitialisation en boucle
  let lastOfferingId: string | null = null;

  // Réactivité : mettre à jour formData seulement quand offering change vraiment
  $: {
    if (offering && offering.id !== lastOfferingId) {
      formData = initializeFormData(offering);
      selectedAwsServices = [...(formData.services || [])];
      featuresText = (formData.features || []).join("\n");
      benefitsText = (formData.benefits || []).join("\n");
      prerequisitesText = (formData.prerequisites || []).join("\n");
      deliverablesText = (formData.deliverables || []).join("\n");
      tagsText = (formData.tags || []).join(", ");
      targetAudienceText = (formData.targetAudience || []).join(", ");
      lastOfferingId = offering.id;
    } else if (!offering && lastOfferingId !== null) {
      // Mode création - réinitialiser une seule fois
      formData = initializeFormData(null);
      selectedAwsServices = [];
      featuresText = "";
      benefitsText = "";
      prerequisitesText = "";
      deliverablesText = "";
      tagsText = "";
      targetAudienceText = "";
      lastOfferingId = null;
    }
  }

  // Validation errors
  let validationErrors: Record<string, string> = {};

  // AWS Services options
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
    "AppSync",
    "Step Functions",
    "EventBridge",
    "Systems Manager",
    "Secrets Manager",
  ];

  // Status options - filtrer pour ne montrer que les statuts autorisés par le backend
  const statusOptions = PACKAGED_OFFERING_STATUSES
    .filter(status => allowedStatuses.includes(status.value))
    .map(status => ({
      value: status.value,
      label: status.label
    }));

  // Duration units - français pour l'affichage
  const durationUnits = [
    { value: "hours", label: "Heures" },
    { value: "days", label: "Jours" },
    { value: "weeks", label: "Semaines" },
    { value: "months", label: "Mois" },
    { value: "tbd", label: "À définir" },
  ];

  // Pricing models - français pour l'affichage
  const pricingModels = [
    { value: "fixed", label: "Prix fixe" },
    { value: "hourly", label: "Tarif horaire" },
    { value: "daily", label: "Tarif journalier" },
    { value: "custom", label: "Tarification personnalisée" },
  ];

  // Target audience options - français pour l'affichage
  const targetAudienceOptions = [
    "Startups",
    "PME",
    "Grandes entreprises",
    "Secteur public",
    "Développeurs",
    "Architectes",
    "DevOps",
    "CTO/DSI",
    "Équipes techniques",
    "Business analysts",
    "Product managers",
  ];

  let selectedAwsServices: string[] = [];
  let newAwsService = "";

  // Variables pour gérer les champs texte qui doivent être convertis en tableaux
  let featuresText = "";
  let benefitsText = "";
  let prerequisitesText = "";
  let deliverablesText = "";
  let tagsText = "";
  let targetAudienceText = "";

  // Variables pour les références clients
  let customerReferences: CustomerReference[] = [];
  let loadingCustomerReferences: boolean = false;
  let customerReferencesError: string | null = null;

  // Charger les références clients au montage du composant
  onMount(async () => {
    await loadCustomerReferences();
  });

  const loadCustomerReferences = async () => {
    try {
      loadingCustomerReferences = true;
      customerReferencesError = null;
      const response = await customerReferencesService.getCustomerReferences({
        limit: 100, // Limite maximale autorisée par l'API
        // Pas de filtre par status pour l'instant car cela peut causer des problèmes
      });

      // Le service peut retourner soit response.data soit response.items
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

  // Validation basée sur les variables texte (pour l'affichage en temps réel)
  const validateForm = (): boolean => {
    validationErrors = {};

    // Required fields
    if (!formData.name.trim()) {
      validationErrors.name = $_("domains.packagedOfferings.form.leNomDeLOffreEstRequis");
    } else if (formData.name.trim().length < 2) {
      validationErrors.name = $t("forms.leNomDoitContenirAuMoins2Caracteres");
    } else if (formData.name.trim().length > 100) {
      validationErrors.name = $t("forms.leNomNePeutPasDepasser100Caracteres");
    }

    if (!formData.description.trim()) {
      validationErrors.description = "La description est requise";
    } else if (formData.description.trim().length < 10) {
      validationErrors.description = $t(
        "forms.laDescriptionDoitContenirAuMoins10Caracteres",
      );
    } else if (formData.description.trim().length > 2000) {
      validationErrors.description = $t(
        "forms.laDescriptionNePeutPasDepasser2000Caracteres",
      );
    }

    if (!formData.category.trim()) {
      validationErrors.category = $t("forms.laCategorieEstRequise");
    }

    if (!formData.status) {
      validationErrors.status = "Le statut est requis";
    }

    if (selectedAwsServices.length === 0) {
      validationErrors.services = $t(
        "common.auMoinsUnServiceAwsDoitEtreSelectionne",
      );
    }

    // Validation des features
    const features = featuresText
      .split("\n")
      .map((line: any) => line.trim())
      .filter((line: any) => line.length > 0);

    if (features.length === 0) {
      validationErrors.features = $t(
        "common.auMoinsUneFonctionnaliteDoitEtreSpecifiee",
      );
    }

    // Validation des benefits
    const benefits = benefitsText
      .split("\n")
      .map((line: any) => line.trim())
      .filter((line: any) => line.length > 0);

    if (benefits.length === 0) {
      validationErrors.benefits = $t(
        "common.auMoinsUnBeneficeDoitEtreSpecifie",
      );
    }

    // Validation des prerequisites
    const prerequisites = prerequisitesText
      .split("\n")
      .map((line: any) => line.trim())
      .filter((line: any) => line.length > 0);

    if (prerequisites.length === 0) {
      validationErrors.prerequisites = $t(
        "common.auMoinsUnPrerequisDoitEtreSpecifie",
      );
    }

    // Validation des deliverables
    const deliverables = deliverablesText
      .split("\n")
      .map((line: any) => line.trim())
      .filter((line: any) => line.length > 0);

    if (deliverables.length === 0) {
      validationErrors.deliverables = $t(
        "common.auMoinsUnLivrableDoitEtreSpecifie",
      );
    }

    // Validation du target audience
    const targetAudience = targetAudienceText
      .split(",")
      .map((item: any) => item.trim())
      .filter((item: any) => item.length > 0);

    if (targetAudience.length === 0) {
      validationErrors.targetAudience = $t(
        "common.auMoinsUnPublicCibleDoitEtreSpecifie",
      );
    }

    // Validation de la durée (seulement si ce n'est pas "à définir")
    if (formData.duration.unit !== "tbd") {
      if (!formData.duration.min || formData.duration.min < 1) {
        validationErrors.durationMin = $t(
          "common.laDureeMinimumDoitEtreSuperieureA0",
        );
      }

      if (
        !formData.duration.max ||
        formData.duration.max < formData.duration.min
      ) {
        validationErrors.durationMax = $t(
          "common.laDureeMaximumDoitEtreSuperieureOuEgaleALaDureeMinimum",
        );
      }
    }

    // Validation du pricing
    if (
      formData.pricing.model !== "custom" &&
      (!formData.pricing.amount || formData.pricing.amount < 0)
    ) {
      validationErrors.pricingAmount = $t(
        "common.leMontantDoitEtreSuperieurA0",
      );
    }

    // Validation des tags
    const tags = tagsText
      .split(",")
      .map((tag: any) => tag.trim())
      .filter((tag: any) => tag.length > 0);

    if (tags.length === 0) {
      validationErrors.tags = $t("common.auMoinsUnTagDoitEtreSpecifie");
    }

    // Optional validations
    if (formData.documentationUrl && !isValidUrl(formData.documentationUrl)) {
      validationErrors.documentationUrl = $_("domains.packagedOfferings.form.urlDeDocumentationInvalide");
    }

    if (formData.salesSheetUrl && !isValidUrl(formData.salesSheetUrl)) {
      validationErrors.salesSheetUrl = $t(
        "common.urlDeLaFicheCommercialeInvalide",
      );
    }

    // Validation des champs APN (optionnels)
    if (
      formData?.apn?.fieldReadyKit.salesKitUrl &&
      !isValidUrl(formData.apn.fieldReadyKit.salesKitUrl)
    ) {
      validationErrors.apnSalesKitUrl = $t("common.urlDuSalesKitInvalide");
    }

    if (
      formData?.apn?.fieldReadyKit.techKitUrl &&
      !isValidUrl(formData.apn.fieldReadyKit.techKitUrl)
    ) {
      validationErrors.apnTechKitUrl = $t("common.urlDuTechKitInvalide");
    }

    return Object.keys(validationErrors).length === 0;
  };

  // Validation basée sur formData final (pour la soumission)
  const validateFormData = (): boolean => {
    validationErrors = {};

    // Required fields
    if (!formData.name.trim()) {
      validationErrors.name = $_("domains.packagedOfferings.form.leNomDeLOffreEstRequis");
    } else if (formData.name.trim().length < 2) {
      validationErrors.name = $t("forms.leNomDoitContenirAuMoins2Caracteres");
    } else if (formData.name.trim().length > 100) {
      validationErrors.name = $t("forms.leNomNePeutPasDepasser100Caracteres");
    }

    if (!formData.description.trim()) {
      validationErrors.description = "La description est requise";
    } else if (formData.description.trim().length < 10) {
      validationErrors.description = $t(
        "forms.laDescriptionDoitContenirAuMoins10Caracteres",
      );
    } else if (formData.description.trim().length > 2000) {
      validationErrors.description = $t(
        "forms.laDescriptionNePeutPasDepasser2000Caracteres",
      );
    }

    if (!formData.category.trim()) {
      validationErrors.category = $t("forms.laCategorieEstRequise");
    }

    if (!formData.status) {
      validationErrors.status = "Le statut est requis";
    }

    // Validation des tableaux dans formData
    if (!Array.isArray(formData.services) || formData.services.length === 0) {
      validationErrors.services = $t(
        "common.auMoinsUnServiceAwsDoitEtreSelectionne",
      );
    }

    if (!Array.isArray(formData.features) || formData.features.length === 0) {
      validationErrors.features = $t(
        "common.auMoinsUneFonctionnaliteDoitEtreSpecifiee",
      );
    }

    if (!Array.isArray(formData.benefits) || formData.benefits.length === 0) {
      validationErrors.benefits = $t(
        "common.auMoinsUnBeneficeDoitEtreSpecifie",
      );
    }

    if (!Array.isArray(formData.prerequisites) || formData.prerequisites.length === 0) {
      validationErrors.prerequisites = $t(
        "common.auMoinsUnPrerequisDoitEtreSpecifie",
      );
    }

    if (!Array.isArray(formData.deliverables) || formData.deliverables.length === 0) {
      validationErrors.deliverables = $t(
        "common.auMoinsUnLivrableDoitEtreSpecifie",
      );
    }

    if (!Array.isArray(formData.targetAudience) || formData.targetAudience.length === 0) {
      validationErrors.targetAudience = $t(
        "common.auMoinsUnPublicCibleDoitEtreSpecifie",
      );
    }

    if (!Array.isArray(formData.tags) || formData.tags.length === 0) {
      validationErrors.tags = $t("common.auMoinsUnTagDoitEtreSpecifie");
    }

    // Validation de la durée (seulement si ce n'est pas "à définir")
    if (formData.duration.unit !== "tbd") {
      if (!formData.duration.min || formData.duration.min < 1) {
        validationErrors.durationMin = $t(
          "common.laDureeMinimumDoitEtreSuperieureA0",
        );
      }

      if (
        !formData.duration.max ||
        formData.duration.max < formData.duration.min
      ) {
        validationErrors.durationMax = $t(
          "common.laDureeMaximumDoitEtreSuperieureOuEgaleALaDureeMinimum",
        );
      }
    }

    // Validation du pricing
    if (
      formData.pricing.model !== "custom" &&
      (!formData.pricing.amount || formData.pricing.amount < 0)
    ) {
      validationErrors.pricingAmount = $t(
        "common.leMontantDoitEtreSuperieurA0",
      );
    }

    // Optional validations
    if (formData.documentationUrl && !isValidUrl(formData.documentationUrl)) {
      validationErrors.documentationUrl = $_("domains.packagedOfferings.form.urlDeDocumentationInvalide");
    }

    if (formData.salesSheetUrl && !isValidUrl(formData.salesSheetUrl)) {
      validationErrors.salesSheetUrl = $t(
        "common.urlDeLaFicheCommercialeInvalide",
      );
    }

    // Validation des champs APN (optionnels)
    if (
      formData?.apn?.fieldReadyKit.salesKitUrl &&
      !isValidUrl(formData.apn.fieldReadyKit.salesKitUrl)
    ) {
      validationErrors.apnSalesKitUrl = $t("common.urlDuSalesKitInvalide");
    }

    if (
      formData?.apn?.fieldReadyKit.techKitUrl &&
      !isValidUrl(formData.apn.fieldReadyKit.techKitUrl)
    ) {
      validationErrors.apnTechKitUrl = $t("common.urlDuTechKitInvalide");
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

  const handleSubmit = () => {
    // Convertir les textes en tableaux AVANT la validation
    formData.services = selectedAwsServices;
    formData.features = featuresText
      .split("\n")
      .map((line: any) => line.trim())
      .filter((line: any) => line.length > 0);
    formData.benefits = benefitsText
      .split("\n")
      .map((line: any) => line.trim())
      .filter((line: any) => line.length > 0);
    formData.prerequisites = prerequisitesText
      .split("\n")
      .map((line: any) => line.trim())
      .filter((line: any) => line.length > 0);
    formData.deliverables = deliverablesText
      .split("\n")
      .map((line: any) => line.trim())
      .filter((line: any) => line.length > 0);
    formData.targetAudience = targetAudienceText
      .split(",")
      .map((item: any) => item.trim())
      .filter((item: any) => item.length > 0);
    formData.tags = tagsText
      .split(",")
      .map((tag: any) => tag.trim())
      .filter((tag: any) => tag.length > 0);

    // Gérer le cas "à définir" pour la durée
    if (formData.duration.unit === "tbd") {
      formData.duration.min = 0;
      formData.duration.max = 0;
    }

    // Valider les données converties
    if (validateFormData()) {
      // Préparer les données APN (optionnelles dans la requête)
      const apnData =
        formData.apn.ftr ||
        formData.apn.fieldReadyKit.salesKitUrl ||
        formData.apn.fieldReadyKit.techKitUrl ||
        formData.apn.solutionId
          ? {
              ftr: formData.apn.ftr,
              fieldReadyKit: {
                salesKitUrl:
                  formData.apn.fieldReadyKit.salesKitUrl || undefined,
                techKitUrl: formData.apn.fieldReadyKit.techKitUrl || undefined,
              },
              solutionId: formData.apn.solutionId || undefined,
            }
          : undefined;

      if (offering) {
        // Update mode
        const updateData: UpdatePackagedOfferingRequest = {
          ...formData,
          apn: apnData,
          id: offering.id,
        };
        dispatch("update", { id: offering.id, data: updateData });
      } else {
        // Create mode
        const createData: CreatePackagedOfferingRequest = {
          ...formData,
          apn: apnData,
        };
        dispatch("create", createData);
      }
    }
  };

  const handleCancel = () => {
    dispatch("cancel");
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

  export const className: string = "";
</script>

<form on:submit|preventDefault={handleSubmit} class="mx-auto w-md">
  <!-- Informations générales -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Informations générales</h3>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">{$_('domains.packagedOfferings.form.labels.name')}*</span>
          <input
            id="name"
            type="text"
            class:input-error={validationErrors.name}
            bind:value={formData.name}
            placeholder={$t("common.exMigrationAwsComplete")}
          />
        </label>
        {#if validationErrors.name}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.name}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64">{$_('domains.packagedOfferings.form.labels.category')}*</span>
          <select
            id="category"
            class:select-error={validationErrors.category}
            bind:value={formData.category}
          >
            <option value="">{$_('domains.packagedOfferings.form.placeholders.selectCategory')}</option>
            {#each PACKAGED_OFFERING_CATEGORIES as category}
              <option value={category.value}>{category.label}</option>
            {/each}
          </select>
        </label>
        {#if validationErrors.category}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.category}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">{$_('domains.packagedOfferings.form.labels.subcategory')}</span>
          <input
            id="subcategory"
            type="text"
            bind:value={formData.subcategory}
            placeholder={$t("common.exMigrationDeDonnees")}
          />
        </label>
      </div>

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64">{$_('domains.packagedOfferings.form.labels.status')}*</span>
          <select
            id="status"
            class:select-error={validationErrors.status}
            bind:value={formData.status}
          >
            <option value="">{$_('domains.packagedOfferings.form.placeholders.selectStatus')}</option>
            {#each statusOptions as statusOption}
              <option value={statusOption.value}>{statusOption.label}</option>
            {/each}
          </select>
        </label>
        {#if validationErrors.status}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.status}
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- Référence client principale -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Référence client principale</h3>
      <p class="text-sm text-gray-600 mb-4">
        Sélectionnez une référence client qui servira d'exemple principal pour
        cette offre packagée.
      </p>

      {#if customerReferencesError}
        <div role="alert" class="mb-4 alert alert-soft alert-error">
          {customerReferencesError}
          <button
            type="button"
            class="btn btn-sm btn-outline ml-2"
            on:click={loadCustomerReferences}
            aria-label={$_("domains.packagedOfferings.form.rEssayerLeChargementDesR_")}
          >
            Réessayer
          </button>
        </div>
      {/if}

      <div class="mt-2">
        <label class="select w-full">
          <span class="label w-64">{$_('domains.packagedOfferings.form.labels.customerReference')}</span>
          <select
            id="primaryCustomerReferenceId"
            bind:value={formData.primaryCustomerReferenceId}
            disabled={loadingCustomerReferences}
          >
            <option value="">Aucune référence sélectionnée</option>
            {#if loadingCustomerReferences}
              <option disabled>Chargement des références...</option>
            {:else}
              {#each customerReferences as reference}
                <option value={reference.id}>
                  {reference.clientName} - {reference.projectName}
                </option>
              {/each}
            {/if}
          </select>
        </label>

        {#if formData.primaryCustomerReferenceId}
          {@const selectedReference = customerReferences.find(
            (ref) => ref.id === formData.primaryCustomerReferenceId,
          )}
          {#if selectedReference}
            <div class="mt-3 p-3 bg-base-200 rounded-lg">
              <h4 class="font-semibold text-sm mb-2">
                Aperçu de la référence sélectionnée :
              </h4>
              <div class="text-sm space-y-1">
                <p><strong>Client :</strong> {selectedReference.clientName}</p>
                <p><strong>Projet :</strong> {selectedReference.projectName}</p>
                <p><strong>Secteur :</strong> {selectedReference.industry}</p>
                <p><strong>Région :</strong> {selectedReference.region}</p>
                {#if selectedReference.description}
                  <p>
                    <strong>Description :</strong>
                    {selectedReference.description.substring(
                      0,
                      150,
                    )}{selectedReference.description.length > 150 ? "..." : ""}
                  </p>
                {/if}
              </div>
            </div>
          {/if}
        {/if}
      </div>
    </div>
  </div>

  <!-- Description -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Titre</h3>

      <div class="mt-2">
        <textarea
          id="description"
          class="textarea textarea-bordered w-full"
          class:textarea-error={validationErrors.description}
          bind:value={formData.description}
          placeholder={$_("domains.packagedOfferings.form.dCrivezLOffrePackagEEnD")}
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
            {validationErrors.description}
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- Services AWS -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Services AWS inclus*</h3>

      {#if validationErrors.services}
        <div role="alert" class="mt-4 alert alert-soft alert-error">
          {validationErrors.services}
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
                  aria-label={$_("domains.packagedOfferings.form.supprimerService")}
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
            placeholder={$_("domains.packagedOfferings.form.ajouterUnServiceAws")}
            on:keydown={(e: any) => e.key === "Enter" && addAwsService()}
          />
        </label>
        <button
          type="button"
          class="btn btn-outline join-item"
          on:click={addAwsService}
          disabled={!newAwsService.trim()}
          aria-label={$_("domains.packagedOfferings.form.ajouterLeServiceAws")}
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
  </div>

  <!-- Fonctionnalités et bénéfices -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Fonctionnalités et bénéfices</h3>

      <div class="mt-2">
        <label for="features" class="label">
          <span class="label-text">Fonctionnalités clés*</span>
          <span class="label-text-alt">Une fonctionnalité par ligne</span>
        </label>
        <textarea
          id="features"
          class="textarea textarea-bordered w-full"
          class:textarea-error={validationErrors.features}
          bind:value={featuresText}
          placeholder={$t(
            "common.exConfigurationAutomatisee10MonitoringIntegre10SauvegardeAutomatique",
          )}
          rows="5"
        ></textarea>
        {#if validationErrors.features}
          <div role="alert" class="mt-2 alert alert-soft alert-error">
            {validationErrors.features}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label for="benefits" class="label">
          <span class="label-text">Bénéfices*</span>
          <span class="label-text-alt">Un bénéfice par ligne</span>
        </label>
        <textarea
          id="benefits"
          class="textarea textarea-bordered w-full"
          class:textarea-error={validationErrors.benefits}
          bind:value={benefitsText}
          placeholder={$t(
            "common.exReductionDesCoutsDe3010AmeliorationDesPerformances10HauteDisponibiliteGarantie",
          )}
          rows="5"
        ></textarea>
        {#if validationErrors.benefits}
          <div role="alert" class="mt-2 alert alert-soft alert-error">
            {validationErrors.benefits}
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- Public cible et prérequis -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Public cible et prérequis</h3>

      <div class="mt-2">
        <label for="targetAudience" class="label">
          <span class="label-text">Public cible*</span>
          <span class="label-text-alt">Séparez par des virgules</span>
        </label>
        <input
          id="targetAudience"
          type="text"
          class="input input-bordered w-full"
          class:input-error={validationErrors.targetAudience}
          bind:value={targetAudienceText}
          placeholder={$t("common.exStartupsPmeDeveloppeursCto")}
        />
        {#if validationErrors.targetAudience}
          <div role="alert" class="mt-2 alert alert-soft alert-error">
            {validationErrors.targetAudience}
          </div>
        {/if}
        <div class="mt-2">
          <p class="text-sm text-gray-500 mb-2">Suggestions:</p>
          <div class="flex flex-wrap gap-1">
            {#each targetAudienceOptions as audience}
              <button
                type="button"
                class="badge badge-outline badge-sm cursor-pointer"
                on:click={() => {
                  if (!targetAudienceText.includes(audience)) {
                    targetAudienceText = targetAudienceText
                      ? `${targetAudienceText}, ${audience}`
                      : audience;
                  }
                }}
                aria-label={$_("domains.packagedOfferings.form.ajouterAudienceAuPublicCib")}
              >
                {audience}
              </button>
            {/each}
          </div>
        </div>
      </div>

      <div class="mt-2">
        <label for="prerequisites" class="label">
          <span class="label-text">Prérequis*</span>
          <span class="label-text-alt">Un prérequis par ligne</span>
        </label>
        <textarea
          id="prerequisites"
          class="textarea textarea-bordered w-full"
          class:textarea-error={validationErrors.prerequisites}
          bind:value={prerequisitesText}
          placeholder={$t(
            "common.exCompteAwsActif10AccesAdministrateur10BudgetDefini",
          )}
          rows="4"
        ></textarea>
        {#if validationErrors.prerequisites}
          <div role="alert" class="mt-2 alert alert-soft alert-error">
            {validationErrors.prerequisites}
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- Livrables -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Livrables</h3>

      <div class="mt-2">
        <label for="deliverables" class="label">
          <span class="label-text">Livrables*</span>
          <span class="label-text-alt">Un livrable par ligne</span>
        </label>
        <textarea
          id="deliverables"
          class="textarea textarea-bordered w-full"
          class:textarea-error={validationErrors.deliverables}
          bind:value={deliverablesText}
          placeholder={$t(
            "common.exInfrastructureAwsConfiguree10DocumentationTechnique10FormationEquipe10Support3Mois",
          )}
          rows="5"
        ></textarea>
        {#if validationErrors.deliverables}
          <div role="alert" class="mt-2 alert alert-soft alert-error">
            {validationErrors.deliverables}
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- Durée et tarification -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Durée et tarification</h3>

      <!-- Section Durée -->
      <div class="mt-4">
        <h4 class="text-lg font-semibold mb-3">Durée du projet</h4>

        <div class="mb-4">
          <label class="select w-full">
            <span class="label w-32">Unité*</span>
            <select bind:value={formData.duration.unit}>
              {#each durationUnits as unit}
                <option value={unit.value}>{unit.label}</option>
              {/each}
            </select>
          </label>
        </div>

        {#if formData.duration.unit !== "tbd"}
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="input w-full">
                <span class="label w-32">Durée min*</span>
                <input
                  id="durationMin"
                  type="number"
                  min="1"
                  class:input-error={validationErrors.durationMin}
                  bind:value={formData.duration.min}
                />
              </label>
              {#if validationErrors.durationMin}
                <div role="alert" class="mt-2 alert alert-soft alert-error">
                  {validationErrors.durationMin}
                </div>
              {/if}
            </div>

            <div>
              <label class="input w-full">
                <span class="label w-32">Durée max*</span>
                <input
                  id="durationMax"
                  type="number"
                  min="1"
                  class:input-error={validationErrors.durationMax}
                  bind:value={formData.duration.max}
                />
              </label>
              {#if validationErrors.durationMax}
                <div role="alert" class="mt-2 alert alert-soft alert-error">
                  {validationErrors.durationMax}
                </div>
              {/if}
            </div>
          </div>
        {:else}
          <div class="alert alert-info">
            <Icon name="info" size="lg" className="shrink-0" />
            <span
              >La durée sera définie lors de l'analyse du projet avec le client.</span
            >
          </div>
        {/if}
      </div>

      <!-- Séparateur -->
      <div class="divider"></div>

      <!-- Section Tarification -->
      <div class="mt-4">
        <h4 class="text-lg font-semibold mb-3">Tarification</h4>

        <div class="mb-4">
          <label class="select w-full">
            <span class="label w-32">Modèle de prix*</span>
            <select bind:value={formData.pricing.model}>
              {#each pricingModels as model}
                <option value={model.value}>{model.label}</option>
              {/each}
            </select>
          </label>
        </div>

        {#if formData.pricing.model !== "custom"}
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="input w-full">
                <span class="label w-32">Montant*</span>
                <input
                  id="pricingAmount"
                  type="number"
                  min="0"
                  step="0.01"
                  class:input-error={validationErrors.pricingAmount}
                  bind:value={formData.pricing.amount}
                />
              </label>
              {#if validationErrors.pricingAmount}
                <div role="alert" class="mt-2 alert alert-soft alert-error">
                  {validationErrors.pricingAmount}
                </div>
              {/if}
            </div>

            <div>
              <label class="select w-full">
                <span class="label w-32">Devise</span>
                <select bind:value={formData.pricing.currency}>
                  <option value="EUR">EUR (€)</option>
                  <option value="USD">USD ($)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </label>
            </div>
          </div>
        {:else}
          <div class="alert alert-info">
            <Icon name="info" size="lg" className="shrink-0" />
            <span
              >Le tarif sera établi sur mesure selon les besoins spécifiques du
              client.</span
            >
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- Section APN -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">APN (AWS Partner Network)</h3>
      <p class="text-sm text-gray-600 mb-4">
        Informations relatives au programme AWS Partner Network. Ces champs sont
        optionnels.
      </p>

      <!-- FTR (Foundational Technical Review) -->
      <div class="mt-4">
        <div class="form-control">
          <label class="label cursor-pointer justify-start">
            <input
              type="checkbox"
              class="checkbox checkbox-primary mr-3"
              bind:checked={formData.apn.ftr}
            />
            <div>
              <span class="label-text font-medium"
                >Foundational Technical Review (FTR)</span
              >
              <div class="label-text-alt text-gray-500">
                Indique si l'offre a passé la revue technique fondamentale AWS
              </div>
            </div>
          </label>
        </div>
      </div>

      <!-- Field Ready Kit (FRK) -->
      <div class="mt-6">
        <h4 class="text-lg font-semibold mb-3">Field Ready Kit (FRK)</h4>
        <div class="alert alert-warning mb-4">
          <Icon name="error" size="lg" className="shrink-0" />
          <span class="text-sm">
            <strong>Important :</strong> Ces URLs doivent être privées et accessibles
            uniquement aux équipes internes et aux partenaires AWS autorisés.
          </span>
        </div>

        <div class="grid grid-cols-1 gap-4">
          <div>
            <label class="input w-full">
              <span class="label w-32">Sales Kit URL</span>
              <input
                id="apnSalesKitUrl"
                type="url"
                class:input-error={validationErrors.apnSalesKitUrl}
                bind:value={formData.apn.fieldReadyKit.salesKitUrl}
                placeholder="https://private-docs.example.com/sales-kit"
              />
            </label>
            {#if validationErrors.apnSalesKitUrl}
              <div role="alert" class="mt-2 alert alert-soft alert-error">
                {validationErrors.apnSalesKitUrl}
              </div>
            {/if}
          </div>

          <div>
            <label class="input w-full">
              <span class="label w-32">Tech Kit URL</span>
              <input
                id="apnTechKitUrl"
                type="url"
                class:input-error={validationErrors.apnTechKitUrl}
                bind:value={formData.apn.fieldReadyKit.techKitUrl}
                placeholder="https://private-docs.example.com/tech-kit"
              />
            </label>
            {#if validationErrors.apnTechKitUrl}
              <div role="alert" class="mt-2 alert alert-soft alert-error">
                {validationErrors.apnTechKitUrl}
              </div>
            {/if}
          </div>
        </div>
      </div>

      <!-- Solution ID (S-ID) -->
      <div class="mt-6">
        <label class="input w-full">
          <span class="label w-32">Solution ID (S-ID)</span>
          <input
            id="apnSolutionId"
            type="text"
            bind:value={formData.apn.solutionId}
            placeholder={$_("domains.packagedOfferings.form.exS_12345")}
          />
        </label>
        <div class="label">
          <span class="label-text-alt text-gray-500">
            ID de solution attribué par AWS une fois
            lt('common.offreEnregistreeDansL') + APN
          </span>
        </div>
      </div>
    </div>
  </div>

  <!-- Liens et métadonnées -->
  <div class="card bg-base-100 mb-8 shadow">
    <div class="card-body w-full">
      <h3 class="card-title">Liens et métadonnées</h3>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">URL de documentation</span>
          <input
            id="documentationUrl"
            type="url"
            class:input-error={validationErrors.documentationUrl}
            bind:value={formData.documentationUrl}
            placeholder="https://docs.example.com/offering"
          />
        </label>
        {#if validationErrors.documentationUrl}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.documentationUrl}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label class="input w-full">
          <span class="label w-64">URL fiche commerciale</span>
          <input
            id="salesSheetUrl"
            type="url"
            class:input-error={validationErrors.salesSheetUrl}
            bind:value={formData.salesSheetUrl}
            placeholder="https://example.com/sales-sheet.pdf"
          />
        </label>
        {#if validationErrors.salesSheetUrl}
          <div role="alert" class="mt-4 alert alert-soft alert-error">
            {validationErrors.salesSheetUrl}
          </div>
        {/if}
      </div>

      <div class="mt-2">
        <label for="tags" class="label">
          <span class="label-text">Tags*</span>
          <span class="label-text-alt">Séparez par des virgules</span>
        </label>
        <input
          id="tags"
          type="text"
          class="input input-bordered w-full"
          class:input-error={validationErrors.tags}
          bind:value={tagsText}
          placeholder={$_("domains.packagedOfferings.form.exMigrationCloudAwsAutomat")}
        />
        {#if validationErrors.tags}
          <div role="alert" class="mt-2 alert alert-soft alert-error">
            {validationErrors.tags}
          </div>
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
      aria-label={$_("domains.packagedOfferings.form.annuler")}
    >
      Annuler
    </button>
    <button
      type="submit"
      class="btn btn-primary"
      disabled={loading}
      aria-label={offering ? $_("domains.packagedOfferings.form.mettreJourLOffre") : $_("domains.packagedOfferings.form.crErLOffre")}
    >
      {#if loading}
        <span class="loading loading-spinner loading-sm"></span>
      {/if}
      {offering ? $t("common.mettreAJour") : $t("common.actions.create")} l'offre
    </button>
  </div>
</form>
