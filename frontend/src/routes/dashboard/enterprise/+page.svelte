<!--
  Page principale Enterprise - Gestion de l'entreprise
  
  Cette page gère l'affichage conditionnel entre le formulaire de création
  et les détails de l'entreprise selon l'état de configuration.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import Icon from '$lib/components/ui/Icon.svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import EnterpriseForm from '$lib/components/domains/enterprise/EnterpriseForm.svelte';
  import EnterpriseDetails from '$lib/components/domains/enterprise/EnterpriseDetails.svelte';
  import { createAdvancedEditActions, createListActions } from '$lib/components/ui/ActionBar/contexts';
  import { enterpriseService } from '$lib/services/enterprise.service';
  import { useEnterpriseGuard } from '$lib/utils/enterprise-guard';
  import type { 
    Enterprise, 
    CreateEnterpriseRequest, 
    UpdateEnterpriseRequest 
  } from '$lib/types/enterprise.types';
  import { logger } from '$lib/utils/logger';

  // État de la page
  let enterprise: Enterprise | null = null;
  let loading = true;
  let saving = false;
  let error: string | null = null;
  let mode: 'view' | 'create' | 'edit' = 'view';

  // Gestion des redirections
  let returnUrl: string | null = null;
  let redirectMessage: string | null = null;

  // Gestion IA globale
  let companyNameForAI = '';
  let globalAILoading = false;
  let showAIMessage = false;
  let prefilledData: any = null;

  // Services
  const enterpriseGuard = useEnterpriseGuard();

  // Variables réactives
  $: isCreateMode = mode === 'create';
  $: isEditMode = mode === 'edit';
  $: isViewMode = mode === 'view';
  $: hasEnterprise = enterprise !== null;
  $: pageTitle = getPageTitle(mode, hasEnterprise, redirectMessage);
  $: breadcrumbItems = getBreadcrumbItems(mode, hasEnterprise);
  $: actions = getPageActions(mode, hasEnterprise, saving);
  $: canUseGlobalAI = companyNameForAI.trim().length >= 2 && !globalAILoading;

  /**
   * Initialisation de la page
   */
  onMount(async () => {
    // Récupérer les paramètres de redirection
    const urlParams = new URLSearchParams($page.url.search);
    returnUrl = enterpriseGuard.getReturnUrl(urlParams);
    redirectMessage = enterpriseGuard.getMessage(urlParams);

    await loadEnterprise();
    
    // Vérifier les paramètres d'URL pour le mode
    const urlMode = urlParams.get('mode');
    
    if (urlMode === 'edit' && hasEnterprise) {
      mode = 'edit';
    } else if (!hasEnterprise) {
      mode = 'create';
    } else {
      mode = 'view';
    }
  });

  /**
   * Charger l'entreprise depuis l'API
   */
  async function loadEnterprise(): Promise<void> {
    try {
      loading = true;
      error = null;
      
      logger.debug('Chargement de l\'entreprise');
      enterprise = await enterpriseService.getEnterprise();
      
      logger.debug('Entreprise chargée:', { hasEnterprise: enterprise !== null });
    } catch (err: any) {
      logger.error('Erreur chargement entreprise:', err);
      error = err.message || 'Erreur lors du chargement de l\'entreprise';
    } finally {
      loading = false;
    }
  }

  /**
   * Gérer la soumission du formulaire (création ou modification)
   */
  async function handleFormSubmit(event: CustomEvent<CreateEnterpriseRequest | UpdateEnterpriseRequest>): Promise<void> {
    try {
      saving = true;
      error = null;
      
      const formData = event.detail;
      logger.debug('Soumission formulaire entreprise:', { name: formData.name, mode });
      
      // Sauvegarder l'entreprise
      enterprise = await enterpriseService.saveEnterprise(formData);
      
      logger.info('Entreprise sauvegardée avec succès');

      // Gérer la redirection de retour si applicable
      if (returnUrl) {
        logger.debug('Redirection vers l\'URL de retour:', { returnUrl });
        await enterpriseGuard.handleReturnRedirect(returnUrl);
        return;
      }
      
      // Sinon, basculer en mode visualisation
      mode = 'view';
      
      // Nettoyer les paramètres de redirection et mettre à jour l'URL
      await enterpriseGuard.cleanupRedirectParams();
    } catch (err: any) {
      logger.error('Erreur sauvegarde entreprise:', err);
      error = err.message || 'Erreur lors de la sauvegarde';
    } finally {
      saving = false;
    }
  }

  /**
   * Gérer l'annulation du formulaire
   */
  async function handleFormCancel(): Promise<void> {
    if (hasEnterprise) {
      // Retour en mode visualisation
      mode = 'view';
      await goto('/dashboard/enterprise', { replaceState: true });
    } else {
      // Retour au tableau de bord si pas d'entreprise
      await goto('/dashboard');
    }
  }

  /**
   * Gérer le pré-peuplement IA
   */
  function handleAIPopulate(event: CustomEvent<{ companyName: string; data: any }>): void {
    const { companyName, data } = event.detail;
    logger.info('Pré-peuplement IA réussi:', { companyName, fieldsCount: Object.keys(data).length });
  }

  /**
   * Gérer la modification de l'entreprise
   */
  async function handleEdit(): Promise<void> {
    mode = 'edit';
    await goto('/dashboard/enterprise?mode=edit', { replaceState: true });
  }

  /**
   * Gérer la réinitialisation de l'entreprise
   */
  async function handleReset(): Promise<void> {
    try {
      saving = true;
      error = null;
      
      logger.debug('Réinitialisation de l\'entreprise');
      await enterpriseService.resetEnterprise();
      
      // Recharger la page en mode création
      enterprise = null;
      mode = 'create';
      
      await goto('/dashboard/enterprise', { replaceState: true });
      
      logger.info('Entreprise réinitialisée avec succès');
    } catch (err: any) {
      logger.error('Erreur réinitialisation entreprise:', err);
      error = err.message || 'Erreur lors de la réinitialisation';
    } finally {
      saving = false;
    }
  }

  /**
   * Obtenir le titre de la page selon le mode
   */
  function getPageTitle(mode: string, hasEnterprise: boolean, redirectMessage?: string | null): string {
    // Si on a un message de redirection, l'utiliser comme titre
    if (redirectMessage) {
      return redirectMessage;
    }

    switch (mode) {
      case 'create':
        return 'Configurer mon entreprise';
      case 'edit':
        return 'Modifier mon entreprise';
      case 'view':
      default:
        return hasEnterprise ? 'Mon entreprise' : 'Configurer mon entreprise';
    }
  }

  /**
   * Obtenir les éléments de breadcrumb
   */
  function getBreadcrumbItems(mode: string, hasEnterprise: boolean): Array<{ label: string; href?: string }> {
    const items: Array<{ label: string; href?: string }> = [
      { label: 'Tableau de bord', href: '/dashboard' }
    ];

    switch (mode) {
      case 'create':
        items.push({ label: 'Configurer mon entreprise' });
        break;
      case 'edit':
        items.push(
          { label: 'Mon entreprise', href: '/dashboard/enterprise' },
          { label: 'Modifier' }
        );
        break;
      case 'view':
      default:
        items.push({ label: 'Mon entreprise' });
        break;
    }

    return items;
  }

  /**
   * Obtenir les actions de la page selon le mode
   */
  function getPageActions(mode: string, hasEnterprise: boolean, saving: boolean) {
    if (isViewMode && hasEnterprise) {
      return createAdvancedEditActions(() => handleReload(), {
        backDisabled: loading
      });
    } else if (isCreateMode) {
      return createListActions(() => goto('/dashboard'), () => {});
    } else if (isEditMode) {
      return createAdvancedEditActions(() => handleFormCancel(), {
        backDisabled: saving
      });
    }
    return [];
  }

  /**
   * Recharger la page
   */
  async function handleReload(): Promise<void> {
    await loadEnterprise();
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
      const { enterpriseAIService } = await import('$lib/services/enterprise-ai.service');
      
      const response = await enterpriseAIService.populateEnterpriseData(companyNameForAI);

      if (response.success && response.data) {
        // Préparer les données pré-remplies
        prefilledData = {
          name: companyNameForAI,
          sector: response.data?.sector || '',
          size: response.data?.size || '',
          description: response.data?.description || '',
          website: response.data?.website || '',
          revenue: response.data?.estimatedRevenue?.toString() || '',
          employeeCount: response.data?.estimatedEmployees?.toString() || '',
          aiGeneratedFields: ['sector', 'size', 'description', 'website', 'revenue', 'employeeCount'].filter(
            field => {
              const data = response.data;
              if (!data) return false;
              return (data as any)[field] || (data as any)[`estimated${field.charAt(0).toUpperCase() + field.slice(1)}`];
            }
          )
        };

        showAIMessage = true;
        logger.info('Pré-peuplement IA global réussi:', { 
          companyName: companyNameForAI, 
          fieldsCount: prefilledData.aiGeneratedFields.length 
        });
      } else {
        error = response.error || 'Aucune information trouvée pour cette entreprise';
      }
    } catch (err: any) {
      logger.error('Erreur pré-peuplement IA global:', err);
      error = err.message || 'Erreur lors du pré-peuplement IA';
    } finally {
      globalAILoading = false;
    }
  }
