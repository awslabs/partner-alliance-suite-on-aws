<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import EnterpriseForm from '$lib/components/domains/enterprise/EnterpriseForm.svelte';
  import { createAdvancedEditActions } from '$lib/components/ui/ActionBar/contexts';
  import { enterpriseService } from '$lib/services/enterprise.service';
  import { useEnterpriseGuard } from '$lib/utils/enterprise-guard';
  import type { 
    Enterprise, 
    CreateEnterpriseRequest, 
    UpdateEnterpriseRequest,
    EnterpriseFormErrors 
  } from '$lib/types/enterprise.types';
  import { logger } from '$lib/utils/logger';

  // État du composant
  let enterprise: Enterprise | null = null;
  let loading = true;
  let saving = false;
  let error: string | null = null;
  let formErrors: EnterpriseFormErrors = {};

  // Actions de la barre d'actions
  const actions = createAdvancedEditActions(handleBack);

  // Breadcrumb
  const breadcrumbItems = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Mon Entreprise', href: '/dashboard/enterprise' },
    { label: 'Modifier', href: '/dashboard/enterprise/edit' }
  ];

  /**
   * Retour vers la page de détails
   */
  function handleBack() {
    goto('/dashboard/enterprise');
  }

  /**
   * Chargement initial de l'entreprise
   */
  onMount(async () => {
    try {
      loading = true;
      error = null;
      
      logger.debug('Chargement de l\'entreprise pour édition');
      enterprise = await enterpriseService.getEnterprise();
      
      logger.debug('Entreprise chargée:', { hasEnterprise: enterprise !== null });
    } catch (err) {
      logger.error('Erreur lors du chargement de l\'entreprise:', err);
      error = 'Impossible de charger les données de l\'entreprise';
    } finally {
      loading = false;
    }
  });

  /**
   * Sauvegarde de l'entreprise
   */
  async function handleSave(formData: CreateEnterpriseRequest | UpdateEnterpriseRequest) {
    try {
      saving = true;
      error = null;
      formErrors = {};
      
      logger.debug('Sauvegarde de l\'entreprise');
      
      // Sauvegarder l'entreprise
      enterprise = await enterpriseService.saveEnterprise(formData);
      
      logger.info('Entreprise sauvegardée avec succès');
      
      // Rediriger vers la page de détails
      goto('/dashboard/enterprise');
      
    } catch (err) {
      logger.error('Erreur lors de la sauvegarde:', err);
      
      if (err instanceof Error) {
        // Gérer les erreurs de validation
        if (err.message.includes('validation')) {
          error = 'Veuillez corriger les erreurs dans le formulaire';
          // TODO: Parser les erreurs de validation spécifiques
        } else {
          error = 'Erreur lors de la sauvegarde: ' + err.message;
        }
      } else {
        error = 'Une erreur inattendue s\'est produite';
      }
    } finally {
      saving = false;
    }
  }

  /**
   * Annulation des modifications
   */
  function handleCancel() {
    goto('/dashboard/enterprise');
  }
</script>

<svelte:head>
  <title>Modifier l'Entreprise - AWS Partner Alliance Suite</title>
</svelte:head>

<div class="container mx-auto px-4 py-6">
  <!-- En-tête de page -->
  <PageHeader 
    title="Modifier l'Entreprise"
    {actions}
    {breadcrumbItems}
  />

  <!-- Contenu principal -->
  <div class="mt-6">
    {#if loading}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">Chargement des données...</p>
      </div>
    {:else if error}
      <div class="alert alert-error">
        <svg xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>{error}</span>
      </div>
    {:else}
      <!-- Formulaire d'édition -->
      <div class="bg-white rounded-lg shadow-sm border p-6">
        <EnterpriseForm
          {enterprise}
          {saving}
          {formErrors}
          on:save={e => handleSave(e.detail)}
          on:cancel={handleCancel}
        />
      </div>
    {/if}
  </div>
</div>