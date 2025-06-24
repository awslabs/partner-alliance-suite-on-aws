<script lang="ts">
  import { onMount } from 'svelte';
  import { authService } from '$lib/services/auth.service';

  onMount(async () => {
    try {
      console.log('🔄 Traitement du callback silencieux...');
      await authService.handleSilentCallback();
      console.log('✅ Callback silencieux traité avec succès');
    } catch (error) {
      console.error('❌ Erreur lors du callback silencieux:', error);
    }
  });
</script>

<svelte:head>
  <title>Renouvellement de session...</title>
</svelte:head>

<!-- Page vide pour le callback silencieux -->
<div style="display: none;">
  Renouvellement de session en cours...
</div>