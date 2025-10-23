#!/usr/bin/env node
/**
 * Script de préparation du déploiement versionné
 * 
 * Ce script remplace les chemins /_app/ par /{COMMIT_HASH}/_app/
 * dans index.html après le build SvelteKit.
 * 
 * Usage:
 *   npm run build:versioned
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getCommitHash(): string {
  try {
    const hash = execSync('git rev-parse --short=7 HEAD', { encoding: 'utf-8' }).trim();
    console.log(`✅ Hash du commit: ${hash}`);
    return hash;
  } catch (error) {
    console.warn('⚠️  Impossible de récupérer le hash Git, utilisation de "latest"');
    return 'latest';
  }
}

function replaceAssetsPaths(indexPath: string, commitHash: string): boolean {
  let content = fs.readFileSync(indexPath, 'utf-8');
  
  // Compter les occurrences de /_app/ avant remplacement
  const occurrences = (content.match(/\/_app\//g) || []).length;
  
  if (occurrences === 0) {
    console.warn('⚠️  Aucun chemin /_app/ trouvé dans index.html');
    console.warn('   Le build SvelteKit n\'a peut-être pas généré de fichiers _app');
    return false;
  }
  
  // Remplacer tous les /_app/ par /{COMMIT_HASH}/_app/
  content = content.replace(/\/_app\//g, `/${commitHash}/_app/`);
  
  fs.writeFileSync(indexPath, content, 'utf-8');
  
  console.log(`✅ ${occurrences} chemin(s) /_app/ remplacé(s) par /${commitHash}/_app/`);
  return true;
}

async function main(): Promise<void> {
  console.log('\n🔧 Préparation du build versionné\n');
  
  const buildDir = path.join(__dirname, '..', 'build');
  const indexPath = path.join(buildDir, 'index.html');
  
  if (!fs.existsSync(buildDir)) {
    console.error('❌ Répertoire build non trouvé');
    process.exit(1);
  }
  
  if (!fs.existsSync(indexPath)) {
    console.error('❌ index.html non trouvé');
    process.exit(1);
  }
  
  const commitHash = getCommitHash();
  const success = replaceAssetsPaths(indexPath, commitHash);
  
  if (success) {
    console.log('\n✅ Build prêt pour le déploiement');
    console.log(`📦 Assets: /${commitHash}/_app/...`);
    console.log(`📄 Routes: /page1, /page2 (URLs propres)\n`);
  }
}

// Exécution directe du script
main().catch((error: any) => {
  console.error(`\n❌ Erreur: ${error.message}`);
  process.exit(1);
});

export { getCommitHash, replaceAssetsPaths };
