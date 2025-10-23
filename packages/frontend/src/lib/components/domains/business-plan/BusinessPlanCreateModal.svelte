<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { CreateBusinessPlanRequest } from "$lib/types/business-plan";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _ } from "$lib/i18n";

  // Props
  export let show: boolean = false;
  export let loading: boolean = false;

  // Events
  const dispatch = createEventDispatcher<{
    create: CreateBusinessPlanRequest;
    cancel: void;
  }>();

  let title: string = "";
  let date = new Date().toISOString().split("T")[0]; // Format YYYY-MM-DD
  let errors: { title?: string; date?: string } = {};

  const validateForm = () => {
    errors = {};

    if (!title.trim()) {
      errors.title = "Le titre est obligatoire";
    }

    if (!date) {
      errors.date = "La date est obligatoire";
    }

    return Object.keys(errors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      dispatch("create", {
        title: title.trim(),
        date,
      });
    }
  };

  const handleCancel = () => {
    // Reset form
    title = "";
    date = new Date().toISOString().split("T")[0];
    errors = {};
    dispatch("cancel");
  };

  const handleKeydown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    } else if (event.key === "Escape") {
      handleCancel();
    }
  };

  // Reset form when modal is shown
  $: if (show) {
    title = "";
    date = new Date().toISOString().split("T")[0];
    errors = {};
  }
</script>

{#if show}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">
        <Icon name="plus" size="sm" className="inline mr-2" />
        Nouveau Business Plan
      </h3>

      <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
      <form on:submit|preventDefault={handleSubmit} on:keydown={handleKeydown}>
        <!-- Titre -->
        <div class="form-control w-full mb-4">
          <label class="label" for="title">
            <span class="label-text"
              >{$_("domains.businessPlan.fields.businessPlanTitle")}
              <span class="text-error">*</span></span
            >
          </label>
          <input
            id="title"
            type="text"
            placeholder={$_("domains.businessPlan.placeholders.titleExample")}
            class="input input-bordered w-full"
            class:input-error={errors.title}
            bind:value={title}
            disabled={loading}
          />
          {#if errors.title}
            <div class="label">
              <span class="label-text-alt text-error">{errors.title}</span>
            </div>
          {/if}
        </div>

        <!-- Date -->
        <div class="form-control w-full mb-6">
          <label class="label" for="date">
            <span class="label-text"
              >{$_("domains.businessPlan.fields.date")} <span class="text-error">*</span></span
            >
          </label>
          <input
            id="date"
            type="date"
            class="input input-bordered w-full"
            class:input-error={errors.date}
            bind:value={date}
            disabled={loading}
          />
          {#if errors.date}
            <div class="label">
              <span class="label-text-alt text-error">{errors.date}</span>
            </div>
          {/if}
        </div>

        <!-- Actions -->
        <div class="modal-action">
          <button
            type="button"
            class="btn btn-outline"
            on:click={handleCancel}
            disabled={loading}
          >
            Annuler
          </button>
          <button type="submit" class="btn btn-primary" disabled={loading}>
            {#if loading}
              <span class="loading loading-spinner loading-sm"></span>
            {:else}
              <Icon name="plus" size="sm" />
            {/if}
            Créer
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
