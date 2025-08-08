<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { SwotItem, SwotCategory } from '$lib/types/domains.types';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Props
  export let item: SwotItem | null = null;
  export let category: SwotCategory;
  export let isOpen = false;

  // Events
  const dispatch = createEventDispatcher<{
    save: { item: SwotItem };
    cancel: void;
  }>();

  // Form data
  let formData = {
    title: '',
    description: '',
    actionPlan: ''
  };

  // Category configuration
  const categoryConfig = {
    strengths: {
      label: 'Force',
      color: 'text-green-600',
      icon: 'arrow-trending-up',
      actionLabel: 'Comment accélérer/amplifier cette force ?',
      actionPlaceholder: 'Décrivez comment vous pouvez tirer parti de cette force...'
    },
    weaknesses: {
      label: 'Faiblesse',
      color: 'text-red-600', 
      icon: 'arrow-trending-down',
      actionLabel: 'Comment adresser/corriger cette faiblesse ?',
      actionPlaceholder: 'Décrivez comment vous pouvez corriger cette faiblesse...'
    },
    opportunities: {
      label: 'Opportunité',
      color: 'text-blue-600',
      icon: 'light-bulb', 
      actionLabel: 'Comment saisir/accélérer cette opportunité ?',
      actionPlaceholder: 'Décrivez comment vous pouvez saisir cette opportunité...'
    },
    threats: {
      label: 'Risque',
      color: 'text-orange-600',
      icon: 'exclamation-triangle',
      actionLabel: 'Comment mitiger/adresser ce risque ?', 
      actionPlaceholder: 'Décrivez comment vous pouvez mitiger ce risque...'
    }
  };

  $: config = categoryConfig[category];

  // Initialize form when item or modal opens
  $: if (isOpen) {
    if (item) {
      formData = {
        title: item.title,
        description: item.description,
        actionPlan: item.actionPlan
      };
    } else {
      formData = {
        title: '',
        description: '',
        actionPlan: ''
      };
    }
  }

  // Validation
  $: isValid = formData.title.trim().length > 0 && formData.description.trim().length > 0;

  // Handle save
  function handleSave() {
    if (!isValid) return;

    const swotItem: SwotItem = {
      id: item?.id || '',
      businessPlanId: item?.businessPlanId || '',
      category,
      title: formData.title.trim(),
      description: formData.description.trim(),
      actionPlan: formData.actionPlan.trim(),
      position: item?.position || { x: 50, y: 50 },
      createdAt: item?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: item?.createdBy || ''
    };

    dispatch('save', { item: swotItem });
  }

  // Handle cancel
  function handleCancel() {
    dispatch('cancel');
  }

  // Handle keyboard shortcuts
  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      handleCancel();
    } else if (event.key === 'Enter' && event.ctrlKey) {
      event.preventDefault();
      handleSave();
    }
  }
</script>

<!-- Modal -->
{#if isOpen}
  <div class="modal modal-open" on:keydown={handleKeydown} role="dialog" aria-modal="true" tabindex="-1">
    <div class="modal-box w-11/12 max-w-2xl">
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-3">
          <Icon name={config.icon} size="lg" className={config.color} />
          <div>
            <h3 class="text-xl font-bold">
              {item ? 'Modifier' : 'Créer'} une {config.label.toLowerCase()}
            </h3>
            <p class="text-base-content/70 text-sm">
              {item ? 'Modifiez les informations' : 'Ajoutez une nouvelle'} de cette {config.label.toLowerCase()}
            </p>
          </div>
        </div>
        <button class="btn btn-sm btn-circle btn-ghost" on:click={handleCancel}>
          <Icon name="x-mark" size="sm" />
        </button>
      </div>

      <!-- Form -->
      <form on:submit|preventDefault={handleSave} class="space-y-6">
        <!-- Title -->
        <div class="form-control">
          <label class="label" for="title">
            <span class="label-text font-semibold">Titre *</span>
          </label>
          <input
            id="title"
            type="text"
            class="input input-bordered w-full"
            bind:value={formData.title}
            placeholder="Titre concis de cette {config.label.toLowerCase()}"
            required
            maxlength="100"
          />
          <div class="label">
            <span class="label-text-alt text-base-content/60">
              {formData.title.length}/100 caractères
            </span>
          </div>
        </div>

        <!-- Description -->
        <div class="form-control">
          <label class="label" for="description">
            <span class="label-text font-semibold">Description *</span>
          </label>
          <textarea
            id="description"
            class="textarea textarea-bordered h-24 resize-none"
            bind:value={formData.description}
            placeholder="Décrivez en détail cette {config.label.toLowerCase()}"
            required
            maxlength="500"
          ></textarea>
          <div class="label">
            <span class="label-text-alt text-base-content/60">
              {formData.description.length}/500 caractères
            </span>
          </div>
        </div>

        <!-- Action Plan -->
        <div class="form-control">
          <label class="label" for="actionPlan">
            <span class="label-text font-semibold">{config.actionLabel}</span>
          </label>
          <textarea
            id="actionPlan"
            class="textarea textarea-bordered h-24 resize-none"
            bind:value={formData.actionPlan}
            placeholder={config.actionPlaceholder}
            maxlength="500"
          ></textarea>
          <div class="label">
            <span class="label-text-alt text-base-content/60">
              {formData.actionPlan.length}/500 caractères (optionnel)
            </span>
          </div>
        </div>

        <!-- Actions -->
        <div class="modal-action">
          <button type="button" class="btn btn-outline" on:click={handleCancel}>
            Annuler
          </button>
          <button 
            type="submit" 
            class="btn btn-primary"
            disabled={!isValid}
          >
            <Icon name="check" size="sm" />
            {item ? 'Modifier' : 'Créer'}
          </button>
        </div>
      </form>

      <!-- Keyboard shortcuts help -->
      <div class="mt-4 p-3 bg-base-200 rounded-lg">
        <p class="text-xs text-base-content/60">
          <strong>Raccourcis :</strong> 
          <kbd class="kbd kbd-xs">Échap</kbd> pour annuler • 
          <kbd class="kbd kbd-xs">Ctrl</kbd> + <kbd class="kbd kbd-xs">Entrée</kbd> pour sauvegarder
        </p>
      </div>
    </div>
  </div>
{/if}