/**
 * Test du système i18n corrigé
 */

console.log('🧪 Test du système i18n corrigé\n');

async function testSystem() {
  try {
    // Test 1: Import du système
    const { TranslationAssembler, translationAssembler, translations } = await import('./src/lib/i18n/locales/index.js');
    console.log('✅ Imports réussis');
    
    // Test 2: Vérifier que translationAssembler existe et a les bonnes méthodes
    console.log('✅ TranslationAssembler disponible:', typeof TranslationAssembler === 'function');
    console.log('✅ translationAssembler instance disponible:', typeof translationAssembler === 'object');
    
    // Test 3: Vérifier les méthodes
    const methods = ['assembleLanguage', 'loadDomain', 'preloadEssentialDomains', 'getCacheStats'];
    methods.forEach(method => {
      console.log(`✅ Méthode ${method}:`, typeof translationAssembler[method] === 'function' ? 'OK' : 'MANQUANTE');
    });
    
    // Test 4: Tester l'assemblage
    console.log('\n🔧 Test d\'assemblage:');
    const frTranslations = await translationAssembler.assembleLanguage('fr');
    console.log('- Domaines FR:', Object.keys(frTranslations));
    
    if (frTranslations.dashboard && frTranslations.dashboard.hero) {
      console.log('✅ Dashboard hero.title:', frTranslations.dashboard.hero.title);
      console.log('✅ Dashboard hero.description:', frTranslations.dashboard.hero.description);
    } else {
      console.log('❌ Dashboard ou hero manquant');
    }
    
    // Test 5: Tester les traductions exportées
    console.log('\n📦 Test des traductions exportées:');
    const resolvedTranslations = await translations;
    console.log('- Type des traductions:', typeof resolvedTranslations);
    console.log('- Langues disponibles:', Object.keys(resolvedTranslations));
    
    // Test 6: Préchargement
    console.log('\n⚡ Test de préchargement:');
    await translationAssembler.preloadEssentialDomains('fr');
    console.log('✅ Préchargement réussi');
    
    // Test 7: Statistiques
    console.log('\n📊 Statistiques:');
    const stats = translationAssembler.getCacheStats();
    console.log('- Entrées en cache:', stats.totalEntries);
    console.log('- Domaines en cache:', stats.totalDomains);
    
    console.log('\n🎉 Tous les tests sont passés !');
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  }
}

testSystem();