#!/usr/bin/env node

/**
 * Script de vérification TypeScript avec filtrage RÉEL
 * Usage: npm run check:filter -- [path]
 * Exemples:
 *   npm run check:filter -- src/routes/dashboard/cvp
 *   npm run check:filter -- src/lib/components/swot
 *   npm run check:filter -- src/routes/dashboard/cvp/[id]/end-to-end.test.ts
 */

import { spawn } from 'child_process';
import { existsSync, statSync, writeFileSync, unlinkSync, readFileSync } from 'fs';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { glob } from 'glob';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');

// Récupérer les arguments de la ligne de commande
const args = process.argv.slice(2);
const targetPath = args[0];

if (!targetPath) {
  console.error('❌ Erreur: Veuillez spécifier un chemin à vérifier');
  console.log('Usage: npm run check:filter -- [path]');
  console.log('Exemples:');
  console.log('  npm run check:filter -- src/routes/dashboard/cvp');
  console.log('  npm run check:filter -- src/lib/components');
  console.log('  npm run check:filter -- src/routes/dashboard/cvp/[id]/page.test.ts');
  process.exit(1);
}

// Résoudre le chemin complet
const fullPath = resolve(projectRoot, targetPath);

// Vérifier que le chemin existe
if (!existsSync(fullPath)) {
  console.error(`❌ Erreur: Le chemin "${targetPath}" n'existe pas`);
  process.exit(1);
}

// Déterminer si c'est un fichier ou un dossier
const isFile = statSync(fullPath).isFile();

console.log(`🔍 Vérification ciblée: ${targetPath}`);
console.log('─'.repeat(80));

async function getFilesToCheck() {
  if (isFile) {
    return [targetPath];
  }

  // Chercher tous les fichiers TypeScript et Svelte dans le dossier
  const pattern = join(targetPath, '**/*.{ts,tsx,svelte}').replace(/\\/g, '/');
  console.log(`🔎 Recherche des fichiers: ${pattern}`);

  try {
    const files = await glob(pattern, {
      cwd: projectRoot,
      ignore: ['**/node_modules/**', '**/.svelte-kit/**', '**/build/**', '**/dist/**']
    });

    console.log(`📁 ${files.length} fichier(s) trouvé(s)`);
    return files;
  } catch (error) {
    console.error('❌ Erreur lors de la recherche des fichiers:', error);
    return [];
  }
}

async function createTempTsConfig(filesToCheck) {
  // Lire le tsconfig.json original et supprimer les commentaires
  let tsconfigContent = readFileSync(join(projectRoot, 'tsconfig.json'), 'utf8');

  // Supprimer les commentaires de style // 
  tsconfigContent = tsconfigContent.replace(/\/\/.*$/gm, '');

  // Supprimer les commentaires de style /* */
  tsconfigContent = tsconfigContent.replace(/\/\*[\s\S]*?\*\//g, '');

  // Supprimer les virgules en trop avant les }
  tsconfigContent = tsconfigContent.replace(/,(\s*[}\]])/g, '$1');

  let originalTsConfig;
  try {
    originalTsConfig = JSON.parse(tsconfigContent);
  } catch (error) {
    console.error('❌ Erreur de parsing du tsconfig.json:', error);
    // Fallback: créer une configuration minimale
    originalTsConfig = {
      extends: "./.svelte-kit/tsconfig.json",
      compilerOptions: {
        allowJs: true,
        checkJs: true,
        esModuleInterop: true,
        forceConsistentCasingInFileNames: true,
        resolveJsonModule: true,
        skipLibCheck: true,
        sourceMap: true,
        strict: true,
        moduleResolution: "bundler"
      }
    };
  }

  // Créer une configuration temporaire qui inclut seulement les fichiers ciblés
  // IMPORTANT: Toujours inclure les mocks SvelteKit pour les types $app/*
  const tempTsConfig = {
    ...originalTsConfig,
    include: [
      "src/sveltekit-mocks.d.ts", // Toujours inclure les mocks SvelteKit
      "src/**/*.d.ts", // Inclure tous les fichiers de définition de types
      ...filesToCheck
    ],
    exclude: [] // On ne veut pas exclure nos fichiers ciblés
  };

  const tempConfigPath = join(projectRoot, 'tsconfig.temp.json');
  writeFileSync(tempConfigPath, JSON.stringify(tempTsConfig, null, 2));

  return tempConfigPath;
}

async function runFilteredCheck() {
  try {
    // 1. Synchroniser SvelteKit
    console.log('🔄 Synchronisation SvelteKit...');
    const syncResult = await new Promise((resolve, reject) => {
      const syncProcess = spawn('npx', ['svelte-kit', 'sync'], {
        cwd: projectRoot,
        stdio: 'pipe',
        shell: true
      });

      let output = '';
      syncProcess.stdout?.on('data', (data) => output += data.toString());
      syncProcess.stderr?.on('data', (data) => output += data.toString());

      syncProcess.on('close', (code) => {
        if (code === 0) {
          resolve(output);
        } else {
          reject(new Error(`Sync failed with code ${code}: ${output}`));
        }
      });
    });

    console.log('✅ Synchronisation terminée');

    // 2. Obtenir la liste des fichiers à vérifier
    const filesToCheck = await getFilesToCheck();

    if (filesToCheck.length === 0) {
      console.log('ℹ️  Aucun fichier TypeScript/Svelte trouvé dans le chemin spécifié');
      return;
    }

    // 3. Créer une configuration TypeScript temporaire
    const tempConfigPath = await createTempTsConfig(filesToCheck);

    console.log('🔍 Démarrage de la vérification TypeScript ciblée...');
    console.log('─'.repeat(80));

    // 4. Exécuter svelte-check avec la configuration temporaire
    const checkResult = await new Promise((resolve) => {
      const checkProcess = spawn('npx', ['svelte-check', '--tsconfig', tempConfigPath], {
        cwd: projectRoot,
        stdio: 'inherit',
        shell: true
      });

      checkProcess.on('close', (code) => {
        resolve(code);
      });

      checkProcess.on('error', (error) => {
        console.error('❌ Erreur lors de l\'exécution de svelte-check:', error);
        resolve(1);
      });
    });

    // 5. Nettoyer le fichier temporaire
    try {
      unlinkSync(tempConfigPath);
    } catch (error) {
      console.warn('⚠️  Impossible de supprimer le fichier temporaire:', tempConfigPath);
    }

    console.log('─'.repeat(80));
    if (checkResult === 0) {
      console.log('✅ Vérification terminée avec succès !');
    } else {
      console.log(`❌ Vérification terminée avec des erreurs (code: ${checkResult})`);
    }

    process.exit(checkResult);

  } catch (error) {
    console.error('❌ Erreur lors de la vérification:', error);
    process.exit(1);
  }
}

// Lancer la vérification
runFilteredCheck();