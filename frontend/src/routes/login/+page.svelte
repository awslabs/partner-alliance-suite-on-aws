<script lang="ts">
  import { onMount } from "svelte";
  import { redirectIfAuthenticated } from "$lib/stores/auth";
  import { logger } from "$lib/utils/logger";
  import LoginForm from "$lib/components/auth/LoginForm.svelte";
  import { _, translate, t } from "$lib/i18n";
  import {
    initializeLoginLocale,
    getLocaleDebugInfo,
  } from "$lib/utils/login-locale";

  let unsubscribe: (() => void) | undefined;
  let isInitializing = true;

  onMount(() => {
    if (typeof window !== "undefined") {
      // Fonction async séparée pour gérer l'initialisation
      const initializeLogin = async () => {
        try {
          // Afficher les informations de debug sur la langue
          const debugInfo = getLocaleDebugInfo();
          console.log(
            "🔍 Informations de langue au chargement de la page de login:",
            debugInfo,
          );

          // 1. Initialiser et synchroniser la langue
          const appliedLocale = await initializeLoginLocale();
          console.log(
            `✅ Langue initialisée pour la page de login: ${appliedLocale}`,
          );

          // 2. Vérifier l'authentification
          unsubscribe = redirectIfAuthenticated();
          logger.debug(translate("common.pageDeConnexionChargee"));
        } catch (error) {
          console.error(
            "❌ Erreur lors de l'initialisation de la page de login:",
            error,
          );
          // Continuer même en cas d'erreur pour ne pas bloquer la connexion
        } finally {
          isInitializing = false;
        }
      };

      // Lancer l'initialisation
      initializeLogin();
    }

    // Retourner la fonction de nettoyage
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  });

  const handleLoginSuccess = () => {
    logger.info(translate("common.connexionReussie"));
  };
</script>

<svelte:head>
  <title>Connexion - Partner Alliance Suite on AWS</title>
</svelte:head>

<div
  class="fixed inset-0 bg-gradient-to-br from-blue-50 via-white to-orange-50 flex items-center justify-center p-4"
>
  {#if isInitializing}
    <!-- Indicateur de chargement pendant l'initialisation de la langue -->
    <div class="card bg-base-100 shadow-xl">
      <div class="card-body items-center text-center">
        <div class="loading loading-spinner loading-lg"></div>
        <p class="mt-4">{$t("common.states.loading")}</p>
      </div>
    </div>
  {:else}
    <LoginForm on:success={handleLoginSuccess} />
  {/if}
</div>
