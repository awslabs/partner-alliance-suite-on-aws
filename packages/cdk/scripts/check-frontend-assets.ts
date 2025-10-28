#!/usr/bin/env node
/**
 * Script de vérification des assets frontend
 * 
 * Vérifie que le répertoire build-s3 existe et contient les fichiers nécessaires
 * pour le déploiement.
 */

import * as path from 'path';
import * as fs from 'fs';

const FRONTEND_DIR = path.join(__dirname, '../../frontend');

function checkFrontendAssets(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const buildS3Path = path.join(FRONTEND_DIR, 'build-s3');
  
  // Vérifier que build-s3 existe
  if (!fs.existsSync(buildS3Path)) {
    errors.push(`Le répertoire build-s3 n'existe pas: ${buildS3Path}`);
    return { valid: false, errors };
  }
  
  // Vérifier que index.html existe
  const indexPath = path.join(buildS3Path, 'index.html');
  if (!fs.existsSync(indexPath)) {
    errors.push(`index.html manquant: ${indexPath}`);
  }
  
  // Vérifier qu'il y a au moins un répertoire de version
  const files = fs.readdirSync(buildS3Path);
  const versionDirs = files.filter(file => {
    const filePath = path.join(buildS3Path, file);
    return fs.statSync(filePath).isDirectory() && file !== 'node_modules';
  });
  
  if (versionDirs.length === 0) {
    errors.push('Aucun répertoire de version trouvé dans build-s3');
  } else {
    // Vérifier qu'au moins un répertoire de version contient _app/
    let hasAppDir = false;
    for (const versionDir of versionDirs) {
      const appPath = path.join(buildS3Path, versionDir, '_app');
      if (fs.existsSync(appPath)) {
        hasAppDir = true;
        break;
      }
    }
    
    if (!hasAppDir) {
      errors.push('Aucun répertoire _app/ trouvé dans les versions');
    }
  }
  
  return { valid: errors.length === 0, errors };
}

function main(): void {
  console.log('🔍 Vérification des assets frontend...\n');
  
  const result = checkFrontendAssets();
  
  if (result.valid) {
    console.log('✅ Assets frontend valides');
    console.log(`📁 Répertoire: ${path.join(FRONTEND_DIR, 'build-s3')}`);
    
    // Afficher les détails
    const buildS3Path = path.join(FRONTEND_DIR, 'build-s3');
    const files = fs.readdirSync(buildS3Path);
    const versionDirs = files.filter(file => {
      const filePath = path.join(buildS3Path, file);
      return fs.statSync(filePath).isDirectory();
    });
    
    console.log(`📦 Versions disponibles: ${versionDirs.join(', ')}`);
    process.exit(0);
  } else {
    console.log('❌ Assets frontend invalides\n');
    result.errors.forEach(error => console.log(`   • ${error}`));
    console.log('\n💡 Pour corriger, exécutez:');
    console.log('   cd packages/frontend && npm run build:versioned');
    process.exit(1);
  }
}

main();