<script lang="ts">
  import { onMount } from 'svelte';
  import { authService } from '$lib/services/auth.service';
  import { logger } from '$lib/utils/logger';
  import { $t as t } from '$lib/utils/temp-i18n';

  onMount(async () => {
    try {
      logger.debug(t('common.traitementDuCallbackSilencieux'));
      await authService.handleSilentCallback();
      logger.debug(t('states.callbackSilencieuxTraiteAvecSucces'));
    } catch (error) {
      logger.error(t('states.erreurLorsDuCallbackSilencieux'), error);
    }
  });



  // Auto-generated variable declarations to fix TypeScript errors
  let error: string | null = null;
</script>

<svelte:head>
  <title>Renouvellement de session...</title>
</svelte:head>

<!-- Page vide pour le callback silencieux -->
<div class="hidden">
  Renouvellement de session en cours...
</div>