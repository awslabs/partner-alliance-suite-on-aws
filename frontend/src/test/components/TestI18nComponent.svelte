<script lang="ts">
  import { _ } from '$lib/i18n';
  import { locale, getCurrentLocale, setLocale, getAvailableLocales } from '$lib/i18n';
  import { BusinessPlanService } from '$lib/services/business-plan.service';
  import { onMount } from 'svelte';
  import { t } from '$lib/i18n';
  import { get } from 'svelte/store';
  
  // Helper function to get translation
  const getTranslation = (key: string) => get(t)(key);
  
  // Props pour contrôler les différents modes de test
  export let showLanguageSelector: boolean = false;
  export let comprehensive: boolean = false;
  export let testMissingKey: boolean = false;
  export let testDomain: string = '';
  export let showLoadingStates: boolean = false;
  export let testApiIntegration: boolean = false;
  export let entityId: string = '';
  export let testExports: boolean = false;
  export let testPartialTranslations: boolean = false;
  export let forceTranslationError: boolean = false;

  let businessPlan: any = null;
  let currentLocale = getCurrentLocale();
  
  // Réagir aux changements de locale
  $: currentLocale = $locale || 'fr';

  onMount(async () => {
    if (testApiIntegration && entityId) {
      try {
        businessPlan = await BusinessPlanService.getById(entityId);
      } catch (error) {
        console.error('Erreur chargement business plan:', error);
      }
    }
  });

  async function handleLanguageChange(event: Event): Promise<void> {
    const target = event.target as HTMLSelectElement;
    await setLocale(target.value);
  }

  function handleExportPPTX(...args: any[]): any {
    console.log('Export PPTX triggered');
  }

  function handleDownload(...args: any[]): any {
    console.log('Download triggered');
  }



  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;
  let actions: any[] = [];
</script>

<!-- Sélecteur de langue -->
{#if showLanguageSelector}
  <div class="language-selector">
    <label for="language-select">
      {$_('common.language', { default: getTranslation('common.language') })}:
    </label>
    <select 
      id="language-select"
      bind:value={currentLocale}
      on:change={handleLanguageChange}
      role="combobox"
      aria-label={getTranslation('common.selectionDeLangue')}
    >
      {#each getAvailableLocales() as localeConfig}
        <option value={localeConfig.code}>
          {localeConfig.flag} {localeConfig.name}
        </option>
      {/each}
    </select>
  </div>
{/if}

<!-- Tests complets des traductions -->
{#if comprehensive}
  <div class="comprehensive-test">
    <!-- Actions communes -->
    <div class="actions-section">
      <button aria-label="Action">{$_('common.actions.create')}</button>
      <button aria-label="Action">{$_('common.actions.edit')}</button>
      <button aria-label="Action">{$_('common.actions.delete')}</button>
      <button aria-label="Action">{$_('common.actions.save')}</button>
      <button aria-label="Action">{$_('common.actions.cancel')}</button>
    </div>

    <!-- États -->
    <div class="states-section">
      <span>{$_('common.states.loading')}</span>
      <span>{$_('common.states.error')}</span>
      <span>{$_('common.states.success')}</span>
      <span>{$_('common.states.empty')}</span>
    </div>

    <!-- Navigation -->
    <div class="navigation-section">
      <span>{$_('navigation.main.dashboard')}</span>
      <span>{$_('navigation.main.portfolio')}</span>
      <span>{$_('navigation.main.plan')}</span>
    </div>

    <!-- Domaines métier -->
    <div class="domains-section">
      <span>{$_('domains.businessPlan.title')}</span>
      <span>{$_('domains.swot.title')}</span>
      <span>{$_('domains.cvp.title')}</span>
      <span>{$_('domains.solutionMatrix.title')}</span>
    </div>
  </div>
{/if}

<!-- Test de clé manquante -->
{#if testMissingKey}
  <div data-testid="missing-key-test">
    {$_('missing.key.that.does.not.exist', { default: '[MISSING: missing.key.that.does.not.exist]' })}
  </div>
{/if}

<!-- Test d'un domaine spécifique -->
{#if testDomain}
  <div data-testid="domain-{testDomain}">
    {$_(`domains.${testDomain}.title`, { default: `Domain ${testDomain}` })}
  </div>
{/if}

<!-- États de chargement -->
{#if showLoadingStates}
  <div class="loading-states">
    <span>{$_('common.states.loading')}</span>
    <span>{$_('common.states.saving')}</span>
    <span>{$_('common.states.deleting')}</span>
    <span>{$_('common.states.processing')}</span>
  </div>
{/if}

<!-- Test d'intégration API -->
{#if testApiIntegration && businessPlan}
  <div class="api-integration-test">
    <h3>{businessPlan.title}</h3>
    <p>{businessPlan.description}</p>
    <span class="status">
      {$_(`common.states.${businessPlan.status}`, { default: businessPlan.status })}
    </span>
  </div>
{/if}

<!-- Test des exports -->
{#if testExports}
  <div class="exports-test">
    <button aria-label="Action" on:click={handleExportPPTX}>
      {$_('common.actions.export')} PPTX
    </button>
    <button aria-label="Action" on:click={handleDownload}>
      {$_('common.actions.download')}
    </button>
  </div>
{/if}

<!-- Test des traductions partielles -->
{#if testPartialTranslations}
  <div class="partial-translations-test">
    <div data-testid="translation-test-1">
      {$_('common.actions.create', { default: 'Create' })}
    </div>
    <div data-testid="translation-test-2">
      {$_('common.actions.edit', { default: 'Edit' })}
    </div>
    <div data-testid="translation-test-3">
      {$_('some.missing.key', { default: 'Default Value' })}
    </div>
  </div>
{/if}

<!-- Test d'erreur de traduction forcée -->
{#if forceTranslationError}
  <div class="translation-error-test">
    <!-- Simuler une erreur en utilisant une clé malformée -->
    <div data-testid="translation-error">
      {$_('', { default: 'Fallback text' })}
    </div>
  </div>
{/if}

<!-- Actions de base toujours présentes -->
<div class="basic-actions">
  <button aria-label="Action">{$_('common.actions.create')}</button>
  <button aria-label="Action">{$_('common.actions.edit')}</button>
  <button aria-label="Action">{$_('common.actions.delete')}</button>
</div>

<style>
  .language-selector {
    margin-bottom: 1rem;
  }

  .comprehensive-test {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .actions-section,
  .states-section,
  .navigation-section,
  .domains-section {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .loading-states {
    display: flex;
    gap: 1rem;
  }

  .api-integration-test {
    border: 1px solid #ccc;
    padding: 1rem;
    border-radius: 4px;
  }

  .exports-test {
    display: flex;
    gap: 0.5rem;
  }

  .partial-translations-test {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .basic-actions {
    display: flex;
    gap: 0.5rem;
    margin-top: 1rem;
  }

  button {
    padding: 0.5rem 1rem;
    border: 1px solid #ccc;
    border-radius: 4px;
    background: white;
    cursor: pointer;
  }

  button:hover {
    background: #f0f0f0;
  }

  .status {
    font-weight: bold;
    color: #666;
  }
</style>