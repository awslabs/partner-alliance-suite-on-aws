#!/usr/bin/env tsx

/**
 * Script d'accès rapide aux outils de traduction
 * Usage: npx tsx translation.ts <commande>
 */

import { spawn } from 'child_process';
import { join } from 'path';

const command = process.argv[2];
const args = process.argv.slice(3);

if (!command) {
  console.log('🛠️ OUTILS DE TRADUCTION');
  console.log('Usage: npx tsx translation.ts <commande>');
  console.log('');
  console.log('Commandes disponibles:');
  console.log('  status        - État des traductions');
  console.log('  extract       - Extraire le texte français en dur');
  console.log('  translate     - Traduire automatiquement les clés [FR]');
  console.log('  advanced      - Traduction avancée avec patterns complexes');
  console.log('  final         - Traduction finale des dernières clés difficiles');
  console.log('  inspect       - Inspecter et traiter les clés restantes');
  console.log('  recalc        - Recalculer les statistiques');
  console.log('  add-missing   - Ajouter les clés manquantes');
  console.log('  fix-incorrect - Corriger les traductions incorrectes');
  console.log('  rebuild       - Reconstruire les fichiers JSON proprement');
  console.log('  clean         - Nettoyer les traductions');
  console.log('  fix-hardcoded - Corriger le texte en dur');
  console.log('  validate      - Valider les traductions');
  console.log('  report        - Rapport complet');
  console.log('');
  console.log('Exemples:');
  console.log('  npx tsx translation.ts status');
  console.log('  npx tsx translation.ts clean');
  process.exit(0);
}

const scriptMap: Record<string, string> = {
  'status': 'translation-tools.ts',
  'extract': 'extract-french-hardcoded.ts',
  'translate': 'auto-translate-french.ts',
  'advanced': 'advanced-translate.ts',
  'final': 'final-translate.ts',
  'inspect': 'inspect-remaining.ts',
  'recalc': 'recalculate-stats.ts',
  'add-missing': 'add-missing-keys.ts',
  'fix-incorrect': 'fix-incorrect-translations.ts',
  'rebuild': 'rebuild-json.ts',
  'clean': 'translation-tools.ts',
  'fix-hardcoded': 'fix-hardcoded-text.ts',
  'validate': 'translation-tools.ts',
  'report': 'check-translation-status.ts'
};

const scriptName = scriptMap[command];
if (!scriptName) {
  console.error(`❌ Commande inconnue: ${command}`);
  process.exit(1);
}

const scriptPath = join('tools', 'translation', scriptName);
const scriptArgs = ['status', 'clean', 'validate'].includes(command)
  ? [command, ...args] 
  : args;

const child = spawn('npx', ['tsx', scriptPath, ...scriptArgs], {
  stdio: 'inherit',
  shell: true
});

child.on('exit', (code) => {
  process.exit(code || 0);
});
