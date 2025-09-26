#!/usr/bin/env node

/**
 * Test simple pour ajouter une clé depuis les textes détectés
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Prenons un exemple simple des textes détectés
const testKey = {
    key: 'common.form.statut',
    french: 'Statut*',
    english: 'Status*'
};

console.log('🧪 Test d\'ajout d\'une clé simple...');
console.log(`📝 Clé: ${testKey.key}`);
console.log(`🇫🇷 "${testKey.french}"`);
console.log(`🇬🇧 "${testKey.english}"`);

const ULTRA_SIMPLE_FILE = path.join(__dirname, 'src/lib/i18n/ultra-simple.ts');

try {
    // Vérifier si la clé existe déjà
    const content = fs.readFileSync(ULTRA_SIMPLE_FILE, 'utf8');
    
    if (content.includes(`'${testKey.key}':`)) {
        console.log('⏭️  Clé déjà existante !');
    } else {
        console.log('🆕 Nouvelle clé à ajouter');
        
        // Créer une sauvegarde
        const backupFile = `${ULTRA_SIMPLE_FILE}.backup.${Date.now()}`;
        fs.copyFileSync(ULTRA_SIMPLE_FILE, backupFile);
        console.log(`💾 Sauvegarde: ${path.basename(backupFile)}`);
        
        // Ajouter la clé (version simplifiée)
        let newContent = content;
        
        // Ajouter en français
        const frMatch = newContent.match(/(const frTranslations = \{[\s\S]*?)(\n\};)/);
        if (frMatch) {
            const frContent = frMatch[1] + `\n    '${testKey.key}': '${testKey.french.replace(/'/g, "\\'")}',`;
            newContent = newContent.replace(frMatch[0], frContent + frMatch[2]);
        }
        
        // Ajouter en anglais
        const enMatch = newContent.match(/(const enTranslations = \{[\s\S]*?)(\n\};)/);
        if (enMatch) {
            const enContent = enMatch[1] + `\n    '${testKey.key}': '${testKey.english.replace(/'/g, "\\'")}',`;
            newContent = newContent.replace(enMatch[0], enContent + enMatch[2]);
        }
        
        // Sauvegarder
        fs.writeFileSync(ULTRA_SIMPLE_FILE, newContent, 'utf8');
        console.log('✅ Clé ajoutée avec succès !');
    }
    
} catch (error) {
    console.error('❌ Erreur:', error.message);
}