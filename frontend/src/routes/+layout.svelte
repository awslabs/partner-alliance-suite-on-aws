<script lang="ts">
  import "../app.css";
  import { onMount } from "svelte";
  import { browser } from '$app/environment';
  import { authActions, authStore } from "$lib/stores/auth";
  import { validateConfig } from "$lib/utils/config";
  import { logger } from "$lib/utils/logger";
  import { $t as t } from '$lib/utils/temp-i18n';
  import I18nGuard from '$lib/components/i18n/I18nGuard.svelte';
  import I18nInitializer from '$lib/components/i18n/I18nInitializer.svelte';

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

<!-- Initializer pour afficher le statut d'initialisation -->
<I18nInitializer 
  showProgress={true} 
  showErrors={false} 
  autoHide={true} 
  hideDelay={1500} 
/>

<!-- Guard pour s'assurer que l'i18n est prêt avant de rendre le contenu -->
<I18nGuard 
  allowFallbackMode={true}
  showLoader={true}
  loaderMessage="Chargement de l'application..."
  errorMessage="Impossible de charger les traductions. L'application peut ne pas fonctionner correctement."
  minLoadingTime={300}
>
  <slot />
</I18nGuard>
