#!/usr/bin/env node

/**
 * Script de test pour vérifier le système ultra-simple
 */

console.log('🧪 Test du système i18n ultra-simple...\n');

// Test 1: Vérifier que le fichier ultra-simple.ts est valide
try {
    const fs = require('fs');
    const path = require('path');
    
    const ultraSimplePath = path.join(__dirname, 'src/lib/i18n/ultra-simple.ts');
    const content = fs.readFileSync(ultraSimplePath, 'utf8');
    
    console.log('✅ Fichier ultra-simple.ts lu avec succès');
    
    // Vérifier la syntaxe basique
    if (content.includes('const frTranslations') && content.includes('const enTranslations')) {
        console.log('✅ Structure des traductions trouvée');
    } else {
        console.log('❌ Structure des traductions manquante');
    }
    
    // Compter les clés
    const frMatches = content.match(/'[^']+'\s*:/g);
    const enMatches = content.match(/'[^']+'\s*:/g);
    
    if (frMatches && enMatches) {
        console.log(`✅ Clés détectées: ${Math.floor(frMatches.length / 2)} par langue`);
    }
    
} catch (error) {
    console.log('❌ Erreur lors de la lecture du fichier:', error.message);
}

// Test 2: Vérifier les scripts
const scripts = [
    'src/lib/i18n/scripts/find-hardcoded.js',
    'src/lib/i18n/scripts/add-missing.js',
    'src/lib/i18n/scripts/coverage.js',
    'src/lib/i18n/scripts/add-key.js'
];

scripts.forEach(script => {
    try {
        const fs = require('fs');
        const path = require('path');
        
        const scriptPath = path.join(__dirname, script);
        if (fs.existsSync(scriptPath)) {
            console.log(`✅ Script trouvé: ${script}`);
        } else {
            console.log(`❌ Script manquant: ${script}`);
        }
    } catch (error) {
        console.log(`❌ Erreur script ${script}:`, error.message);
    }
});

console.log('\n🎯 Prochaines étapes :');
console.log('1. npm run i18n:find-hardcoded  # Détecter les textes en dur');
console.log('2. npm run i18n:add-missing     # Ajouter les clés manquantes');
console.log('3. npm run i18n:coverage        # Vérifier la couverture');
console.log('\n📚 Documentation: frontend/ULTRA_SIMPLE_I18N.md');