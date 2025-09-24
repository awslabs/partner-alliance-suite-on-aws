/**
 * Test complet du système i18n corrigé
 */

console.log('🧪 Test complet du système i18n corrigé\n');

// Test 1: Vérifier que les fichiers de traduction existent
import fs from 'fs';

const files = [
  './src/lib/i18n/locales/fr/dashboard.json',
  './src/lib/i18n/locales/en/dashboard.json',
  './src/lib/i18n/locales/fr/common.json',
  './src/lib/i18n/locales/en/common.json'
];

console.log('📁 Vérification des fichiers:');
files.forEach(file => {
  const exists = fs.existsSync(file);
  console.log(`- ${file}: ${exists ? '✅' : '❌'}`);
});

// Test 2: Vérifier le contenu dashboard
const dashboardFr = JSON.parse(fs.readFileSync('./src/lib/i18n/locales/fr/dashboard.json', 'utf-8'));
console.log('\n🏠 Contenu dashboard FR:');
console.log('- hero.title:', dashboardFr.hero?.title);
console.log('- hero.description:', dashboardFr.hero?.description);

// Test 3: Vérifier l'assemblage
import { translations, getTranslation, hasTranslation } from './src/lib/i18n/locales/index.js';

console.log('\n🔧 Test de l\'assemblage:');
console.log('- Clés FR:', Object.keys(translations.fr).length);
console.log('- Clés EN:', Object.keys(translations.en).length);

// Test 4: Vérifier les clés problématiques
const problematicKeys = [
  'domains.dashboard.hero.title',
  'domains.dashboard.hero.description'
];

console.log('\n🎯 Test des clés problématiques:');
problematicKeys.forEach(key => {
  const frValue = getTranslation(key, 'fr');
  const enValue = getTranslation(key, 'en');
  console.log(`- ${key}:`);
  console.log(`  FR: ${frValue || 'MANQUANT'}`);
  console.log(`  EN: ${enValue || 'MANQUANT'}`);
});

console.log('\n✅ Test terminé ! Le système devrait maintenant fonctionner.');