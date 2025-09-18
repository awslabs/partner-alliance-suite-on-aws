<script lang="ts">
  import { onMount } from "svelte";
  import { redirectIfAuthenticated } from "$lib/stores/auth";
  import { logger } from "$lib/utils/logger";
  import LoginForm from "$lib/components/auth/LoginForm.svelte";
  import { _, translate } from "$lib/i18n";
  import { t } from "$lib/utils/temp-i18n";

  let unsubscribe: (() => void) | undefined;

  onMount(() => {
    if (typeof window !== 'undefined') {
      // Rediriger si déjà connecté
      unsubscribe = redirectIfAuthenticated();
      logger.debug(translate("common.pageDeConnexionChargee"));
    }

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

<div class="bg-gray-800 min-h-screen-flex items-center-justify-center">
  <LoginForm on:success={handleLoginSuccess} />
</div>