</script>

<svelte:head>
  <title>{pageTitle} - AWS Partner Alliance Suite</title>
</svelte:head>

<PageHeader 
  title={pageTitle}
  {actions}
  {breadcrumbItems}
/>

<main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <!-- Message de redirection -->
    {#if returnUrl && !hasEnterprise}
      <div class="alert alert-info mb-6">
        <Icon name="info-circle" size="sm" />
        <div>
          <h3 class="font-bold">Configuration requise</h3>
          <div class="text-xs">
            {redirectMessage || 'Vous devez configurer votre entreprise pour continuer.'}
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
          <h3 class="font-bold">Erreur</h3>
          <div class="text-xs">{error}</div>
        </div>
        <button class="btn btn-sm btn-ghost" on:click={() => error = null}>
          <Icon name="x" size="xs" />
        </button>
      </div>
    {/if}

    <!-- Chargement initial -->
    {#if loading}
      <div class="flex items-center justify-center py-12">
        <div class="text-center">
          <LoadingSpinner size="lg" />
          <p class="mt-4 text-gray-600">Chargement de votre entreprise...</p>
        </div>
      </div>
    
    <!-- Mode création -->
    {:else if isCreateMode}
      <div class="max-w-4xl mx-auto">
        <!-- Message d'accueil -->
        <div class="card bg-base-100 shadow-sm mb-6">
          <div class="card-body text-center">
            <Icon name="building" size="2xl" className="text-primary mx-auto mb-4" />
            <h2 class="card-title text-xl justify-center mb-2">
              Bienvenue dans AWS Partner Alliance Suite
            </h2>
            <p class="text-base-content/70 max-w-2xl mx-auto mb-6">
              Pour commencer, configurez les informations de votre entreprise. 
              Ces données seront utilisées dans tous vos business plans, analyses CVP et matrices de solutions.
            </p>
            
            <!-- Bouton IA centralisé -->
            <div class="flex flex-col items-center gap-4">
              <div class="form-control w-full max-w-md">
                <div class="label">
                  <span class="label-text font-medium">Nom de votre entreprise</span>
                </div>
                <input 
                  id="company-name-ai"
                  type="text" 
                  placeholder="Ex: Ma Super Entreprise" 
                  class="input input-bordered w-full"
                  bind:value={companyNameForAI}
                  on:input={handleCompanyNameChange}
                />
              </div>
              
              <button
                class="btn btn-primary gap-2 shadow-none"
                on:click={handleGlobalAIPopulate}
                disabled={!canUseGlobalAI || globalAILoading}
              >
                {#if globalAILoading}
                  <span class="loading loading-spinner loading-sm"></span>
                  Recherche en cours...
                {:else}
                  <Icon name="lightbulb" size="sm" />
                  Utiliser l'IA pour pré-remplir automatiquement
                {/if}
              </button>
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
                Les champs ont été pré-remplis automatiquement. Vous pouvez les modifier selon vos besoins.
              </div>
            </div>
            <button class="btn btn-sm btn-ghost" on:click={() => showAIMessage = false}>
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

    <!-- Mode modification -->
    {:else if isEditMode && enterprise}
      <div class="max-w-4xl mx-auto">
        <EnterpriseForm
          mode="edit"
          {enterprise}
          loading={saving}
          on:submit={handleFormSubmit}
          on:cancel={handleFormCancel}
          on:ai-populate={handleAIPopulate}
        />
      </div>

    <!-- Mode visualisation -->
    {:else if isViewMode && enterprise}
      <div class="max-w-6xl mx-auto">
        <EnterpriseDetails
          {enterprise}
          loading={saving}
          on:edit={handleEdit}
          on:reset={handleReset}
        />
      </div>

    <!-- État d'erreur -->
    {:else}
      <div class="flex items-center justify-center py-12">
        <div class="text-center">
          <Icon name="x-circle" size="2xl" className="text-error mx-auto mb-4" />
          <h2 class="text-xl font-bold text-gray-900 mb-2">
            Erreur de chargement
          </h2>
          <p class="text-gray-600 mb-4">
            Impossible de charger les informations de votre entreprise.
          </p>
          <button class="btn btn-primary" on:click={handleReload}>
            <Icon name="refresh" size="sm" />
            Réessayer
          </button>
        </div>
      </div>
    {/if}
</main>