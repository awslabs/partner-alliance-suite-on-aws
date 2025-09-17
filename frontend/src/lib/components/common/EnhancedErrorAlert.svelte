<script lang="ts">
  import { _ } from "$lib/i18n";

  import { createEventDispatcher } from "svelte";
  import type { EnrichedError } from "$lib/services/error-handler.service";
  import { t } from "$lib/utils/temp-i18n";

  export let error: EnrichedError | null = null;
  export let title: string = "";
  export let dismissible: boolean = true;
  export let showRetryButton: boolean = true;
  export let showDetails: boolean = false;

  const dispatch = createEventDispatcher<{
    dismiss: void;
    retry: void;
    action: { actionType: string };
  }>();

  let visible: boolean = true;
  let detailsExpanded: boolean = false;

  function dismiss(...args: any[]): any {
    visible = false;
    dispatch("dismiss");
  }

  function handleRetry(...args: any[]): any {
    dispatch("retry");
  }

  function handleAction(...args: any[]): any {
    if (error?.actionLabel) {
      dispatch("action", { actionType: error.actionLabel.toLowerCase() });
    }
  }

  function toggleDetails(...args: any[]): any {
    detailsExpanded = !detailsExpanded;
  }

  function formatTimestamp(date: Date): string {
    return date.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  $: alertType = error?.type === "NETWORK_ERROR" ? "warning" : "error";

  // Auto-generated variable declarations to fix TypeScript errors
  let actions: any[] = [];
</script>

{#if visible && error}
  <div
    class="alert {alertType === 'warning'
      ? 'alert-warning'
      : 'alert-error'} animate-in slide-in-from-top-2 duration-300"
    role="alert"
  >
    <div class="flex items-start gap-3 w-full">
      <!-- Icon -->
      <div class="flex-shrink-0 text-xl mt-0.5">
        {#if error.type === "NETWORK_ERROR"}
          <i class="fas fa-wifi" title={t("states.erreurReseau")}></i>
        {:else if error.type === "NOT_FOUND"}
          <i class="fas fa-search" title={t("common.states.notFound")}></i>
        {:else if error.type === "UNAUTHORIZED"}
          <i class="fas fa-lock" title={t("common.nonAutorise")}></i>
        {:else if error.type === "VALIDATION_ERROR"}
          <i
            class="fas fa-exclamation-triangle"
            title={t("states.erreurDeValidation")}
          ></i>
        {:else if error.type === "SERVER_ERROR"}
          <i class="fas fa-server" title={$_("common.messages.serverError")}
          ></i>
        {:else}
          <i class="fas fa-exclamation-circle" title={$_("common.states.error")}
          ></i>
        {/if}
      </div>

      <!-- Content -->
      <div class="flex-1 min-w-0">
        {#if title}
          <div class="font-semibold text-sm mb-1">{title}</div>
        {/if}

        <div class="text-sm leading-relaxed mb-2">
          {error.userMessage}
        </div>

        {#if showDetails && (error.context.operation || error.context.tabType)}
          <div class="flex flex-wrap gap-2 mb-2">
            {#if error.context.operation}
              <span class="badge badge-neutral badge-sm"
                >Opération: {error.context.operation}</span
              >
            {/if}
            {#if error.context.tabType}
              <span class="badge badge-neutral badge-sm"
                >Onglet: {error.context.tabType}</span
              >
            {/if}
            <span class="badge badge-neutral badge-sm">
              {formatTimestamp(error.timestamp)}
            </span>
          </div>
        {/if}

        {#if showDetails && detailsExpanded}
          <div
            class="mt-3 p-3 bg-base-200/50 rounded border-l-4 border-base-300"
          >
            <div class="font-medium text-sm mb-2">Détails techniques:</div>
            <div class="text-xs leading-relaxed space-y-1">
              <div><strong>Type:</strong> {error.type}</div>
              <div><strong>Message original:</strong> {error.message}</div>
              {#if error.context.retryCount !== undefined}
                <div>
                  <strong>Tentatives:</strong>
                  {error.context.retryCount}/{error.context.maxRetries}
                </div>
              {/if}
            </div>
          </div>
        {/if}
      </div>

      <!-- Actions -->
      <div class="flex flex-col gap-2 flex-shrink-0">
        {#if error.canRetry && showRetryButton}
          <button
            class="btn btn-sm btn-outline shadow-none"
            on:click={handleRetry}
            title="Réessayer l'opération"
          >
            <i class="fas fa-redo"></i>
            Réessayer
          </button>
        {/if}

        {#if error.actionLabel && !error.canRetry}
          <button
            class="btn btn-sm btn-primary shadow-none"
            on:click={handleAction}
            title={error.actionLabel}
          >
            <i class="fas fa-plus"></i>
            {error.actionLabel}
          </button>
        {/if}

        {#if showDetails}
          <button
            class="btn btn-sm btn-ghost shadow-none"
            on:click={toggleDetails}
            aria-label={detailsExpanded
              ? t("common.masquerLesDetails")
              : t("common.afficherLesDetails")}
            title={detailsExpanded
              ? t("common.masquerLesDetails")
              : t("common.afficherLesDetails")}
          >
            <i
              class="fas fa-{detailsExpanded ? 'chevron-up' : 'dropdown-arrow'}"
            ></i>
          </button>
        {/if}

        {#if dismissible}
          <button
            class="btn btn-sm btn-ghost btn-circle shadow-none"
            on:click={dismiss}
            aria-label={$_("common.actions.close")}
            title={$_("common.actions.close")}
          >
            <i class="fas fa-times"></i>
          </button>
        {/if}
      </div>
    </div>
  </div>
{/if}
