<script lang="ts">
  import { _ } from "$lib/i18n";
  import { locale, getCurrentLocale, t } from "$lib/i18n";
  import { createEventDispatcher, onMount } from "svelte";
  import { get } from 'svelte/store';
  
  // Helper function to get translation
  const getTranslation = (key: string) => get(t)(key);

  // Props pour contrôler les différents modes de test
  export let showAriaLabels: boolean = false;
  export let showDescriptions: boolean = false;
  export let showLiveRegions: boolean = false;
  export let showKeyboardShortcuts: boolean = false;
  export let showSkipLinks: boolean = false;
  export let showScreenReaderContent: boolean = false;
  export let showLanguageAnnouncements: boolean = false;
  export let showLandmarks: boolean = false;
  export let showVoiceCommands: boolean = false;
  export let showDynamicContent: boolean = false;

  const dispatch = createEventDispatcher();

  let currentLocale = getCurrentLocale();
  let updateCount: number = 0;
  let lastUpdate: string = "";
  let dynamicContent: string = "";

  // Réagir aux changements de locale
  $: {
    if (currentLocale !== $locale) {
      currentLocale = $locale || "fr";
      if (showLanguageAnnouncements) {
        announceLanguageChange(currentLocale);
      }
    }
  }

  function announceLanguageChange(newLocale: string): void {
    const announcement =
      newLocale === "fr"
        ? getTranslation("common.langueChangeeVersFrancais")
        : "Language changed to English";

    // Simuler une annonce pour lecteur d'écran
    const announcer = document.getElementById("language-announcer");
    if (announcer) {
      announcer.textContent = announcement;
    }
  }

  function handleUpdate(...args: any[]): any {
    updateCount++;
    lastUpdate = new Date().toLocaleTimeString();

    if (currentLocale === "fr") {
      dynamicContent = `Contenu mis à jour ${updateCount} fois. Dernière mise à jour: ${lastUpdate}`;
    } else {
      dynamicContent = `Content updated ${updateCount} times. Last update: ${lastUpdate}`;
    }

    dispatch("update", { count: updateCount, time: lastUpdate });
  }

  function handleCreate(...args: any[]): any {
    const message =
      currentLocale === "fr" ? getTranslation("common.elementCree") : "Item created";

    // Simuler une action de création
    const feedback = document.getElementById("action-feedback");
    if (feedback) {
      feedback.textContent = message;
    }

    dispatch("create");
  }

  function handleKeyboardShortcut(event: KeyboardEvent): void {
    if (event.ctrlKey && event.key === "n") {
      event.preventDefault();
      handleCreate();
    }
  }

  function skipToMain(...args: any[]): any {
    const mainContent = document.getElementById("main-content");
    if (mainContent) {
      mainContent.focus();
    }
  }

  onMount(() => {
    if (showKeyboardShortcuts) {
      document.addEventListener("keydown", handleKeyboardShortcut);
      return () => {
        document.removeEventListener("keydown", handleKeyboardShortcut);
      };
    }
  });

  // Auto-generated variable declarations to fix TypeScript errors
  let actions: any[] = [];
</script>

