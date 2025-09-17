#!/usr/bin/env tsx

/**
 * Script de traduction automatique intelligente
 * Utilise des dictionnaires et patterns pour traduire automatiquement les clés [FR]
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

interface TranslationRule {
    pattern: RegExp;
    replacement: string;
    confidence: number;
    category: string;
}

interface TranslationResult {
    key: string;
    original: string;
    translated: string;
    confidence: number;
    method: string;
    category: string;
}

/**
 * Dictionnaire de traductions directes (haute confiance)
 */
const DIRECT_TRANSLATIONS: Record<string, string> = {
    // Actions principales
    'Créer': 'Create',
    'Modifier': 'Edit',
    'Éditer': 'Edit',
    'Supprimer': 'Delete',
    'Effacer': 'Delete',
    'Sauvegarder': 'Save',
    'Enregistrer': 'Save',
    'Annuler': 'Cancel',
    'Retour': 'Back',
    'Retourner': 'Go Back',
    'Fermer': 'Close',
    'Ouvrir': 'Open',
    'Confirmer': 'Confirm',
    'Valider': 'Validate',
    'Soumettre': 'Submit',
    'Continuer': 'Continue',
    'Suivant': 'Next',
    'Précédent': 'Previous',
    'Terminer': 'Finish',
    'Commencer': 'Start',
    'Démarrer': 'Start',
    'Arrêter': 'Stop',
    'Pause': 'Pause',
    'Reprendre': 'Resume',
    'Réinitialiser': 'Reset',
    'Actualiser': 'Refresh',
    'Recharger': 'Reload',
    
    // États et statuts
    'Chargement': 'Loading',
    'En cours': 'In Progress',
    'Terminé': 'Completed',
    'Fini': 'Finished',
    'Erreur': 'Error',
    'Succès': 'Success',
    'Réussi': 'Successful',
    'Échec': 'Failed',
    'Échoué': 'Failed',
    'Avertissement': 'Warning',
    'Attention': 'Warning',
    'Information': 'Information',
    'Info': 'Info',
    'Nouveau': 'New',
    'Récent': 'Recent',
    'Ancien': 'Old',
    'Actif': 'Active',
    'Inactif': 'Inactive',
    'Activé': 'Enabled',
    'Désactivé': 'Disabled',
    'Disponible': 'Available',
    'Indisponible': 'Unavailable',
    'En ligne': 'Online',
    'Hors ligne': 'Offline',
    'Connecté': 'Connected',
    'Déconnecté': 'Disconnected',
    'Publié': 'Published',
    'Brouillon': 'Draft',
    'Archivé': 'Archived',
    
    // Navigation et interface
    'Accueil': 'Home',
    'Tableau de bord': 'Dashboard',
    'Profil': 'Profile',
    'Paramètres': 'Settings',
    'Configuration': 'Configuration',
    'Préférences': 'Preferences',
    'Aide': 'Help',
    'Support': 'Support',
    'À propos': 'About',
    'Contact': 'Contact',
    'Recherche': 'Search',
    'Rechercher': 'Search',
    'Filtrer': 'Filter',
    'Filtre': 'Filter',
    'Trier': 'Sort',
    'Tri': 'Sort',
    'Affichage': 'Display',
    'Vue': 'View',
    'Liste': 'List',
    'Grille': 'Grid',
    'Tableau': 'Table',
    'Carte': 'Card',
    'Détails': 'Details',
    'Aperçu': 'Preview',
    'Résumé': 'Summary',
    
    // Formulaires et champs
    'Nom': 'Name',
    'Prénom': 'First Name',
    'Nom de famille': 'Last Name',
    'Titre': 'Title',
    'Description': 'Description',
    'Commentaire': 'Comment',
    'Note': 'Note',
    'Message': 'Message',
    'Contenu': 'Content',
    'Texte': 'Text',
    'Email': 'Email',
    'Adresse': 'Address',
    'Téléphone': 'Phone',
    'Site web': 'Website',
    'URL': 'URL',
    'Lien': 'Link',
    'Fichier': 'File',
    'Image': 'Image',
    'Photo': 'Photo',
    'Document': 'Document',
    'Statut': 'Status',
    'État': 'State',
    'Type': 'Type',
    'Catégorie': 'Category',
    'Tag': 'Tag',
    'Étiquette': 'Label',
    'Valeur': 'Value',
    'Prix': 'Price',
    'Coût': 'Cost',
    'Montant': 'Amount',
    'Quantité': 'Quantity',
    'Nombre': 'Number',
    'Date': 'Date',
    'Heure': 'Time',
    'Durée': 'Duration',
    'Période': 'Period',
    'Version': 'Version',
    'Révision': 'Revision',
    
    // Réponses et confirmations
    'Oui': 'Yes',
    'Non': 'No',
    'OK': 'OK',
    'D\'accord': 'Agree',
    'Pas d\'accord': 'Disagree',
    'Accepter': 'Accept',
    'Refuser': 'Decline',
    'Ignorer': 'Ignore',
    'Passer': 'Skip',
    
    // Quantités et mesures
    'Tout': 'All',
    'Tous': 'All',
    'Toutes': 'All',
    'Aucun': 'None',
    'Aucune': 'None',
    'Quelques': 'Some',
    'Plusieurs': 'Several',
    'Beaucoup': 'Many',
    'Peu': 'Few',
    'Plus': 'More',
    'Moins': 'Less',
    'Premier': 'First',
    'Dernier': 'Last',
    'Suivant': 'Next',
    'Précédent': 'Previous',
    
    // Domaines métier spécifiques
    'Entreprise': 'Company',
    'Organisation': 'Organization',
    'Client': 'Customer',
    'Utilisateur': 'User',
    'Équipe': 'Team',
    'Groupe': 'Group',
    'Projet': 'Project',
    'Tâche': 'Task',
    'Mission': 'Mission',
    'Objectif': 'Objective',
    'But': 'Goal',
    'Résultat': 'Result',
    'Performance': 'Performance',
    'Qualité': 'Quality',
    'Service': 'Service',
    'Produit': 'Product',
    'Offre': 'Offer',
    'Solution': 'Solution',
    'Référence': 'Reference',
    'Partenaire': 'Partner',
    'Fournisseur': 'Provider',
    'Vendeur': 'Vendor',
    
    // Termes techniques
    'Données': 'Data',
    'Base de données': 'Database',
    'Fichier': 'File',
    'Dossier': 'Folder',
    'Répertoire': 'Directory',
    'Système': 'System',
    'Application': 'Application',
    'Logiciel': 'Software',
    'Programme': 'Program',
    'Code': 'Code',
    'Script': 'Script',
    'API': 'API',
    'Interface': 'Interface',
    'Connexion': 'Connection',
    'Réseau': 'Network',
    'Serveur': 'Server',
    'Client': 'Client',
    'Session': 'Session',
    'Token': 'Token',
    'Clé': 'Key',
    'Mot de passe': 'Password',
    'Identifiant': 'Identifier',
    'ID': 'ID',
    
    // Valeurs par défaut et états vides
    'Non défini': 'Not Defined',
    'Non spécifié': 'Not Specified',
    'Non renseigné': 'Not Provided',
    'Vide': 'Empty',
    'Inconnu': 'Unknown',
    'Indéterminé': 'Undetermined',
    'En attente': 'Pending',
    'À définir': 'To Be Defined',
    'À compléter': 'To Be Completed',
    'Optionnel': 'Optional',
    'Obligatoire': 'Required',
    'Facultatif': 'Optional'
};

