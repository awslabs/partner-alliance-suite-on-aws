#!/usr/bin/env node

/**
 * Script helper pour appliquer des mappings avec un nombre personnalisé
 * Usage: npm run i18n:apply <nombre> [--dry-run] [--smart]
 */

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function main() {
  const args = process.argv.slice(2);
  
  // Extraire le nombre de mappings (premier argument numérique)
  let maxMappings = 5; // défaut
  let otherArgs = [];
  let useDetector = false;
  let dryRun = false;
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    if (/^\d+$/.test(arg)) {
      // C'est un nombre
      maxMappings = parseInt(arg);
    } else if (arg === '--smart') {
      useDetector = true;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else {
      otherArgs.push(arg);
    }
  }
  
  // Construire la commande
  const scriptPath = path.join(__dirname, '..', 'src', 'lib', 'i18n', 'scripts', 'apply-obvious-mappings.ts');
  const command = 'npx';
  const commandArgs = [
    'tsx',
    scriptPath,
    '--max-mappings',
    maxMappings.toString()
  ];
  
  if (useDetector) {
    commandArgs.push('--use-detector');
  }
  
  if (dryRun) {
    commandArgs.push('--dry-run');
  }
  
  // Ajouter les autres arguments
  commandArgs.push(...otherArgs);
  
  console.log(`🚀 Lancement: ${command} ${commandArgs.join(' ')}`);
  console.log(`📊 Configuration:`);
  console.log(`   - Mappings max: ${maxMappings}`);
  console.log(`   - Mode: ${useDetector ? 'Intelligent (détecteur)' : 'Patterns prédéfinis'}`);
  console.log(`   - Dry-run: ${dryRun ? 'Oui' : 'Non'}`);
  console.log('');
  
  // Exécuter la commande
  const child = spawn(command, commandArgs, {
    stdio: 'inherit',
    shell: true
  });
  
  child.on('close', (code) => {
    process.exit(code);
  });
  
  child.on('error', (error) => {
    console.error('❌ Erreur lors de l\'exécution:', error.message);
    process.exit(1);
  });
}

// Afficher l'aide si demandé
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
🎯 Script d'Application de Mappings i18n

Usage:
  npm run i18n:apply <nombre> [options]
  npm run i18n:apply:smart <nombre> [options]

Exemples:
  npm run i18n:apply 10                    # 10 mappings, mode patterns, application réelle
  npm run i18n:apply 15 --dry-run          # 15 mappings, mode patterns, aperçu seulement
  npm run i18n:apply:smart 8               # 8 mappings, mode intelligent, application réelle
  npm run i18n:apply:smart 20 --dry-run    # 20 mappings, mode intelligent, aperçu seulement

Options:
  <nombre>     Nombre maximum de mappings à appliquer (défaut: 5)
  --dry-run    Aperçu seulement, pas d'application réelle
  --smart      Mode intelligent (utilise le détecteur de textes en dur)
  --help, -h   Afficher cette aide

Modes:
  - Mode patterns: Utilise des patterns prédéfinis (Créer, Modifier, etc.)
  - Mode intelligent: Utilise le détecteur de textes en dur pour plus de précision

Scripts disponibles:
  npm run i18n:apply        # Mode patterns avec nombre personnalisé
  npm run i18n:apply:smart  # Mode intelligent avec nombre personnalisé
`);
  process.exit(0);
}

main();