<script lang="ts">
  import "../app.css";
  import { onMount } from "svelte";
  import { browser } from "$app/environment";
  import { authActions, authStore } from "$lib/stores/auth";
  import { validateConfig } from "$lib/utils/config";

  onMount(() => {
    if (browser) {
      // Vérifier la configuration AWS
      const configValid = validateConfig();
      if (!configValid) {
        console.warn(
          "⚠️ Configuration AWS incomplète. Veuillez mettre à jour src/lib/utils/config.ts avec vos vraies valeurs AWS.",
        );
      }

      // Initialiser l'authentification
      authActions.initialize();

      console.log(
        "Application SvelteKit initialisée en mode CSR avec authentification AWS",
      );
    }
  });
</script>

<svelte:head>
  <meta
    name="description"
    content="Application Churros Machine - Gestion des domaines métier"
  />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
</svelte:head>

<slot />
