<script lang="ts">
  import { onMount } from 'svelte';
  import { authService } from '$lib/services/auth.service';
  import { logger } from '$lib/utils/logger';

  onMount(async () => {
    try {
      logger.debug('Traitement du callback silencieux...');
      await authService.handleSilentCallback();
      logger.debug('Callback silencieux traité avec succès');
    } catch (error) {
      logger.error('Erreur lors du callback silencieux', error);
    }
  });
</script>

<svelte:head>
  <title>Renouvellement de session...</title>
</svelte:head>

<!-- Page vide pour le callback silencieux -->
<div class="hidden">
  Renouvellement de session en cours...
</div>