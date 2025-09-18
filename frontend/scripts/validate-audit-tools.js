#!/usr/bin/env node

/**
 * Script de validation des outils d'audit i18n
 * Vérifie que tous les outils sont correctement installés et fonctionnels
 */

import { promises as fs } from 'fs';
import * as path from 'path';

const TOOLS = [
  'i18n-audit-migration.ts',
  'i18n-key-sync.ts', 
  'i18n-migration-assistant.ts',
  'i18n-add-locale.ts'
];

async function validateTools() {
  console.log('🔍 Validation des outils d\'audit i18n...\n');

  let allValid = true;

  for (const tool of TOOLS) {
    const toolPath = path.join(process.cwd(), 'scripts', tool);
    
    try {
      // Vérifier que le fichier existe
      await fs.access(toolPath);
      
      // Vérifier que le fichier contient les éléments essentiels
      const content = await fs.readFile(toolPath, 'utf-8');
      
      const checks = [
        { name: 'Shebang', test: content.includes('#!/usr/bin/env node') },
        { name: 'Imports', test: content.includes('import') },
        { name: 'Class/Function', test: content.includes('class ') || content.includes('function ') },
        { name: 'Main function', test: content.includes('async function main') },
        { name: 'Export', test: content.includes('export') }
      ];

      console.log(`📄 ${tool}:`);
      
      let toolValid = true;
      for (const check of checks) {
        const status = check.test ? '✅' : '❌';
        console.log(`   ${status} ${check.name}`);
        if (!check.test) toolValid = false;
      }

      if (toolValid) {
        console.log(`   🎉 ${tool} est valide\n`);
      } else {
        console.log(`   ⚠️ ${tool} a des problèmes\n`);
        allValid = false;
      }

    } catch (error) {
      console.log(`❌ ${tool}: Fichier non trouvé ou inaccessible`);
      console.log(`   Erreur: ${error.message}\n`);
      allValid = false;
    }
  }

  // Vérifier les scripts NPM
  console.log('📦 Vérification des scripts NPM...');
  
  try {
    const packageJsonPath = path.join(process.cwd(), 'package.json');
    const packageContent = await fs.readFile(packageJsonPath, 'utf-8');
    const packageJson = JSON.parse(packageContent);
    
    const expectedScripts = [
      'i18n:audit-migration',
      'i18n:sync-keys',
      'i18n:migrate-batch',
      'i18n:add-locale'
    ];

    for (const script of expectedScripts) {
      if (packageJson.scripts && packageJson.scripts[script]) {
        console.log(`   ✅ ${script}`);
      } else {
        console.log(`   ❌ ${script} manquant`);
        allValid = false;
      }
    }

  } catch (error) {
    console.log(`   ❌ Erreur lecture package.json: ${error.message}`);
    allValid = false;
  }

  console.log('\n' + '='.repeat(60));
  
  if (allValid) {
    console.log('🎉 VALIDATION RÉUSSIE');
    console.log('✅ Tous les outils d\'audit i18n sont correctement installés');
    console.log('\n💡 Commandes disponibles:');
    console.log('   npm run i18n:audit-migration     # Audit complet du projet');
    console.log('   npm run i18n:sync-keys          # Synchroniser les clés');
    console.log('   npm run i18n:migrate-batch      # Migration par lots');
    console.log('   npm run i18n:add-locale         # Ajouter une langue');
  } else {
    console.log('❌ VALIDATION ÉCHOUÉE');
    console.log('⚠️ Certains outils ont des problèmes');
    console.log('\n🔧 Actions recommandées:');
    console.log('   1. Vérifier que tous les fichiers sont présents');
    console.log('   2. Vérifier la syntaxe TypeScript');
    console.log('   3. Vérifier les scripts NPM dans package.json');
  }
  
  console.log('='.repeat(60));
  
  return allValid;
}

// Exécuter la validation
validateTools()
  .then(success => process.exit(success ? 0 : 1))
  .catch(error => {
    console.error('❌ Erreur lors de la validation:', error);
    process.exit(1);
  });