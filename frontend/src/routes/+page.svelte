<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { browser } from '$app/environment';
  import { authStore } from '$lib/stores/auth';
  import { $t as t } from '$lib/utils/temp-i18n';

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
  <title>{t('domains.dashboard.hero.title')}</title>
</svelte:head>


