#!/usr/bin/env node

/**
 * Script pour nettoyer les fichiers JavaScript compilés dans src/
 * 
 * Ces fichiers ne devraient pas être dans src/ car ils sont générés
 * par TypeScript et devraient être dans dist/ uniquement.
 * 
 * Usage:
 *   node scripts/clean-src-js.js
 */

const fs = require('fs');
const path = require('path');
const glob = require('glob');

function cleanSrcJs() {
    console.log('🧹 Nettoyage des fichiers JavaScript dans src/...');
    
    const srcDir = path.join(__dirname, '../src');
    
    if (!fs.existsSync(srcDir)) {
        console.log('❌ Répertoire src/ non trouvé');
        return;
    }
    
    // Patterns de fichiers à supprimer
    const patterns = [
        'src/**/*.js',
        'src/**/*.js.map',
        'src/**/*.d.ts',
        'src/**/package.json',
        'src/**/*.backup'
    ];
    
    let totalDeleted = 0;
    
    patterns.forEach(pattern => {
        const files = glob.sync(pattern, { cwd: path.join(__dirname, '..') });
        
        if (files.length > 0) {
            console.log(`📁 Suppression de ${files.length} fichiers ${pattern}:`);
            
            files.forEach(file => {
                const fullPath = path.join(__dirname, '..', file);
                try {
                    fs.unlinkSync(fullPath);
                    console.log(`   ✅ ${file}`);
                    totalDeleted++;
                } catch (error) {
                    console.log(`   ❌ ${file} - ${error.message}`);
                }
            });
        }
    });
    
    if (totalDeleted === 0) {
        console.log('✅ Aucun fichier à nettoyer - src/ est déjà propre !');
    } else {
        console.log(`✅ Nettoyage terminé - ${totalDeleted} fichiers supprimés`);
    }
    
    // Vérifier l'état final
    console.log('\n📊 État final du répertoire src/:');
    const remainingFiles = glob.sync('src/**/*', { 
        cwd: path.join(__dirname, '..'),
        nodir: true 
    });
    
    const extensions = {};
    remainingFiles.forEach(file => {
        const ext = path.extname(file) || '[no extension]';
        extensions[ext] = (extensions[ext] || 0) + 1;
    });
    
    Object.entries(extensions).forEach(([ext, count]) => {
        console.log(`   ${ext}: ${count} fichiers`);
    });
    
    // Vérifier qu'il n'y a que des .ts
    const nonTsFiles = remainingFiles.filter(file => !file.endsWith('.ts'));
    if (nonTsFiles.length > 0) {
        console.log('\n⚠️  Fichiers non-TypeScript détectés:');
        nonTsFiles.forEach(file => console.log(`   - ${file}`));
    } else {
        console.log('\n🎉 Parfait ! src/ ne contient que des fichiers TypeScript');
    }
}

// Exécuter le nettoyage
if (require.main === module) {
    cleanSrcJs();
}

module.exports = { cleanSrcJs };