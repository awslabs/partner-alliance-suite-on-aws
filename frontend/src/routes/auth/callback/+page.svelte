<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { authService } from "$lib/services/auth.service";
  import { authActions } from "$lib/stores/auth";
  import { logger } from "$lib/utils/logger";
  import Icon from "../../../lib/components/ui/Icon.svelte";
  import { _, t } from "$lib/i18n";

  let loading: boolean = true;
  let error: string = "";

  onMount(async () => {
    try {
      logger.debug($t("common.traitementDuCallbackD") + " authentification...");

      // Gérer le callback de connexion
      const { user, tokens } = await authService.handleSigninCallback();

      // Mettre à jour le store d'authentification
      await authActions.completeSignIn(user, tokens);

      logger.info(
        $t("common.authentificationReussieRedirectionVersLeDashboard"),
      );

      // Rediriger vers le dashboard
      await goto("/dashboard");
    } catch (err: any) {
      logger.error($_("domains.auth.general.erreurLorsDuCallbackDAuth"), err);
      error = err.message || $_("domains.auth.general.erreurLorsDeLAuthentificat");
      loading = false;
    }
  });

  // Auto-generated variable declarations to fix TypeScript errors
</script>

<svelte:head>
  <title>Authentification en cours...</title>
</svelte:head>

<div class="min-h-screen flex items-center justify-center bg-gray-50">
  <div class="max-w-md w-full space-y-8">
    <div class="text-center">
      {#if loading}
        <div
          class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"
        ></div>
        <h2 class="mt-6 text-2xl font-bold text-gray-900">
          Authentification en cours...
        </h2>
        <p class="mt-2 text-sm text-gray-600">
          Veuillez patienter pendant que nous finalisons votre connexion.
        </p>
      {:else if error}
        <div class="rounded-md bg-red-50 p-4">
          <div class="flex">
            <div class="flex-shrink-0">
              <Icon name="error" className="h-5 w-5 text-red-400" />
            </div>
            <div class="ml-3">
              <h3 class="text-sm font-medium text-red-800">
                Erreur d'authentification
              </h3>
              <div class="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
              <div class="mt-4">
                <div class="-mx-2 -my-1.5 flex">
                  <button
                    type="button"
                    class="bg-red-50 px-2 py-1.5 rounded-md text-sm font-medium text-red-800 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-red-50 focus:ring-red-600"
                    on:click={() => goto("/login")}
                    aria-label={$_("domains.auth.general.retourLaConnexion")}
                  >
                    Retour à la connexion
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      {/if}
    </div>
  </div>
</div>
