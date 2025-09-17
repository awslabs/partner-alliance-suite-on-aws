#!/usr/bin/env tsx

/**
 * Script pour remplacer automatiquement le texte français hardcodé par les clés de traduction
 * Utilise les traductions existantes pour faire les remplacements
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, extname, relative } from 'path';

interface ReplacementRule {
    originalText: string;
    translationKey: string;
    pattern: RegExp;
    replacement: string;
    category: string;
}

interface FileReplacement {
    filePath: string;
    replacements: Array<{
        line: number;
        original: string;
        replaced: string;
        key: string;
    }>;
    totalReplacements: number;
}

/**
 * Charge toutes les traductions françaises pour créer les règles de remplacement
 */
function loadReplacementRules(): ReplacementRule[] {
    const frPath = join('src/lib/i18n/locales', 'fr.json');
    const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
    
    const rules: ReplacementRule[] = [];
    
    function extractRules(obj: any, prefix: string = '', category: string = 'common'): void {
        for (const [key, value] of Object.entries(obj)) {
            if (key.startsWith('_') || key === 'meta') {
                continue;
            }
            
            const fullKey = prefix ? `${prefix}.${key}` : key;
            const currentCategory = prefix ? prefix.split('.')[0] : key;
            
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                extractRules(value, fullKey, currentCategory);
            } else if (typeof value === 'string' && value.length > 2) {
                // Créer une règle de remplacement pour ce texte
                const escapedText = escapeRegExp(value);
                
                // Patterns pour différents contextes
                const patterns = [
                    // Texte entre guillemets simples
                    new RegExp(`'(${escapedText})'`, 'g'),
                    // Texte entre guillemets doubles
                    new RegExp(`"(${escapedText})"`, 'g'),
                    // Texte entre backticks
                    new RegExp(`\`(${escapedText})\``, 'g'),
                    // Dans les templates Svelte
                    new RegExp(`>(${escapedText})<`, 'g'),
                    // Dans les attributs
                    new RegExp(`=(["'])(${escapedText})\\1`, 'g')
                ];
                
                for (const pattern of patterns) {
                    rules.push({
                        originalText: value,
                        translationKey: fullKey,
                        pattern,
                        replacement: generateReplacement(pattern, fullKey),
                        category: currentCategory
                    });
                }
            }
        }
    }
    
    extractRules(frTranslations);
    return rules;
}

/**
 * Échappe les caractères spéciaux pour regex
 */
function escapeRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Génère le texte de remplacement selon le pattern
 */
function generateReplacement(pattern: RegExp, key: string): string {
    const patternStr = pattern.source;
    
    if (patternStr.includes("'")) {
        // Guillemets simples: '{$t('key')}'
        return `'{$t('${key}')}'`;
    } else if (patternStr.includes('"')) {
        // Guillemets doubles: "{$t('key')}"
        return `"{$t('${key}')}"`;
    } else if (patternStr.includes('`')) {
        // Backticks: `{$t('key')}`
        return `\`{$t('${key}')}\``;
    } else if (patternStr.includes('>') && patternStr.includes('<')) {
        // Contenu HTML: >{$t('key')}<
        return `>{$t('${key}')}<`;
    } else if (patternStr.includes('=')) {
        // Attributs: attr="{$t('key')}"
        return `="{$t('${key}')}"`; 
    }
    
    return `{$t('${key}')}`;
}

/**
 * Applique les règles de remplacement à un fichier
 */
function processFile(filePath: string, rules: ReplacementRule[]): FileReplacement | null {
    try {
        const content = readFileSync(filePath, 'utf-8');
        let modifiedContent = content;
        const lines = content.split('\n');
        
        const replacements: Array<{
            line: number;
            original: string;
            replaced: string;
            key: string;
        }> = [];
        
        // Appliquer chaque règle
        for (const rule of rules) {
            rule.pattern.lastIndex = 0; // Reset regex
            let match;
            
            while ((match = rule.pattern.exec(content)) !== null) {
                const originalMatch = match[0];
                const replacement = rule.replacement;
                
                // Éviter les remplacements dans les commentaires ou imports
                const matchIndex = match.index;
                const lineStart = content.lastIndexOf('\n', matchIndex) + 1;
                const lineEnd = content.indexOf('\n', matchIndex);
                const lineContent = content.slice(lineStart, lineEnd === -1 ? content.length : lineEnd);
                const lineNumber = content.slice(0, matchIndex).split('\n').length;
                
                // Ignorer certains contextes
                if (shouldSkipReplacement(lineContent, filePath)) {
                    continue;
                }
                
                // Vérifier que ce n'est pas déjà une traduction
                if (lineContent.includes('$t(') || lineContent.includes('t(')) {
                    continue;
                }
                
                modifiedContent = modifiedContent.replace(originalMatch, replacement);
                
                replacements.push({
                    line: lineNumber,
                    original: originalMatch,
                    replaced: replacement,
                    key: rule.translationKey
                });
                
                // Reset pour éviter les boucles infinies
                rule.pattern.lastIndex = 0;
                break; // Une seule occurrence par règle par passe
            }
        }
        
        // Sauvegarder si des modifications ont été faites
        if (replacements.length > 0) {
            writeFileSync(filePath, modifiedContent, 'utf-8');
            
            return {
                filePath,
                replacements,
                totalReplacements: replacements.length
            };
        }
        
        return null;
    } catch (error) {
        console.warn(`Erreur traitement ${filePath}:`, error);
        return null;
    }
}

