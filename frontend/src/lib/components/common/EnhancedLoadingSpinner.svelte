<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { tweened } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';

  export let size: 'sm' | 'md' | 'lg' | 'xl' = 'md';
  export let text: string = 'Chargement...';
  export let showProgress: boolean = false;
  export let progress: number = 0;
  export let showEstimatedTime: boolean = false;
  export let estimatedTime: number = 0;
  export let variant: 'spinner' | 'dots' | 'pulse' | 'skeleton' = 'spinner';
  export let color: 'primary' | 'secondary' | 'accent' | 'neutral' = 'primary';

  // Animation du progrès
  const animatedProgress = tweened(0, {
    duration: 300,
    easing: cubicOut
  });

  // Temps écoulé
  let elapsedTime = 0;
  let startTime = Date.now();
  let timeInterval: NodeJS.Timeout;

  // Mise à jour du progrès animé
  $: animatedProgress.set(progress);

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
    sm: 'w-4 h-4 text-sm',
    md: 'w-6 h-6 text-base',
    lg: 'w-8 h-8 text-lg',
    xl: 'w-12 h-12 text-xl'
  };

  $: colorClasses = {
    primary: 'text-primary',
    secondary: 'text-secondary',
    accent: 'text-accent',
    neutral: 'text-neutral'
  };
</script>

<div class="enhanced-loading-container flex flex-col items-center justify-center p-4">
  <!-- Indicateur de chargement principal -->
  <div class="loading-indicator mb-3">
    {#if variant === 'spinner'}
      <div class="loading loading-spinner {sizeClasses[size]} {colorClasses[color]}"></div>
    {:else if variant === 'dots'}
      <div class="loading loading-dots {sizeClasses[size]} {colorClasses[color]}"></div>
    {:else if variant === 'pulse'}
      <div class="loading-pulse {sizeClasses[size]} {colorClasses[color]}">
        <div class="pulse-dot"></div>
        <div class="pulse-dot"></div>
        <div class="pulse-dot"></div>
      </div>
    {:else if variant === 'skeleton'}
      <div class="skeleton-loader {sizeClasses[size]}">
        <div class="skeleton-line"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line short"></div>
      </div>
    {/if}
  </div>

  <!-- Texte de chargement -->
  {#if text}
    <div class="loading-text {sizeClasses[size]} font-medium text-base-content/70 mb-2">
      {text}
    </div>
  {/if}

  <!-- Barre de progrès -->
  {#if showProgress}
    <div class="progress-container w-full max-w-xs mb-2">
      <div class="progress progress-{color} w-full">
        <div 
          class="progress-bar transition-all duration-300 ease-out"
          style="width: {$animatedProgress}%"
        ></div>
      </div>
      <div class="progress-text text-xs text-base-content/60 mt-1 text-center">
        {Math.round($animatedProgress)}%
      </div>
    </div>
  {/if}

  <!-- Informations de temps -->
  {#if showEstimatedTime || elapsedTime > 3}
    <div class="time-info text-xs text-base-content/50 text-center">
      {#if elapsedTime > 0}
        <div>Temps écoulé: {formattedElapsedTime}</div>
      {/if}
      {#if showEstimatedTime && estimatedTime > 0}
        <div>Temps estimé: {formattedEstimatedTime}</div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .enhanced-loading-container {
    min-height: 120px;
    animation: fadeIn 0.3s ease-out;
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(-10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  /* Pulse variant */
  .loading-pulse {
    display: flex;
    gap: 0.25rem;
    align-items: center;
  }

  .pulse-dot {
    width: 0.5rem;
    height: 0.5rem;
    background-color: currentColor;
    border-radius: 50%;
    animation: pulse 1.4s ease-in-out infinite both;
  }

  .pulse-dot:nth-child(1) {
    animation-delay: -0.32s;
  }

  .pulse-dot:nth-child(2) {
    animation-delay: -0.16s;
  }

  @keyframes pulse {
    0%, 80%, 100% {
      transform: scale(0);
      opacity: 0.5;
    }
    40% {
      transform: scale(1);
      opacity: 1;
    }
  }

  /* Skeleton variant */
  .skeleton-loader {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    width: 200px;
  }

  .skeleton-line {
    height: 0.75rem;
    background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
    background-size: 200% 100%;
    border-radius: 4px;
    animation: shimmer 1.5s infinite;
  }

  .skeleton-line.short {
    width: 60%;
  }

  @keyframes shimmer {
    0% {
      background-position: -200% 0;
    }
    100% {
      background-position: 200% 0;
    }
  }

  /* Progress bar */
  .progress {
    height: 0.5rem;
    background-color: rgba(0, 0, 0, 0.1);
    border-radius: 9999px;
    overflow: hidden;
    position: relative;
  }

  .progress-bar {
    height: 100%;
    background-color: currentColor;
    border-radius: inherit;
    position: relative;
    overflow: hidden;
  }

  .progress-bar::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.4),
      transparent
    );
    animation: progressShine 2s infinite;
  }

  @keyframes progressShine {
    0% {
      transform: translateX(-100%);
    }
    100% {
      transform: translateX(100%);
    }
  }

  /* Color variants for progress */
  .progress-primary .progress-bar {
    background-color: hsl(var(--p));
  }

  .progress-secondary .progress-bar {
    background-color: hsl(var(--s));
  }

  .progress-accent .progress-bar {
    background-color: hsl(var(--a));
  }

  .progress-neutral .progress-bar {
    background-color: hsl(var(--n));
  }

  /* Responsive adjustments */
  @media (max-width: 640px) {
    .enhanced-loading-container {
      min-height: 100px;
      padding: 1rem;
    }

    .skeleton-loader {
      width: 150px;
    }

    .progress-container {
      max-width: 200px;
    }
  }

  /* Dark mode support */
  @media (prefers-color-scheme: dark) {
    .skeleton-line {
      background: linear-gradient(90deg, #2a2a2a 25%, #3a3a3a 50%, #2a2a2a 75%);
      background-size: 200% 100%;
    }

    .progress {
      background-color: rgba(255, 255, 255, 0.1);
    }
  }

  /* Reduced motion support */
  @media (prefers-reduced-motion: reduce) {
    .enhanced-loading-container,
    .pulse-dot,
    .skeleton-line,
    .progress-bar::after {
      animation: none;
    }

    .loading-indicator {
      animation: none;
    }
  }
</style>