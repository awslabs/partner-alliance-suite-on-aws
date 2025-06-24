<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { browser } from '$app/environment';
  import { authStore } from '$lib/stores/auth';

  onMount(() => {
    if (browser) {
      // S'abonner aux changements d'état d'authentification
      const unsubscribe = authStore.subscribe(state => {
        if (!state.isLoading) {
          if (state.isAuthenticated) {
            goto('/dashboard');
          } else {
            goto('/login');
          }
        }
      });

      return unsubscribe;
    }
  });
</script>

<svelte:head>
  <title>Churros Machine</title>
</svelte:head>

<!-- <div style="display: flex; align-items: center; justify-content: center; min-height: 100vh;">
  <div style="text-align: center;">
    <div class="loading-spinner" style="margin: 0 auto;"></div>
    <p style="margin-top: 1rem; font-size: 1.125rem; color: #6b7280;">
      Initialisation de l'application...
    </p>
  </div>
</div> -->
