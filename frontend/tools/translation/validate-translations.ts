#!/usr/bin/env tsx

/**
 * Script pour valider et optimiser les traductions
 * Détecte les problèmes et propose des améliorations
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

interface ValidationIssue {
    type: 'error' | 'warning' | 'info';
    category: string;
    key: string;
    message: string;
    suggestion?: string;
    frValue?: string;
    enValue?: string;
}

interface ValidationReport {
    summary: {
        totalKeys: number;
        frKeys: number;
        enKeys: number;
        missingEn: number;
        toTranslate: number;
        duplicates: number;
        issues: number;
        completeness: number;
    };
    issues: ValidationIssue[];
    suggestions: string[];
}

/**
 * Charge et valide les fichiers de traduction
 */
function validateTranslations(): ValidationReport {
    const frPath = join('src/lib/i18n/locales', 'fr.json');
    const enPath = join('src/lib/i18n/locales', 'en.json');
    
    const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    
    const issues: ValidationIssue[] = [];
    const frKeys = getAllKeys(frTranslations);
    const enKeys = getAllKeys(enTranslations);
    
    let missingEn = 0;
    let toTranslate = 0;
    let duplicates = 0;
    
    // 1. Vérifier les clés manquantes en anglais
    for (const key of frKeys) {
        const frValue = getNestedValue(frTranslations, key);
        const enValue = getNestedValue(enTranslations, key);
        
        if (!enValue) {
            missingEn++;
            issues.push({
                type: 'error',
                category: 'missing',
                key,
                message: 'Clé manquante en anglais',
                frValue: frValue as string
            });
        } else if (typeof enValue === 'string') {
            // Vérifier si c'est marqué à traduire
            if (enValue.startsWith('[FR]') || enValue.startsWith('[À TRADUIRE]')) {
                toTranslate++;
                issues.push({
                    type: 'warning',
                    category: 'translate',
                    key,
                    message: 'Traduction anglaise manquante',
                    frValue: frValue as string,
                    enValue,
                    suggestion: generateEnglishSuggestion(frValue as string)
                });
            }
            // Vérifier si c'est identique au français (possible oubli)
            else if (enValue === frValue && !isProperNoun(frValue as string)) {
                issues.push({
                    type: 'warning',
                    category: 'identical',
                    key,
                    message: 'Traduction identique au français (vérifier si normal)',
                    frValue: frValue as string,
                    enValue
                });
            }
        }
    }
    
    // 2. Vérifier les clés orphelines en anglais
    for (const key of enKeys) {
        if (!frKeys.has(key)) {
            issues.push({
                type: 'warning',
                category: 'orphan',
                key,
                message: 'Clé présente en anglais mais pas en français',
                enValue: getNestedValue(enTranslations, key) as string
            });
        }
    }
    
    // 3. Détecter les doublons de valeurs
    const frValues = new Map<string, string[]>();
    const enValues = new Map<string, string[]>();
    
    for (const key of frKeys) {
        const value = getNestedValue(frTranslations, key) as string;
        if (value && value.length > 3) { // Ignorer les valeurs très courtes
            if (!frValues.has(value)) {
                frValues.set(value, []);
            }
            frValues.get(value)!.push(key);
        }
    }
    
    for (const key of enKeys) {
        const value = getNestedValue(enTranslations, key) as string;
        if (value && value.length > 3 && !value.startsWith('[FR]')) {
            if (!enValues.has(value)) {
                enValues.set(value, []);
            }
            enValues.get(value)!.push(key);
        }
    }
    
    // Signaler les doublons
    for (const [value, keys] of frValues) {
        if (keys.length > 1) {
            duplicates++;
            issues.push({
                type: 'info',
                category: 'duplicate',
                key: keys.join(', '),
                message: `Valeur française dupliquée: "${value}"`,
                suggestion: 'Vérifier si ces clés peuvent être fusionnées'
            });
        }
    }
    
    for (const [value, keys] of enValues) {
        if (keys.length > 1) {
            issues.push({
                type: 'info',
                category: 'duplicate',
                key: keys.join(', '),
                message: `Valeur anglaise dupliquée: "${value}"`,
                suggestion: 'Vérifier si ces clés peuvent être fusionnées'
            });
        }
    }
    
    // 4. Vérifier la cohérence des structures
    validateStructureConsistency(frTranslations, enTranslations, issues);
    
    // 5. Vérifier les conventions de nommage
    validateNamingConventions(frKeys, issues);
    
    // 6. Calculer la complétude
    const totalKeys = frKeys.size;
    const completeEn = enKeys.size - missingEn - toTranslate;
    const completeness = Math.round((completeEn / totalKeys) * 100);
    
    // 7. Générer des suggestions d'amélioration
    const suggestions = generateSuggestions(issues, {
        totalKeys,
        missingEn,
        toTranslate,
        duplicates,
        completeness
    });
    
    return {
        summary: {
            totalKeys,
            frKeys: frKeys.size,
            enKeys: enKeys.size,
            missingEn,
            toTranslate,
            duplicates,
            issues: issues.length,
            completeness
        },
        issues,
        suggestions
    };
}

