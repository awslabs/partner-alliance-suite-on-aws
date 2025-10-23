#!/usr/bin/env node

/**
 * Script pour preparer le commit de la migration Vitest
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('\n========================================');
console.log('  PREPARATION DU COMMIT - MIGRATION VITEST');
console.log('========================================\n');

// Fonction pour executer une commande git
function gitCommand(command) {
  try {
    const result = execSync(command, { 
      cwd: path.join(__dirname, '..'),
      encoding: 'utf8' 
    });
    return result.trim();
  } catch (error) {
    console.error(`Erreur: ${error.message}`);
    return null;
  }
}

// 1. Verifier le statut git
console.log('1. Verification du statut git...');
const status = gitCommand('git status --short');
if (!status) {
  console.log('Aucun changement a commiter');
  process.exit(0);
}

const fileCount = status.split('\n').length;
console.log(`   ${fileCount} fichiers modifies\n`);

// 2. Ajouter tous les fichiers pertinents
console.log('2. Ajout des fichiers au commit...');

// Ajouter les fichiers de configuration
gitCommand('git add package.json package-lock.json vitest.config.ts');
console.log('   Configuration ajoutee');

// Ajouter les scripts
gitCommand('git add scripts/');
console.log('   Scripts ajoutes');

// Ajouter les tests migres
gitCommand('git add test/');
console.log('   Tests ajoutes');

// Ajouter la documentation
gitCommand('git add *.md reports/README.md');
console.log('   Documentation ajoutee');

// Ajouter les changements dans .kiro/steering
gitCommand('git add ../.kiro/steering/tech.md');
console.log('   Tech.md mis a jour');

// Supprimer les fichiers obsoletes
console.log('\n3. Suppression des fichiers obsoletes...');
gitCommand('git rm -f jest.config.js');
console.log('   jest.config.js supprime');

// 3. Afficher le resume
console.log('\n4. Resume des changements:');
const statusAfter = gitCommand('git status --short');
console.log(statusAfter);

// 4. Afficher le message de commit
console.log('\n========================================');
console.log('  MESSAGE DE COMMIT SUGGERE');
console.log('========================================\n');

const commitMessagePath = path.join(__dirname, '..', 'COMMIT_MESSAGE.txt');
if (fs.existsSync(commitMessagePath)) {
  const commitMessage = fs.readFileSync(commitMessagePath, 'utf8');
  console.log(commitMessage);
  console.log('\n========================================\n');
}

// 5. Instructions finales
console.log('Prochaines etapes:');
console.log('  1. Verifier les changements ci-dessus');
console.log('  2. Executer: git commit -F cdk/COMMIT_MESSAGE.txt');
console.log('  3. Ou utiliser votre propre message de commit\n');

console.log('Pour annuler: git reset HEAD\n');
