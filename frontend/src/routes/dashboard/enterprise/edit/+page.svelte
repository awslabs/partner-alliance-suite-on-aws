<script lang="ts">
  import { _ } from "$lib/i18n";
  import { loadDomainTranslations, TranslationDomain } from "$lib/i18n/lazy-loader";
  import { locale } from "svelte-i18n";

  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import EnterpriseForm from "$lib/components/domains/enterprise/EnterpriseForm.svelte";
  import { createAdvancedEditActions } from "$lib/components/ui/ActionBar/contexts";
  import { enterpriseService } from "$lib/services/enterprise.service";
  import type {
    Enterprise,
    CreateEnterpriseRequest,
    UpdateEnterpriseRequest,
  } from "$lib/types/enterprise.types";
  import { logger } from "$lib/utils/logger";
  import { t } from "$lib/i18n";

  // État du composant
  let enterprise: Enterprise | null = null;
  let loading: boolean = true;
  let saving: boolean = false;
  let error: string | null = null;

  // Charger les traductions quand la langue change
  $: if ($locale) {
    loadDomainTranslations(TranslationDomain.ENTERPRISE, $locale);
  }

  // Actions de la barre d'actions
  const actions = createAdvancedEditActions(handleBack);

  // Breadcrumb
  const breadcrumbItems = [
    { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
    { label: $_("domains.enterprise.title"), href: "/dashboard/enterprise" },
    { label: $_("common.actions.edit"), href: "/dashboard/enterprise/edit" },
  ];

  /**
   * Retour vers la page de détails
   */
  function handleBack(): void {
    goto("/dashboard/enterprise");
  }

  /**
   * Initial enterprise loading
   */
  onMount(async () => {
    try {
      loading = true;
      error = null;

      logger.debug("Loading enterprise");
      enterprise = await enterpriseService.getEnterprise();

      logger.debug("Enterprise loaded", {
        hasEnterprise: enterprise !== null,
      });
    } catch (err) {
      logger.error("Error loading enterprise", err);
      error = $_("domains.enterprise.messages.loadError");
    } finally {
      loading = false;
    }
  });

  /**
   * Enterprise save
   */
  async function handleSubmit(event: CustomEvent): Promise<void> {
    try {
      saving = true;
      error = null;

      const formData = (event as CustomEvent<UpdateEnterpriseRequest>).detail;
      logger.debug("Saving enterprise");

      // Save enterprise
      enterprise = await enterpriseService.saveEnterprise(formData);

      logger.info($_("domains.enterprise.messages.updateSuccess"));

      // Rediriger vers la page de détails
      goto("/dashboard/enterprise");
    } catch (err) {
      logger.error("Error during save", err);

      if (err instanceof Error) {
        // Handle validation errors
        if (err.message.includes("validation")) {
          error = $_("common.messages.validationFailed");
        } else {
          error = $_("domains.enterprise.messages.saveError") + ": " + err.message;
        }
      } else {
        error = $_("domains.enterprise.errors.generalError");
      }
    } finally {
      saving = false;
    }
  }

  /**
   * Cancel modifications
   */
  function handleCancel(): void {
    goto("/dashboard/enterprise");
  }
</script>

<svelte:head>
  <title>{$_("domains.enterprise.edit.pageTitle")}</title>
</svelte:head>

<div class="container mx-auto px-4 py-6">
  <!-- En-tête de page -->
  <PageHeader title={$_("domains.enterprise.edit.title")} {actions} {breadcrumbItems} />

  <!-- Contenu principal -->
  <div class="mt-6">
    {#if loading}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">{$_("domains.enterprise.messages.loadingData")}</p>
      </div>
    {:else if error}
      <div class="alert alert-error">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="stroke-current shrink-0 h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <span>{error}</span>
      </div>
    {:else}
      <!-- Formulaire d'édition -->
      <div class="max-w-4xl mx-auto">
        <EnterpriseForm
          mode="edit"
          {enterprise}
          loading={saving}
          on:submit={handleSubmit}
          on:cancel={handleCancel}
        />
      </div>
    {/if}
  </div>
</div>
