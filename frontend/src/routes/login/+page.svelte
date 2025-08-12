<script lang="ts">
  import { onMount } from "svelte";
  import { browser } from "$app/environment";
  import { redirectIfAuthenticated } from "$lib/stores/auth";
  import LoginForm from "$lib/components/auth/LoginForm.svelte";

  let unsubscribe: (() => void) | undefined;

  onMount(() => {
    if (browser) {
      // Rediriger si déjà connecté
      unsubscribe = redirectIfAuthenticated();
      console.log("Page de connexion chargée");
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  });

  const handleLoginSuccess = () => {
    console.log("Connexion réussie");
  };
</script>

<svelte:head>
  <title>Connexion - Churros Machine</title>
</svelte:head>

<div class="bg-gray-800 min-h-screen flex items-center justify-center">
  <LoginForm on:success={handleLoginSuccess} />
</div>
