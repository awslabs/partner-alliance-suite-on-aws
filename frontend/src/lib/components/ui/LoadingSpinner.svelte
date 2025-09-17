<script lang="ts">
  import { _ } from '$lib/i18n';
  
  export let size: "xs" | "sm" | "md" | "lg" = "md";
  export let color:
    | "primary"
    | "secondary"
    | "accent"
    | "neutral"
    | "info"
    | "success"
    | "warning"
    | "error" = "primary";
  export let text: string = "";

  // Classes de taille pour Daisy UI loading
  const sizeClasses = {
    xs: "loading-xs",
    sm: "loading-sm",
    md: "loading-md",
    lg: "loading-lg",
  };

  // Classes de couleur pour Daisy UI
  const colorClasses = {
    primary: "text-primary",
    secondary: "text-secondary",
    accent: "text-accent",
    neutral: "text-neutral",
    info: "text-info",
    success: "text-success",
    warning: "text-warning",
    error: "text-error",
  };

  // Classes de texte selon la taille
  const textSizeClasses = {
    xs: "text-xs",
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
  };



  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;
</script>

<div class="flex items-center justify-center select-none">
  <!-- Daisy UI Loading Spinner -->
  <span
    class="loading loading-spinner {sizeClasses[size]} {colorClasses[color]}"
    role="status"
    aria-label={$_('common.states.loading')}
  ></span>

  <!-- Texte optionnel -->
  {#if text}
    <span class="ml-2 {textSizeClasses[size]} {colorClasses[color]}">
      {text}
    </span>
  {/if}
</div>
