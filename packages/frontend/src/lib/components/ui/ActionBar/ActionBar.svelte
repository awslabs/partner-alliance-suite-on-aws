<!--
  Composant ActionBar centralisé pour la standardisation des barres d'actions
  
  Ce composant fournit une interface cohérente pour toutes les actions de page
  avec tri automatique, mapping des icônes/couleurs, et gestion des états.
-->
<script lang="ts">
  import type { ActionConfig, ExtraActionConfig, ActionType, ActionMapping } from './types.js';
  import { _ } from '$lib/i18n';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { t } from '$lib/i18n';

  // Props du composant
  export let actions: ActionConfig[] = [];
  export let extraActions: ExtraActionConfig[] = [];
  export let size: 'sm' | 'md' | 'lg' = 'md';
  export let className: string = '';



  /**
   * Mapping des types d'actions vers leurs configurations visuelles
   * Respecte les couleurs DaisyUI adoucies et les conventions UX définies
   */
  const actionMappings: Record<ActionType, ActionMapping> = {
    // Actions de destruction (rouge adouci)
    delete: { 
      icon: 'trash', 
      colorClass: 'text-red-500', 
      hoverClass: 'hover:bg-red-50 hover:text-red-600' 
    },
    cancel: { 
      icon: 'x', 
      colorClass: 'text-red-500', 
      hoverClass: 'hover:bg-red-50 hover:text-red-600' 
    },
    
    // Actions d'information (bleu adouci)
    info: { 
      icon: 'info-circle', 
      colorClass: 'text-blue-500', 
      hoverClass: 'hover:bg-blue-50 hover:text-blue-600' 
    },
    view: { 
      icon: 'eye', 
      colorClass: 'text-blue-500', 
      hoverClass: 'hover:bg-blue-50 hover:text-blue-600' 
    },
    
    // Actions de modification (gris adouci)
    edit: { 
      icon: 'pencil', 
      colorClass: 'text-gray-600', 
      hoverClass: 'hover:bg-gray-100 hover:text-gray-700' 
    },
    back: { 
      icon: 'arrow-left', 
      colorClass: 'text-gray-600', 
      hoverClass: 'hover:bg-gray-100 hover:text-gray-700' 
    },
    download: { 
      icon: 'download', 
      colorClass: 'text-gray-600', 
      hoverClass: 'hover:bg-gray-100 hover:text-gray-700' 
    },
    
    // Actions de succès/sauvegarde (vert adouci)
    save: { 
      icon: 'check', 
      colorClass: 'text-green-500', 
      hoverClass: 'hover:bg-green-50 hover:text-green-600' 
    },
    
    // Actions de création (primaire adouci)
    create: { 
      icon: 'plus', 
      colorClass: 'text-indigo-500', 
      hoverClass: 'hover:bg-indigo-50 hover:text-indigo-600' 
    }
  };

  /**
   * Ordre de priorité pour le tri automatique des actions
   * De gauche à droite: destruction → information/modification → création
   */
  const actionOrder: Record<ActionType, number> = {
    // Destruction (priorité 1-2)
    delete: 1,
    cancel: 2,
    
    // Information/Modification (priorité 3-7)
    info: 3,
    view: 4,
    download: 5,
    edit: 6,
    back: 7,
    
    // Succès/Sauvegarde (priorité 8)
    save: 8,
    
    // Création (priorité 9)
    create: 9
  };

  /**
   * Classes CSS pour les différentes tailles de boutons
   */
  const sizeClasses = {
    sm: 'btn-sm',
    md: 'btn-md', 
    lg: 'btn-lg'
  };

  /**
   * Tri automatique des actions selon l'ordre défini
   * Garantit une cohérence visuelle à travers toute l'application
   */
  $: sortedActions = [...actions].sort((a, b) => 
    actionOrder[a.type] - actionOrder[b.type]
  );

  /**
   * Récupère la configuration de mapping pour un type d'action
   */
  function getMapping(type: ActionType): ActionMapping {
    return actionMappings[type];
  }

  /**
   * Gère le clic sur une action avec vérification des états
   */
  async function handleClick(action: ActionConfig): Promise<void> {
    // Empêcher l'exécution si l'action est désactivée ou en chargement
    if (action.disabled || action.loading) {
      return;
    }

    try {
      await action.onClick();
    } catch (error) {
      console.error(`Erreur lors de l'exécution de l'action ${action.type}:`, error);
      // L'erreur peut être gérée par le composant parent via des événements
    }
  }

  /**
   * Génère l'ID de test automatique si non fourni
   * Garantit l'unicité pour les tests automatisés
   */
  function getTestId(action: ActionConfig): string {
    return action.testId || `action-${action.type}`;
  }

  /**
   * Génère le label ARIA automatique si non fourni
   * Assure l'accessibilité pour les technologies d'assistance
   */
  function getAriaLabel(action: ActionConfig): string {
    return action.ariaLabel || action.tooltip;
  }

  /**
   * Génère l'ID unique pour l'indicateur de chargement
   * Permet l'association ARIA avec aria-describedby
   */
  function getLoadingId(action: ActionConfig): string {
    return `${getTestId(action)}-loading`;
  }

  /**
   * Détermine si l'action est interactive (non désactivée et non en chargement)
   */
  function isInteractive(action: ActionConfig): boolean {
    return !action.disabled && !action.loading;
  }

  /**
   * Génère les attributs ARIA appropriés selon l'état de l'action
   */
  function getAriaAttributes(action: ActionConfig): any {
    return {
      'aria-label': getAriaLabel(action),
      'aria-disabled': action?.disabled ? true : undefined,
      'aria-describedby': action?.loading ? getLoadingId(action) : undefined
    };
  }




