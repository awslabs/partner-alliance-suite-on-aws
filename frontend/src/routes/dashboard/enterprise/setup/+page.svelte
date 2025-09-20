<script lang="ts">
  import { _ } from "$lib/i18n";

  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/stores";
  import Icon from "$lib/components/ui/Icon.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import EnterpriseForm from "$lib/components/domains/enterprise/EnterpriseForm.svelte";
  import { createListActions } from "$lib/components/ui/ActionBar/contexts";
  import { enterpriseService } from "$lib/services/enterprise.service";
  import { EnterpriseGuard } from "$lib/utils/enterprise-guard";
  import type {
    CreateEnterpriseRequest,
    UpdateEnterpriseRequest,
  } from "$lib/types/enterprise.types";
  import { logger } from "$lib/utils/logger";

  // État de la page
  let saving: boolean = false;
  let error: string | null = null;
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // Gestion des redirections
  let returnUrl: string | null = null;
  let redirectMessage: string | null = null;

  // Gestion IA globale
  let companyNameForAI = "";
  let globalAILoading: boolean = false;
  let showAIMessage: boolean = false;
  let prefilledData: any = null;

  // Services
  const enterpriseGuard = EnterpriseGuard;

  // Variables réactives
  $: pageTitle = redirectMessage || "Configurer mon entreprise";
  $: breadcrumbItems = getBreadcrumbItems();
  $: actions = createListActions(
    () => goto("/dashboard"),
    () => {},
  );
  $: canUseGlobalAI = companyNameForAI.trim().length >= 2 && !globalAILoading;

  /**
   * Initialisation de la page
   */
  onMount(async () => {
    // Récupérer les paramètres de redirection
    const urlParams = new URLSearchParams($page.url.search);
    returnUrl = enterpriseGuard.getReturnUrl(urlParams);
    redirectMessage = enterpriseGuard.getMessage(urlParams);

    // Vérifier si l'entreprise existe déjà
    try {
      const hasEnterprise = await enterpriseService.checkEnterpriseExists();
      if (hasEnterprise) {
        // Rediriger vers la page principale si l'entreprise existe déjà
        await goto("/dashboard/enterprise");
        return;
      }
    } catch (err) {
      logger.warn(
        $_("states.erreurVerificationEntrepriseExistante"),
        err as Error,
      );
    }
  });

  /**
   * Gérer la soumission du formulaire
   */
  async function handleFormSubmit(
    event: CustomEvent<CreateEnterpriseRequest | UpdateEnterpriseRequest>,
  ): Promise<void> {
    try {
      saving = true;
      error = null;

      const formData = event.detail;
      logger.debug($_("common.creationEntreprise"), { name: formData.name });

      // Sauvegarder l'entreprise
      await enterpriseService.saveEnterprise(formData);

      logger.info($_("states.entrepriseCreeeAvecSucces"));

      // Gérer la redirection de retour si applicable
      if (returnUrl) {
        logger.debug("Redirection vers l'URL de retour:", { returnUrl });
        await enterpriseGuard.handleReturnRedirect();
        return;
      }

      // Sinon, rediriger vers la page principale
      await goto("/dashboard/enterprise");
    } catch (err: any) {
      logger.error($_("states.erreurCreationEntreprise"), err);
      error = err.message || $_("states.erreurLorsDeLaCreation");
    } finally {
      saving = false;
    }
  }

  /**
   * Gérer l'annulation du formulaire
   */
  async function handleFormCancel(): Promise<void> {
    // Retour au tableau de bord
    await goto("/dashboard");
  }

  /**
   * Gérer le pré-peuplement IA
   */
  function handleAIPopulate(
    event: CustomEvent<{ companyName: string; data: any }>,
  ): void {
    const { companyName, data } = event.detail;
    logger.info($_("common.prePeuplementIaReussi"), {
      companyName,
      fieldsCount: Object.keys(data).length,
    });
  }

  /**
   * Obtenir les éléments de breadcrumb
   */
  function getBreadcrumbItems(): Array<{ label: string; href?: string }> {
    return [
      { label: $_("navigation.main.dashboard"), href: "/dashboard" },
      { label: "Configurer mon entreprise" },
    ];
  }

  /**
   * Gérer le changement du nom d'entreprise pour l'IA
   */
  function handleCompanyNameChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    companyNameForAI = target.value;
  }

  /**
   * Gérer le pré-peuplement IA global
   */
  async function handleGlobalAIPopulate(): Promise<void> {
    if (!canUseGlobalAI) return;

    globalAILoading = true;
    error = null;

    try {
      // Importer le service IA
      const { enterpriseAIService } = await import(
        "$lib/services/enterprise-ai.service"
      );

      const response =
        await enterpriseAIService.populateEnterpriseData(companyNameForAI);

      if (response.success && response.data) {
        // Préparer les données pré-remplies
        const allFields = [
          "sector",
          "size",
          "description",
          "website",
          "headquarters",
          "strategy",
          "revenue",
          "employeeCount",
        ];
        const aiFoundFields: string[] = [];
        const aiNotFoundFields: string[] = [];

        // Séparer les champs trouvés vs non trouvés
        allFields.forEach((field: any) => {
          const data = response.data;
          let hasData: boolean = false;
          let fieldValue: any = null;

          if (field === "revenue") {
            fieldValue = data?.estimatedRevenue;
            hasData = !!fieldValue;
          } else if (field === "employeeCount") {
            fieldValue = data?.estimatedEmployees;
            hasData = !!fieldValue;
          } else {
            fieldValue = (data as any)?.[field];
            hasData = !!fieldValue;
          }

          // Debug: Log détaillé pour chaque champ
          console.log(`🔍 Field ${field}:`, {
            fieldValue,
            hasData,
            type: typeof fieldValue,
          });

          if (hasData) {
            aiFoundFields.push(field);
          } else {
            aiNotFoundFields.push(field);
          }
        });

        prefilledData = {
          name: companyNameForAI,
          sector: response?.data.sector || "",
          size: response?.data.size || "",
          description: response?.data.description || "",
          website: response?.data.website || "",
          headquarters: response?.data.headquarters || "",
          strategy: response?.data.strategy || "",
          revenue: response?.data?.estimatedRevenue.toString() || "",
          employeeCount: response?.data?.estimatedEmployees.toString() || "",
          aiGeneratedFields: aiFoundFields, // Champs trouvés par l'IA (bleu)
          aiNotFoundFields: aiNotFoundFields, // Champs non trouvés par l'IA (jaune)
        };

        showAIMessage = true;

        // Debug: Afficher les champs détectés
        console.log("🔍 Debug AI Fields:", {
          aiFoundFields,
          aiNotFoundFields,
          responseData: response.data,
        });

        logger.info($_("common.prePeuplementIaGlobalReussi"), {
          companyName: companyNameForAI,
          fieldsCount: prefilledData.aiGeneratedFields.length,
          foundFields: aiFoundFields,
          notFoundFields: aiNotFoundFields,
        });
      } else {
        error =
          response.error ||
          $_("states.aucuneInformationTrouveePourCetteEntreprise");
      }
    } catch (err: any) {
      logger.error($_("states.erreurPrePeuplementIaGlobal"), err);
      error = err.message || $_("states.erreurLorsDuPrePeuplementIa");
    } finally {
      globalAILoading = false;
    }
  }

  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
