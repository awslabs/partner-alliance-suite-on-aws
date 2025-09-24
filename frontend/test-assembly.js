/**
 * Test du système d'assemblage JavaScript
 */

import { translations, getTranslation, hasTranslation } from './src/lib/i18n/locales/index.js';

console.log('🧪 Test du système d\'assemblage JavaScript\n');

// Test 1: Vérifier que les traductions sont chargées
console.log('📊 Statistiques des traductions:');
console.log('- Français:', Object.keys(translations.fr).length, 'clés');
console.log('- Anglais:', Object.keys(translations.en).length, 'clés');

// Test 2: Vérifier des clés spécifiques
const testKeys = [
  'domains.dashboard.hero.title',
  'domains.dashboard.hero.description',
  'domains.common.actions.save',
  'common.actions.save'
];

console.log('\n🔍 Test des clés spécifiques:');
for (const key of testKeys) {
  const frExists = hasTranslation(key, 'fr');
  const enExists = hasTranslation(key, 'en');
  const frValue = getTranslation(key, 'fr');
  const enValue = getTranslation(key, 'en');
  
  console.log(`- ${key}:`);
  console.log(`  FR: ${frExists ? '✅' : '❌'} ${frValue || 'MANQUANT'}`);
  console.log(`  EN: ${enExists ? '✅' : '❌'} ${enValue || 'MANQUANT'}`);
}

// Test 3: Lister quelques clés disponibles
console.log('\n📝 Exemples de clés disponibles (FR):');
const frKeys = Object.keys(translations.fr);
const dashboardKeys = frKeys.filter(k => k.startsWith('domains.dashboard')).slice(0, 10);
const commonKeys = frKeys.filter(k => k.startsWith('common.')).slice(0, 5);

console.log('Dashboard:', dashboardKeys);
console.log('Common:', commonKeys);

// Test 4: Vérifier les clés hero spécifiquement
console.log('\n🏠 Clés hero dashboard:');
const heroKeys = frKeys.filter(k => k.startsWith('domains.dashboard.hero'));
heroKeys.forEach(key => {
  console.log(`- ${key}: ${getTranslation(key, 'fr')}`);
});