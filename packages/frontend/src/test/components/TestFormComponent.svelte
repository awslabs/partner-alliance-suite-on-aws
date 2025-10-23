<script lang="ts">
  import { _, t } from '$lib/i18n';
  import { createEventDispatcher } from 'svelte';
  import { get } from 'svelte/store';
  
  // Helper function to get translation
  const getTranslation = (key: string) => get(t)(key);

  export let formType = 'businessPlan';
  export let showValidationErrors: boolean = false;
  export let showMessages: boolean = false;
  export let showActions: boolean = false;
  export let interactive: boolean = false;

  const dispatch = createEventDispatcher();

  let formData = {
    title: '',
    description: '',
    status: 'draft'
  };

  let isSubmitting: boolean = false;
  let showSuccessMessage: boolean = false;
  let validationErrors: Record<string, string> = {};

  // Simuler des erreurs de validation
  $: if (showValidationErrors) {
    validationErrors = {
      title: $_('common.forms.required'),
      description: $_('common.forms.invalid')
    };
  }

  async function handleSubmit(): Promise<void> {
    if (!interactive) return;

    isSubmitting = true;
    
    // Simuler une soumission
    setTimeout(() => {
      isSubmitting = false;
      showSuccessMessage = true;
      dispatch('submit', formData);
      
      // Masquer le message après 3 secondes
      setTimeout(() => {
        showSuccessMessage = false;
      }, 3000);
    }, 1000);
  }

  function handleCancel(...args: any[]): any {
    dispatch('cancel');
  }



  // Essential variables
  let error: string | null = null;

  // Auto-generated variable declarations to fix TypeScript errors
  let actions: any[] = [];
</script>

<form on:submit|preventDefault={handleSubmit} class="test-form">
  <h2>{$_(`domains.${formType}.title`)}</h2>

  <!-- Champ titre -->
  <div class="form-group">
    <label for="title">
      {$_(`domains.${formType}.fields.title`, { default: $_('common.forms.title') })}
    </label>
    <input
      id="title"
      type="text"
      bind:value={formData.title}
      placeholder={$_(`domains.${formType}.placeholders.title`, { 
        default: $_('common.forms.placeholders.enterTitle') 
      })}
      class:error={validationErrors.title}
    />
    {#if validationErrors.title}
      <span class="error-message">{validationErrors.title}</span>
    {/if}
  </div>

  <!-- Champ description -->
  <div class="form-group">
    <label for="description">
      {$_(`domains.${formType}.fields.description`, { default: $_('common.forms.description') })}
    </label>
    <textarea
      id="description"
      bind:value={formData.description}
      placeholder={$_(`domains.${formType}.placeholders.description`, { 
        default: $_(getTranslation('forms.commonFormsPlaceholdersEnterdescription')) 
      })}
      class:error={validationErrors.description}
    ></textarea>
    {#if validationErrors.description}
      <span class="error-message">{validationErrors.description}</span>
    {/if}
  </div>

  <!-- Champ statut -->
  <div class="form-group">
    <label for="status">
      {$_('common.forms.status')}
    </label>
    <select id="status" bind:value={formData.status}>
      <option value="draft">{$_('common.states.draft')}</option>
      <option value="published">{$_('common.states.published')}</option>
      <option value="archived">{$_('common.states.archived')}</option>
    </select>
  </div>

  <!-- Messages de succès/erreur -->
  {#if showMessages}
    <div class="messages">
      {#if showSuccessMessage}
        <div class="success-message">
          {$_('common.messages.savedSuccessfully')}
        </div>
      {/if}
    </div>
  {/if}

  <!-- État de soumission -->
  {#if isSubmitting}
    <div class="submitting-state">
      {$_('common.states.saving')}
    </div>
  {/if}

  <!-- Actions du formulaire -->
  {#if showActions}
    <div class="form-actions">
      <button 
        aria-label="Action" 
        type="submit" 
        disabled={isSubmitting}
        class="primary-button"
        on:click={handleSubmit}
      >
        {isSubmitting ? $_('common.states.saving') : $_('common.actions.save')}
      </button>
      
      <button 
        aria-label="Action" 
        type="button" 
        disabled={isSubmitting}
        class="secondary-button"
        on:click={handleCancel}
      >
        {$_('common.actions.cancel')}
      </button>
    </div>
  {/if}

  <!-- Validation générale -->
  {#if showValidationErrors}
    <div class="validation-summary">
      <h4>{$_('common.forms.validationErrors')}</h4>
      <ul>
        {#each Object.entries(validationErrors) as [field, error]}
          <li>{error}</li>
        {/each}
      </ul>
    </div>
  {/if}
</form>

<style>
  .test-form {
    max-width: 500px;
    margin: 0 auto;
    padding: 2rem;
    border: 1px solid #ddd;
    border-radius: 8px;
  }

  .form-group {
    margin-bottom: 1.5rem;
  }

  label {
    display: block;
    margin-bottom: 0.5rem;
    font-weight: 600;
    color: #333;
  }

  input,
  textarea,
  select {
    width: 100%;
    padding: 0.75rem;
    border: 1px solid #ccc;
    border-radius: 4px;
    font-size: 1rem;
  }

  input.error,
  textarea.error {
    border-color: #e53e3e;
    background-color: #fed7d7;
  }

  textarea {
    min-height: 100px;
    resize: vertical;
  }

  .error-message {
    display: block;
    margin-top: 0.25rem;
    color: #e53e3e;
    font-size: 0.875rem;
  }

  .messages {
    margin: 1rem 0;
  }

  .success-message {
    padding: 0.75rem;
    background-color: #c6f6d5;
    color: #22543d;
    border: 1px solid #9ae6b4;
    border-radius: 4px;
  }

  .submitting-state {
    text-align: center;
    padding: 1rem;
    color: #666;
    font-style: italic;
  }

  .form-actions {
    display: flex;
    gap: 1rem;
    justify-content: flex-end;
    margin-top: 2rem;
  }

  .primary-button {
    background-color: #3182ce;
    color: white;
    border: none;
    padding: 0.75rem 1.5rem;
    border-radius: 4px;
    cursor: pointer;
    font-size: 1rem;
  }

  .primary-button:hover:not(:disabled) {
    background-color: #2c5aa0;
  }

  .primary-button:disabled {
    background-color: #a0aec0;
    cursor: not-allowed;
  }

  .secondary-button {
    background-color: #e2e8f0;
    color: #4a5568;
    border: 1px solid #cbd5e0;
    padding: 0.75rem 1.5rem;
    border-radius: 4px;
    cursor: pointer;
    font-size: 1rem;
  }

  .secondary-button:hover:not(:disabled) {
    background-color: #cbd5e0;
  }

  .secondary-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .validation-summary {
    margin-top: 1rem;
    padding: 1rem;
    background-color: #fed7d7;
    border: 1px solid #feb2b2;
    border-radius: 4px;
  }

  .validation-summary h4 {
    margin: 0 0 0.5rem 0;
    color: #c53030;
  }

  .validation-summary ul {
    margin: 0;
    padding-left: 1.5rem;
  }

  .validation-summary li {
    color: #c53030;
    margin-bottom: 0.25rem;
  }
</style>