/**
 * Règles de traduction par patterns (confiance moyenne)
 */
const PATTERN_RULES: TranslationRule[] = [
    // Questions
    {
        pattern: /^Êtes-vous sûr de (.+)\s*\?$/,
        replacement: 'Are you sure you want to $1?',
        confidence: 0.9,
        category: 'questions'
    },
    {
        pattern: /^Voulez-vous (.+)\s*\?$/,
        replacement: 'Do you want to $1?',
        confidence: 0.9,
        category: 'questions'
    },
    {
        pattern: /^Souhaitez-vous (.+)\s*\?$/,
        replacement: 'Would you like to $1?',
        confidence: 0.9,
        category: 'questions'
    },
    {
        pattern: /^Confirmez-vous (.+)\s*\?$/,
        replacement: 'Do you confirm $1?',
        confidence: 0.9,
        category: 'questions'
    },
    
    // Messages d'erreur
    {
        pattern: /^Erreur lors de (.+)$/,
        replacement: 'Error during $1',
        confidence: 0.85,
        category: 'errors'
    },
    {
        pattern: /^Impossible de (.+)$/,
        replacement: 'Unable to $1',
        confidence: 0.85,
        category: 'errors'
    },
    {
        pattern: /^Échec de (.+)$/,
        replacement: 'Failed to $1',
        confidence: 0.85,
        category: 'errors'
    },
    {
        pattern: /^Problème avec (.+)$/,
        replacement: 'Problem with $1',
        confidence: 0.8,
        category: 'errors'
    },
    
    // Actions avec prépositions
    {
        pattern: /^(.+) de (.+)$/,
        replacement: '$1 of $2',
        confidence: 0.7,
        category: 'prepositions'
    },
    {
        pattern: /^(.+) pour (.+)$/,
        replacement: '$1 for $2',
        confidence: 0.7,
        category: 'prepositions'
    },
    {
        pattern: /^(.+) avec (.+)$/,
        replacement: '$1 with $2',
        confidence: 0.7,
        category: 'prepositions'
    },
    {
        pattern: /^(.+) dans (.+)$/,
        replacement: '$1 in $2',
        confidence: 0.7,
        category: 'prepositions'
    },
    {
        pattern: /^(.+) sur (.+)$/,
        replacement: '$1 on $2',
        confidence: 0.7,
        category: 'prepositions'
    },
    
    // Pluriels simples
    {
        pattern: /^(.+)s$/,
        replacement: '$1s',
        confidence: 0.6,
        category: 'plurals'
    },
    
    // Négations
    {
        pattern: /^Pas de (.+)$/,
        replacement: 'No $1',
        confidence: 0.8,
        category: 'negations'
    },
    {
        pattern: /^Aucun (.+)$/,
        replacement: 'No $1',
        confidence: 0.8,
        category: 'negations'
    },
    {
        pattern: /^Sans (.+)$/,
        replacement: 'Without $1',
        confidence: 0.8,
        category: 'negations'
    }
];

