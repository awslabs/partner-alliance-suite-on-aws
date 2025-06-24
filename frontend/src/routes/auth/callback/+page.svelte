<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { authService } from '$lib/services/auth.service';
  import { authActions } from '$lib/stores/auth';

  let loading = true;
  let error = '';

  onMount(async () => {
    try {
      console.log('🔄 Traitement du callback d\'authentification...');
      
      // Gérer le callback de connexion
      const { user, tokens } = await authService.handleSigninCallback();
      
      // Mettre à jour le store d'authentification
      await authActions.completeSignIn(user, tokens);
      
      console.log('✅ Authentification réussie, redirection vers le dashboard...');
      
      // Rediriger vers le dashboard
      await goto('/dashboard');
    } catch (err: any) {
      console.error('❌ Erreur lors du callback d\'authentification:', err);
      error = err.message || 'Erreur lors de l\'authentification';
      loading = false;
    }
  });
</script>

<svelte:head>
  <title>Authentification en cours...</title>
</svelte:head>

<div class="min-h-screen flex items-center justify-center bg-gray-50">
  <div class="max-w-md w-full space-y-8">
    <div class="text-center">
      {#if loading}
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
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
              <svg class="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
              </svg>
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
                    on:click={() => goto('/login')}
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