#!/usr/bin/env node
/**
 * Script de préparation de la structure S3 versionnée
 * 
 * Ce script réorganise le build pour créer la structure :
 * - /index.html (à la racine)
 * - /{COMMIT_HASH}/_app/ (assets versionnés)
 * - /logo.png, etc. (fichiers statiques)
 * 
 * Usage:
 *   npm run prepare:s3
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
    return hash;
  } catch (error) {
    console.warn('⚠️  Impossible de récupérer le hash Git, utilisation de "latest"');
    return 'latest';
  }
}

function copyRecursive(src: string, dest: string): void {
  if (!fs.existsSync(src)) {
    return;
  }

  const stats = fs.statSync(src);
  
  if (stats.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    
    const files = fs.readdirSync(src);
    for (const file of files) {
      copyRecursive(path.join(src, file), path.join(dest, file));
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

async function main(): Promise<void> {
  console.log('\n🔧 Préparation de la structure S3 versionnée\n');
  
  const buildDir = path.join(__dirname, '..', 'build');
  const s3Dir = path.join(__dirname, '..', 'build-s3');
  const commitHash = getCommitHash();
  
  console.log(`📝 Hash du commit: ${commitHash}`);
  
  // Nettoyer le répertoire S3 s'il existe
  if (fs.existsSync(s3Dir)) {
    fs.rmSync(s3Dir, { recursive: true, force: true });
  }
  
  // Créer la structure
  fs.mkdirSync(s3Dir, { recursive: true });
  
  // 1. Copier index.html à la racine
  console.log('📄 Copie de index.html...');
  fs.copyFileSync(
    path.join(buildDir, 'index.html'),
    path.join(s3Dir, 'index.html')
  );
  
  // 2. Copier _app/ vers /{COMMIT_HASH}/_app/
  console.log(`📦 Copie de _app/ vers ${commitHash}/_app/...`);
  const appSrc = path.join(buildDir, '_app');
  const appDest = path.join(s3Dir, commitHash, '_app');
  
  if (fs.existsSync(appSrc)) {
    copyRecursive(appSrc, appDest);
  } else {
    console.warn('⚠️  Répertoire _app/ non trouvé');
  }
  
  // 3. Copier les autres fichiers statiques (logo.png, etc.)
  console.log('🖼️  Copie des fichiers statiques...');
  const files = fs.readdirSync(buildDir);
  let staticCount = 0;
  
  for (const file of files) {
    const filePath = path.join(buildDir, file);
    const stat = fs.statSync(filePath);
    
    // Ignorer index.html et _app/ (déjà copiés)
    if (file === 'index.html' || file === '_app') {
      continue;
    }
    
    // Copier les fichiers (pas les répertoires)
    if (stat.isFile()) {
      fs.copyFileSync(filePath, path.join(s3Dir, file));
      staticCount++;
    }
  }
  
  console.log(`✅ ${staticCount} fichier(s) statique(s) copié(s)`);
  
  // Afficher la structure créée
  console.log('\n📁 Structure S3 créée:');
  console.log(`   ${s3Dir}/`);
  console.log(`   ├── index.html`);
  console.log(`   ├── ${commitHash}/`);
  console.log(`   │   └── _app/`);
  console.log(`   └── [fichiers statiques]`);
  
  console.log('\n✅ Structure S3 prête pour le déploiement\n');
}

// Exécution directe du script
main().catch((error: any) => {
  console.error(`\n❌ Erreur: ${error.message}`);
  process.exit(1);
});

export { getCommitHash };