/**
 * Traductions spécialisées par domaine
 */
const DOMAIN_TRANSLATIONS: Record<string, Record<string, string>> = {
    business: {
        'Plan d\'affaires': 'Business Plan',
        'Modèle d\'affaires': 'Business Model',
        'Proposition de valeur': 'Value Proposition',
        'Analyse SWOT': 'SWOT Analysis',
        'Forces': 'Strengths',
        'Faiblesses': 'Weaknesses',
        'Opportunités': 'Opportunities',
        'Menaces': 'Threats',
        'Feuille de route': 'Roadmap',
        'Matrice de solutions': 'Solution Matrix',
        'Narrative': 'Narrative',
        'Récit': 'Story',
        'Stratégie': 'Strategy',
        'Tactique': 'Tactics',
        'Objectifs': 'Objectives',
        'Indicateurs': 'Metrics',
        'KPI': 'KPI',
        'ROI': 'ROI',
        'Revenus': 'Revenue',
        'Bénéfices': 'Profits',
        'Coûts': 'Costs',
        'Budget': 'Budget',
        'Investissement': 'Investment',
        'Financement': 'Funding',
        'Marché': 'Market',
        'Segment': 'Segment',
        'Cible': 'Target',
        'Concurrence': 'Competition',
        'Concurrent': 'Competitor',
        'Avantage concurrentiel': 'Competitive Advantage',
        'Différenciation': 'Differentiation'
    },
    
    aws: {
        'Partenaire': 'Partner',
        'Alliance': 'Alliance',
        'Certification': 'Certification',
        'Compétence': 'Competency',
        'Spécialisation': 'Specialization',
        'Programme': 'Program',
        'Niveau': 'Tier',
        'Statut': 'Status',
        'Éligibilité': 'Eligibility',
        'Exigences': 'Requirements',
        'Critères': 'Criteria',
        'Évaluation': 'Assessment',
        'Audit': 'Audit',
        'Conformité': 'Compliance',
        'Gouvernance': 'Governance',
        'Processus': 'Process',
        'Procédure': 'Procedure',
        'Méthodologie': 'Methodology',
        'Bonnes pratiques': 'Best Practices',
        'Recommandations': 'Recommendations',
        'Conseils': 'Guidance'
    },
    
    ui: {
        'Bouton': 'Button',
        'Menu': 'Menu',
        'Onglet': 'Tab',
        'Fenêtre': 'Window',
        'Dialogue': 'Dialog',
        'Modal': 'Modal',
        'Popup': 'Popup',
        'Tooltip': 'Tooltip',
        'Notification': 'Notification',
        'Alerte': 'Alert',
        'Badge': 'Badge',
        'Icône': 'Icon',
        'Avatar': 'Avatar',
        'Barre de progression': 'Progress Bar',
        'Indicateur': 'Indicator',
        'Curseur': 'Slider',
        'Sélecteur': 'Selector',
        'Case à cocher': 'Checkbox',
        'Bouton radio': 'Radio Button',
        'Champ de saisie': 'Input Field',
        'Zone de texte': 'Text Area',
        'Liste déroulante': 'Dropdown',
        'Accordéon': 'Accordion',
        'Carrousel': 'Carousel',
        'Pagination': 'Pagination',
        'Breadcrumb': 'Breadcrumb',
        'Fil d\'Ariane': 'Breadcrumb'
    }
};

