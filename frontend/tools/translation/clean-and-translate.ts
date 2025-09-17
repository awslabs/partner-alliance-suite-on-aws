#!/usr/bin/env tsx

/**
 * Script pour nettoyer et traduire intelligemment les clés problématiques
 * Sépare les vraies traductions des fragments de code
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

interface CleanupResult {
    key: string;
    originalValue: string;
    action: 'translate' | 'remove' | 'keep';
    newValue?: string;
    reason: string;
}

/**
 * Dictionnaire de traductions pour les vraies clés
 */
const TRANSLATIONS: Record<string, string> = {
    // Mots simples
    'passée': 'past',
    'Réessayer': 'Retry',
    'offre packagée': 'packaged offer',
    'archivée': 'archived',
    'Client A': 'Client A',
    'à démarrer': 'to start',
    'Déprécié': 'Deprecated',
    'activité': 'activity',
    'Détail': 'Detail',
    'expérience client': 'customer experience',
    'Service Delivery': 'Service Delivery',
    'Service Ready': 'Service Ready',
    
    // Phrases complètes
    'Quel est le problème': 'What is the problem',
    'Quelle est la grande idée': 'What is the big idea',
    'Plan of développement TechCorp 2024': 'TechCorp 2024 Development Plan',
    'Grande Company': 'Large Company',
    'Technologie et Services Informatiques': 'Information Technology and Services',
    
    // Messages d'erreur
    'Unable to charger les références clients': 'Unable to load customer references',
    'Unable to télécharger le document DOCX. Veuillez réessayer.': 'Unable to download the DOCX document. Please try again.',
    'Company non trouvée - cache local nettoyé': 'Company not found - local cache cleared',
    'Unable to récupérer le contexte de navigation': 'Unable to retrieve navigation context',
    'Company chargée': 'Company loaded',
    
    // Textes mixtes (français/anglais)
    'analyse Working Backwards doit contenir au moins 3 questions with du contenu substantiel': 'Working Backwards analysis must contain at least 3 questions with substantial content'
};

/**
 * Détermine si une valeur est un fragment de code à supprimer
 */
function isCodeFragment(value: string): boolean {
    // Fragments de test
    if (value.includes(']).toBe(') || 
        value.includes('data-test-id') ||
        value.includes("']):") ||
        value.includes("href:") ||
        value.includes("return") ||
        value.includes("'|")) {
        return true;
    }
    
    // Fragments avec syntaxe de code
    if (value.includes("'") && value.includes(":") ||
        value.includes("'),") ||
        value.includes("'].") ||
        value.includes("red':")) {
        return true;
    }
    
    return false;
}

/**
 * Détermine l'action à prendre pour une clé
 */
function determineAction(key: string, value: string): CleanupResult {
    // Nettoyer la valeur
    const cleanValue = value.replace(/\[FR\]\s*/g, '').trim();
    
    // Fragment de code à supprimer
    if (isCodeFragment(value)) {
        return {
            key,
            originalValue: value,
            action: 'remove',
            reason: 'Code fragment detected'
        };
    }
    
    // Traduction directe disponible
    if (TRANSLATIONS[cleanValue]) {
        return {
            key,
            originalValue: value,
            action: 'translate',
            newValue: TRANSLATIONS[cleanValue],
            reason: 'Direct translation available'
        };
    }
    
    // Texte court à traduire manuellement
    if (cleanValue.length < 50 && cleanValue.length > 2) {
        return {
            key,
            originalValue: value,
            action: 'translate',
            newValue: `[MANUAL] ${cleanValue}`,
            reason: 'Short text - manual translation needed'
        };
    }
    
    // Texte long ou complexe
    if (cleanValue.length >= 50) {
        return {
            key,
            originalValue: value,
            action: 'translate',
            newValue: `[REVIEW] ${cleanValue}`,
            reason: 'Long text - review needed'
        };
    }
    
    // Garder tel quel si pas de [FR]
    return {
        key,
        originalValue: value,
        action: 'keep',
        reason: 'No [FR] marker or unclear content'
    };
}

/**
 * Traite le fichier de traductions anglaises
 */
function cleanAndTranslate(): CleanupResult[] {
    const enPath = join('src/lib/i18n/locales', 'en.json');
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    
    const results: CleanupResult[] = [];
    const keysToRemove: string[] = [];
    
    function processObject(obj: any, prefix: string = ''): void {
        for (const [key, value] of Object.entries(obj)) {
            if (key.startsWith('_') || key === 'meta') {
                continue;
            }
            
            const fullKey = prefix ? `${prefix}.${key}` : key;
            
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                processObject(value, fullKey);
            } else if (typeof value === 'string' && value.includes('[FR]')) {
                const result = determineAction(fullKey, value);
                results.push(result);
                
                if (result.action === 'translate' && result.newValue) {
                    setNestedValue(enTranslations, fullKey, result.newValue);
                } else if (result.action === 'remove') {
                    keysToRemove.push(fullKey);
                }
            }
        }
    }
    
    processObject(enTranslations);
    
    // Supprimer les clés marquées pour suppression
    for (const keyPath of keysToRemove) {
        removeNestedKey(enTranslations, keyPath);
    }
    
    // Mettre à jour les métadonnées
    if (enTranslations._metadata) {
        enTranslations._metadata.lastUpdated = new Date().toISOString();
    }
    
    // Sauvegarder
    writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
    
    return results;
}

/**
 * Utilitaires pour manipuler les objets imbriqués
 */
