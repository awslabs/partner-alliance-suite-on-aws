#!/usr/bin/env node

/**
 * Script de test pour vérifier le partage de session entre onglets
 * Usage: node scripts/test-session-sharing.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔍 Test du Partage de Session Entre Onglets');
console.log('═══════════════════════════════════════════');

// Vérifier que les modifications sont en place
const authServicePath = path.join(__dirname, '../src/lib/services/auth.service.ts');
const authStorePath = path.join(__dirname, '../src/lib/stores/auth.ts');

console.log('\n📁 Vérification des fichiers modifiés...');

// Vérifier auth.service.ts
if (fs.existsSync(authServicePath)) {
  const authServiceContent = fs.readFileSync(authServicePath, 'utf8');
  
  const hasWebStorageImport = authServiceContent.includes('WebStorageStateStore');
  const hasLocalStorageConfig = authServiceContent.includes('window.localStorage');
  const hasUserStoreConfig = authServiceContent.includes('config.userStore');
  
  console.log(`✅ auth.service.ts:`);
  console.log(`   - WebStorageStateStore importé: ${hasWebStorageImport ? '✅' : '❌'}`);
  console.log(`   - Configuration localStorage: ${hasLocalStorageConfig ? '✅' : '❌'}`);
  console.log(`   - Configuration userStore: ${hasUserStoreConfig ? '✅' : '❌'}`);
  
  if (!hasWebStorageImport || !hasLocalStorageConfig || !hasUserStoreConfig) {
    console.log('❌ Modifications manquantes dans auth.service.ts');
    process.exit(1);
  }
} else {
  console.log('❌ Fichier auth.service.ts non trouvé');
  process.exit(1);
}

// Vérifier auth.ts (store)
if (fs.existsSync(authStorePath)) {
  const authStoreContent = fs.readFileSync(authStorePath, 'utf8');
  
  const hasTabSync = authStoreContent.includes('setupTabSynchronization');
  const hasStorageListener = authStoreContent.includes('addEventListener(\'storage\'');
  const hasNotifyOtherTabs = authStoreContent.includes('notifyOtherTabs');
  const hasSyncKey = authStoreContent.includes('AUTH_SYNC_KEY');
  
  console.log(`✅ auth.ts (store):`);
  console.log(`   - Fonction setupTabSynchronization: ${hasTabSync ? '✅' : '❌'}`);
  console.log(`   - Storage event listener: ${hasStorageListener ? '✅' : '❌'}`);
  console.log(`   - Fonction notifyOtherTabs: ${hasNotifyOtherTabs ? '✅' : '❌'}`);
  console.log(`   - Clé de synchronisation: ${hasSyncKey ? '✅' : '❌'}`);
  
  if (!hasTabSync || !hasStorageListener || !hasNotifyOtherTabs || !hasSyncKey) {
    console.log('❌ Modifications manquantes dans auth.ts');
    process.exit(1);
  }
} else {
  console.log('❌ Fichier auth.ts non trouvé');
  process.exit(1);
}

console.log('\n🎯 Instructions de Test Manuel:');
console.log('═══════════════════════════════');
console.log('1. Démarrer le serveur de développement: npm run dev');
console.log('2. Ouvrir l\'application dans un navigateur');
console.log('3. Se connecter normalement');
console.log('4. Clic droit sur un lien > "Ouvrir dans un nouvel onglet"');
console.log('5. Vérifier que le nouvel onglet est automatiquement connecté');

console.log('\n🔧 Debug avec le Composant AuthDebug:');
console.log('═══════════════════════════════════════');
console.log('Ajouter temporairement dans une page:');
console.log('```svelte');
console.log('<script>');
console.log('  import AuthDebug from \'$lib/components/debug/AuthDebug.svelte\';');
console.log('</script>');
console.log('');
console.log('<AuthDebug />');
console.log('```');

console.log('\n🧪 Tests Avancés:');
console.log('═══════════════');
console.log('1. Test de déconnexion globale:');
console.log('   - Ouvrir plusieurs onglets');
console.log('   - Se déconnecter dans un onglet');
console.log('   - Vérifier que tous les onglets sont déconnectés');
console.log('');
console.log('2. Test de refresh de tokens:');
console.log('   - Attendre l\'expiration des tokens (ou forcer)');
console.log('   - Vérifier que le refresh se propage à tous les onglets');

console.log('\n📊 Vérification du Stockage:');
console.log('═══════════════════════════');
console.log('Dans DevTools > Application > Local Storage:');
console.log('- Rechercher les clés contenant "oidc", "user", ou "state"');
console.log('- Vérifier que les tokens sont présents');
console.log('- Comparer avec Session Storage (doit être vide)');

console.log('\n✅ Toutes les modifications sont en place !');
console.log('Le partage de session entre onglets devrait maintenant fonctionner.');