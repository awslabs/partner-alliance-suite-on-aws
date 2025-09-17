<script lang="ts">
  import { _ } from "$lib/i18n";

  import { onMount, onDestroy } from "svelte";
  import { tweened } from "svelte/motion";
  import { cubicOut } from "svelte/easing";
  import { t } from "$lib/utils/temp-i18n";

  export let size: "sm" | "md" | "lg" | "xl" = "md";
  export let text: string = "";
  export let showProgress: boolean = false;
  export let progress: number = 0;
  export let showEstimatedTime: boolean = false;
  export let estimatedTime: number = 0;
  export let variant: "spinner" | "dots" | "pulse" | "skeleton" = "spinner";
  export let color: "primary" | "secondary" | "accent" | "neutral" = "primary";

  // Animation du progrès
  const animatedProgress = tweened(0, {
    duration: 300,
    easing: cubicOut,
  });

  // Temps écoulé
  let elapsedTime: number = 0;
  let startTime = Date.now();
  let timeInterval: NodeJS.Timeout;

  // Mise à jour du progrès animé
  $: animatedProgress.set(progress);

  // Texte par défaut si non fourni
  $: if (!text) text = $_("common.states.loading");

  // Formatage du temps
  $: formattedElapsedTime = formatTime(elapsedTime);
  $: formattedEstimatedTime = formatTime(estimatedTime);

  onMount(() => {
    startTime = Date.now();
    timeInterval = setInterval(() => {
      elapsedTime = Math.floor((Date.now() - startTime) / 1000);
    }, 1000);
  });

  onDestroy(() => {
    if (timeInterval) {
      clearInterval(timeInterval);
    }
  });

  function formatTime(seconds: number): string {
    if (seconds < 60) {
      return `${seconds}s`;
    }
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  }

  // Classes CSS basées sur les props
  $: sizeClasses = {
    sm: "loading-sm text-sm",
    md: "loading-md text-base",
    lg: "loading-lg text-lg",
    xl: "loading-lg text-xl",
  };

  $: colorClasses = {
    primary: "text-primary",
    secondary: "text-secondary",
    accent: "text-accent",
    neutral: "text-neutral",
  };
</script>

<div
  class="flex flex-col items-center justify-center p-4 min-h-[120px] animate-fade-in"
>
  <!-- Indicateur de chargement principal -->
  <div class="mb-3">
    {#if variant === "spinner"}
      <span
        class="loading loading-spinner {sizeClasses[size]} {colorClasses[
          color
        ]}"
      ></span>
    {:else if variant === "dots"}
      <span
        class="loading loading-dots {sizeClasses[size]} {colorClasses[color]}"
      ></span>
    {:else if variant === "pulse"}
      <div class="flex gap-1 items-center {colorClasses[color]}">
        <div
          class="w-2 h-2 bg-current rounded-full animate-pulse [animation-delay:-0.32s]"
        ></div>
        <div
          class="w-2 h-2 bg-current rounded-full animate-pulse [animation-delay:-0.16s]"
        ></div>
        <div class="w-2 h-2 bg-current rounded-full animate-pulse"></div>
      </div>
    {:else if variant === "skeleton"}
      <div class="flex flex-col gap-2 w-48">
        <div class="skeleton h-3 w-full"></div>
        <div class="skeleton h-3 w-full"></div>
        <div class="skeleton h-3 w-3/5"></div>
      </div>
    {/if}
  </div>

  <!-- Texte de chargement -->
  {#if text}
    <div class="{sizeClasses[size]} font-medium text-base-content/70 mb-2">
      {text}
    </div>
  {/if}

  <!-- Barre de progrès -->
  {#if showProgress}
    <div class="w-full max-w-xs mb-2">
      <progress
        class="progress progress-{color} w-full"
        value={$animatedProgress}
        max="100"
      ></progress>
      <div class="text-xs text-base-content/60 mt-1 text-center">
        {Math.round($animatedProgress)}%
      </div>
    </div>
  {/if}

  <!-- Informations de temps -->
  {#if showEstimatedTime || elapsedTime > 3}
    <div class="text-xs text-base-content/50 text-center">
      {#if elapsedTime > 0}
        <div>Temps écoulé: {formattedElapsedTime}</div>
      {/if}
      {#if showEstimatedTime && estimatedTime > 0}
        <div>Temps estimé: {formattedEstimatedTime}</div>
      {/if}
    </div>
  {/if}
</div>

<!-- Toutes les animations et styles sont maintenant gérés par Tailwind et Daisy UI -->
