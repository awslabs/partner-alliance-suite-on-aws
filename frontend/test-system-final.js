/**
 * Test final du système i18n corrigé
 */

async function testSystem() {
  try {
    console.log('🧪 Test final du système i18n...\n');
    
    // Test 1: Vérifier que notre système d'assemblage peut être importé
    console.log('📦 Test d\'import du système d\'assemblage...');
    const assemblyModule = await import('./src/lib/i18n/locales/index.js');
    console.log('✅ Module d\'assemblage importé avec succès');
    
    // Test 2: Vérifier les exports
    const hasTranslationAssembler = 'TranslationAssembler' in assemblyModule;
    const hasTranslationAssemblerInstance = 'translationAssembler' in assemblyModule;
    const hasTranslations = 'translations' in assemblyModule;
    
    console.log('📋 Exports vérifiés:');
    console.log('- TranslationAssembler:', hasTranslationAssembler ? '✅' : '❌');
    console.log('- translationAssembler:', hasTranslationAssemblerInstance ? '✅' : '❌');
    console.log('- translations:', hasTranslations ? '✅' : '❌');
    
    // Test 3: Tester l'assemblage
    if (hasTranslationAssemblerInstance) {
      console.log('\n🔧 Test de l\'assemblage...');
      const assembler = assemblyModule.translationAssembler;
      
      try {
        const frTranslations = await assembler.assembleLanguage('fr');
        console.log('✅ Assemblage FR réussi');
        console.log('- Domaines disponibles:', Object.keys(frTranslations));
        
        if (frTranslations.dashboard && frTranslations.dashboard.hero) {
          console.log('✅ Dashboard hero trouvé:');
          console.log('  - title:', frTranslations.dashboard.hero.title);
          console.log('  - description:', frTranslations.dashboard.hero.description);
        } else {
          console.log('❌ Dashboard hero manquant');
        }
        
      } catch (error) {
        console.error('❌ Erreur lors de l\'assemblage:', error);
      }
    }
    
    // Test 4: Test du système svelte-i18n
    console.log('\n🌐 Test des exports svelte-i18n...');
    const i18nModule = await import('./src/lib/i18n/index.js');
    console.log('✅ Module i18n principal importé');
    
    const hasLocale = 'locale' in i18nModule;
    const hasT = 't' in i18nModule;
    const hasUnderscore = '_' in i18nModule;
    
    console.log('📋 Exports i18n vérifiés:');
    console.log('- locale:', hasLocale ? '✅' : '❌');
    console.log('- t:', hasT ? '✅' : '❌');
    console.log('- _:', hasUnderscore ? '✅' : '❌');
    
    console.log('\n🎉 Test terminé !');
    console.log('💡 Si tous les tests passent, redémarrez le serveur de développement');
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
    console.log('\n🔍 Diagnostic:');
    console.log('- Vérifiez que les fichiers TypeScript sont bien compilés');
    console.log('- Redémarrez le serveur de développement');
    console.log('- Vérifiez la console du navigateur pour plus de détails');
  }
}

testSystem();