<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { authActions, authError, isLoading } from "$lib/stores/auth";
  import Icon from "../ui/Icon.svelte";
  import { t } from "$lib/i18n";

  const dispatch = createEventDispatcher();

  let localError = "";

  const handleSignIn = async () => {
    localError = "";

    try {
      // S'assurer que la langue actuelle est bien persistée avant la redirection
      const currentLocale = document.documentElement.lang || "fr";
      if (typeof window !== "undefined") {
        try {
          const preference = {
            locale: currentLocale,
            timestamp: new Date().toISOString(),
            source: "user",
            persistent: true,
          };
          localStorage.setItem("locale", JSON.stringify(preference));
        } catch (storageError) {
          console.warn("⚠️ Impossible de persister la langue:", storageError);
        }
      }

      // Avec OIDC, cela va rediriger vers Cognito
      await authActions.signIn();
      dispatch("success");
    } catch (error: any) {
      localError = error.message || $t("common.states.erreurDeConnexion");
    }
  };

  // Effacer les erreurs
  const clearErrors = () => {
    localError = "";
    authActions.clearError();
  };

  // Fonction pour changer de langue
  const changeLanguage = async (locale: string) => {
    try {
      const { languagePreferenceService } = await import(
        "$lib/i18n/services/language-preference.service"
      );
      await languagePreferenceService.changeLanguage(locale, true, "user");

      // Fermer le dropdown après sélection
      if (typeof document !== "undefined") {
        const activeElement = document.activeElement as HTMLElement;
        if (activeElement) {
          activeElement.blur();
        }
      }
    } catch (error) {
      console.error("❌ Erreur lors du changement de langue:", error);
    }
  };

  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;
  let actions: any[] = [];
</script>

<div class="w-full max-w-md">
  <div class="card bg-base-100 shadow-xl">
    <div class="card-body">
      <!-- Logo -->
      <div class="flex justify-center mb-6">
        <img
          src="/logo.png"
          alt="Partner Alliance Suite on AWS"
          class="h-16 w-auto"
        />
      </div>

      <div class="card-title justify-center mb-4">
        <h2 class="text-2xl font-bold text-center">
          Partner Alliance Suite on AWS
        </h2>
      </div>
      <p class="text-center text-gray-600 mb-4">
        {$t("domains.auth.connectezVousAvecVotreCompteAwsCognito")}
      </p>

      <!-- Affichage des erreurs -->
      {#if localError || $authError}
        <div class="alert alert-error">
          <Icon name="error" />
          <span>{localError || $authError}</span>

          <button
            type="button"
            on:click={clearErrors}
            aria-label={$t("common.actions.fermerLeMessageDErreur")}
          >
            <Icon name="x" />
          </button>
        </div>
      {/if}

      <!-- Bouton de connexion principal -->
      <button
        type="button"
        class="btn btn-primary mt-4"
        on:click={handleSignIn}
        disabled={$isLoading}
      >
        {#if $isLoading}
          <span class="loading loading-spinner loading-xl"></span>
          <span>{$t("domains.auth.redirectionEnCours")}</span>
        {:else}
          <Icon name="sign-in" />
          <span>{$t("domains.auth.seConnecterAvecCognito")}</span>
        {/if}
      </button>

      <!-- Informations -->
      <div class="mt-4">
        <h3 class="font-bold">
          {$t("common.commentCaMarche") || "Comment ça marche ?"}
        </h3>
        <ul class="list-disc list-inside text-sm">
          <li>{$t("domains.auth.etape1")}</li>
          <li>{$t("domains.auth.etape2")}</li>
          <li>{$t("domains.auth.etape3")}</li>
          <li>{$t("domains.auth.etape4")}</li>
        </ul>
      </div>

      <!-- Sélecteur de langue - en bas de la carte -->
      <div class="mt-6 pt-4 border-t border-gray-200">
        <div class="dropdown dropdown-top w-full">
          <div
            tabindex="0"
            role="button"
            class="btn btn-ghost w-full justify-center hover:bg-gray-100"
          >
            <Icon name="translate" size="sm" />
            <span class="ml-2">{$t("domains.auth.choisirLangue")}</span>
          </div>
          <ul
            class="dropdown-content z-[1] menu p-2 shadow-lg bg-base-100 rounded-box w-full border border-gray-200"
          >
            <li>
              <button
                type="button"
                class="flex items-center gap-2 hover:bg-gray-100 p-2 rounded"
                on:click={() => changeLanguage("fr")}
              >
                <Icon name="flag-fill" size="sm" className="text-blue-600" />
                <span>🇫🇷</span>
                <span>Français</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                class="flex items-center gap-2 hover:bg-gray-100 p-2 rounded"
                on:click={() => changeLanguage("en")}
              >
                <Icon name="flag-fill" size="sm" className="text-red-600" />
                <span>🇺🇸</span>
                <span>English</span>
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</div>