</script>

<svelte:head>
  <title>{pageTitle} - Partner Alliance Suite on AWS</title>
</svelte:head>

<PageHeader title={pageTitle} {actions} {breadcrumbItems} />

<main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
  <!-- Message de redirection -->
  {#if returnUrl}
    <div class="alert alert-info mb-6">
      <Icon name="info-circle" size="sm" />
      <div>
        <h3 class="font-bold">Configuration requise</h3>
        <div class="text-xs">
          {redirectMessage ||
            "Vous devez configurer votre entreprise pour continuer."}
          Vous serez redirigé automatiquement après la configuration.
        </div>
      </div>
    </div>
  {/if}

  <!-- Erreur globale -->
  {#if error}
    <div class="alert alert-error mb-6">
      <Icon name="x-circle" size="sm" />
      <div>
        <h3 class="font-bold">Titre</h3>
        <div class="text-xs">{error}</div>
      </div>
      <button
        class="btn btn-sm btn-ghost"
        on:click={() => (error = null)}
        aria-label="Action"
      >
        <Icon name="x" size="xs" />
      </button>
    </div>
  {/if}

  <div class="max-w-4xl mx-auto">
    <!-- Message d'accueil -->
    <div class="card bg-base-100 shadow-sm mb-6">
      <div class="card-body text-center">
        <Icon
          name="building"
          size="2xl"
          className="text-primary mx-auto mb-4"
        />
        <h2 class="card-title text-xl justify-center mb-2">
          Bienvenue dans Partner Alliance Suite on AWS
        </h2>
        <p class="text-base-content/70 max-w-2xl mx-auto mb-6">
          Pour commencer, configurez les informations de votre entreprise. Ces
          données seront utilisées dans tous vos business plans, analyses CVP et
          matrices de solutions.
        </p>

        <!-- Formulaire IA centralisé -->
        <div class="flex justify-center max-w-4xl mx-auto">
          <div class="join w-full max-w-3xl">
            <input
              id="company-name-ai"
              type="text"
              class="input input-bordered join-item flex-1"
              placeholder={$_("forms.nomDeVotreEntreprise")}
              bind:value={companyNameForAI}
              on:input={handleCompanyNameChange}
            />

            <button
              class="btn btn-primary join-item gap-2 shadow-none"
              on:click={handleGlobalAIPopulate}
              disabled={!canUseGlobalAI || globalAILoading}
              aria-label="Générer avec IA globale"
            >
              {#if globalAILoading}
                <span class="loading loading-spinner loading-sm"></span>
                Génération...
              {:else}
                <Icon name="lightbulb" size="sm" />
                Générer
              {/if}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Message d'information IA -->
    {#if showAIMessage}
      <div class="alert alert-info mb-6">
        <Icon name="info-circle" size="sm" />
        <div>
          <h3 class="font-bold">Pré-peuplement IA activé</h3>
          <div class="text-sm">
            Les champs ont été pré-remplis automatiquement. Vous pouvez les
            modifier selon vos besoins.
          </div>
        </div>
        <button
          class="btn btn-sm btn-ghost"
          on:click={() => (showAIMessage = false)}
          aria-label="Fermer le message"
        >
          <Icon name="x" size="xs" />
        </button>
      </div>
    {/if}

    <!-- Formulaire de création -->
    <EnterpriseForm
      mode="create"
      loading={saving}
      {prefilledData}
      on:submit={handleFormSubmit}
      on:cancel={handleFormCancel}
      on:ai-populate={handleAIPopulate}
    />
  </div>
</main>
