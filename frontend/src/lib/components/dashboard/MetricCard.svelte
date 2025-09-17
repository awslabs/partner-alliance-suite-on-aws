<script lang="ts">
  import Icon from "$lib/components/ui/Icon.svelte";
  import { t } from "$lib/utils/temp-i18n";

  export let title: string;
  export let description: string;
  export let icon: string;
  export let href: string;
  export let value: string | number;
  export let color:
    | "primary"
    | "secondary"
    | "accent"
    | "success"
    | "warning"
    | "error"
    | "info" = "primary";
  export let loading: boolean = false;

  // Mapping des couleurs pour éviter l'interpolation dynamique
  $: colorClasses = {
    primary: {
      text: "text-primary",
      textHover: "group-hover:text-white",
      cardHover: "hover:bg-primary/5 hover:border-primary/20",
      iconHover: "group-hover:bg-primary group-hover:text-white",
      spinner: "text-primary",
    },
    secondary: {
      text: "text-secondary",
      textHover: "group-hover:text-white",
      cardHover: "hover:bg-secondary/5 hover:border-secondary/20",
      iconHover: "group-hover:bg-secondary group-hover:text-white",
      spinner: "text-secondary",
    },
    accent: {
      text: "text-accent",
      textHover: "group-hover:text-white",
      cardHover: "hover:bg-accent/5 hover:border-accent/20",
      iconHover: "group-hover:bg-accent group-hover:text-white",
      spinner: "text-accent",
    },
    success: {
      text: "text-success",
      textHover: "group-hover:text-white",
      cardHover: "hover:bg-success/5 hover:border-success/20",
      iconHover: "group-hover:bg-success group-hover:text-white",
      spinner: "text-success",
    },
    warning: {
      text: "text-warning",
      textHover: "group-hover:text-white",
      cardHover: "hover:bg-warning/5 hover:border-warning/20",
      iconHover: "group-hover:bg-warning group-hover:text-white",
      spinner: "text-warning",
    },
    error: {
      text: "text-error",
      textHover: "group-hover:text-white",
      cardHover: "hover:bg-error/5 hover:border-error/20",
      iconHover: "group-hover:bg-error group-hover:text-white",
      spinner: "text-error",
    },
    info: {
      text: "text-info",
      textHover: "group-hover:text-white",
      cardHover: "hover:bg-info/5 hover:border-info/20",
      iconHover: "group-hover:bg-info group-hover:text-white",
      spinner: "text-info",
    },
  };
</script>

<a {href} class="group block h-full" title={t("common.accederATitle")}>
  <div
    class="card bg-base-100 shadow-lg hover:shadow-xl hover:scale-[1.02] {colorClasses[
      color
    ].cardHover} transition-all duration-300 h-full border border-base-200"
  >
    <div class="card-body p-6 relative">
      {#if loading}
        <div class="flex justify-center py-8">
          <span
            class="loading loading-spinner loading-md {colorClasses[color]
              .spinner}"
          ></span>
        </div>
      {:else}
        <!-- Icône d'accès en haut à droite -->
        <div class="absolute top-4 right-4">
          <div
            class="w-8 h-8 rounded-full bg-gray-100 {colorClasses[color]
              .iconHover} flex items-center justify-center transition-all duration-200"
          >
            <Icon
              name="chevron-right"
              size="sm"
              className="text-gray-400 group-hover:text-white transition-colors duration-200"
            />
          </div>
        </div>

        <!-- Titre en haut -->
        <div
          class="text-sm font-medium text-gray-600 group-hover:text-gray-700 mb-4 pr-12 transition-colors duration-200"
        >
          {title}
        </div>

        <!-- Valeur principale et icône -->
        <div class="flex items-center justify-between mb-4">
          <div
            class="text-4xl font-bold {colorClasses[color]
              .text} transition-colors duration-200"
          >
            {value}
          </div>
          <div class="flex-shrink-0">
            <Icon
              name={icon}
              size="2xl"
              className="{colorClasses[color]
                .text} transition-colors duration-200"
            />
          </div>
        </div>

        <!-- Description en bas -->
        <div
          class="text-xs text-gray-500 group-hover:text-gray-600 transition-colors duration-200"
        >
          {description}
        </div>
      {/if}
    </div>
  </div>
</a>
