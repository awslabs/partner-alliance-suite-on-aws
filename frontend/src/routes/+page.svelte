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
  <title>Partner Alliance Suite on AWS</title>
</svelte:head>


