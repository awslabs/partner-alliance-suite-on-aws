<script lang="ts">
  import "../app.css";
  import { onMount } from "svelte";
  import { browser } from "$app/environment";
  import { authActions, authStore } from "$lib/stores/auth";
  import { validateConfig } from "$lib/utils/config";
  import { logger } from "$lib/utils/logger";
  import { _, t } from "$lib/i18n";
  import I18nGuard from "$lib/components/i18n/I18nGuard.svelte";
  import I18nInitializer from "$lib/components/i18n/I18nInitializer.svelte";
  import { initializeMultiLanguage } from "$lib/i18n/services/multi-language.service";

  onMount(async () => {
    if (browser) {
      try {
        // Initialiser le système multi-langue complet
        await initializeMultiLanguage({
          enablePreferences: true,
          enableFallbacks: true,
          enableFormTranslations: true,
          enableNavigationConsistency: true,
          enableRealTimeUpdates: true,
          enablePerformanceMonitoring: true,
        });

      } catch (error) {
        console.error(
          $_("domains.common.general.erreurLorsDeLInitialisatio"),
          error,
        );
      }

      // Vérifier la configuration AWS
      const configValid = validateConfig();
      if (!configValid) {
        logger.warn(
          $t(
            "common.configurationAwsIncompleteVeuillezMettreAJourSrcLibUtilsConfigTsAvecVosVraiesValeursAws",
          ),
        );
      }

      // Initialiser l'authentification
      authActions.initialize();
    }
  });
</script>

<svelte:head>
  <meta
    name="description"
    content={$t(
      "common.applicationPartnerAllianceSuiteOnAwsGestionDesDomainesMetier",
    )}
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
  loaderMessage={$_("domains.common.general.chargementDeLApplication")}
  errorMessage={$_("domains.common.general.impossibleDeChargerLesTrad")}
  minLoadingTime={300}
>
  <slot />
</I18nGuard>
