#!/usr/bin/env tsx

/**
 * Script de correction d'urgence pour les remplacements incorrects
 * Corrige les problèmes de syntaxe causés par le remplacement automatique
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

interface FixResult {
    filePath: string;
    fixes: number;
    issues: string[];
}

/**
 * Corrige les problèmes de syntaxe dans un fichier
 */
function fixFile(filePath: string): FixResult {
    const result: FixResult = {
        filePath,
        fixes: 0,
        issues: []
    };
    
    try {
        let content = readFileSync(filePath, 'utf-8');
        const originalContent = content;
        
        // 1. Corriger les problèmes de guillemets dans les clés de traduction
        // Problème: '{$t('key')}' au lieu de $t('key')
        content = content.replace(/'\{\$t\('([^']+)'\)\}'/g, (match, key) => {
            result.fixes++;
            return `$t('${key}')`;
        });
        
        // 2. Corriger les clés dans les chaînes de caractères JavaScript
        // Problème: "texte {$t('key')} suite" dans du JavaScript
        content = content.replace(/(['"`])([^'"`]*)\{\$t\('([^']+)'\)\}([^'"`]*)\1/g, (match, quote, before, key, after) => {
            result.fixes++;
            // Si c'est dans du JavaScript, on garde le texte original ou on utilise une interpolation
            if (before.trim() || after.trim()) {
                return `${quote}${before}${after}${quote}`; // Enlever temporairement la traduction
            }
            return `$t('${key}')`;
        });
        
        // 3. Corriger les doubles clés de traduction
        // Problème: '{$t('key1')}'{$t('key2')}'
        content = content.replace(/\{\$t\('([^']+)'\)\}'\{\$t\('([^']+)'\)\}'/g, (match, key1, key2) => {
            result.fixes++;
            result.issues.push(`Double clé détectée: ${key1} + ${key2}`);
            return `$t('${key1}') + $t('${key2}')`;
        });
        
        // 4. Corriger les clés dans les logs et console
        // Problème: logger.debug('{$t('key')}', data)
        content = content.replace(/(logger\.\w+|console\.\w+)\(\s*['"]\{\$t\('([^']+)'\)\}['"]([^)]*)\)/g, (match, logMethod, key, rest) => {
            result.fixes++;
            return `${logMethod}('${key}'${rest})`;
        });
        
        // 5. Corriger les clés dans les objets JavaScript
        // Problème: { label: '{$t('key')}' }
        content = content.replace(/(\{\s*label:\s*)'\{\$t\('([^']+)'\)\}'/g, (match, prefix, key) => {
            result.fixes++;
            return `${prefix}$t('${key}')`;
        });
        
        // 6. Corriger les clés dans les attributs HTML (garder la syntaxe Svelte)
        // Problème: placeholder="{$t('key')}" (correct) vs title='{$t('key')}' (incorrect)
        content = content.replace(/(\w+)='\{\$t\('([^']+)'\)\}'/g, (match, attr, key) => {
            result.fixes++;
            return `${attr}="{$t('${key}')}"`; // Utiliser des guillemets doubles pour les attributs
        });
        
        // 7. Corriger les clés dans les conditions
        // Problème: text === '{$t('key')}'
        content = content.replace(/(===|!==|==|!=)\s*'\{\$t\('([^']+)'\)\}'/g, (match, operator, key) => {
            result.fixes++;
            return `${operator} $t('${key}')`;
        });
        
        // 8. Corriger les assignations de variables
        // Problème: let text = '{$t('key')}';
        content = content.replace(/(let|const|var)\s+(\w+)\s*=\s*'\{\$t\('([^']+)'\)\}'/g, (match, declaration, varName, key) => {
            result.fixes++;
            return `${declaration} ${varName} = $t('${key}')`;
        });
        
        // 9. Corriger les erreurs de concaténation
        // Problème: 'texte' + '{$t('key')}'
        content = content.replace(/(['"`][^'"`]*['"`])\s*\+\s*'\{\$t\('([^']+)'\)\}'/g, (match, text, key) => {
            result.fixes++;
            return `${text} + $t('${key}')`;
        });
        
        // 10. Nettoyer les doubles guillemets
        content = content.replace(/'\{\$t\('([^']+)'\)\}'\s*\+\s*'/g, (match, key) => {
            result.fixes++;
            return `$t('${key}') + '`;
        });
        
        // Sauvegarder si des modifications ont été faites
        if (content !== originalContent) {
            writeFileSync(filePath, content, 'utf-8');
        }
        
    } catch (error) {
        result.issues.push(`Erreur: ${error}`);
    }
    
    return result;
}

/**
 * Traite tous les fichiers source
 */
function fixAllFiles(): FixResult[] {
    const results: FixResult[] = [];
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
                    const result = fixFile(fullPath);
                    if (result.fixes > 0 || result.issues.length > 0) {
                        results.push(result);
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
 * Fonction principale
 */
async function emergencyFix(): Promise<void> {
    console.log('🚨 CORRECTION D\'URGENCE DES TRADUCTIONS');
    console.log('='.repeat(60));
    
    console.log('🔧 Correction des problèmes de syntaxe...');
    const results = fixAllFiles();
    
    const totalFixes = results.reduce((sum, r) => sum + r.fixes, 0);
    const totalIssues = results.reduce((sum, r) => sum + r.issues.length, 0);
    
    console.log(`📊 ${results.length} fichiers traités`);
    console.log(`🔧 ${totalFixes} corrections appliquées`);
    console.log(`⚠️ ${totalIssues} problèmes détectés`);
    
    if (results.length > 0) {
        console.log('\n🔝 FICHIERS LES PLUS CORRIGÉS:');
        const topFiles = results
            .sort((a, b) => b.fixes - a.fixes)
            .slice(0, 10);
            
        for (const file of topFiles) {
            console.log(`   ${file.filePath}: ${file.fixes} corrections`);
            if (file.issues.length > 0) {
                for (const issue of file.issues) {
                    console.log(`     ⚠️ ${issue}`);
                }
            }
        }
    }
    
    console.log('\n✅ CORRECTION D\'URGENCE TERMINÉE');
    console.log('\n🎯 PROCHAINES ÉTAPES:');
    console.log('1. Vérifier la compilation: npm run check');
    console.log('2. Tester l\'application: npm run dev');
    console.log('3. Corriger manuellement les problèmes restants');
}

// Exécuter le script
emergencyFix().catch(console.error);