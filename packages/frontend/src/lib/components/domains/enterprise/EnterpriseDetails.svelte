<!--
  Composant EnterpriseDetails - Affichage des détails d'entreprise
  
  Ce composant affiche les informations d'entreprise en mode lecture
  avec organisation par catégories et actions de modification/réinitialisation.
-->
<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import LoadingSpinner from "$lib/components/ui/LoadingSpinner.svelte";
  import type {
    Enterprise,
    EnterpriseDetailsProps,
  } from "$lib/types/enterprise.types";
  import { ENTERPRISE_SIZES } from "$lib/types/enterprise.types";
  import { _ } from "$lib/i18n";
  import { translateCompletion, translateEmployeeCount } from "$lib/utils/translation-fix";

  // Props
  export let enterprise: Enterprise;
  export let loading: boolean = false;
  export let className: string = "";

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    edit: void;
    reset: void;
  }>();

  // Variables réactives
  $: completionStats = getCompletionStats(enterprise);
  $: hasAIFields =
    enterprise?.aiGeneratedFields && enterprise.aiGeneratedFields.length > 0;

  /**
   * Calculer les statistiques de complétude
   */
  function getCompletionStats(enterprise: Enterprise | null): {
    filled: number;
    total: number;
    percentage: number;
  } {
    // Protection contre les données nulles ou undefined
    if (!enterprise) {
      return { filled: 0, total: 9, percentage: 0 };
    }

    const fields = [
      "name",
      "sector",
      "size",
      "revenue",
      "employeeCount",
      "headquarters",
      "website",
      "description",
      "strategy",
    ];

    const filled = fields.filter((field) => {
      const value = enterprise[field as keyof Enterprise];

      // Pour les champs numériques, 0 est une valeur valide
      if (field === "revenue" || field === "employeeCount") {
        return value !== null && value !== undefined;
      }

      // Pour les champs texte, vérifier qu'ils ne sont pas vides
      return value !== null && value !== undefined && value !== "";
    }).length;

    const total = fields.length;
    const percentage = Math.round((filled / total) * 100);

    return { filled, total, percentage };
  }

  /**
   * Formater le chiffre d'affaires
   */
  function formatRevenue(
    revenue: number | undefined,
    currency: string | undefined,
  ): string {
    if (revenue === null || revenue === undefined) {
      return $_("domains.enterprise.formatting.revenue.notSpecified");
    }

    const formatter = new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: currency || "EUR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });

    return formatter.format(revenue);
  }

  /**
   * Formater le nombre d'employés
   */
  function formatEmployeeCount(count: number | undefined): string {
    if (count === null || count === undefined || isNaN(count)) {
      return $_("domains.enterprise.formatting.employees.notSpecified");
    }

    // S'assurer que count est un nombre valide
    const validCount = Math.max(0, Math.floor(count));

    return translateEmployeeCount(validCount);
  }

  /**
   * Obtenir le label d'une taille d'entreprise (simplifié)
   */
  function getSizeLabel(size: string | undefined): string {
    if (!size) return $_("domains.enterprise.placeholders.notProvided");

    // Utiliser les constantes ENTERPRISE_SIZES pour trouver le label
    const sizeOption = ENTERPRISE_SIZES.find((s) => s.value === size);
    return sizeOption ? sizeOption.label : size;
  }

  /**
   * Formater une URL pour l'affichage
   */
  function formatWebsiteUrl(url: string | undefined): string {
    if (!url) return "";

    // Retirer le protocole pour l'affichage
    return url.replace(/^https?:\/\//, "");
  }

  /**
   * Vérifier si un champ a été généré par l'IA
   */
  function isFieldAIGenerated(fieldName: string): boolean {
    return enterprise?.aiGeneratedFields?.includes(fieldName) || false;
  }

  /**
   * Gérer la modification
   */
  function handleEdit(): void {
    dispatch("edit");
  }

  /**
   * Gérer la réinitialisation
   */
  function handleReset(): void {
    if (confirm($_("domains.enterprise.confirmations.reset"))) {
      dispatch("reset");
    }
  }

  /**
   * Obtenir la classe CSS pour la barre de progression
   */
  function getProgressBarClass(percentage: number): string {
    if (percentage >= 80) return "progress-success";
    if (percentage >= 60) return "progress-warning";
    return "progress-error";
  }

  /**
   * Obtenir l'icône pour la complétude
   */
  function getCompletionIcon(percentage: number): string {
    if (percentage >= 80) return "check-circle";
    if (percentage >= 60) return "alert-circle";
    return "x-circle";
  }

  /**
   * Obtenir la couleur pour l'icône de complétude
   */
  function getCompletionIconColor(percentage: number): string {
    if (percentage >= 80) return "text-success";
    if (percentage >= 60) return "text-warning";
    return "text-error";
  }
</script>

<!-- Container principal -->
<div class="space-y-6 {className}">
  <!-- En-tête avec statistiques de complétude -->
  <div class="card bg-base-100 shadow-sm">
    <div class="card-body">
      <div class="flex items-center justify-between mb-4">
        <h2 class="card-title text-xl">
          <Icon name="company" size="sm" className="text-primary" />
          {enterprise.name}
        </h2>

        <!-- Actions -->
        <div class="flex gap-2">
          <div
            class="tooltip tooltip-bottom"
            data-tip={$_("common.actions.reset")}
          >
            <button
              class="btn btn-ghost btn-sm shadow-none hover:bg-error hover:text-error-content"
              on:click={handleReset}
              disabled={loading}
              data-test-id="reset-enterprise-button"
              aria-label={$_("common.actions.reset")}
            >
              <Icon name="refresh" size="sm" className="text-error" />
            </button>
          </div>

          <div
            class="tooltip tooltip-bottom"
            data-tip={$_("common.actions.edit")}
          >
            <button
              class="btn btn-ghost btn-sm shadow-none hover:bg-primary hover:text-primary-content"
              on:click={handleEdit}
              disabled={loading}
              data-test-id="edit-enterprise-button"
              aria-label={$_("common.actions.edit")}
            >
              {#if loading}
                <LoadingSpinner size="sm" />
              {:else}
                <Icon name="pencil" size="sm" className="text-primary" />
              {/if}
            </button>
          </div>
        </div>
      </div>

      <!-- Barre de progression de complétude -->
      <div class="flex items-center gap-3 mb-2">
        <Icon
          name={getCompletionIcon(completionStats.percentage)}
          size="sm"
          className={getCompletionIconColor(completionStats.percentage)}
        />
        <div class="flex-1">
          <div class="flex justify-between text-sm mb-1">
            <span>{$_("domains.enterprise.details.completion.title")}</span>
            <span class="font-medium">{completionStats.percentage}%</span>
          </div>
          <progress
            class="progress {getProgressBarClass(
              completionStats.percentage,
            )} w-full"
            value={completionStats.percentage}
            max="100"
          ></progress>
        </div>
      </div>

      <p class="text-sm text-base-content/70">
        {translateCompletion(completionStats?.filled ?? 0, completionStats?.total ?? 0)}
      </p>

      <!-- Indicateur IA -->
      {#if hasAIFields}
        <div class="alert alert-info mt-3">
          <Icon name="lightbulb" size="sm" />
          <span class="text-sm">
            {$_("domains.enterprise.details.aiIndicator.message")}
          </span>
        </div>
      {/if}
    </div>
  </div>

  <!-- Section Informations générales -->
  <div class="card bg-base-100 shadow-sm">
    <div class="card-body">
      <h3 class="card-title text-lg mb-4">
        <Icon name="info" size="sm" className="text-primary" />
        {$_("domains.enterprise.details.sections.general.title")}
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Nom -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="text-sm font-medium text-base-content/70"
              >{$_("domains.enterprise.details.sections.general.fields.name")}</span
            >
            {#if isFieldAIGenerated("name")}
              <Icon name="lightbulb" size="xs" className="text-orange-500" />
            {/if}
          </div>
          <p class="text-base font-medium">{enterprise.name}</p>
        </div>

        <!-- Secteur -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="text-sm font-medium text-base-content/70"
              >{$_("domains.enterprise.details.sections.general.fields.sector")}</span
            >
            {#if isFieldAIGenerated("sector")}
              <Icon name="lightbulb" size="xs" className="text-orange-500" />
            {/if}
          </div>
          <p class="text-base">{enterprise.sector || $_("domains.enterprise.placeholders.notSpecified")}</p>
        </div>

        <!-- Taille -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="text-sm font-medium text-base-content/70"
              >{$_("domains.enterprise.details.sections.general.fields.size")}</span
            >
            {#if isFieldAIGenerated("size")}
              <Icon name="lightbulb" size="xs" className="text-orange-500" />
            {/if}
          </div>
          <p class="text-base">{getSizeLabel(enterprise.size)}</p>
        </div>
      </div>
    </div>
  </div>

  <!-- Section Données financières -->
  <div class="card bg-base-100 shadow-sm">
    <div class="card-body">
      <h3 class="card-title text-lg mb-4">
        <Icon name="chart-bar" size="sm" className="text-success" />
        {$_("domains.enterprise.details.sections.financial.title")}
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Chiffre d'affaires -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="text-sm font-medium text-base-content/70"
              >{$_("domains.enterprise.details.sections.financial.fields.revenue")}</span
            >
            {#if isFieldAIGenerated("revenue")}
              <Icon name="lightbulb" size="xs" className="text-orange-500" />
            {/if}
          </div>
          <p class="text-base font-medium text-success">
            {formatRevenue(enterprise.revenue, enterprise.revenueCurrency)}
          </p>
        </div>

        <!-- Nombre d'employés -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="text-sm font-medium text-base-content/70"
              >{$_("domains.enterprise.details.sections.financial.fields.employeeCount")}</span
            >
            {#if isFieldAIGenerated("employeeCount")}
              <Icon name="lightbulb" size="xs" className="text-orange-500" />
            {/if}
          </div>
          <p class="text-base font-medium text-info">
            {formatEmployeeCount(enterprise.employeeCount)}
          </p>
        </div>
      </div>
    </div>
  </div>

  <!-- Section Contact et localisation -->
  <div class="card bg-base-100 shadow-sm">
    <div class="card-body">
      <h3 class="card-title text-lg mb-4">
        <Icon name="mail" size="sm" className="text-info" />
        {$_("domains.enterprise.details.sections.contact.title")}
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Siège social -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="text-sm font-medium text-base-content/70"
              >{$_("domains.enterprise.details.sections.contact.fields.headquarters")}</span
            >
            {#if isFieldAIGenerated("headquarters")}
              <Icon name="lightbulb" size="xs" className="text-orange-500" />
            {/if}
          </div>
          <p class="text-base whitespace-pre-line">
            {enterprise.headquarters || $_("domains.enterprise.placeholders.notSpecified")}
          </p>
        </div>

        <!-- Site web -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="text-sm font-medium text-base-content/70"
              >{$_("domains.enterprise.details.sections.contact.fields.website")}</span
            >
            {#if isFieldAIGenerated("website")}
              <Icon name="lightbulb" size="xs" className="text-orange-500" />
            {/if}
          </div>
          {#if enterprise.website}
            <a
              href={enterprise.website}
              target="_blank"
              rel="noopener noreferrer"
              class="link link-primary text-base flex items-center gap-1"
            >
              {formatWebsiteUrl(enterprise.website)}
              <Icon name="link" size="xs" />
            </a>
          {:else}
            <p class="text-base">{$_("domains.enterprise.placeholders.notSpecified")}</p>
          {/if}
        </div>
      </div>
    </div>
  </div>

  <!-- Section Description et Stratégie -->
  <div class="card bg-base-100 shadow-sm">
    <div class="card-body">
      <div class="flex items-center gap-2 mb-4">
        <h3 class="card-title text-lg">
          <Icon name="document" size="sm" className="text-warning" />
          {$_("domains.enterprise.details.sections.description.title")}
        </h3>
      </div>

      <div class="space-y-6">
        <!-- Description -->
        <div>
          <div class="flex items-center gap-2 mb-2">
            <h4 class="font-semibold text-base">{$_("domains.enterprise.details.sections.description.fields.description")}</h4>
            {#if isFieldAIGenerated("description")}
              <Icon name="lightbulb" size="xs" className="text-orange-500" />
            {/if}
          </div>
          <div class="prose prose-sm max-w-none">
            <p class="text-base leading-relaxed whitespace-pre-line">
              {enterprise.description || $_("domains.enterprise.placeholders.notProvided")}
            </p>
          </div>
        </div>

        <!-- Stratégie -->
        <div>
          <div class="flex items-center gap-2 mb-2">
            <h4 class="font-semibold text-base">{$_("domains.enterprise.details.sections.description.fields.strategy")}</h4>
            {#if isFieldAIGenerated("strategy")}
              <Icon name="lightbulb" size="xs" className="text-orange-500" />
            {/if}
          </div>
          <div class="prose prose-sm max-w-none">
            <p class="text-base leading-relaxed whitespace-pre-line">
              {enterprise.strategy || $_("domains.enterprise.placeholders.notProvided")}
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