/**
 * Valide la cohérence des structures entre les langues
 */
function validateStructureConsistency(frObj: any, enObj: any, issues: ValidationIssue[], prefix: string = ''): void {
    for (const [key, value] of Object.entries(frObj)) {
        if (key.startsWith('_') || key === 'meta') {
            continue;
        }
        
        const fullKey = prefix ? `${prefix}.${key}` : key;
        
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            // Vérifier que la structure existe en anglais
            if (!enObj[key] || typeof enObj[key] !== 'object') {
                issues.push({
                    type: 'error',
                    category: 'structure',
                    key: fullKey,
                    message: 'Structure manquante en anglais',
                    suggestion: 'Ajouter la structure correspondante en anglais'
                });
            } else {
                // Récursion
                validateStructureConsistency(value, enObj[key], issues, fullKey);
            }
        }
    }
}

/**
 * Valide les conventions de nommage des clés
 */
function validateNamingConventions(keys: Set<string>, issues: ValidationIssue[]): void {
    for (const key of keys) {
        // Vérifier le format camelCase après le premier niveau
        const parts = key.split('.');
        if (parts.length > 1) {
            const lastPart = parts[parts.length - 1];
            if (!/^[a-z][a-zA-Z0-9]*$/.test(lastPart)) {
                issues.push({
                    type: 'info',
                    category: 'naming',
                    key,
                    message: 'Convention de nommage non respectée (camelCase attendu)',
                    suggestion: `Renommer en: ${parts.slice(0, -1).join('.')}.${toCamelCase(lastPart)}`
                });
            }
        }
        
        // Vérifier la longueur des clés
        if (key.length > 50) {
            issues.push({
                type: 'warning',
                category: 'naming',
                key,
                message: 'Clé très longue (>50 caractères)',
                suggestion: 'Considérer un nom plus court'
            });
        }
        
        // Vérifier les niveaux d'imbrication
        if (parts.length > 4) {
            issues.push({
                type: 'info',
                category: 'naming',
                key,
                message: 'Imbrication profonde (>4 niveaux)',
                suggestion: 'Considérer une structure plus plate'
            });
        }
    }
}

/**
 * Génère une suggestion de traduction anglaise basique
 */
