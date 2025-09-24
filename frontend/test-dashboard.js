/**
 * Test simple des traductions dashboard
 */

import fs from 'fs';
import path from 'path';

// Lire directement le fichier dashboard
const dashboardFrPath = './src/lib/i18n/locales/fr/dashboard.json';
const dashboardEnPath = './src/lib/i18n/locales/en/dashboard.json';

console.log('🧪 Test direct des fichiers de traduction dashboard\n');

// Test du fichier français
if (fs.existsSync(dashboardFrPath)) {
  const dashboardFr = JSON.parse(fs.readFileSync(dashboardFrPath, 'utf-8'));
  console.log('✅ Dashboard FR chargé');
  console.log('- Clés principales:', Object.keys(dashboardFr).filter(k => k !== '_metadata'));
  
  if (dashboardFr.hero) {
    console.log('- Section hero:', Object.keys(dashboardFr.hero));
    console.log('  - hero.title:', dashboardFr.hero.title);
    console.log('  - hero.description:', dashboardFr.hero.description);
  } else {
    console.log('❌ Section hero manquante');
  }
} else {
  console.log('❌ Fichier dashboard FR non trouvé');
}

// Test du fichier anglais
if (fs.existsSync(dashboardEnPath)) {
  const dashboardEn = JSON.parse(fs.readFileSync(dashboardEnPath, 'utf-8'));
  console.log('\n✅ Dashboard EN chargé');
  console.log('- Clés principales:', Object.keys(dashboardEn).filter(k => k !== '_metadata'));
  
  if (dashboardEn.hero) {
    console.log('- Section hero:', Object.keys(dashboardEn.hero));
    console.log('  - hero.title:', dashboardEn.hero.title);
    console.log('  - hero.description:', dashboardEn.hero.description);
  } else {
    console.log('❌ Section hero manquante');
  }
} else {
  console.log('❌ Fichier dashboard EN non trouvé');
}

// Test de l'assemblage manuel
console.log('\n🔧 Test d\'assemblage manuel:');

function flattenTranslations(domainTranslations) {
  const flattened = {};
  
  for (const [domain, translations] of Object.entries(domainTranslations)) {
    if (!translations || typeof translations !== 'object') continue;
    
    const flatten = (obj, prefix) => {
      for (const [key, value] of Object.entries(obj)) {
        if (key === '_metadata') continue;
        
        const fullKey = prefix ? `${prefix}.${key}` : key;
        
        if (typeof value === 'string') {
          flattened[fullKey] = value;
        } else if (typeof value === 'object' && value !== null) {
          flatten(value, fullKey);
        }
      }
    };
    
    // Créer les clés avec préfixe domains.domainName
    flatten(translations, `domains.${domain}`);
  }
  
  return flattened;
}

if (fs.existsSync(dashboardFrPath)) {
  const dashboardFr = JSON.parse(fs.readFileSync(dashboardFrPath, 'utf-8'));
  const frDomains = { dashboard: dashboardFr };
  const frFlattened = flattenTranslations(frDomains);
  
  console.log('- Clés aplaties générées:', Object.keys(frFlattened).length);
  
  // Vérifier les clés dashboard spécifiques
  const dashboardKeys = Object.keys(frFlattened).filter(k => k.startsWith('domains.dashboard'));
  console.log('- Clés dashboard:', dashboardKeys.slice(0, 10));
  
  // Vérifier les clés hero spécifiques
  const heroKeys = Object.keys(frFlattened).filter(k => k.startsWith('domains.dashboard.hero'));
  console.log('- Clés hero:', heroKeys);
  
  // Vérifier les valeurs
  console.log('- domains.dashboard.hero.title:', frFlattened['domains.dashboard.hero.title']);
  console.log('- domains.dashboard.hero.description:', frFlattened['domains.dashboard.hero.description']);
}