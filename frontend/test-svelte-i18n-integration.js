/**
 * Test de l'intégration svelte-i18n avec le système d'assemblage corrigé
 */

console.log('🧪 Test de l\'intégration svelte-i18n\n');

// Test 1: Vérifier que le TranslationAssembler existe
try {
  const { TranslationAssembler, translationAssembler } = await import('./src/lib/i18n/locales/index.js');
  console.log('✅ TranslationAssembler importé avec succès');
  console.log('✅ Instance translationAssembler disponible');
  
  // Test 2: Vérifier les méthodes essentielles
  const methods = ['assembleLanguage', 'loadDomain', 'preloadEssentialDomains', 'getCacheStats'];
  methods.forEach(method => {
    if (typeof translationAssembler[method] === 'function') {
      console.log(`✅ Méthode ${method} disponible`);
    } else {
      console.log(`❌ Méthode ${method} manquante`);
    }
  });
  
  // Test 3: Tester l'assemblage d'une langue
  console.log('\n🔧 Test d\'assemblage d\'une langue:');
  const frTranslations = await translationAssembler.assembleLanguage('fr');
  console.log('- Domaines FR:', Object.keys(frTranslations));
  console.log('- Dashboard disponible:', 'dashboard' in frTranslations ? '✅' : '❌');
  
  if (frTranslations.dashboard) {
    console.log('- Dashboard hero.title:', frTranslations.dashboard.hero?.title);
    console.log('- Dashboard hero.description:', frTranslations.dashboard.hero?.description);
  }
  
  // Test 4: Tester le préchargement
  console.log('\n⚡ Test de préchargement:');
  await translationAssembler.preloadEssentialDomains('fr');
  console.log('✅ Préchargement des domaines essentiels réussi');
  
  // Test 5: Tester les statistiques
  console.log('\n📊 Statistiques du cache:');
  const stats = translationAssembler.getCacheStats();
  console.log('- Entrées en cache:', stats.totalEntries);
  console.log('- Domaines en cache:', stats.totalDomains);
  console.log('- Taux de hit cache:', stats.cacheHitRate + '%');
  
} catch (error) {
  console.error('❌ Erreur lors du test:', error);
}

console.log('\n✅ Test d\'intégration terminé !');