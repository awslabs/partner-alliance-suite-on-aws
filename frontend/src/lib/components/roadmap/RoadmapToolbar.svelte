<!--
  Barre d'actions globale pour la roadmap
  Suit les principes UX/UI standardisés
-->
<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { t } from "$lib/utils/temp-i18n";

  export let readonly: boolean = false;
  export let canAddWorkstream: boolean = true;
  export let hasWorkstreams: boolean = false;

  const dispatch = createEventDispatcher();

  function handleAddWorkstream(...args: any[]): any {
    dispatch("addWorkstream");
  }

  function handleShowHelp(...args: any[]): any {
    dispatch("showHelp");
  }

  export const className: string = "";
</script>

<div class="flex items-center justify-between mb-4">
  <div class="flex items-center gap-3">
    <h2 class="text-lg font-semibold text-base-content">
      Roadmap
      {#if hasWorkstreams}
        <span class="badge badge-primary badge-sm ml-2">
          {hasWorkstreams ? t("common.configuree") : t("states.vide")}
        </span>
      {/if}
    </h2>
  </div>

  {#if !readonly}
    <div class="join">
      <!-- Action d'information/aide -->
      <div
        class="tooltip tooltip-bottom"
        data-tip={t("navigation.aideSurLaRoadmap")}
      >
        <button
          class="btn btn-ghost btn-sm join-item hover:bg-blue-50 hover:text-blue-600 shadow-none transition-all duration-200"
          on:click={handleShowHelp}
          type="button"
          aria-label="Action"
        >
          <Icon name="info-circle" size="sm" className="text-blue-500" />
        </button>
      </div>

      <!-- Action de création de chantier -->
      {#if canAddWorkstream}
        <div class="tooltip tooltip-bottom" data-tip="Ajouter un chantier">
          <button
            aria-label="Action"
            class="btn btn-ghost btn-sm join-item hover:bg-indigo-50 hover:text-indigo-600 shadow-none transition-all duration-200"
            on:click={handleAddWorkstream}
            type="button"
          >
            <Icon name="plus" size="sm" className="text-indigo-500" />
          </button>
        </div>
      {/if}
    </div>
  {/if}
</div>