/**
 * Traduit un texte en utilisant les différentes méthodes
 */
function translateText(text: string): TranslationResult | null {
    const cleanText = text.replace(/\[FR\]\s*/g, '').trim();
    
    // 1. Traduction directe (haute confiance)
    if (DIRECT_TRANSLATIONS[cleanText]) {
        return {
            key: '',
            original: text,
            translated: DIRECT_TRANSLATIONS[cleanText],
            confidence: 0.95,
            method: 'direct',
            category: 'dictionary'
        };
    }
    
    // 2. Traduction par domaine
    for (const [domain, translations] of Object.entries(DOMAIN_TRANSLATIONS)) {
        if (translations[cleanText]) {
            return {
                key: '',
                original: text,
                translated: translations[cleanText],
                confidence: 0.9,
                method: 'domain',
                category: domain
            };
        }
    }
    
    // 3. Traduction par patterns
    for (const rule of PATTERN_RULES) {
        const match = cleanText.match(rule.pattern);
        if (match) {
            let translated = rule.replacement;
            
            // Remplacer les groupes capturés
            for (let i = 1; i < match.length; i++) {
                const capturedText = match[i];
                const translatedCapture = translateSimpleText(capturedText);
                translated = translated.replace(`$${i}`, translatedCapture);
            }
            
            return {
                key: '',
                original: text,
                translated,
                confidence: rule.confidence,
                method: 'pattern',
                category: rule.category
            };
        }
    }
    
    // 4. Traduction mot par mot (faible confiance)
    const wordTranslation = translateWordByWord(cleanText);
    if (wordTranslation !== cleanText) {
        return {
            key: '',
            original: text,
            translated: wordTranslation,
            confidence: 0.5,
            method: 'word-by-word',
            category: 'composite'
        };
    }
    
    return null;
}

/**
 * Traduit un texte simple (pour les captures de patterns)
 */
function translateSimpleText(text: string): string {
    const cleanText = text.trim();
    
    // Vérifier le dictionnaire direct
    if (DIRECT_TRANSLATIONS[cleanText]) {
        return DIRECT_TRANSLATIONS[cleanText];
    }
    
    // Vérifier les domaines
    for (const translations of Object.values(DOMAIN_TRANSLATIONS)) {
        if (translations[cleanText]) {
            return translations[cleanText];
        }
    }
    
    // Traduction mot par mot
    return translateWordByWord(cleanText);
}

/**
 * Traduit mot par mot en utilisant le dictionnaire
 */
function translateWordByWord(text: string): string {
    const words = text.split(/\s+/);
    const translatedWords: string[] = [];
    
    for (const word of words) {
        const cleanWord = word.replace(/[.,!?;:]$/, '');
        const punctuation = word.slice(cleanWord.length);
        
        let translatedWord = DIRECT_TRANSLATIONS[cleanWord] || 
                           DIRECT_TRANSLATIONS[cleanWord.toLowerCase()] ||
                           cleanWord;
        
        // Préserver la casse
        if (cleanWord.length > 0 && translatedWord.length > 0 &&
            cleanWord[0] === cleanWord[0].toUpperCase() && 
            translatedWord[0] === translatedWord[0].toLowerCase()) {
            translatedWord = translatedWord[0].toUpperCase() + translatedWord.slice(1);
        }
        
        translatedWords.push(translatedWord + punctuation);
    }
    
    return translatedWords.join(' ');
}

/**
 * Traite les fichiers de traduction
 */
