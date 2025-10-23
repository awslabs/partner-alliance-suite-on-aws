<!--
  Actions contextuelles pour un chantier de roadmap
  Suit les principes UX/UI standardisés
-->
<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import type { RoadmapWorkstream } from "$lib/types/solution-matrix";
  import { _, translate } from "$lib/i18n";

  export let workstream: RoadmapWorkstream;
  export let readonly: boolean = false;

  const dispatch = createEventDispatcher();

  const handleDeleteWorkstream = () => {
    if (readonly) return;
    dispatch("deleteWorkstream", { workstreamId: workstream.id });
  };

  const handleAddActivity = () => {
    if (readonly) return;
    dispatch("addActivity", { workstreamId: workstream.id });
  };

  const handleAddMilestone = () => {
    if (readonly) return;
    dispatch("addMilestone", { workstreamId: workstream.id });
  };

  const handleEditWorkstream = () => {
    if (readonly) return;
    dispatch("editWorkstream", { workstreamId: workstream.id });
  };

  // Auto-generated variable declarations to fix TypeScript errors
  let actions: any[] = [];
  export const className: string = "";
  export const isEditing: boolean = false;
</script>

<!-- Actions contextuelles avec apparition au survol -->
<div class="workstream-actions group relative">
  {#if !readonly}
    <div
      class="join opacity-0 group-hover:opacity-100 transition-opacity duration-200"
    >
      <!-- Action de suppression (priorité 1) -->
      <div
        class="tooltip tooltip-bottom"
        data-tip={translate("actions.supprimerLeChantier")}
      >
        <button
          aria-label={$_("domains.common.actions.supprimerLeChantier")}
          class="btn btn-ghost btn-sm join-item hover:bg-red-50 hover:text-red-600 shadow-none transition-all duration-200"
          on:click={handleDeleteWorkstream}
          type="button"
        >
          <Icon name="trash" size="sm" className="text-red-500" />
        </button>
      </div>

      <!-- Action d'édition (priorité 2) -->
      <div
        class="tooltip tooltip-bottom"
        data-tip={translate("common.actions.edit")}
      >
        <button
          aria-label={$_("domains.common.actions.modifierLeChantier")}
          class="btn btn-ghost btn-sm join-item hover:bg-gray-50 hover:text-gray-600 shadow-none transition-all duration-200"
          on:click={handleEditWorkstream}
          type="button"
        >
          <Icon name="pencil" size="sm" className="text-gray-500" />
        </button>
      </div>

      <!-- Action d'ajout d'activité (priorité 9) -->
      <div
        class="tooltip tooltip-bottom"
        data-tip={translate("common.ajouterUneActivite")}
      >
        <button
          aria-label={$_("domains.common.actions.ajouterUneActivit")}
          class="btn btn-ghost btn-sm join-item hover:bg-indigo-50 hover:text-indigo-600 shadow-none transition-all duration-200"
          on:click={handleAddActivity}
          type="button"
          ><Icon name="plus" size="sm" className="text-indigo-500" />
        </button>
      </div>

      <!-- Action d'ajout de jalon (priorité 10) -->
      <div
        class="tooltip tooltip-bottom"
        data-tip={translate("actions.ajouterUnJalon")}
      >
        <button
          aria-label={$_("domains.common.actions.ajouterUnJalon")}
          class="btn btn-ghost btn-sm join-item hover:bg-green-50 hover:text-green-600 shadow-none transition-all duration-200"
          on:click={handleAddMilestone}
          type="button"
        >
          <Icon name="flag" size="sm" className="text-green-500" />
        </button>
      </div>
    </div>
  {/if}
</div>

<style>
  .workstream-actions {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    z-index: 10;
  }
</style>