function setNestedValue(obj: any, path: string, value: any): void {
    const keys = path.split('.');
    let current = obj;
    
    for (let i = 0; i < keys.length - 1; i++) {
        const key = keys[i];
        if (!current[key] || typeof current[key] !== 'object') {
            current[key] = {};
        }
        current = current[key];
    }
    
    current[keys[keys.length - 1]] = value;
}

function removeNestedKey(obj: any, path: string): void {
    const keys = path.split('.');
    let current = obj;
    
    for (let i = 0; i < keys.length - 1; i++) {
        const key = keys[i];
        if (!current[key] || typeof current[key] !== 'object') {
            return; // Chemin n'existe pas
        }
        current = current[key];
    }
    
    delete current[keys[keys.length - 1]];
}

/**
 * Génère un rapport de nettoyage
 */
function generateCleanupReport(results: CleanupResult[]): void {
    const reportPath = 'TRANSLATION_CLEANUP_REPORT.md';
    
    let report = '# Rapport de Nettoyage des Traductions\n\n';
    report += `Généré le: ${new Date().toLocaleString('fr-FR')}\n\n`;
    
    // Statistiques
    const byAction = new Map<string, number>();
    for (const result of results) {
        byAction.set(result.action, (byAction.get(result.action) || 0) + 1);
    }
    
    report += '## Résumé\n\n';
    report += `- **Total traité**: ${results.length} clés\n`;
    report += `- **Traduites**: ${byAction.get('translate') || 0}\n`;
    report += `- **Supprimées**: ${byAction.get('remove') || 0}\n`;
    report += `- **Conservées**: ${byAction.get('keep') || 0}\n\n`;
    
    // Détail par action
    const actions = ['translate', 'remove', 'keep'];
    
    for (const action of actions) {
        const actionResults = results.filter(r => r.action === action);
        if (actionResults.length === 0) continue;
        
        const actionTitles = {
            'translate': '🔄 Clés Traduites',
            'remove': '🗑️ Clés Supprimées (Fragments de Code)',
            'keep': '📋 Clés Conservées'
        };
        
        report += `## ${actionTitles[action]} (${actionResults.length})\n\n`;
        
        for (const result of actionResults.slice(0, 20)) {
            report += `### \`${result.key}\`\n\n`;
            report += `**Original**: "${result.originalValue}"\n\n`;
            if (result.newValue) {
                report += `**Nouveau**: "${result.newValue}"\n\n`;
            }
            report += `**Raison**: ${result.reason}\n\n`;
            report += '---\n\n';
        }
        
        if (actionResults.length > 20) {
            report += `*... et ${actionResults.length - 20} autres*\n\n`;
        }
    }
    
    // Prochaines étapes
    report += '## Prochaines Étapes\n\n';
    
    const manualCount = results.filter(r => r.newValue?.startsWith('[MANUAL]')).length;
    const reviewCount = results.filter(r => r.newValue?.startsWith('[REVIEW]')).length;
    
    if (manualCount > 0) {
        report += `1. **Traduire manuellement ${manualCount} clés** marquées [MANUAL]\n`;
    }
    if (reviewCount > 0) {
        report += `2. **Réviser ${reviewCount} clés** marquées [REVIEW]\n`;
    }
    
    report += '3. **Tester l\'application** pour vérifier les changements\n';
    report += '4. **Valider** avec `npm run translation:validate`\n';
    
    writeFileSync(reportPath, report, 'utf-8');
    console.log(`📄 Rapport généré: ${reportPath}`);
}

/**
 * Fonction principale
 */
async function main(): Promise<void> {
    console.log('🧹 NETTOYAGE ET TRADUCTION DES CLÉS');
    console.log('='.repeat(50));
    
    console.log('🔍 Analyse des clés problématiques...');
    const results = cleanAndTranslate();
    
    if (results.length === 0) {
        console.log('✅ Aucune clé [FR] trouvée');
        return;
    }
    
    console.log(`📊 ${results.length} clés traitées`);
    
    // Statistiques
    const byAction = new Map<string, number>();
    for (const result of results) {
        byAction.set(result.action, (byAction.get(result.action) || 0) + 1);
    }
    
    console.log('\n📈 RÉSULTATS:');
    console.log(`   🔄 Traduites: ${byAction.get('translate') || 0}`);
    console.log(`   🗑️ Supprimées: ${byAction.get('remove') || 0}`);
    console.log(`   📋 Conservées: ${byAction.get('keep') || 0}`);
    
    // Actions manuelles nécessaires
    const manualCount = results.filter(r => r.newValue?.startsWith('[MANUAL]')).length;
    const reviewCount = results.filter(r => r.newValue?.startsWith('[REVIEW]')).length;
    
    if (manualCount > 0 || reviewCount > 0) {
        console.log('\n⚠️ ACTIONS MANUELLES NÉCESSAIRES:');
        if (manualCount > 0) {
            console.log(`   📝 ${manualCount} traductions manuelles`);
        }
        if (reviewCount > 0) {
            console.log(`   🔍 ${reviewCount} révisions nécessaires`);
        }
    }
    
    // Générer le rapport
    generateCleanupReport(results);
    
    console.log('\n✅ NETTOYAGE TERMINÉ');
    console.log('\n🎯 PROCHAINES ÉTAPES:');
    console.log('1. Consulter le rapport: TRANSLATION_CLEANUP_REPORT.md');
    console.log('2. Traiter les clés [MANUAL] et [REVIEW]');
    console.log('3. Valider: npm run translation:validate');
}

// Exécuter le script
main().catch(console.error);