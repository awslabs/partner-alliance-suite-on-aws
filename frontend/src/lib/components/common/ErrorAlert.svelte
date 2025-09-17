<script lang="ts">
  import { _ } from "$lib/i18n";

  import { createEventDispatcher } from "svelte";
  import { t } from "$lib/utils/temp-i18n";

  export let message: string;
  export let type: "error" | "warning" | "info" | "success" = "error";
  export let dismissible: boolean = true;
  export let autoClose: boolean = false;
  export let autoCloseDelay = 5000;

  const dispatch = createEventDispatcher<{
    dismiss: void;
  }>();

  let visible: boolean = true;

  function dismiss(...args: any[]): any {
    visible = false;
    dispatch("dismiss");
  }

  // Auto-close functionality
  if (autoClose) {
    setTimeout(() => {
      if (visible) {
        dismiss();
      }
    }, autoCloseDelay);
  }

  // Auto-generated variable declarations to fix TypeScript errors
  let error: string | null = null;
  let actions: any[] = [];
</script>

{#if visible}
  <div class="alert alert-{type}" role="alert">
    <div class="alert-content">
      <div class="alert-icon">
        {#if type === "error"}
          <i class="fas fa-exclamation-circle"></i>
        {:else if type === "warning"}
          <i class="fas fa-exclamation-triangle"></i>
        {:else if type === "info"}
          <i class="fas fa-info-circle"></i>
        {:else if type === "success"}
          <i class="fas fa-check-circle"></i>
        {/if}
      </div>

      <div class="alert-message">
        {message}
      </div>

      {#if dismissible}
        <button
          class="alert-dismiss"
          on:click={dismiss}
          aria-label={$_("common.actions.close")}
        >
          <i class="fas fa-times"></i>
        </button>
      {/if}
    </div>
  </div>
{/if}

<style>
  .alert {
    padding: 1rem;
    margin-bottom: 1rem;
    border: 1px solid transparent;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }

  .alert-content {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .alert-icon {
    flex-shrink: 0;
    font-size: 1.25rem;
  }

  .alert-message {
    flex: 1;
    font-size: 0.875rem;
    line-height: 1.4;
  }

  .alert-dismiss {
    flex-shrink: 0;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0.25rem;
    border-radius: 4px;
    transition: background-color 0.2s;
    font-size: 1rem;
  }

  .alert-dismiss:hover {
    background-color: rgba(0, 0, 0, 0.1);
  }

  .alert-error {
    background-color: #f8d7da;
    border-color: #f5c6cb;
    color: #721c24;
  }

  .alert-error .alert-icon {
    color: #dc3545;
  }

  .alert-warning {
    background-color: #fff3cd;
    border-color: #ffeaa7;
    color: #856404;
  }

  .alert-warning .alert-icon {
    color: #ffc107;
  }

  .alert-info {
    background-color: #d1ecf1;
    border-color: #bee5eb;
    color: #0c5460;
  }

  .alert-info .alert-icon {
    color: #17a2b8;
  }

  .alert-success {
    background-color: #d4edda;
    border-color: #c3e6cb;
    color: #155724;
  }

  .alert-success .alert-icon {
    color: #28a745;
  }
</style>
