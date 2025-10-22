#!/usr/bin/env node
/**
 * Script de déploiement du frontend
 * 
 * Ce script :
 * 1. Build le frontend
 * 2. Déploie la stack CDK
 * 3. Invalide le cache CloudFront
 */

import { execSync } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';

const FRONTEND_DIR = path.join(__dirname, '../../frontend');
const BUILD_DIR = path.join(FRONTEND_DIR, 'build');

console.log('🚀 Déploiement du frontend Partner Alliance Suite\n');

// Étape 1 : Vérifier que le frontend existe
console.log('📁 Vérification du répertoire frontend...');
if (!fs.existsSync(FRONTEND_DIR)) {
  console.error('❌ Le répertoire frontend n\'existe pas');
  process.exit(1);
}
console.log('✅ Répertoire frontend trouvé\n');

// Étape 2 : Build du frontend
console.log('🔨 Build du frontend...');
try {
  execSync('npm run build', {
    cwd: FRONTEND_DIR,
    stdio: 'inherit',
  });
  console.log('✅ Build du frontend terminé\n');
} catch (error) {
  console.error('❌ Erreur lors du build du frontend');
  process.exit(1);
}

// Étape 3 : Vérifier que le build existe
console.log('📦 Vérification du build...');
if (!fs.existsSync(BUILD_DIR)) {
  console.error('❌ Le répertoire build n\'existe pas');
  process.exit(1);
}

const buildFiles = fs.readdirSync(BUILD_DIR);
if (buildFiles.length === 0) {
  console.error('❌ Le répertoire build est vide');
  process.exit(1);
}

console.log(`✅ Build contient ${buildFiles.length} fichiers/dossiers\n`);

// Étape 4 : Déploiement CDK
console.log('☁️  Déploiement de la stack frontend...');
try {
  execSync('npm run deploy', {
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit',
  });
  console.log('✅ Déploiement terminé\n');
} catch (error) {
  console.error('❌ Erreur lors du déploiement CDK');
  process.exit(1);
}

console.log('🎉 Déploiement du frontend réussi !');
console.log('\n📝 Prochaines étapes :');
console.log('1. Attendre quelques minutes pour la propagation CloudFront');
console.log('2. Tester l\'URL CloudFront');
console.log('3. Si nécessaire, invalider le cache avec : npm run invalidate-cache');
