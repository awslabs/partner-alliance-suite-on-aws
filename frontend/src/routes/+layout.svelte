<script lang="ts">
  import "../app.css";
  import { onMount } from "svelte";
  import { browser } from "$app/environment";
  import { authActions } from "$lib/stores/auth";
  import { validateConfig } from "$lib/utils/config";
  import { logger } from "$lib/utils/logger";
  import { _, initUltraSimpleI18n } from "$lib/i18n/ultra-simple";


  onMount(async () => {
    if (browser) {
      try {
        // Initialiser le système i18n ultra-simple
        initUltraSimpleI18n();

      } catch (error) {
        console.error("Erreur lors de l'initialisation:", error);
      }

      // Vérifier la configuration AWS
      const configValid = validateConfig();
      if (!configValid) {
        logger.warn("Configuration AWS incomplète");
      }

      // Initialiser l'authentification
      authActions.initialize();
    }
  });
</script>

<svelte:head>
  <meta
    name="description"
    content="Partner Alliance Suite on AWS"
  />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
</svelte:head>

<!-- Système ultra-simple - pas besoin de guards complexes -->
<slot />