<!-- Skip Links -->
{#if showSkipLinks}
  <div class="skip-links">
    <a
      href="#main-content"
      class="skip-link"
      on:click|preventDefault={skipToMain}
    >
      {$_("accessibility.skipToMainContent", {
        default:
          currentLocale === "fr"
            ? "Aller au contenu principal"
            : "Skip to main content",
      })}
    </a>
  </div>
{/if}

<!-- Landmarks -->
{#if showLandmarks}
  <div class="landmarks-demo">
    <header>
      <h1>
        {$_("accessibility.siteTitle", {
          default:
            currentLocale === "fr" ? getTranslation("forms.titreDuSite") : "Site Title",
        })}
      </h1>
    </header>

    <nav
      aria-label={$_("accessibility.mainNavigation", {
        default:
          currentLocale === "fr" ? "Navigation principale" : "Main navigation",
      })}
    >
      <ul>
        <li><a href="#home">{$_("navigation.main.dashboard")}</a></li>
        <li><a href="#about">{$_("navigation.main.portfolio")}</a></li>
      </ul>
    </nav>

    <main id="main-content" tabindex="-1">
      <h2>
        {$_("accessibility.mainContent", {
          default:
            currentLocale === "fr" ? "Contenu principal" : "Main Content",
        })}
      </h2>
      <p>
        {$_(getTranslation("forms.accessibilityMaincontentdescription"), {
          default:
            currentLocale === "fr"
              ? getTranslation("common.ceciEstLeContenuPrincipalDeLaPage")
              : $_("domains.common.general.thisIsTheMainContentOfTh"),
        })}
      </p>
    </main>

    <footer>
      <p>
        {$_("accessibility.footer", {
          default: currentLocale === "fr" ? $_("domains.common.general.piedDePage") : "Footer",
        })}
      </p>
    </footer>
  </div>
{/if}

<!-- Aria Labels -->
{#if showAriaLabels}
  <div class="aria-labels-demo">
    <button
      aria-label={$_("common.actions.create") +
        " " +
        $_("domains.businessPlan.title")}
      class="action-button"
      on:click={handleCreate}
    >
      {$_("common.actions.create")}
    </button>

    <button
      aria-label={$_("common.actions.edit") +
        " " +
        $_("domains.businessPlan.title")}
      class="action-button"
    >
      {$_("common.actions.edit")}
    </button>

    <button
      aria-label={$_("common.actions.delete") +
        " " +
        $_("domains.businessPlan.title")}
      class="action-button"
    >
      {$_("common.actions.delete")}
    </button>
  </div>
{/if}

<!-- Descriptions -->
{#if showDescriptions}
  <div class="descriptions-demo">
    <label for="demo-input">
      {$_("common.forms.title")}
    </label>
    <input
      id="demo-input"
      type="text"
      aria-describedby="demo-input-description"
      aria-required="true"
    />
    <div id="demo-input-description" class="field-description">
      {$_("common.forms.required")}
    </div>
  </div>
{/if}

<!-- Live Regions -->
{#if showLiveRegions}
  <div class="live-regions-demo">
    <button aria-label="Action" on:click={handleUpdate}>
      {$_("common.actions.refresh")}
    </button>

    <div role="status" aria-live="polite" class="status-message">
      {#if updateCount > 0}
        {currentLocale === "fr"
          ? `Mis à jour ${updateCount} fois`
          : `Updated ${updateCount} times`}
      {/if}
    </div>

    <div role="alert" aria-live="assertive" class="alert-message">
      <!-- Les alertes apparaîtront ici -->
    </div>
  </div>
{/if}

<!-- Keyboard Shortcuts -->
{#if showKeyboardShortcuts}
  <div class="keyboard-shortcuts-demo">
    <button
      aria-label="Action"
      on:click={handleCreate}
      title={$_("accessibility.keyboardShortcut", { default: "Ctrl+N" })}
      data-voice-command={currentLocale === "fr" ? "créer" : "create"}
    >
      {$_("common.actions.create")}
    </button>

    <div id="action-feedback" role="status" aria-live="polite"></div>
  </div>
{/if}

<!-- Screen Reader Content -->
{#if showScreenReaderContent}
  <div class="screen-reader-demo">
    <button
      aria-label={currentLocale === "fr"
        ? getTranslation("actions.creerUnNouvelElement")
        : "Create new item"}
      class="primary-button"
    >
      <span aria-hidden="true">+</span>
      <span class="sr-only">
        {currentLocale === "fr"
          ? getTranslation("actions.creerUnNouvelElement")
          : "Create new item"}
      </span>
    </button>

    <div class="content-with-headings">
      <h2>{$_("domains.businessPlan.title")}</h2>
      <h3>{$_("domains.swot.title")}</h3>
      <p>
        {$_("accessibility.sampleContent", {
          default:
            currentLocale === "fr"
              ? $_("domains.common.general.contenuDExemplePourLesTes")
              : $_("domains.common.general.sampleContentForTesting"),
        })}
      </p>
    </div>
  </div>
{/if}

<!-- Language Announcements -->
{#if showLanguageAnnouncements}
  <div class="language-announcements-demo">
    <div
      id="language-announcer"
      role="status"
      aria-live="polite"
      class="sr-only"
    >
      <!-- Les annonces de changement de langue apparaîtront ici -->
    </div>
  </div>
{/if}

<!-- Voice Commands -->
{#if showVoiceCommands}
  <div class="voice-commands-demo">
    <button
      data-voice-command={currentLocale === "fr" ? "créer" : "create"}
      aria-label={currentLocale === "fr"
        ? getTranslation("actions.creerCommandeVocaleCreer")
        : "Create (voice command: create)"}
    >
      {$_("common.actions.create")}
    </button>

    <button
      data-voice-command={currentLocale === "fr" ? "modifier" : "edit"}
      aria-label={currentLocale === "fr"
        ? getTranslation("actions.modifierCommandeVocaleModifier")
        : "Edit (voice command: edit)"}
    >
      {$_("common.actions.edit")}
    </button>
  </div>
{/if}

<!-- Dynamic Content -->
{#if showDynamicContent}
  <div class="dynamic-content-demo">
    <button aria-label="Action" on:click={handleUpdate}> Update </button>

    <div role="status" aria-live="polite" class="dynamic-content">
      {dynamicContent}
    </div>
  </div>
{/if}

<style>
  .skip-links {
    position: absolute;
    top: -40px;
    left: 6px;
    background: white;
    z-index: 1000;
  }

  .skip-link {
    position: absolute;
    left: -10000px;
    top: auto;
    width: 1px;
    height: 1px;
    overflow: hidden;
  }

  .skip-link:focus {
    position: static;
    width: auto;
    height: auto;
    padding: 8px;
    background: #000;
    color: #fff;
    text-decoration: none;
    border-radius: 4px;
  }

  .landmarks-demo {
    max-width: 800px;
    margin: 0 auto;
  }

  .landmarks-demo header {
    background: #f0f0f0;
    padding: 1rem;
    border-bottom: 1px solid #ccc;
  }

  .landmarks-demo nav {
    background: #e0e0e0;
    padding: 0.5rem;
  }

  .landmarks-demo nav ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    gap: 1rem;
  }

  .landmarks-demo nav a {
    color: #333;
    text-decoration: none;
    padding: 0.5rem;
  }

  .landmarks-demo nav a:hover {
    background: #d0d0d0;
    border-radius: 4px;
  }

  .landmarks-demo main {
    padding: 2rem;
    min-height: 200px;
  }

  .landmarks-demo main:focus {
    outline: 2px solid #007cba;
    outline-offset: 2px;
  }

  .landmarks-demo footer {
    background: #f0f0f0;
    padding: 1rem;
    border-top: 1px solid #ccc;
    text-align: center;
  }

  .aria-labels-demo,
  .descriptions-demo,
  .live-regions-demo,
  .keyboard-shortcuts-demo,
  .screen-reader-demo,
  .voice-commands-demo,
  .dynamic-content-demo {
    padding: 1rem;
    margin: 1rem 0;
    border: 1px solid #ddd;
    border-radius: 4px;
  }

  .action-button,
  .primary-button {
    padding: 0.75rem 1rem;
    margin: 0.5rem;
    border: 1px solid #ccc;
    border-radius: 4px;
    background: #fff;
    cursor: pointer;
    min-width: 44px;
    min-height: 44px;
  }

  .action-button:hover,
  .primary-button:hover {
    background: #f0f0f0;
  }

  .action-button:focus,
  .primary-button:focus {
    outline: 2px solid #007cba;
    outline-offset: 2px;
  }

  .primary-button {
    background: #007cba;
    color: white;
    border-color: #005a87;
  }

  .primary-button:hover {
    background: #005a87;
  }

  .field-description {
    font-size: 0.875rem;
    color: #666;
    margin-top: 0.25rem;
  }

  .status-message,
  .alert-message {
    padding: 0.5rem;
    margin: 0.5rem 0;
    border-radius: 4px;
  }

  .status-message {
    background: #e6f3ff;
    border: 1px solid #b3d9ff;
  }

  .alert-message {
    background: #ffe6e6;
    border: 1px solid #ffb3b3;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .content-with-headings h2 {
    font-size: 1.5rem;
    margin: 1rem 0 0.5rem 0;
  }

  .content-with-headings h3 {
    font-size: 1.25rem;
    margin: 0.75rem 0 0.5rem 0;
  }

  .dynamic-content {
    padding: 1rem;
    background: #f9f9f9;
    border: 1px solid #ddd;
    border-radius: 4px;
    margin-top: 1rem;
    min-height: 2rem;
  }

  /* Assurer un contraste suffisant */
  button {
    color: #333;
  }

  button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  /* Cibles tactiles suffisamment grandes */
  button,
  a,
  input {
    min-width: 44px;
    min-height: 44px;
  }

  input {
    padding: 0.75rem;
    border: 1px solid #ccc;
    border-radius: 4px;
    font-size: 1rem;
  }

  input:focus {
    outline: 2px solid #007cba;
    outline-offset: 2px;
    border-color: #007cba;
  }

  label {
    display: block;
    margin-bottom: 0.5rem;
    font-weight: 600;
  }
</style>
