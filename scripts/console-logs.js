#!/usr/bin/env node

/**
 * Script unifié pour gérer les console.log dans tout le projet
 * Usage: 
 *   node scripts/console-logs.js check [frontend|cdk|all]
 *   node scripts/console-logs.js clean [frontend|cdk|all]
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const TARGET_EXTENSIONS = ['.ts', '.svelte', '.js'];
// Pattern spécifique pour console.log uniquement (pas console.error, console.warn, etc.)
const CONSOLE_LOG_PATTERN = /^\s*console\.log\s*\(/;

// Répertoires à exclure
const EXCLUDE_DIRS = ['node_modules', 'dist', 'build', '.svelte-kit', 'cdk.out', 'test', 'tests', '__tests__', 'scripts'];

// Configuration des cibles
const TARGETS = {
    frontend: {
        path: path.join(__dirname, '..', 'frontend'),
        name: 'Frontend'
    },
    cdk: {
        path: path.join(__dirname, '..', 'cdk'),
        name: 'Backend (CDK)'
    }
};

/**
 * Trouve tous les fichiers cibles récursivement
 */
function findTargetFiles(dir, files = []) {
    if (!fs.existsSync(dir)) {
        return files;
    }

    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            // Ignorer les répertoires exclus
            if (!EXCLUDE_DIRS.includes(entry.name)) {
                findTargetFiles(fullPath, files);
            }
        } else if (entry.isFile()) {
            // Vérifier l'extension
            const ext = path.extname(entry.name);
            if (TARGET_EXTENSIONS.includes(ext)) {
                files.push(fullPath);
            }
        }
    }

    return files;
}

/**
 * Vérifie si une ligne contient un console.log autonome (pas dans un objet)
 */
function isConsoleLogLine(line) {
    const trimmed = line.trim();

    // Doit commencer par console.log
    if (!CONSOLE_LOG_PATTERN.test(line)) {
        return false;
    }

    // Ne doit pas être dans un objet (pas de : après)
    if (trimmed.includes(':') && trimmed.indexOf(':') < trimmed.indexOf('console.log')) {
        return false;
    }

    // Doit se terminer par un point-virgule ou être une ligne complète
    return trimmed.endsWith(';') || trimmed.endsWith(')');
}

/**
 * Vérifie la présence de console.log dans un fichier
 */
function checkConsoleLogLines(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        const lines = content.split('\n');
        const consoleLines = [];

        lines.forEach((line, index) => {
            if (isConsoleLogLine(line)) {
                consoleLines.push({
                    lineNumber: index + 1,
                    content: line.trim()
                });
            }
        });

        return consoleLines;
    } catch (error) {
        console.error(`Erreur lors de la lecture du fichier ${filePath}:`, error.message);
        return [];
    }
}

/**
 * Supprime les lignes console.log d'un fichier
 */
function removeConsoleLogLines(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        const lines = content.split('\n');
        const originalLineCount = lines.length;

        // Filtrer les lignes qui ne contiennent pas de console.log
        const filteredLines = lines.filter(line => !isConsoleLogLine(line));
        const removedCount = originalLineCount - filteredLines.length;

        if (removedCount > 0) {
            // Réécrire le fichier sans les lignes console.log
            const newContent = filteredLines.join('\n');
            fs.writeFileSync(filePath, newContent, 'utf8');

            return removedCount;
        } else {
            return 0;
        }
    } catch (error) {
        console.error(`Erreur lors du traitement du fichier ${filePath}:`, error.message);
        return 0;
    }
}

/**
 * Vérifie les console.log dans une cible
 */
function checkTarget(targetName) {
    const target = TARGETS[targetName];
    if (!target) {
        console.error(`❌ Cible inconnue: ${targetName}`);
        return { totalLines: 0, filesWithLogs: 0, results: [] };
    }

    console.log(`🔍 Vérification des console.log dans ${target.name}...`);

    const files = findTargetFiles(target.path);
    let totalConsoleLines = 0;
    let filesWithConsole = 0;
    const results = [];

    for (const file of files) {
        const consoleLines = checkConsoleLogLines(file);
        if (consoleLines.length > 0) {
            filesWithConsole++;
            totalConsoleLines += consoleLines.length;

            const relativePath = path.relative(target.path, file);
            results.push({
                file: relativePath,
                lines: consoleLines
            });
        }
    }

    return { totalLines: totalConsoleLines, filesWithLogs: filesWithConsole, results };
}

