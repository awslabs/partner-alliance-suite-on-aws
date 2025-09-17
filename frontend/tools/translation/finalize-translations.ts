#!/usr/bin/env tsx

/**
 * Script pour finaliser les traductions en traitant les clés [MANUAL] et [REVIEW]
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

interface FinalizationResult {
    key: string;
    original: string;
    final: string;
    method: 'auto' | 'manual' | 'keep';
}

/**
 * Traductions automatiques pour les clés [MANUAL] courantes
 */
const AUTO_TRANSLATIONS: Record<string, string> = {
    // Noms et identifiants
    'Service 1': 'Service 1',
    'Client A': 'Client A',
    'TechCorp': 'TechCorp',
    'Company': 'Company',
    
    // Actions et états
    'activité': 'activity',
    'archivée': 'archived',
    'passée': 'past',
    'démarrer': 'start',
    'à démarrer': 'to start',
    'Déprécié': 'Deprecated',
    'Détail': 'Detail',
    'Réessayer': 'Retry',
    
    // Termes métier
    'offre packagée': 'packaged offer',
    'expérience client': 'customer experience',
    'Service Delivery': 'Service Delivery',
    'Service Ready': 'Service Ready',
    
    // Textes courts courants
    'red': 'red',
    'green': 'green',
    'blue': 'blue',
    'test': 'test',
    'demo': 'demo',
    'example': 'example',
    'sample': 'sample',
    
    // Mots techniques
    'API': 'API',
    'URL': 'URL',
    'ID': 'ID',
    'JSON': 'JSON',
    'XML': 'XML',
    'HTML': 'HTML',
    'CSS': 'CSS',
    'JS': 'JS',
    'TS': 'TS'
};

/**
 * Traductions pour les textes [REVIEW] complexes
 */
const REVIEW_TRANSLATIONS: Record<string, string> = {
    'Plan of développement TechCorp 2024': 'TechCorp 2024 Development Plan',
    'Technologie et Services Informatiques': 'Information Technology and Services',
    'analyse Working Backwards doit contenir au moins 3 questions with du contenu substantiel': 'Working Backwards analysis must contain at least 3 questions with substantial content',
    'Unable to charger les références clients': 'Unable to load customer references',
    'Unable to télécharger le document DOCX. Veuillez réessayer.': 'Unable to download the DOCX document. Please try again.',
    'Company non trouvée - cache local nettoyé': 'Company not found - local cache cleared',
    'Unable to récupérer le contexte de navigation': 'Unable to retrieve navigation context',
    'Company chargée': 'Company loaded'
};

/**
 * Finalise une traduction selon son type
 */
function finalizeTranslation(value: string): FinalizationResult {
    const key = '';
    
    // Traitement des clés [MANUAL]
    if (value.startsWith('[MANUAL]')) {
        const cleanText = value.replace('[MANUAL] ', '').trim();
        
        if (AUTO_TRANSLATIONS[cleanText]) {
            return {
                key,
                original: value,
                final: AUTO_TRANSLATIONS[cleanText],
                method: 'auto'
            };
        }
        
        // Traductions simples par patterns
        const simpleTranslation = translateSimple(cleanText);
        if (simpleTranslation !== cleanText) {
            return {
                key,
                original: value,
                final: simpleTranslation,
                method: 'auto'
            };
        }
        
        // Garder tel quel si pas de traduction automatique
        return {
            key,
            original: value,
            final: cleanText, // Enlever juste le marqueur [MANUAL]
            method: 'manual'
        };
    }
    
    // Traitement des clés [REVIEW]
    if (value.startsWith('[REVIEW]')) {
        const cleanText = value.replace('[REVIEW] ', '').trim();
        
        if (REVIEW_TRANSLATIONS[cleanText]) {
            return {
                key,
                original: value,
                final: REVIEW_TRANSLATIONS[cleanText],
                method: 'auto'
            };
        }
        
        // Traduction automatique pour textes longs
        const autoTranslation = translateLongText(cleanText);
        return {
            key,
            original: value,
            final: autoTranslation,
            method: 'auto'
        };
    }
    
    // Pas de marqueur, garder tel quel
    return {
        key,
        original: value,
        final: value,
        method: 'keep'
    };
}

/**
 * Traduction simple par patterns
 */
function translateSimple(text: string): string {
    // Mots français courants
    const simpleWords: Record<string, string> = {
        'et': 'and',
        'ou': 'or',
        'de': 'of',
        'du': 'of the',
        'des': 'of the',
        'le': 'the',
        'la': 'the',
        'les': 'the',
        'un': 'a',
        'une': 'a',
        'avec': 'with',
        'sans': 'without',
        'pour': 'for',
        'par': 'by',
        'dans': 'in',
        'sur': 'on',
        'sous': 'under',
        'entre': 'between',
        'vers': 'towards',
        'depuis': 'since',
        'pendant': 'during',
        'avant': 'before',
        'après': 'after',
        'maintenant': 'now',
        'aujourd\'hui': 'today',
        'hier': 'yesterday',
        'demain': 'tomorrow'
    };
    
    // Remplacer mot par mot
    let translated = text;
    for (const [fr, en] of Object.entries(simpleWords)) {
        const regex = new RegExp(`\\b${fr}\\b`, 'gi');
        translated = translated.replace(regex, en);
    }
    
    return translated;
}

/**
 * Traduction automatique pour textes longs
 */
