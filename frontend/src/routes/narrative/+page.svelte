<script>
  import { goto } from '$app/navigation';
  
  // Rediriger vers la page d'accueil si quelqu'un accède directement à /narrative
  function redirectToHome() {
    goto('/');
  }
</script>

<svelte:head>
  <title>Narratives</title>
</svelte:head>

<div class="container mx-auto px-4 py-12">
  <h1 class="text-2xl font-semibold mb-6">Narratives</h1>
  
  <p class="mb-4">
    Cette section permet de gérer les narratives associés aux matrices de solutions et aux CVPs.
  </p>
  
  <button class="btn btn-primary shadow-none" on:click={redirectToHome}>
    Retour à l'accueil
  </button>
</div>