</script>

<!-- 
  Structure principale utilisant le composant join de DaisyUI
  pour grouper visuellement les boutons d'actions
-->
<div 
  class="join {className}" 
  role="group" 
  aria-label={$_('common.actions.availableActions')}
  data-test-id="action-bar"
>
  <!-- Actions supplémentaires personnalisées (à gauche) -->
  {#each extraActions as extraAction}
    <!-- Tooltip wrapper avec positionnement en bas -->
    <div class="tooltip tooltip-bottom" data-tip={extraAction.tooltip} title={extraAction.tooltip}>
      <button
        class="btn btn-ghost join-item {sizeClasses[size]} {extraAction.hoverClass || 'hover:bg-blue-50 hover:text-blue-600'} shadow-none transition-all duration-200"
        on:click={extraAction.onClick}
        disabled={extraAction.disabled || extraAction.loading}
        aria-label={extraAction.ariaLabel || extraAction.tooltip}
        data-test-id={extraAction.testId || `extra-action-${extraAction.icon}`}
        title={extraAction.tooltip}
        type="button"
      >
        {#if extraAction.loading}
          <!-- Indicateur de chargement accessible -->
          <span 
            class="loading loading-spinner loading-xs"
            aria-label="{$_('common.states.loading')} {extraAction.tooltip}"
            role="status"
            aria-live="polite"
          ></span>
        {:else}
          <!-- Icône avec couleurs personnalisables -->
          <Icon 
            name={extraAction.icon} 
            size="sm" 
            className="{extraAction.colorClass || 'text-blue-500'}" 
          />
        {/if}
      </button>
    </div>
  {/each}

  <!-- Actions standardisées (à droite) -->
  {#each sortedActions as action (action.type)}
    {@const mapping = getMapping(action.type)}
    {@const ariaAttrs = getAriaAttributes(action)}
    
    <!-- Tooltip wrapper avec positionnement en bas -->
    <div class="tooltip tooltip-bottom" data-tip={action.tooltip} title={action.tooltip}>
      <button
        class="btn btn-ghost join-item {sizeClasses[size]} {mapping.hoverClass} shadow-none transition-all duration-200"
        on:click={() => handleClick(action)}
        disabled={action.disabled || action.loading}
        aria-label={ariaAttrs['aria-label']}
        aria-disabled={ariaAttrs['aria-disabled']}
        aria-describedby={ariaAttrs['aria-describedby']}
        data-test-id={getTestId(action)}
        tabindex={isInteractive(action) ? 0 : -1}
        title={action.tooltip}
        type="button"
      >
        {#if action.loading}
          <!-- Indicateur de chargement accessible avec ID unique -->
          <span 
            id={getLoadingId(action)}
            class="loading loading-spinner loading-xs"
            aria-label="{$_('common.states.loading')} {action.tooltip}"
            role="status"
            aria-live="polite"
          ></span>
        {:else}
          <!-- Icône avec couleurs dynamiques selon l'état -->
          <Icon 
            name={mapping.icon} 
            size="sm" 
            className="{mapping.colorClass}" 
          />
        {/if}
      </button>
    </div>
  {/each}
</div>

