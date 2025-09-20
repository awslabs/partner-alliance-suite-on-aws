<!--
  Composant de sélection de langue avec sauvegarde des préférences
  Implémente le changement de langue en temps réel avec mise à jour de tous les textes
-->
<script lang="ts">
  import { onMount } from "svelte";
  import {
    locale,
    setLocale,
    getCurrentLocale,
    getAvailableLocales,
    translationLoading,
    currentLocaleConfig,
  } from "$lib/i18n";
  import { _ } from "$lib/i18n";
  import Icon from "$lib/components/ui/Icon.svelte";
  import type { LocaleConfig } from "$lib/i18n/types";

  // Props
  export let variant: "dropdown" | "buttons" | "compact" = "dropdown";
  export let showFlags = true;
  export let showNames = true;
  export let size: "sm" | "md" | "lg" = "md";
  export let className = "";

  // État local
  let availableLocales: LocaleConfig[] = [];
  let currentLocale = "";
  let isChanging = false;
  let mounted = false;

  // Charger les locales disponibles
  onMount(() => {
    mounted = true;
    availableLocales = getAvailableLocales();
    currentLocale = getCurrentLocale();
  });

  // Réactivité pour suivre les changements de locale
  $: if (mounted && $locale) {
    currentLocale = $locale;
  }

  // Fonction pour changer de langue
  async function handleLanguageChange(newLocale: string) {
    if (newLocale === currentLocale || isChanging) return;

    try {
      isChanging = true;
      console.log(`🌐 Changement de langue: ${currentLocale} → ${newLocale}`);

      await setLocale(newLocale);

      // Émettre un événement personnalisé pour notifier le changement
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("languageChanged", {
            detail: {
              from: currentLocale,
              to: newLocale,
              timestamp: new Date().toISOString(),
            },
          }),
        );
      }

      console.log(`✅ Langue changée avec succès vers: ${newLocale}`);
    } catch (error) {
      console.error(
        `❌ Erreur lors du changement de langue vers ${newLocale}:`,
        error,
      );

      // Optionnel: afficher une notification d'erreur
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("languageChangeError", {
            detail: {
              targetLocale: newLocale,
              error: error instanceof Error ? error.message : String(error),
            },
          }),
        );
      }
    } finally {
      isChanging = false;
    }
  }

  // Classes CSS basées sur la taille
  $: sizeClasses = {
    sm: "btn-sm text-xs",
    md: "btn-md text-sm",
    lg: "btn-lg text-base",
  };

  // Classes pour les variantes
  $: variantClasses = {
    dropdown: "dropdown dropdown-end",
    buttons: "join",
    compact: "btn-group btn-group-horizontal",
  };
</script>

{#if availableLocales.length > 1}
  <div
    class="language-selector {className}"
    class:opacity-50={$translationLoading}
  >
    {#if variant === "dropdown"}
      <!-- Variante dropdown -->
      <div class={variantClasses.dropdown}>
        <div
          tabindex="0"
          role="button"
          class="btn btn-ghost {sizeClasses[size]}"
          class:loading={isChanging}
        >
          {#if !isChanging}
            {#if showFlags && $currentLocaleConfig}
              <span class="text-lg">{$currentLocaleConfig.flag}</span>
            {/if}
            {#if showNames && $currentLocaleConfig}
              <span class="hidden sm:inline">{$currentLocaleConfig.name}</span>
            {/if}
            <Icon name="chevron-down" size="xs" />
          {:else}
            <span class="loading loading-spinner loading-xs"></span>
            <span class="hidden sm:inline">{$_("common.states.loading")}</span>
          {/if}
        </div>

        <ul
          class="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52"
        >
          {#each availableLocales as localeConfig}
            <li>
              <button
                class="flex items-center gap-2 {currentLocale ===
                localeConfig.code
                  ? 'active'
                  : ''}"
                on:click={() => handleLanguageChange(localeConfig.code)}
                disabled={isChanging || currentLocale === localeConfig.code}
                aria-label="{$_('common.language')}: {localeConfig.name}"
              >
                {#if showFlags}
                  <span class="text-lg">{localeConfig.flag}</span>
                {/if}
                <span class="flex-1 text-left">{localeConfig.name}</span>
                {#if currentLocale === localeConfig.code}
                  <Icon name="check" size="xs" className="text-success" />
                {/if}
              </button>
            </li>
          {/each}
        </ul>
      </div>
    {:else if variant === "buttons"}
      <!-- Variante boutons -->
      <div class={variantClasses.buttons}>
        {#each availableLocales as localeConfig}
          <button
            class="btn {sizeClasses[size]} {currentLocale === localeConfig.code
              ? 'btn-primary'
              : 'btn-outline'} join-item"
            on:click={() => handleLanguageChange(localeConfig.code)}
            disabled={isChanging || currentLocale === localeConfig.code}
            aria-label="{$_('common.language')}: {localeConfig.name}"
            title={localeConfig.name}
          >
            {#if isChanging && currentLocale === localeConfig.code}
              <span class="loading loading-spinner loading-xs"></span>
            {:else}
              {#if showFlags}
                <span class="text-lg">{localeConfig.flag}</span>
              {/if}
              {#if showNames}
                <span class="hidden sm:inline">{localeConfig.name}</span>
              {/if}
            {/if}
          </button>
        {/each}
      </div>
    {:else if variant === "compact"}
      <!-- Variante compacte -->
      <div class={variantClasses.compact}>
        {#each availableLocales as localeConfig}
          <input
            type="radio"
            name="language-selector"
            class="btn {sizeClasses[size]}"
            aria-label={localeConfig.name}
            checked={currentLocale === localeConfig.code}
            on:change={() => handleLanguageChange(localeConfig.code)}
            disabled={isChanging}
          />
          <div
            class="btn {sizeClasses[size]} {currentLocale === localeConfig.code
              ? 'btn-primary'
              : 'btn-outline'}"
          >
            {#if showFlags}
              <span class="text-lg">{localeConfig.flag}</span>
            {/if}
            {#if showNames}
              <span class="hidden sm:inline text-xs"
                >{localeConfig.code.toUpperCase()}</span
              >
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>
{:else}
  <!-- Affichage de la langue unique si une seule langue disponible -->
  <div class="language-selector-single {className}">
    {#if availableLocales.length === 1}
      <div class="btn btn-ghost {sizeClasses[size]} cursor-default">
        {#if showFlags}
          <span class="text-lg">{availableLocales[0].flag}</span>
        {/if}
        {#if showNames}
          <span class="hidden sm:inline">{availableLocales[0].name}</span>
        {/if}
      </div>
    {/if}
  </div>
{/if}

<style>
  .language-selector {
    transition: opacity 0.2s ease-in-out;
  }

  .language-selector :global(.dropdown-content) {
    border: 1px solid hsl(var(--border-color, var(--fallback-bc)) / 0.2);
  }

  .language-selector-single {
    opacity: 0.7;
  }

  /* Amélioration de l'accessibilité */
  .language-selector button:focus-visible {
    outline: 2px solid hsl(var(--primary));
    outline-offset: 2px;
  }

  /* Animation pour le changement de langue */
  .language-selector.loading {
    pointer-events: none;
  }

  /* Responsive design */
  @media (max-width: 640px) {
    .language-selector :global(.dropdown-content) {
      right: 0;
      left: auto;
    }
  }
</style>