function generateEnglishSuggestion(frText: string): string {
    const translations: Record<string, string> = {
        // Actions courantes
        'Créer': 'Create',
        'Modifier': 'Edit',
        'Supprimer': 'Delete',
        'Sauvegarder': 'Save',
        'Annuler': 'Cancel',
        'Retour': 'Back',
        'Fermer': 'Close',
        'Confirmer': 'Confirm',
        'Valider': 'Validate',
        
        // États
        'Chargement': 'Loading',
        'Erreur': 'Error',
        'Succès': 'Success',
        'Avertissement': 'Warning',
        'Information': 'Information',
        
        // Navigation
        'Accueil': 'Home',
        'Tableau de bord': 'Dashboard',
        'Profil': 'Profile',
        'Paramètres': 'Settings',
        'Aide': 'Help',
        
        // Formulaires
        'Nom': 'Name',
        'Titre': 'Title',
        'Description': 'Description',
        'Statut': 'Status',
        'Date': 'Date',
        'Version': 'Version',
        'Type': 'Type',
        
        // Domaines métier
        'Business Plan': 'Business Plan',
        'CVP': 'CVP',
        'SWOT': 'SWOT',
        'Matrice': 'Matrix',
        'Roadmap': 'Roadmap',
        'Narrative': 'Narrative'
    };
    
    // Recherche directe
    if (translations[frText]) {
        return translations[frText];
    }
    
    // Recherche partielle
    for (const [fr, en] of Object.entries(translations)) {
        if (frText.includes(fr)) {
            return frText.replace(fr, en);
        }
    }
    
    return `[SUGGEST] ${frText}`;
}

/**
 * Vérifie si un texte est un nom propre (ne doit pas être traduit)
 */
function isProperNoun(text: string): boolean {
    const properNouns = [
        'AWS', 'Amazon', 'Microsoft', 'Google', 'GitHub',
        'JavaScript', 'TypeScript', 'React', 'Vue', 'Svelte',
        'API', 'REST', 'GraphQL', 'JSON', 'XML', 'HTML', 'CSS',
        'Business Plan', 'CVP', 'SWOT', 'PowerPoint', 'Excel'
    ];
    
    return properNouns.some(noun => text.includes(noun)) || 
           /^[A-Z][a-z]+ [A-Z][a-z]+/.test(text); // Format "Nom Prénom"
}

/**
 * Convertit une chaîne en camelCase
 */
function toCamelCase(str: string): string {
    return str
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, char) => char.toUpperCase());
}

/**
 * Génère des suggestions d'amélioration
 */
function generateSuggestions(issues: ValidationIssue[], summary: any): string[] {
    const suggestions: string[] = [];
    
    if (summary.missingEn > 0) {
        suggestions.push(`🔴 Ajouter ${summary.missingEn} clés manquantes en anglais`);
    }
    
    if (summary.toTranslate > 0) {
        suggestions.push(`🟡 Traduire ${summary.toTranslate} clés marquées [FR] en anglais`);
    }
    
    if (summary.duplicates > 0) {
        suggestions.push(`🔵 Examiner ${summary.duplicates} valeurs dupliquées pour optimisation`);
    }
    
    if (summary.completeness < 90) {
        suggestions.push(`📈 Améliorer la complétude (actuellement ${summary.completeness}%)`);
    }
    
    const namingIssues = issues.filter(i => i.category === 'naming').length;
    if (namingIssues > 0) {
        suggestions.push(`📝 Standardiser ${namingIssues} conventions de nommage`);
    }
    
    const structureIssues = issues.filter(i => i.category === 'structure').length;
    if (structureIssues > 0) {
        suggestions.push(`🏗️ Corriger ${structureIssues} incohérences de structure`);
    }
    
    if (suggestions.length === 0) {
        suggestions.push('✅ Aucune amélioration majeure nécessaire');
    }
    
    return suggestions;
}

/**
 * Utilitaires pour les objets imbriqués
 */
function getAllKeys(obj: any, prefix: string = ''): Set<string> {
    const keys = new Set<string>();
    
    for (const [key, value] of Object.entries(obj)) {
        if (key.startsWith('_') || key === 'meta') {
            continue;
        }
        
        const fullKey = prefix ? `${prefix}.${key}` : key;
        
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            const nestedKeys = getAllKeys(value, fullKey);
            nestedKeys.forEach(k => keys.add(k));
        } else if (typeof value === 'string') {
            keys.add(fullKey);
        }
    }
    
    return keys;
}

