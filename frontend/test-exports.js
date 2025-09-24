/**
 * Test rapide des exports svelte-i18n
 */

async function testExports() {
  try {
    console.log('🧪 Test des exports svelte-i18n...');
    
    // Test des imports depuis svelte-i18n
    const svelteI18n = await import('svelte-i18n');
    console.log('📦 Exports disponibles dans svelte-i18n:', Object.keys(svelteI18n));
    
    // Vérifier les exports spécifiques
    const hasT = 't' in svelteI18n;
    const hasTranslate = 'translate' in svelteI18n;
    const hasLocale = 'locale' in svelteI18n;
    const hasInit = 'init' in svelteI18n;
    
    console.log('✅ Exports vérifiés:');
    console.log('- t:', hasT ? '✅' : '❌');
    console.log('- translate:', hasTranslate ? '✅' : '❌');
    console.log('- locale:', hasLocale ? '✅' : '❌');
    console.log('- init:', hasInit ? '✅' : '❌');
    
    if (!hasTranslate) {
      console.log('⚠️  "translate" n\'est pas exporté par svelte-i18n v4.0.1');
      console.log('💡 Utiliser seulement "t" et "_ (alias de t)"');
    }
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  }
}

testExports();