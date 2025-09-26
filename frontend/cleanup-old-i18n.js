#!/usr/bin/env node

/**
 * Script de nettoyage final de l'ancien système i18n
 * Supprime tous les fichiers et dossiers obsolètes
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🧹 Nettoyage final de l\'ancien système i18n...\n');

// Fichiers et dossiers à supprimer
const itemsToDelete = [
    // Ancien système modulaire
    'src/lib/i18n/locales/fr',
    'src/lib/i18n/locales/en', 
    'src/lib/i18n/locales/index.ts',
    
    // Anciens scripts TypeScript
    'src/lib/i18n/scripts/add-key.ts',
    'src/lib/i18n/scripts/update-key.ts',
    'src/lib/i18n/scripts/remove-key.ts',
    'src/lib/i18n/scripts/list-keys.ts',
    'src/lib/i18n/scripts/coverage-report.ts',
    'src/lib/i18n/scripts/find-missing.ts',
    'src/lib/i18n/scripts/find-hardcoded.ts',
    'src/lib/i18n/scripts/add-all-missing-keys.ts',
    'src/lib/i18n/scripts/add-all-missing-keys-simple.ts',
    'src/lib/i18n/scripts/diagnose-and-fix.ts',
    'src/lib/i18n/scripts/rollback.ts',
    'src/lib/i18n/scripts/help.ts',
    
    // Dossiers utilitaires
    'src/lib/i18n/scripts/utils',
    'src/lib/i18n/types',
    'src/lib/i18n/tools',
    
    // Fichiers de configuration obsolètes
    'src/lib/i18n/config.ts',
    'src/lib/i18n/constants.ts',
    
    // Scripts de migration temporaires
    'scripts/apply-with-count.js',
    
    // Fichiers de test temporaires
    'test-ultra-simple.js',
    'cleanup-old-i18n.js' // Ce script lui-même
];

let deletedCount = 0;
let errorCount = 0;

itemsToDelete.forEach(item => {
    const fullPath = path.join(__dirname, item);
    
    try {
        if (fs.existsSync(fullPath)) {
            const stats = fs.statSync(fullPath);
            
            if (stats.isDirectory()) {
                fs.rmSync(fullPath, { recursive: true, force: true });
                console.log(`   ❌ Dossier supprimé: ${item}/`);
            } else {
                fs.unlinkSync(fullPath);
                console.log(`   ❌ Fichier supprimé: ${item}`);
            }
            deletedCount++;
        } else {
            console.log(`   ⏭️  Déjà absent: ${item}`);
        }
    } catch (error) {
        console.log(`   ⚠️  Erreur suppression ${item}: ${error.message}`);
        errorCount++;
    }
});

// Nettoyer les sauvegardes temporaires
try {
    const backupPattern = /ultra-simple\.ts\.backup\.\d+$/;
    const i18nDir = path.join(__dirname, 'src/lib/i18n');
    
    if (fs.existsSync(i18nDir)) {
        const files = fs.readdirSync(i18nDir);
        files.forEach(file => {
            if (backupPattern.test(file)) {
                const backupPath = path.join(i18nDir, file);
                fs.unlinkSync(backupPath);
                console.log(`   🗑️  Sauvegarde supprimée: ${file}`);
                deletedCount++;
            }
        });
    }
} catch (error) {
    console.log(`   ⚠️  Erreur nettoyage sauvegardes: ${error.message}`);
    errorCount++;
}

console.log(`\n📊 Résumé du nettoyage :`);
console.log(`   ✅ ${deletedCount} éléments supprimés`);
console.log(`   ⚠️  ${errorCount} erreurs`);

console.log('\n🎯 Système i18n ultra-simple prêt !');
console.log('\n📋 Commandes disponibles :');
console.log('   npm run i18n:find-hardcoded  # Détecter les textes en dur');
console.log('   npm run i18n:add-missing     # Ajouter les clés manquantes');
console.log('   npm run i18n:coverage        # Vérifier la couverture');
console.log('   npm run i18n:add <clé> "<fr>" "<en>"  # Ajouter une clé');

console.log('\n📚 Documentation : frontend/ULTRA_SIMPLE_I18N.md');
console.log('\n✨ Migration terminée avec succès !');

// Auto-suppression de ce script
setTimeout(() => {
    try {
        fs.unlinkSync(__filename);
        console.log('\n🗑️  Script de nettoyage auto-supprimé');
    } catch (error) {
        console.log('\n⚠️  Veuillez supprimer manuellement cleanup-old-i18n.js');
    }
}, 1000);