<!--
  Actions contextuelles pour une activité de roadmap
  Apparaissent au survol de l'activité
-->
<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import type { RoadmapActivity } from '$lib/types/solution-matrix';
  import { _, t } from '$lib/i18n';

  export let activity: RoadmapActivity;
  export let workstreamId: string;
  export let readonly: boolean = false;

  const dispatch = createEventDispatcher();

  // Fonctions d'action
  function handleEdit(): void {
    dispatch('editActivity', { workstreamId, activity });
  }

  function handleDelete(): void {
    dispatch('deleteActivity', { workstreamId, activityId: activity.id });
  }



  // Auto-generated variable declarations to fix TypeScript errors
  let actions: any[] = [];
  export const className: string = '';
</script>

<!-- Actions intégrées dans l'activité, visibles au survol du groupe parent -->
{#if !readonly}
  <div 
    class="activity-actions absolute top-0.5 right-1 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
    role="toolbar"
    tabindex="0"
    aria-label={$_("domains.common.actions.actionsPourLActivitActivit")}
    on:click|stopPropagation
    on:keydown|stopPropagation
  >
    <div class="bg-black/20 backdrop-blur-sm rounded-md p-0.5 flex items-center gap-0.5">
      <!-- Action de modification -->
      <div class="tooltip tooltip-bottom" data-tip="Modifier l'activité">
        <button
          class="btn btn-ghost btn-xs p-1 h-5 min-h-5 hover:bg-white/20 transition-colors"
          on:click={handleEdit}
          aria-label={$_("domains.common.actions.modifierLActivitActivityNa")}
        >
          <Icon name="pencil" size="xs" className="text-white" />
        </button>
      </div>

      <!-- Action de suppression -->
      <div class="tooltip tooltip-bottom" data-tip="Supprimer l'activité">
        <button
          class="btn btn-ghost btn-xs p-1 h-5 min-h-5 hover:bg-red-500/30 transition-colors"
          on:click={handleDelete}
          aria-label={$_("domains.common.actions.supprimerLActivitActivityN")}
        >
          <Icon name="trash" size="xs" className="text-white" />
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .activity-actions {
    pointer-events: auto;
  }
</style>