#!/usr/bin/env tsx

/**
 * Gestionnaire principal des outils de traduction
 * Orchestre tous les scripts de traduction avec une interface unifiée
 */

import { execSync } from 'child_process';
import { readFileSync } from 'fs';
import { join } from 'path';

interface Command {
    name: string;
    description: string;
    script: string;
    category: 'analysis' | 'extraction' | 'translation' | 'validation' | 'automation';
    difficulty: 'easy' | 'medium' | 'advanced';
    estimatedTime: string;
}

const COMMANDS: Command[] = [
    // Analyse et validation
    {
        name: 'status',
        description: 'Affiche l\'état actuel des traductions',
        script: 'validate-translations.ts',
        category: 'analysis',
        difficulty: 'easy',
        estimatedTime: '10s'
    },
    {
        name: 'validate',
        description: 'Valide et analyse les traductions existantes',
        script: 'validate-translations.ts',
        category: 'validation',
        difficulty: 'easy',
        estimatedTime: '15s'
    },
    
    // Extraction et détection
    {
        name: 'extract',
        description: 'Extrait le texte français hardcodé et crée les clés',
        script: 'extract-french-hardcoded.ts',
        category: 'extraction',
        difficulty: 'medium',
        estimatedTime: '30s'
    },
    {
        name: 'scan',
        description: 'Scanne les fichiers pour détecter du nouveau texte hardcodé',
        script: 'extract-french-hardcoded.ts',
        category: 'extraction',
        difficulty: 'easy',
        estimatedTime: '20s'
    },
    
    // Traduction automatique
    {
        name: 'translate',
        description: 'Traduit automatiquement les clés marquées [FR]',
        script: 'smart-translate.ts',
        category: 'translation',
        difficulty: 'medium',
        estimatedTime: '45s'
    },
    {
        name: 'smart-translate',
        description: 'Traduction intelligente avec patterns et dictionnaires',
        script: 'smart-translate.ts',
        category: 'translation',
        difficulty: 'medium',
        estimatedTime: '45s'
    },
    
    // Remplacement automatique
    {
        name: 'replace',
        description: 'Remplace automatiquement le texte hardcodé par les clés',
        script: 'auto-replace-hardcoded.ts',
        category: 'automation',
        difficulty: 'advanced',
        estimatedTime: '2min'
    },
    {
        name: 'auto-replace',
        description: 'Remplacement automatique du texte français en dur',
        script: 'auto-replace-hardcoded.ts',
        category: 'automation',
        difficulty: 'advanced',
        estimatedTime: '2min'
    },
    
    // Workflows complets
    {
        name: 'full-workflow',
        description: 'Workflow complet: extraction → traduction → remplacement',
        script: 'full-workflow',
        category: 'automation',
        difficulty: 'advanced',
        estimatedTime: '5min'
    },
    {
        name: 'quick-fix',
        description: 'Correction rapide: traduction des clés [FR] existantes',
        script: 'quick-fix',
        category: 'automation',
        difficulty: 'medium',
        estimatedTime: '1min'
    },
    {
        name: 'clean',
        description: 'Nettoie et traduit les clés problématiques [FR]',
        script: 'clean-and-translate.ts',
        category: 'automation',
        difficulty: 'advanced',
        estimatedTime: '2min'
    },
    {
        name: 'finalize',
        description: 'Finalise les traductions [MANUAL] et [REVIEW]',
        script: 'finalize-translations.ts',
        category: 'automation',
        difficulty: 'medium',
        estimatedTime: '1min'
    }
];

/**
 * Affiche l'aide générale
 */
function showHelp(): void {
    
    // Grouper par catégorie
    const categories = {
        'analysis': '📊 Analyse et État',
        'extraction': '🔍 Extraction et Détection',
        'translation': '🤖 Traduction Automatique',
        'validation': '✅ Validation et Vérification',
        'automation': '⚡ Automatisation Avancée'
    };
    
    for (const [category, title] of Object.entries(categories)) {
        const commands = COMMANDS.filter(cmd => cmd.category === category);
        if (commands.length > 0) {
            for (const cmd of commands) {
                const difficultyEmoji = {
                    'easy': '🟢',
                    'medium': '🟡',
                    'advanced': '🔴'
                }[cmd.difficulty];
                
            }
        }
    }
    
}

/**
 * Affiche l'état actuel des traductions
 */
function showStatus(): void {
    try {
        const frPath = join('src/lib/i18n/locales', 'fr.json');
        const enPath = join('src/lib/i18n/locales', 'en.json');
        
        const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
        const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
        
        const frKeys = getAllKeys(frTranslations);
        const enKeys = getAllKeys(enTranslations);
        
        let toTranslate = 0;
        let missing = 0;
        
        for (const key of frKeys) {
            const enValue = getNestedValue(enTranslations, key);
            if (!enValue) {
                missing++;
            } else if (typeof enValue === 'string' && 
                      (enValue.startsWith('[FR]') || enValue.startsWith('[À TRADUIRE]'))) {
                toTranslate++;
            }
        }
        
        const complete = frKeys.size - missing - toTranslate;
        const completeness = Math.round((complete / frKeys.size) * 100);
        
        
        // Recommandations
        if (missing > 0) {
        }
        if (toTranslate > 0) {
        }
        if (missing === 0 && toTranslate === 0) {
        }
        
    } catch (error) {
        console.error('❌ Erreur lecture des fichiers de traduction:', error);
    }
}