function processTranslations(): TranslationResult[] {
    const enPath = join('src/lib/i18n/locales', 'en.json');
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    
    const results: TranslationResult[] = [];
    
    function processObject(obj: any, prefix: string = ''): void {
        for (const [key, value] of Object.entries(obj)) {
            if (key.startsWith('_') || key === 'meta') {
                continue;
            }
            
            const fullKey = prefix ? `${prefix}.${key}` : key;
            
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                processObject(value, fullKey);
            } else if (typeof value === 'string' && 
                      (value.startsWith('[FR]') || value.startsWith('[À TRADUIRE]') || 
                       (value.includes('[FR]') && !value.includes("'") && !value.includes('"') && !value.includes(':')))) {
                
                const translation = translateText(value);
                if (translation) {
                    translation.key = fullKey;
                    results.push(translation);
                    
                    // Appliquer la traduction
                    setNestedValue(enTranslations, fullKey, translation.translated);
                }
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
 * Génère un rapport de traduction
 */
function generateTranslationReport(results: TranslationResult[]): void {
    const reportPath = 'SMART_TRANSLATION_REPORT.md';
    
    let report = '# Rapport de Traduction Automatique Intelligente\n\n';
    report += `Généré le: ${new Date().toLocaleString('fr-FR')}\n\n`;
    
    // Statistiques
    const totalTranslations = results.length;
    const byMethod = new Map<string, number>();
    const byConfidence = new Map<string, number>();
    const byCategory = new Map<string, number>();
    
    for (const result of results) {
        byMethod.set(result.method, (byMethod.get(result.method) || 0) + 1);
        byCategory.set(result.category, (byCategory.get(result.category) || 0) + 1);
        
        const confidenceRange = result.confidence >= 0.9 ? 'high' :
                               result.confidence >= 0.7 ? 'medium' : 'low';
        byConfidence.set(confidenceRange, (byConfidence.get(confidenceRange) || 0) + 1);
    }
    
    report += '## Résumé\n\n';
    report += `- **Traductions effectuées**: ${totalTranslations}\n`;
    report += `- **Confiance élevée (≥90%)**: ${byConfidence.get('high') || 0}\n`;
    report += `- **Confiance moyenne (70-89%)**: ${byConfidence.get('medium') || 0}\n`;
    report += `- **Confiance faible (<70%)**: ${byConfidence.get('low') || 0}\n\n`;
    
    // Méthodes utilisées
    report += '## Méthodes de Traduction\n\n';
    for (const [method, count] of byMethod) {
        const methodNames: Record<string, string> = {
            'direct': '🎯 Dictionnaire Direct',
            'domain': '🏢 Traduction Domaine',
            'pattern': '🔍 Reconnaissance Pattern',
            'word-by-word': '📝 Mot par Mot'
        };
        
        report += `- **${methodNames[method] || method}**: ${count} traductions\n`;
    }
    
    // Catégories
    report += '\n## Répartition par Catégorie\n\n';
    for (const [category, count] of Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1])) {
        report += `- **${category}**: ${count} traductions\n`;
    }
    
    // Détail des traductions
    report += '\n## Détail des Traductions\n\n';
    
    // Grouper par niveau de confiance
    const highConfidence = results.filter(r => r.confidence >= 0.9);
    const mediumConfidence = results.filter(r => r.confidence >= 0.7 && r.confidence < 0.9);
    const lowConfidence = results.filter(r => r.confidence < 0.7);
    
    if (highConfidence.length > 0) {
        report += '### 🟢 Confiance Élevée (≥90%)\n\n';
        for (const result of highConfidence.slice(0, 20)) {
            report += `#### \`${result.key}\`\n\n`;
            report += `**Français**: "${result.original}"\n\n`;
            report += `**Anglais**: "${result.translated}"\n\n`;
            report += `**Méthode**: ${result.method} (${Math.round(result.confidence * 100)}%)\n\n`;
            report += '---\n\n';
        }
    }
    
    if (mediumConfidence.length > 0) {
        report += '### 🟡 Confiance Moyenne (70-89%)\n\n';
        report += '*Ces traductions peuvent nécessiter une révision*\n\n';
        for (const result of mediumConfidence.slice(0, 15)) {
            report += `#### \`${result.key}\`\n\n`;
            report += `**Français**: "${result.original}"\n\n`;
            report += `**Anglais**: "${result.translated}"\n\n`;
            report += `**Méthode**: ${result.method} (${Math.round(result.confidence * 100)}%)\n\n`;
            report += '---\n\n';
        }
    }
    
    if (lowConfidence.length > 0) {
        report += '### 🔴 Confiance Faible (<70%)\n\n';
        report += '*Ces traductions nécessitent une révision manuelle*\n\n';
        for (const result of lowConfidence.slice(0, 10)) {
            report += `#### \`${result.key}\`\n\n`;
            report += `**Français**: "${result.original}"\n\n`;
            report += `**Anglais**: "${result.translated}"\n\n`;
            report += `**Méthode**: ${result.method} (${Math.round(result.confidence * 100)}%)\n\n`;
            report += '---\n\n';
        }
    }
    
    // Recommandations
    report += '\n## Recommandations\n\n';
    
    if (lowConfidence.length > 0) {
        report += `1. **Réviser ${lowConfidence.length} traductions à faible confiance**\n`;
    }
    
    if (mediumConfidence.length > 0) {
        report += `2. **Vérifier ${mediumConfidence.length} traductions à confiance moyenne**\n`;
    }
    
    report += '3. **Tester l\'application** avec les nouvelles traductions\n';
    report += '4. **Valider** avec `npx tsx tools/translation/validate-translations.ts`\n';
    
    writeFileSync(reportPath, report, 'utf-8');
    console.log(`📄 Rapport généré: ${reportPath}`);
}

/**
 * Fonction principale
 */
async function smartTranslate(): Promise<void> {
    console.log('🤖 TRADUCTION AUTOMATIQUE INTELLIGENTE');
    console.log('='.repeat(60));
    
    console.log('🔍 Recherche des clés à traduire...');
    const results = processTranslations();
    
    if (results.length === 0) {
        console.log('✅ Aucune traduction nécessaire');
        console.log('   Toutes les clés sont déjà traduites');
        return;
    }
    
    console.log(`📊 ${results.length} traductions effectuées`);
    
    // Statistiques par méthode
    const byMethod = new Map<string, number>();
    const byConfidence = new Map<string, number>();
    
    for (const result of results) {
        byMethod.set(result.method, (byMethod.get(result.method) || 0) + 1);
        
        const confidenceRange = result.confidence >= 0.9 ? 'high' :
                               result.confidence >= 0.7 ? 'medium' : 'low';
        byConfidence.set(confidenceRange, (byConfidence.get(confidenceRange) || 0) + 1);
    }
    
    console.log('\n📈 RÉPARTITION PAR MÉTHODE:');
    for (const [method, count] of byMethod) {
        const methodNames: Record<string, string> = {
            'direct': '🎯 Dictionnaire',
            'domain': '🏢 Domaine',
            'pattern': '🔍 Pattern',
            'word-by-word': '📝 Mot par mot'
        };
        console.log(`   ${methodNames[method] || method}: ${count}`);
    }
    
    console.log('\n🎯 NIVEAU DE CONFIANCE:');
    console.log(`   🟢 Élevée (≥90%): ${byConfidence.get('high') || 0}`);
    console.log(`   🟡 Moyenne (70-89%): ${byConfidence.get('medium') || 0}`);
    console.log(`   🔴 Faible (<70%): ${byConfidence.get('low') || 0}`);
    
    // Exemples de traductions
    console.log('\n🔝 EXEMPLES DE TRADUCTIONS:');
    const examples = results
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, 5);
        
    for (const example of examples) {
        const confidence = Math.round(example.confidence * 100);
        console.log(`   "${example.original}" → "${example.translated}" (${confidence}%)`);
    }
    
    // Générer le rapport
    generateTranslationReport(results);
    
    console.log('\n✅ TRADUCTION TERMINÉE');
    
    const lowConfidenceCount = byConfidence.get('low') || 0;
    if (lowConfidenceCount > 0) {
        console.log(`\n⚠️ ATTENTION: ${lowConfidenceCount} traductions à faible confiance`);
        console.log('   Révision manuelle recommandée');
    }
    
    console.log('\n🎯 PROCHAINES ÉTAPES:');
    console.log('1. Consulter le rapport: SMART_TRANSLATION_REPORT.md');
    console.log('2. Réviser les traductions à faible confiance');
    console.log('3. Tester l\'application: npm run dev');
    console.log('4. Valider: npx tsx tools/translation/validate-translations.ts');
}

// Exécuter le script
smartTranslate().catch(console.error);