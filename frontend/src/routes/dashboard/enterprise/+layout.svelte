<!--
  Layout pour les pages Enterprise
  
  Ce layout hérite du layout dashboard et peut ajouter des éléments
  spécifiques aux pages Enterprise si nécessaire.
-->
<script lang="ts">
  import { onMount } from "svelte";
  import { loadDomainTranslations, TranslationDomain } from "$lib/i18n";

  // Charger les traductions du domaine enterprise au niveau du layout
  onMount(async () => {
    console.log('🚀 Layout enterprise: Début du chargement des traductions');
    try {
      const translations = await loadDomainTranslations(TranslationDomain.ENTERPRISE);
      console.log('✅ Traductions enterprise chargées via layout:', Object.keys(translations));
      console.log('📋 Exemple de traduction:', translations.setup?.title);
    } catch (error) {
      console.error('❌ Erreur lors du chargement des traductions enterprise:', error);
    }
  });
</script>

<slot />