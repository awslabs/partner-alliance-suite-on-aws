<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { authActions, authError, isLoading } from "$lib/stores/auth";
  import Icon from "../ui/Icon.svelte";
  import { t } from '$lib/utils/temp-i18n';

  const dispatch = createEventDispatcher();

  let localError = "";

  const handleSignIn = async () => {
    localError = "";

    try {
      // Avec OIDC, cela va rediriger vers Cognito
      await authActions.signIn();
      dispatch("success");
    } catch (error: any) {
      localError = error.message || t('states.erreurDeConnexion');
    }
  };

  // Effacer les erreurs
  const clearErrors = () => {
    localError = "";
    authActions.clearError();
  };



  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;
  let actions: any[] = [];
</script>

<div class="w-full max-w-md">
  <div class="card bg-base-100 shadow">
    <div class="card-body">
      <div class="card-title">
        <h3>Titre</h3>
      </div>
      <p>Connectez-vous avec votre compte AWS Cognito</p>

      <!-- Affichage des erreurs -->
      {#if localError || $authError}
        <div class="alert alert-error">
          <Icon name="error" />
          <span>{localError || $authError}</span>

          <button
            type="button"
            on:click={clearErrors}
            aria-label={t('actions.fermerLeMessageDErreur')}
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
          <span>Redirection en cours...</span>
        {:else}
          <Icon name="sign-in" />
          <span>Se connecter avec Cognito</span>
        {/if}
      </button>

      <!-- Informations -->
      <div class="mt-4">
        <h3 class="font-bold">Comment ça marche ?</h3>
        <ul class="list-disc list-inside">
          <li>Cliquez sur "Se connecter avec Cognito"</li>
          <li>Vous serez redirigé vers la page de connexion AWS</li>
          <li>Utilisez vos identifiants AWS Cognito</li>
          <li>Vous serez automatiquement redirigé après connexion</li>
        </ul>
      </div>
    </div>
  </div>
</div>
