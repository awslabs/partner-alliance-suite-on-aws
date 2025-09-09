<!--
  Composant EnterpriseDetails - Affichage des détails d'entreprise
  
  Ce composant affiche les informations d'entreprise en mode lecture
  avec organisation par catégories et actions de modification/réinitialisation.
-->
<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import type { Enterprise, EnterpriseDetailsProps } from '$lib/types/enterprise.types';
  import { ENTERPRISE_SIZES } from '$lib/types/enterprise.types';

  // Props
  export let enterprise: Enterprise;
  export let loading = false;
  export let className = '';

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    edit: void;
    reset: void;
  }>();

  // Variables réactives
  $: completionStats = getCompletionStats(enterprise);
  $: hasAIFields = enterprise.aiGeneratedFields && enterprise.aiGeneratedFields.length > 0;

  /**
   * Calculer les statistiques de complétude
   */
  function getCompletionStats(enterprise: Enterprise): { filled: number; total: number; percentage: number } {
    const fields = [
      'name', 'sector', 'size', 'revenue', 'employeeCount', 
      'headquarters', 'website', 'description'
    ];
    
    const filled = fields.filter(field => {
      const value = enterprise[field as keyof Enterprise];
      return value !== null && value !== undefined && value !== '';
    }).length;
    
    const total = fields.length;
    const percentage = Math.round((filled / total) * 100);
    
    return { filled, total, percentage };
  }

  /**
   * Formater le chiffre d'affaires
   */
  function formatRevenue(revenue: number | undefined, currency: string | undefined): string {
    if (!revenue) return 'Non renseigné';
    
    const formatter = new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: currency || 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
    
    return formatter.format(revenue);
  }

  /**
   * Formater le nombre d'employés
   */
  function formatEmployeeCount(count: number | undefined): string {
    if (!count) return 'Non renseigné';
    
    const formatter = new Intl.NumberFormat('fr-FR');
    return `${formatter.format(count)} employé${count > 1 ? 's' : ''}`;
  }

  /**
   * Obtenir le label d'une taille d'entreprise
   */
  function getSizeLabel(size: string | undefined): string {
    if (!size) return 'Non renseignée';
    
    const sizeOption = ENTERPRISE_SIZES.find((s: any) => s.value === size);
    return sizeOption ? sizeOption.label : size;
  }

  /**
   * Formater une URL pour l'affichage
   */
  function formatWebsiteUrl(url: string | undefined): string {
    if (!url) return '';
    
    // Retirer le protocole pour l'affichage
    return url.replace(/^https?:\/\//, '');
  }

  /**
   * Vérifier si un champ a été généré par l'IA
   */
  function isFieldAIGenerated(fieldName: string): boolean {
    return enterprise.aiGeneratedFields?.includes(fieldName) || false;
  }

  /**
   * Formater une date
   */
  function formatDate(dateString: string | undefined): string {
    if (!dateString) return 'Non disponible';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Date invalide';
    }
  }

  /**
   * Gérer la modification
   */
  function handleEdit(): void {
    dispatch('edit');
  }

  /**
   * Gérer la réinitialisation
   */
  function handleReset(): void {
    const confirmReset = confirm(
      'Êtes-vous sûr de vouloir réinitialiser toutes les informations de votre entreprise ? ' +
      'Cette action est irréversible.'
    );
    
    if (confirmReset) {
      dispatch('reset');
    }
  }

  /**
   * Obtenir la classe CSS pour la barre de progression
   */
  function getProgressBarClass(percentage: number): string {
    if (percentage >= 80) return 'progress-success';
    if (percentage >= 60) return 'progress-warning';
    return 'progress-error';
  }

  /**
   * Obtenir l'icône pour la complétude
   */
  function getCompletionIcon(percentage: number): string {
    if (percentage >= 80) return 'check-circle';
    if (percentage >= 60) return 'alert-circle';
    return 'x-circle';
  }

  /**
   * Obtenir la couleur pour l'icône de complétude
   */
  function getCompletionIconColor(percentage: number): string {
    if (percentage >= 80) return 'text-success';
    if (percentage >= 60) return 'text-warning';
    return 'text-error';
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
          <div class="tooltip tooltip-bottom" data-tip="Réinitialiser l'entreprise">
            <button
              class="btn btn-ghost btn-sm text-error hover:bg-error hover:text-error-content"
              on:click={handleReset}
              disabled={loading}
              data-test-id="reset-enterprise-button"
            >
              <Icon name="refresh" size="sm" />
            </button>
          </div>
          
          <div class="tooltip tooltip-bottom" data-tip="Modifier l'entreprise">
            <button
              class="btn btn-ghost btn-sm text-primary hover:bg-primary hover:text-primary-content"
              on:click={handleEdit}
              disabled={loading}
              data-test-id="edit-enterprise-button"
            >
              {#if loading}
                <LoadingSpinner size="sm" />
              {:else}
                <Icon name="edit" size="sm" />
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
            <span>Profil complété</span>
            <span class="font-medium">{completionStats.percentage}%</span>
          </div>
          <progress 
            class="progress {getProgressBarClass(completionStats.percentage)} w-full" 
            value={completionStats.percentage} 
            max="100"
          ></progress>
        </div>
      </div>
      
      <p class="text-sm text-base-content/70">
        {completionStats.filled} sur {completionStats.total} champs renseignés
      </p>

      <!-- Indicateur IA -->
      {#if hasAIFields}
        <div class="alert alert-info mt-3">
          <Icon name="lightbulb" size="sm" />
          <span class="text-sm">
            Certaines informations ont été pré-remplies automatiquement par l'IA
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
        Informations générales
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Nom -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <label class="text-sm font-medium text-base-content/70">Nom de l'entreprise</label>
            {#if isFieldAIGenerated('name')}
              <Icon name="lightbulb" size="xs" className="text-blue-500" />
            {/if}
          </div>
          <p class="text-base font-medium">{enterprise.name}</p>
        </div>

        <!-- Secteur -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <label class="text-sm font-medium text-base-content/70">Secteur d'activité</label>
            {#if isFieldAIGenerated('sector')}
              <Icon name="lightbulb" size="xs" className="text-blue-500" />
            {/if}
          </div>
          <p class="text-base">{enterprise.sector || 'Non renseigné'}</p>
        </div>

        <!-- Taille -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <label class="text-sm font-medium text-base-content/70">Taille de l'entreprise</label>
            {#if isFieldAIGenerated('size')}
              <Icon name="lightbulb" size="xs" className="text-blue-500" />
            {/if}
          </div>
          <p class="text-base">{getSizeLabel(enterprise.size)}</p>
        </div>

        <!-- ID -->
        <div class="space-y-1">
          <label class="text-sm font-medium text-base-content/70">Identifiant</label>
          <p class="text-base font-mono text-sm">{enterprise.id}</p>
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

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Chiffre d'affaires -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <label class="text-sm font-medium text-base-content/70">Chiffre d'affaires annuel</label>
            {#if isFieldAIGenerated('revenue')}
              <Icon name="lightbulb" size="xs" className="text-blue-500" />
            {/if}
          </div>
          <p class="text-base font-medium text-success">
            {formatRevenue(enterprise.revenue, enterprise.revenueCurrency)}
          </p>
        </div>

        <!-- Nombre d'employés -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <label class="text-sm font-medium text-base-content/70">Nombre d'employés</label>
            {#if isFieldAIGenerated('employeeCount')}
              <Icon name="lightbulb" size="xs" className="text-blue-500" />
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
        Contact et localisation
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Siège social -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <label class="text-sm font-medium text-base-content/70">Siège social</label>
            {#if isFieldAIGenerated('headquarters')}
              <Icon name="lightbulb" size="xs" className="text-blue-500" />
            {/if}
          </div>
          <p class="text-base whitespace-pre-line">
            {enterprise.headquarters || 'Non renseigné'}
          </p>
        </div>

        <!-- Site web -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <label class="text-sm font-medium text-base-content/70">Site web</label>
            {#if isFieldAIGenerated('website')}
              <Icon name="lightbulb" size="xs" className="text-blue-500" />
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
            <p class="text-base">Non renseigné</p>
          {/if}
        </div>
      </div>
    </div>
  </div>

  <!-- Section Description -->
  {#if enterprise.description}
    <div class="card bg-base-100 shadow-sm">
      <div class="card-body">
        <div class="flex items-center gap-2 mb-4">
          <h3 class="card-title text-lg">
            <Icon name="document" size="sm" className="text-warning" />
            Description
          </h3>
          {#if isFieldAIGenerated('description')}
            <Icon name="lightbulb" size="xs" className="text-blue-500" />
          {/if}
        </div>

        <div class="prose prose-sm max-w-none">
          <p class="text-base leading-relaxed whitespace-pre-line">
            {enterprise.description}
          </p>
        </div>
      </div>
    </div>
  {/if}

  <!-- Section Métadonnées -->
  <div class="card bg-base-100 shadow-sm">
    <div class="card-body">
      <h3 class="card-title text-lg mb-4">
        <Icon name="clock" size="sm" className="text-base-content/50" />
        Informations système
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Date de création -->
        <div class="space-y-1">
          <label class="text-sm font-medium text-base-content/70">Créé le</label>
          <p class="text-sm">{formatDate(enterprise.createdAt)}</p>
        </div>

        <!-- Date de modification -->
        <div class="space-y-1">
          <label class="text-sm font-medium text-base-content/70">Modifié le</label>
          <p class="text-sm">{formatDate(enterprise.updatedAt)}</p>
        </div>

        <!-- Créé par -->
        {#if enterprise.createdBy}
          <div class="space-y-1">
            <label class="text-sm font-medium text-base-content/70">Créé par</label>
            <p class="text-sm">{enterprise.createdBy}</p>
          </div>
        {/if}

        <!-- Modifié par -->
        {#if enterprise.updatedBy}
          <div class="space-y-1">
            <label class="text-sm font-medium text-base-content/70">Modifié par</label>
            <p class="text-sm">{enterprise.updatedBy}</p>
          </div>
        {/if}
      </div>

      <!-- Champs générés par IA -->
      {#if hasAIFields}
        <div class="mt-4 pt-4 border-t border-base-300">
          <label class="text-sm font-medium text-base-content/70 mb-2 block">
            Champs pré-remplis par l'IA
          </label>
          <div class="flex flex-wrap gap-2">
            {#each enterprise.aiGeneratedFields || [] as field}
              <span class="badge badge-info badge-sm gap-1">
                <Icon name="lightbulb" size="xs" />
                {field}
              </span>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </div>
</div>