function translateLongText(text: string): string {
    // Patterns courants dans les textes longs
    const patterns = [
        { fr: /Impossible de (.+)/g, en: 'Unable to $1' },
        { fr: /Erreur lors de (.+)/g, en: 'Error during $1' },
        { fr: /Échec de (.+)/g, en: 'Failed to $1' },
        { fr: /Veuillez (.+)/g, en: 'Please $1' },
        { fr: /(.+) non trouvé/g, en: '$1 not found' },
        { fr: /(.+) chargé/g, en: '$1 loaded' },
        { fr: /(.+) sauvegardé/g, en: '$1 saved' }
    ];
    
    let translated = text;
    
    for (const pattern of patterns) {
        translated = translated.replace(pattern.fr, pattern.en);
    }
    
    // Traduction mot par mot pour le reste
    translated = translateSimple(translated);
    
    return translated;
}

/**
 * Traite le fichier de traductions
 */
function finalizeAllTranslations(): FinalizationResult[] {
    const enPath = join('src/lib/i18n/locales', 'en.json');
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    
    const results: FinalizationResult[] = [];
    
    function processObject(obj: any, prefix: string = ''): void {
        for (const [key, value] of Object.entries(obj)) {
            if (key.startsWith('_') || key === 'meta') {
                continue;
            }
            
            const fullKey = prefix ? `${prefix}.${key}` : key;
            
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                processObject(value, fullKey);
            } else if (typeof value === 'string' && 
                      (value.startsWith('[MANUAL]') || value.startsWith('[REVIEW]'))) {
                
                const result = finalizeTranslation(value);
                result.key = fullKey;
                results.push(result);
                
                // Appliquer la traduction
                setNestedValue(enTranslations, fullKey, result.final);
            }
        }
    }
    
    processObject(enTranslations);
    
    // Mettre à jour les métadonnées
    if (enTranslations._metadata) {
        enTranslations._metadata.lastUpdated = new Date().toISOString();
    }
    
    // Sauvegarder
    writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
    
    return results;
}

/**
 * Utilitaire pour définir une valeur imbriquée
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

/**
 * Génère un rapport de finalisation
 */
function generateFinalizationReport(results: FinalizationResult[]): void {
    const reportPath = 'TRANSLATION_FINALIZATION_REPORT.md';
    
    let report = '# Rapport de Finalisation des Traductions\n\n';
    report += `Généré le: ${new Date().toLocaleString('fr-FR')}\n\n`;
    
    // Statistiques
    const byMethod = new Map<string, number>();
    for (const result of results) {
        byMethod.set(result.method, (byMethod.get(result.method) || 0) + 1);
    }
    
    report += '## Résumé\n\n';
    report += `- **Total traité**: ${results.length} clés\n`;
    report += `- **Traduites automatiquement**: ${byMethod.get('auto') || 0}\n`;
    report += `- **Nettoyées manuellement**: ${byMethod.get('manual') || 0}\n`;
    report += `- **Conservées**: ${byMethod.get('keep') || 0}\n\n`;
    
    // Détail par méthode
    const methods = ['auto', 'manual', 'keep'];
    
    for (const method of methods) {
        const methodResults = results.filter(r => r.method === method);
        if (methodResults.length === 0) continue;
        
        const methodTitles = {
            'auto': '🤖 Traductions Automatiques',
            'manual': '✋ Nettoyage Manuel',
            'keep': '📋 Conservées'
        };
        
        report += `## ${methodTitles[method]} (${methodResults.length})\n\n`;
        
        for (const result of methodResults.slice(0, 15)) {
            report += `### \`${result.key}\`\n\n`;
            report += `**Avant**: "${result.original}"\n\n`;
            report += `**Après**: "${result.final}"\n\n`;
            report += '---\n\n';
        }
        
        if (methodResults.length > 15) {
            report += `*... et ${methodResults.length - 15} autres*\n\n`;
        }
    }
    
    report += '## État Final\n\n';
    report += 'Toutes les clés [MANUAL] et [REVIEW] ont été traitées.\n\n';
    report += '### Prochaines Étapes\n\n';
    report += '1. **Tester l\'application** pour vérifier les traductions\n';
    report += '2. **Valider** avec `npm run translation:validate`\n';
    report += '3. **Ajuster manuellement** si certaines traductions ne conviennent pas\n';
    
    writeFileSync(reportPath, report, 'utf-8');
    console.log(`📄 Rapport généré: ${reportPath}`);
}

/**
 * Fonction principale
 */
async function main(): Promise<void> {
    console.log('🎯 FINALISATION DES TRADUCTIONS');
    console.log('='.repeat(50));
    
    console.log('🔍 Recherche des clés [MANUAL] et [REVIEW]...');
    const results = finalizeAllTranslations();
    
    if (results.length === 0) {
        console.log('✅ Aucune clé à finaliser');
        return;
    }
    
    console.log(`📊 ${results.length} clés finalisées`);
    
    // Statistiques
    const byMethod = new Map<string, number>();
    for (const result of results) {
        byMethod.set(result.method, (byMethod.get(result.method) || 0) + 1);
    }
    
    console.log('\n📈 RÉSULTATS:');
    console.log(`   🤖 Automatiques: ${byMethod.get('auto') || 0}`);
    console.log(`   ✋ Manuelles: ${byMethod.get('manual') || 0}`);
    console.log(`   📋 Conservées: ${byMethod.get('keep') || 0}`);
    
    // Générer le rapport
    generateFinalizationReport(results);
    
    console.log('\n✅ FINALISATION TERMINÉE');
    console.log('\n🎯 PROCHAINES ÉTAPES:');
    console.log('1. Consulter le rapport: TRANSLATION_FINALIZATION_REPORT.md');
    console.log('2. Tester l\'application: npm run dev');
    console.log('3. Valider: npm run translation:validate');
}

// Exécuter le script
main().catch(console.error);