function getNestedValue(obj: any, path: string): any {
    const keys = path.split('.');
    let current = obj;
    
    for (const key of keys) {
        if (current && typeof current === 'object' && key in current) {
            current = current[key];
        } else {
            return undefined;
        }
    }
    
    return current;
}

/**
 * Génère un rapport de validation
 */
function generateValidationReport(report: ValidationReport): void {
    const reportPath = 'TRANSLATION_VALIDATION_REPORT.md';
    
    let content = '# Rapport de Validation des Traductions\n\n';
    content += `Généré le: ${new Date().toLocaleString('fr-FR')}\n\n`;
    
    // Résumé
    content += '## Résumé Exécutif\n\n';
    content += `- **Complétude globale**: ${report.summary.completeness}%\n`;
    content += `- **Clés françaises**: ${report.summary.frKeys}\n`;
    content += `- **Clés anglaises**: ${report.summary.enKeys}\n`;
    content += `- **Manquantes en anglais**: ${report.summary.missingEn}\n`;
    content += `- **À traduire**: ${report.summary.toTranslate}\n`;
    content += `- **Problèmes détectés**: ${report.summary.issues}\n\n`;
    
    // Indicateur de santé
    const healthScore = Math.max(0, 100 - (report.summary.missingEn * 2) - report.summary.toTranslate);
    let healthEmoji = '🔴';
    if (healthScore >= 90) healthEmoji = '🟢';
    else if (healthScore >= 70) healthEmoji = '🟡';
    
    content += `### Score de Santé: ${healthEmoji} ${healthScore}/100\n\n`;
    
    // Suggestions
    content += '## Recommandations Prioritaires\n\n';
    for (let i = 0; i < report.suggestions.length; i++) {
        content += `${i + 1}. ${report.suggestions[i]}\n`;
    }
    content += '\n';
    
    // Problèmes par catégorie
    const categories = new Map<string, ValidationIssue[]>();
    for (const issue of report.issues) {
        if (!categories.has(issue.category)) {
            categories.set(issue.category, []);
        }
        categories.get(issue.category)!.push(issue);
    }
    
    content += '## Détail des Problèmes\n\n';
    
    for (const [category, issues] of categories) {
        const categoryNames: Record<string, string> = {
            'missing': '🔴 Clés Manquantes',
            'translate': '🟡 À Traduire',
            'identical': '🔵 Traductions Identiques',
            'orphan': '🟠 Clés Orphelines',
            'duplicate': '🟣 Valeurs Dupliquées',
            'structure': '🏗️ Problèmes de Structure',
            'naming': '📝 Conventions de Nommage'
        };
        
        content += `### ${categoryNames[category] || category} (${issues.length})\n\n`;
        
        for (const issue of issues.slice(0, 10)) { // Limiter à 10 par catégorie
            content += `#### \`${issue.key}\`\n\n`;
            content += `**Problème**: ${issue.message}\n\n`;
            
            if (issue.frValue) {
                content += `**Français**: "${issue.frValue}"\n\n`;
            }
            if (issue.enValue) {
                content += `**Anglais**: "${issue.enValue}"\n\n`;
            }
            if (issue.suggestion) {
                content += `**Suggestion**: ${issue.suggestion}\n\n`;
            }
            
            content += '---\n\n';
        }
        
        if (issues.length > 10) {
            content += `*... et ${issues.length - 10} autres problèmes de cette catégorie*\n\n`;
        }
    }
    
    // Actions recommandées
    content += '## Plan d\'Action Recommandé\n\n';
    content += '### Phase 1: Corrections Critiques\n';
    content += '1. Ajouter toutes les clés manquantes en anglais\n';
    content += '2. Corriger les problèmes de structure\n\n';
    
    content += '### Phase 2: Traductions\n';
    content += '1. Traduire toutes les clés marquées [FR]\n';
    content += '2. Vérifier les traductions identiques suspectes\n\n';
    
    content += '### Phase 3: Optimisation\n';
    content += '1. Fusionner les valeurs dupliquées appropriées\n';
    content += '2. Standardiser les conventions de nommage\n';
    content += '3. Nettoyer les clés orphelines\n\n';
    
    content += '## Commandes Utiles\n\n';
    content += '```bash\n';
    content += '# Re-valider après corrections\n';
    content += 'npx tsx tools/translation/validate-translations.ts\n\n';
    content += '# Extraire nouveau texte hardcodé\n';
    content += 'npx tsx tools/translation/extract-french-hardcoded.ts\n\n';
    content += '# Remplacer automatiquement\n';
    content += 'npx tsx tools/translation/auto-replace-hardcoded.ts\n';
    content += '```\n';
    
    writeFileSync(reportPath, content, 'utf-8');
    console.log(`📄 Rapport détaillé généré: ${reportPath}`);
}