/**
 * Exécute le workflow complet
 */
async function runFullWorkflow(verbose: boolean = false): Promise<void> {
    
    const steps = [
        { name: 'Extraction du texte hardcodé', script: 'extract-french-hardcoded.ts' },
        { name: 'Traduction automatique', script: 'smart-translate.ts' },
        { name: 'Validation des traductions', script: 'validate-translations.ts' },
        { name: 'Remplacement automatique', script: 'auto-replace-hardcoded.ts' }
    ];
    
    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        
        try {
            if (verbose) {
                execSync(`npx tsx tools/translation/${step.script}`, { 
                    stdio: 'inherit',
                    cwd: process.cwd()
                });
            } else {
                const output = execSync(`npx tsx tools/translation/${step.script}`, { 
                    encoding: 'utf-8',
                    cwd: process.cwd()
                });
                
                // Afficher seulement les lignes importantes
                const lines = output.split('\n');
                const importantLines = lines.filter(line => 
                    line.includes('✅') || 
                    line.includes('📊') || 
                    line.includes('🎯') ||
                    line.includes('TERMINÉ') ||
                    line.includes('RÉSULTATS')
                );
                
                if (importantLines.length > 0) {
                } else {
                }
            }
        } catch (error) {
            console.error(`❌ Erreur à l'étape ${i + 1}:`, error);
            return;
        }
    }
    
    
}

/**
 * Exécute une correction rapide
 */
async function runQuickFix(verbose: boolean = false): Promise<void> {
    
    
    try {
        if (verbose) {
            execSync('npx tsx tools/translation/smart-translate.ts', { 
                stdio: 'inherit',
                cwd: process.cwd()
            });
        } else {
            const output = execSync('npx tsx tools/translation/smart-translate.ts', { 
                encoding: 'utf-8',
                cwd: process.cwd()
            });
            
            // Extraire les statistiques importantes
            const lines = output.split('\n');
            const statsLines = lines.filter(line => 
                line.includes('traductions effectuées') ||
                line.includes('Élevée') ||
                line.includes('Moyenne') ||
                line.includes('Faible')
            );
            
        }
        
        
    } catch (error) {
        console.error('❌ Erreur lors de la correction rapide:', error);
    }
}

/**
 * Utilitaires pour les traductions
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
 * Fonction principale
 */
async function main(): Promise<void> {
    const args = process.argv.slice(2);
    const command = args[0];
    const verbose = args.includes('--verbose') || args.includes('-v');
    const dryRun = args.includes('--dry-run');
    
    if (!command || command === '--help' || command === '-h') {
        showHelp();
        return;
    }
    
    if (dryRun) {
    }
    
    switch (command) {
        case 'status':
            showStatus();
            break;
            
        case 'validate':
            execSync('npx tsx tools/translation/validate-translations.ts', { 
                stdio: verbose ? 'inherit' : 'pipe',
                cwd: process.cwd()
            });
            break;
            
        case 'extract':
        case 'scan':
            execSync('npx tsx tools/translation/extract-french-hardcoded.ts', { 
                stdio: verbose ? 'inherit' : 'pipe',
                cwd: process.cwd()
            });
            break;
            
        case 'translate':
        case 'smart-translate':
            execSync('npx tsx tools/translation/smart-translate.ts', { 
                stdio: verbose ? 'inherit' : 'pipe',
                cwd: process.cwd()
            });
            break;
            
        case 'replace':
        case 'auto-replace':
            execSync('npx tsx tools/translation/auto-replace-hardcoded.ts', { 
                stdio: verbose ? 'inherit' : 'pipe',
                cwd: process.cwd()
            });
            break;
            
        case 'full-workflow':
            await runFullWorkflow(verbose);
            break;
            
        case 'quick-fix':
            await runQuickFix(verbose);
            break;
            
        case 'clean':
            execSync('npx tsx tools/translation/clean-and-translate.ts', { 
                stdio: verbose ? 'inherit' : 'pipe',
                cwd: process.cwd()
            });
            break;
            
        case 'finalize':
            execSync('npx tsx tools/translation/finalize-translations.ts', { 
                stdio: verbose ? 'inherit' : 'pipe',
                cwd: process.cwd()
            });
            break;
            
        default:
            console.error(`❌ Commande inconnue: ${command}`);
            process.exit(1);
    }
}

// Exécuter le script
main().catch(console.error);