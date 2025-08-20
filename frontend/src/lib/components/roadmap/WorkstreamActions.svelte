<!--
  Actions contextuelles pour un chantier de roadmap
  Suit les principes UX/UI standardisés
-->
<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import type { RoadmapWorkstream } from '$lib/types/solution-matrix';

  export let workstream: RoadmapWorkstream;
  export let readonly = false;
  export let isEditing = false;

  const dispatch = createEventDispatcher();

  function handleDeleteWorkstream() {
    dispatch('deleteWorkstream', { workstreamId: workstream.id });
  }

  function handleEditWorkstream() {
    dispatch('editWorkstream', { workstreamId: workstream.id });
  }

  function handleAddActivity() {
    dispatch('addActivity', { workstreamId: workstream.id });
  }

  function handleAddMilestone() {
    dispatch('addMilestone', { workstreamId: workstream.id });
  }
</script>

<div class="workstream-actions">
  {#if !readonly}
    <div class="join opacity-0 group-hover:opacity-100 transition-opacity duration-200">
      <!-- Action de suppression (priorité 1) -->
      <div class="tooltip tooltip-bottom" data-tip="Supprimer le chantier">
        <button
          class="btn btn-ghost btn-sm join-item hover:bg-red-50 hover:text-red-600 shadow-none transition-all duration-200"
          on:click={handleDeleteWorkstream}
          type="button"
        >
          <Icon name="trash" size="sm" className="text-red-500" />
        </button>
      </div>

      <!-- Action de modification (priorité 6) -->
      <div class="tooltip tooltip-bottom" data-tip={isEditing ? 'Terminer la modification' : 'Modifier le nom'}>
        <button
          class="btn btn-ghost btn-sm join-item hover:bg-gray-100 hover:text-gray-700 shadow-none transition-all duration-200"
          on:click={handleEditWorkstream}
          type="button"
        >
          <Icon name="pencil" size="sm" className="text-gray-600" />
        </button>
      </div>

      <!-- Action d'ajout d'activité (priorité 9) -->
      <div class="tooltip tooltip-bottom" data-tip="Ajouter une activité">
        <button
          class="btn btn-ghost btn-sm join-item hover:bg-indigo-50 hover:text-indigo-600 shadow-none transition-all duration-200"
          on:click={handleAddActivity}
          type="button"
        >
          <Icon name="plus" size="sm" className="text-indigo-500" />
        </button>
      </div>

      <!-- Action d'ajout de jalon -->
      <div class="tooltip tooltip-bottom" data-tip="Ajouter un jalon">
        <button
          class="btn btn-ghost btn-sm join-item hover:bg-blue-50 hover:text-blue-600 shadow-none transition-all duration-200"
          on:click={handleAddMilestone}
          type="button"
        >
          <Icon name="star" size="sm" className="text-blue-500" />
        </button>
      </div>
    </div>
  {/if}
</div>