/**
 * Nettoie les console.log dans une cible
 */
function cleanTarget(targetName) {
    const target = TARGETS[targetName];
    if (!target) {
        console.error(`❌ Cible inconnue: ${targetName}`);
        return { totalFiles: 0, totalLines: 0 };
    }

    console.log(`🧹 Suppression des console.log dans ${target.name}...`);

    const files = findTargetFiles(target.path);
    let totalFilesModified = 0;
    let totalLinesRemoved = 0;

    for (const file of files) {
        const removedCount = removeConsoleLogLines(file);
        if (removedCount > 0) {
            totalFilesModified++;
            totalLinesRemoved += removedCount;

            const relativePath = path.relative(target.path, file);
            console.log(`📝 ${relativePath}: ${removedCount} console.log supprimé(s)`);
        }
    }

    return { totalFiles: totalFilesModified, totalLines: totalLinesRemoved };
}

/**
 * Script principal
 */
function main() {
    const command = process.argv[2];
    const targetArg = process.argv[3] || 'all';

    if (!command || !['check', 'clean'].includes(command)) {
        console.log(`
🔧 Gestionnaire de console.log unifié

Usage:
  node scripts/console-logs.js check [frontend|cdk|all]    # Vérifier la présence de console.log
  node scripts/console-logs.js clean [frontend|cdk|all]    # Supprimer les console.log

Cibles disponibles:
  frontend  - Code frontend (Svelte/TypeScript)
  cdk       - Code backend (CDK/Lambda/TypeScript)  
  all       - Tout le projet (par défaut)

Exemples:
  node scripts/console-logs.js check frontend
  node scripts/console-logs.js clean all
    `);
        return;
    }

    const targets = targetArg === 'all' ? ['frontend', 'cdk'] : [targetArg];

    if (command === 'check') {
        console.log('🔍 Vérification de la présence de console.log...\n');

        let globalTotalLines = 0;
        let globalFilesWithLogs = 0;

        for (const targetName of targets) {
            const result = checkTarget(targetName);
            globalTotalLines += result.totalLines;
            globalFilesWithLogs += result.filesWithLogs;

            if (result.totalLines > 0) {
                console.log(`\n📁 ${TARGETS[targetName].name}:`);
                result.results.forEach(fileResult => {
                    console.log(`   ${fileResult.file}:`);
                    fileResult.lines.forEach(line => {
                        console.log(`      Ligne ${line.lineNumber}: ${line.content}`);
                    });
                });
            }
        }

        console.log('\n📊 Résumé global:');
        if (globalTotalLines > 0) {
            console.log(`❌ ${globalTotalLines} console.log trouvés dans ${globalFilesWithLogs} fichier(s)`);
            console.log(`💡 Pour les supprimer: node scripts/console-logs.js clean ${targetArg}`);
            process.exit(1);
        } else {
            console.log('✅ Aucun console.log trouvé dans le projet');
            process.exit(0);
        }

    } else if (command === 'clean') {
        console.log('🧹 Suppression des console.log...\n');

        let globalTotalFiles = 0;
        let globalTotalLines = 0;

        for (const targetName of targets) {
            const result = cleanTarget(targetName);
            globalTotalFiles += result.totalFiles;
            globalTotalLines += result.totalLines;
        }

        console.log('\n📊 Résumé global:');
        if (globalTotalLines > 0) {
            console.log(`✅ ${globalTotalLines} console.log supprimés dans ${globalTotalFiles} fichier(s)`);
        } else {
            console.log('✅ Aucun console.log trouvé à supprimer');
        }
    }
}

// Exécuter le script
if (process.argv[1] && process.argv[1].includes('console-logs.js')) {
    main();
}

export { checkConsoleLogLines, removeConsoleLogLines, findTargetFiles, isConsoleLogLine };