/**
 * Détermine si un remplacement doit être ignoré
 */
function shouldSkipReplacement(lineContent: string, filePath: string): boolean {
    const line = lineContent.trim();
    
    // Ignorer les commentaires
    if (line.startsWith('//') || line.startsWith('*') || line.startsWith('<!--')) {
        return true;
    }
    
    // Ignorer les imports et exports
    if (line.includes('import ') || line.includes('export ') || line.includes('from ')) {
        return true;
    }
    
    // Ignorer les console.log et erreurs
    if (line.includes('console.') || line.includes('throw ') || line.includes('Error(')) {
        return true;
    }
    
    // Ignorer les fichiers de traduction eux-mêmes
    if (filePath.includes('/locales/') || filePath.includes('translation')) {
        return true;
    }
    
    // Ignorer les fichiers de configuration i18n
    if (filePath.includes('/i18n/config') || filePath.includes('/i18n/types') || filePath.includes('/i18n/index')) {
        return true;
    }
    
    // Ignorer les URLs et chemins
    if (line.includes('http') || line.includes('://') || line.includes('node_modules')) {
        return true;
    }
    
    // Ignorer les définitions de types
    if (line.includes('interface ') || line.includes('type ') || line.includes('enum ')) {
        return true;
    }
    
    return false;
}

/**
 * Ajoute les imports nécessaires pour les traductions
 */
function addTranslationImports(filePath: string): boolean {
    try {
        const content = readFileSync(filePath, 'utf-8');
        
        // Vérifier si l'import existe déjà
        if (content.includes('$t') || content.includes("from '$lib/i18n'")) {
            return false; // Déjà importé
        }
        
        // Vérifier si le fichier utilise des traductions
        if (!content.includes("{$t('")) {
            return false; // Pas de traductions utilisées
        }
        
        let modifiedContent = content;
        
        if (filePath.endsWith('.svelte')) {
            // Pour les fichiers Svelte, ajouter l'import dans la section script
            const scriptMatch = content.match(/<script[^>]*>/);
            if (scriptMatch) {
                const insertIndex = scriptMatch.index! + scriptMatch[0].length;
                const importStatement = "\n\timport { t } from '$lib/i18n';\n";
                modifiedContent = content.slice(0, insertIndex) + importStatement + content.slice(insertIndex);
            } else {
                // Ajouter une section script si elle n'existe pas
                const importStatement = "<script>\n\timport { t } from '$lib/i18n';\n</script>\n\n";
                modifiedContent = importStatement + content;
            }
        } else if (filePath.endsWith('.ts') || filePath.endsWith('.js')) {
            // Pour les fichiers TS/JS, ajouter l'import en haut
            const importStatement = "import { t } from '$lib/i18n';\n";
            modifiedContent = importStatement + content;
        }
        
        writeFileSync(filePath, modifiedContent, 'utf-8');
        return true;
    } catch (error) {
        console.warn(`Erreur ajout imports ${filePath}:`, error);
        return false;
    }
}

/**
 * Scanne et traite tous les fichiers source
 */
function processAllFiles(rules: ReplacementRule[]): FileReplacement[] {
    const results: FileReplacement[] = [];
    const extensions = ['.svelte', '.ts', '.js'];
    const excludeDirs = ['node_modules', '.git', '.svelte-kit', 'build', 'dist', '.generated', 'tools'];
    
    function processDirectory(dir: string): void {
        try {
            const items = readdirSync(dir);
            
            for (const item of items) {
                const fullPath = join(dir, item);
                const stat = statSync(fullPath);
                
                if (stat.isDirectory()) {
                    if (!excludeDirs.includes(item)) {
                        processDirectory(fullPath);
                    }
                } else if (stat.isFile() && extensions.includes(extname(fullPath))) {
                    const result = processFile(fullPath, rules);
                    if (result) {
                        results.push(result);
                        
                        // Ajouter les imports nécessaires
                        addTranslationImports(fullPath);
                    }
                }
            }
        } catch (error) {
            console.warn(`Erreur scan ${dir}:`, error);
        }
    }
    
    processDirectory('src');
    return results;
}

/**
 * Génère un rapport des remplacements effectués
 */
