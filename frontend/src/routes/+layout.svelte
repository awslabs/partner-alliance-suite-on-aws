<script lang="ts">
  import "../app.css";
  import { onMount } from "svelte";
  import { browser } from '$app/environment';
  import { authActions, authStore } from "$lib/stores/auth";
  import { validateConfig } from "$lib/utils/config";
  import { logger } from "$lib/utils/logger";
  import { $t as t } from '$lib/utils/temp-i18n';

  onMount(() => {
    if (browser) {
      // Vérifier la configuration AWS
      const configValid = validateConfig();
      if (!configValid) {
        logger.warn(t('common.configurationAwsIncompleteVeuillezMettreAJourSrcLibUtilsConfigTsAvecVosVraiesValeursAws'));
      }

      // Initialiser l'authentification
      authActions.initialize();
    }
  });


</script>

<svelte:head>
  <meta
    name="description"
    content={t('common.applicationPartnerAllianceSuiteOnAwsGestionDesDomainesMetier')}
  />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
</svelte:head>

<slot />