/**
 * Fonction principale
 */
async function validateTranslationsMain(): Promise<void> {
    console.log('🔍 VALIDATION DES TRADUCTIONS');
    console.log('='.repeat(50));
    
    const report = validateTranslations();
    
    // Affichage du résumé
    console.log('\n📊 RÉSUMÉ:');
    console.log(`   Complétude: ${report.summary.completeness}%`);
    console.log(`   Clés françaises: ${report.summary.frKeys}`);
    console.log(`   Clés anglaises: ${report.summary.enKeys}`);
    console.log(`   Manquantes en anglais: ${report.summary.missingEn}`);
    console.log(`   À traduire: ${report.summary.toTranslate}`);
    console.log(`   Problèmes détectés: ${report.summary.issues}`);
    
    // Score de santé
    const healthScore = Math.max(0, 100 - (report.summary.missingEn * 2) - report.summary.toTranslate);
    let healthEmoji = '🔴';
    if (healthScore >= 90) healthEmoji = '🟢';
    else if (healthScore >= 70) healthEmoji = '🟡';
    
    console.log(`\n${healthEmoji} SCORE DE SANTÉ: ${healthScore}/100`);
    
    // Problèmes par type
    if (report.issues.length > 0) {
        console.log('\n⚠️ PROBLÈMES DÉTECTÉS:');
        const categories = new Map<string, number>();
        for (const issue of report.issues) {
            categories.set(issue.category, (categories.get(issue.category) || 0) + 1);
        }
        
        for (const [category, count] of categories) {
            const emoji = {
                'missing': '🔴',
                'translate': '🟡',
                'identical': '🔵',
                'orphan': '🟠',
                'duplicate': '🟣',
                'structure': '🏗️',
                'naming': '📝'
            }[category] || '❓';
            
            console.log(`   ${emoji} ${category}: ${count}`);
        }
    }
    
    // Suggestions
    console.log('\n🎯 RECOMMANDATIONS:');
    for (let i = 0; i < Math.min(report.suggestions.length, 5); i++) {
        console.log(`   ${i + 1}. ${report.suggestions[i]}`);
    }
    
    // Générer le rapport détaillé
    generateValidationReport(report);
    
    console.log('\n✅ VALIDATION TERMINÉE');
    
    if (healthScore < 70) {
        console.log('\n🚨 ATTENTION: Score de santé faible');
        console.log('   Priorité: Corriger les clés manquantes et les traductions');
    } else if (healthScore < 90) {
        console.log('\n⚠️ Améliorations recommandées');
        console.log('   Focus: Compléter les traductions restantes');
    } else {
        console.log('\n🎉 Excellent état des traductions !');
    }
}

// Exécuter le script
validateTranslationsMain().catch(console.error);