function generateReport(results: FileReplacement[]): void {
    const reportPath = 'TRANSLATION_REPLACEMENTS_REPORT.md';
    
    let report = '# Rapport de Remplacement Automatique des Traductions\n\n';
    report += `Généré le: ${new Date().toLocaleString('fr-FR')}\n\n`;
    
    const totalFiles = results.length;
    const totalReplacements = results.reduce((sum, r) => sum + r.totalReplacements, 0);
    
    report += '## Résumé\n\n';
    report += `- **Fichiers modifiés**: ${totalFiles}\n`;
    report += `- **Remplacements totaux**: ${totalReplacements}\n`;
    report += `- **Moyenne par fichier**: ${totalFiles > 0 ? Math.round(totalReplacements / totalFiles) : 0}\n\n`;
    
    // Statistiques par catégorie
    const categories = new Map<string, number>();
    const topKeys = new Map<string, number>();
    
    for (const result of results) {
        for (const replacement of result.replacements) {
            const category = replacement.key.split('.')[0];
            categories.set(category, (categories.get(category) || 0) + 1);
            topKeys.set(replacement.key, (topKeys.get(replacement.key) || 0) + 1);
        }
    }
    
    report += '## Répartition par Catégorie\n\n';
    for (const [category, count] of Array.from(categories.entries()).sort((a, b) => b[1] - a[1])) {
        report += `- **${category}**: ${count} remplacements\n`;
    }
    
    report += '\n## Clés les Plus Utilisées\n\n';
    const sortedKeys = Array.from(topKeys.entries()).sort((a, b) => b[1] - a[1]).slice(0, 10);
    for (const [key, count] of sortedKeys) {
        report += `- \`${key}\`: ${count} utilisations\n`;
    }
    
    report += '\n## Détail par Fichier\n\n';
    
    for (const result of results) {
        const relativePath = relative('src', result.filePath);
        report += `### ${relativePath}\n\n`;
        report += `**${result.totalReplacements} remplacements**\n\n`;
        
        for (const replacement of result.replacements) {
            report += `- Ligne ${replacement.line}: \`${replacement.key}\`\n`;
            report += `  - Avant: \`${replacement.original}\`\n`;
            report += `  - Après: \`${replacement.replaced}\`\n\n`;
        }
    }
    
    report += '\n## Prochaines Étapes\n\n';
    report += '1. **Tester l\'application** pour vérifier que tous les remplacements fonctionnent\n';
    report += '2. **Vérifier les imports** dans les fichiers modifiés\n';
    report += '3. **Corriger manuellement** les cas complexes si nécessaire\n';
    report += '4. **Valider les traductions** avec `npm run translation:validate`\n';
    
    writeFileSync(reportPath, report, 'utf-8');
    console.log(`📄 Rapport généré: ${reportPath}`);
}

/**
 * Fonction principale
 */
async function autoReplaceHardcoded(): Promise<void> {
    console.log('🔄 REMPLACEMENT AUTOMATIQUE DU TEXTE HARDCODÉ');
    console.log('='.repeat(60));
    
    // 1. Charger les règles de remplacement
    console.log('📋 Chargement des règles de remplacement...');
    const rules = loadReplacementRules();
    console.log(`   ${rules.length} règles chargées`);
    
    // 2. Traiter tous les fichiers
    console.log('🔍 Traitement des fichiers source...');
    const results = processAllFiles(rules);
    
    // 3. Statistiques
    const totalFiles = results.length;
    const totalReplacements = results.reduce((sum, r) => sum + r.totalReplacements, 0);
    
    console.log('\n📊 RÉSULTATS:');
    console.log(`   Fichiers modifiés: ${totalFiles}`);
    console.log(`   Remplacements totaux: ${totalReplacements}`);
    
    if (totalFiles > 0) {
        console.log(`   Moyenne par fichier: ${Math.round(totalReplacements / totalFiles)}`);
        
        // Top 5 des fichiers les plus modifiés
        const topFiles = results
            .sort((a, b) => b.totalReplacements - a.totalReplacements)
            .slice(0, 5);
            
        console.log('\n🔝 FICHIERS LES PLUS MODIFIÉS:');
        for (const file of topFiles) {
            const relativePath = relative('src', file.filePath);
            console.log(`   ${relativePath}: ${file.totalReplacements} remplacements`);
        }
        
        // 4. Générer le rapport
        console.log('\n📄 Génération du rapport...');
        generateReport(results);
        
        console.log('\n✅ REMPLACEMENT TERMINÉ');
        console.log('\n🎯 PROCHAINES ÉTAPES:');
        console.log('1. Tester l\'application: npm run dev');
        console.log('2. Vérifier les traductions: npm run translation:validate');
        console.log('3. Consulter le rapport: TRANSLATION_REPLACEMENTS_REPORT.md');
    } else {
        console.log('\n✅ Aucun remplacement nécessaire');
        console.log('   Tous les textes sont déjà traduits ou ne correspondent pas aux règles');
    }
}

// Exécuter le script
autoReplaceHardcoded().catch(console.error);