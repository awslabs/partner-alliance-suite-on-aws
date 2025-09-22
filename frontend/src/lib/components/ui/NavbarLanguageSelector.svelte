<script lang="ts">
  import { locale } from "$lib/i18n";
  import { changeUserLanguage } from "$lib/i18n/services/language-preference.service";
  import Icon from "./Icon.svelte";
  import { t } from "$lib/i18n";

  const languages = [
    { code: "fr", name: $t("common.francais"), flag: "🇫🇷" },
    { code: "en", name: "English", flag: "🇺🇸" },
  ];

  let dropdownElement: HTMLElement;
  let isChanging = false;



  async function handleLanguageChange(languageCode: string): Promise<void> {
    if (isChanging || $locale === languageCode) return;
    
    try {
      isChanging = true;
      console.log(`🌐 Changement de langue: ${$locale} → ${languageCode}`);
      
      // Utiliser le service de préférences pour la persistance
      await changeUserLanguage(languageCode);
      
      console.log(`✅ Langue changée et sauvegardée: ${languageCode}`);
    } catch (error) {
      console.error(`❌ Erreur lors du changement de langue vers ${languageCode}:`, error);
    } finally {
      isChanging = false;
      
      // Fermer le dropdown après le changement de langue
      if (dropdownElement) {
        dropdownElement.blur();
        // Retirer le focus de tous les éléments enfants
        const activeElement = document.activeElement as HTMLElement;
        if (activeElement && dropdownElement.contains(activeElement)) {
          activeElement.blur();
        }
      }
    }
  }

  // Auto-generated variable declarations to fix TypeScript errors
  export const className: string = "";
</script>

<!-- Sélecteur adapté pour navbar sombre -->
<div class="dropdown dropdown-end" bind:this={dropdownElement}>
  <div
    tabindex="0"
    role="button"
    class="btn btn-ghost btn-sm text-gray-300 hover:bg-gray-700 hover:text-white border-none"
    class:loading={isChanging}
    title={$t("navigation.menu.changeLanguage")}
  >
    {#if isChanging}
      <span class="loading loading-spinner loading-xs"></span>
    {:else}
      <Icon name="globe" size="sm" />
      <span class="hidden sm:inline text-xs">
        {languages.find((lang) => lang.code === $locale)?.flag || "🌐"}
      </span>
    {/if}
  </div>

  <ul
    role="menu"
    tabindex="0"
    class="dropdown-content menu bg-base-100 rounded-box z-[1] w-44 p-2 shadow-lg border border-gray-200 mt-2"
  >
    {#each languages as language}
      <li>
        <button
          aria-label="Changer la langue vers {language.name}"
          class="flex items-center gap-3 text-left w-full hover:bg-gray-100 rounded-md p-2 transition-colors"
          class:bg-blue-50={$locale === language.code}
          class:text-blue-700={$locale === language.code}
          class:font-medium={$locale === language.code}
          disabled={isChanging || $locale === language.code}
          on:click={() => handleLanguageChange(language.code)}
        >
          <span class="text-lg">{language.flag}</span>
          <span class="flex-1">{language.name}</span>
          {#if $locale === language.code}
            <Icon name="check" size="xs" className="text-blue-600" />
          {/if}
        </button>
      </li>
    {/each}
  </ul>
</div>
