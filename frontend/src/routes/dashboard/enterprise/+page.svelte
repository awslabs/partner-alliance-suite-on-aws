<!--
  Page principale Enterprise - Gestion de l'entreprise
  
  Cette page gère l'affichage conditionnel entre le formulaire de création
  et les détails de l'entreprise selon l'état de configuration.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import Icon from '$lib/components/ui/Icon.svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import EnterpriseDetails from '$lib/components/domains/enterprise/EnterpriseDetails.svelte';
  import { createAdvancedEditActions } from '$lib/components/ui/ActionBar/contexts';
  import { enterpriseService } from '$lib/services/enterprise.service';
  import { _ } from '$lib/i18n';
  import type { Enterprise } from '$lib/types/enterprise.types';
  import { logger } from '$lib/utils/logger';
  import { $t as t } from '$lib/utils/temp-i18n';

  // État de la page
  let enterprise: Enterprise | null = null;
  let loading: boolean = true;
  let saving: boolean = false;
  let error: string | null = null;





  // Variables réactives
  $: hasEnterprise = enterprise !== null;
  // Declare variables first
  let breadcrumbItems: any[] = [];
  let actions: any[] = [];

  $: pageTitle = hasEnterprise ? 'Mon entreprise' : 'Configurer mon entreprise';
  $: breadcrumbItems = [{ label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' }, { label: $_('domains.enterprise.title') }];
  $: actions = hasEnterprise ? createAdvancedEditActions(() => handleReload(), { backDisabled: loading }) : [];

  /**
   * Initialisation de la page
   */
  onMount(async () => {
    await loadEnterprise();
    
    // Rediriger vers setup si pas d'entreprise
    if (!hasEnterprise) {
      await goto('/dashboard/enterprise/setup');
      return;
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
      
      logger.debug(t('common.entrepriseChargee'), { hasEnterprise: enterprise !== null });
    } catch (err: any) {
      logger.error(t('states.erreurChargementEntreprise'), err);
      error = err.message || 'Erreur lors du chargement de l\'entreprise';
    } finally {
      loading = false;
    }
  }



  /**
   * Gérer la modification de l'entreprise
   */
  async function handleEdit(): Promise<void> {
    await goto('/dashboard/enterprise/edit');
  }

  /**
   * Gérer la réinitialisation de l'entreprise
   */
  async function handleReset(): Promise<void> {
    console.log('🔄 handleReset appelé dans la page principale');

    try {
      saving = true;
      error = null;
      
      console.log('🔄 Début réinitialisation service');
      logger.debug('Réinitialisation de l\'entreprise');
      await enterpriseService.resetEnterprise();
      
      console.log('🔄 Réinitialisation réussie, redirection vers setup');
      // Rediriger vers la page de setup
      await goto('/dashboard/enterprise/setup');
      
      logger.info(t('states.entrepriseReinitialiseeAvecSucces'));
    } catch (err: any) {
      console.error('🔄 Erreur réinitialisation:', err);
      logger.error(t('states.erreurReinitialisationEntreprise'), err);
      error = err.message || t('states.erreurLorsDeLaReinitialisation');
    } finally {
      saving = false;
    }
  }

  /**
   * Recharger la page
   */
  async function handleReload(): Promise<void> {
    await loadEnterprise();
  }






</script>

<svelte:head>
  <title>{pageTitle} - Partner Alliance Suite on AWS</title>
</svelte:head>

<PageHeader 
  title={pageTitle}
  {actions}
  {breadcrumbItems}
/>

<main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <!-- Erreur globale -->
    {#if error}
      <div class="alert alert-error mb-6">
        <Icon name="x-circle" size="sm" />
        <div>
          <h3 class="font-bold">Titre</h3>
          <div class="text-xs">{error}</div>
        </div>
        <button class="btn btn-sm btn-ghost" on:click={() => error = null} aria-label="Fermer l'erreur">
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
    
    <!-- Mode visualisation -->
    {:else if enterprise}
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
          <button class="btn btn-primary" on:click={handleReload} aria-label="Réessayer">
            <Icon name="refresh" size="sm" />
            Réessayer
          </button>
        </div>
      </div>
    {/if}
</main>