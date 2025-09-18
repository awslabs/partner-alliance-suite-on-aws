#!/usr/bin/env node

/**
 * Script CLI principal pour tous les outils i18n
 * Usage: npx ts-node src/lib/i18n/tools/cli/index.ts <command> [options]
 */

import { runAudit } from './audit';
import { runValidation } from './validate';
import { runGeneration } from './generate';
import { runExtraction } from './extract';
  import { t } from '$lib/utils/temp-i18n';

interface CliCommand {
  name: string;
  description: string;
  handler: (args: string[]) => Promise<void>;
}

const commands: CliCommand[] = [
  {
    name: 'audit',
    description: 'Auditer les textes codés en dur dans le projet',
    handler: async (args: any) => {
      // Réexécuter le parsing pour cette commande
      process.argv = ['node', 'audit.ts', ...args];
      const { parseArgs } = await import('./audit');
      await runAudit();
    }
  },
  {
    name: 'validate',
    description: 'Valider la cohérence et complétude des traductions',
    handler: async (args: any) => {
      process.argv = ['node', 'validate.ts', ...args];
      await runValidation();
    }
  },
  {
    name: 'generate',
    description: 'Générer automatiquement les clés de traduction manquantes',
    handler: async (args: any) => {
      process.argv = ['node', 'generate.ts', ...args];
      await runGeneration();
    }
  },
  {
    name: 'extract',
    description: 'Extraire les clés de traduction utilisées dans le code',
    handler: async (args: any) => {
      process.argv = ['node', 'extract.ts', ...args];
      await runExtraction();
    }
  }
];

function showHelp(...args: any[]): any {
  console.log(`
🌐 Outils i18n - Suite complète pour la gestion des traductions

Usage: npx ts-node src/lib/i18n/tools/cli/index.ts <command> [options]

Commandes disponibles:
${commands.map(cmd => `  ${cmd.name.padEnd(12)} ${cmd.description}`).join('\n')}

Options globales:
  -h, --help     Afficher cette aide
  -v, --version  Afficher la version

Exemples:
  npx ts-node src/lib/i18n/tools/cli/index.ts audit --help
  npx ts-node src/lib/i18n/tools/cli/index.ts validate --verbose
  npx ts-node src/lib/i18n/tools/cli/index.ts generate --dry-run
  npx ts-node src/lib/i18n/tools/cli/index.ts extract --include-existing

Workflow recommandé:
  1. audit     - Identifier les textes codés en dur
  2. generate  - Créer les clés de traduction manquantes
  3. validate  - Vérifier la cohérence des traductions
  4. extract   - Analyser l'utilisation des clés

Pour plus d'informations sur une commande spécifique:
  npx ts-node src/lib/i18n/tools/cli/index.ts <command> --help
  `);
}

function showVersion(...args: any[]): any {
  console.log('Outils i18n v1.0.0');
}

async function runWorkflow(...args: any[]): any {
  console.log('🚀 Lancement du workflow complet i18n...\n');

  try {
    // 1. Audit
    console.log('📋 Étape 1/4: Audit des textes codés en dur');
    console.log('=' .repeat(50));
    await runAudit({ verbose: false });

    console.log('\n⏳ Pause de 2 secondes...\n');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 2. Génération (dry-run d'abord)
    console.log('🔧 Étape 2/4: Génération des clés (simulation)');
    console.log('=' .repeat(50));
    await runGeneration({ dryRun: true, verbose: false });

    console.log('\n⏳ Pause de 2 secondes...\n');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 3. Extraction
    console.log('🔍 Étape 3/4: Extraction des clés utilisées');
    console.log('=' .repeat(50));
    await runExtraction({ includeExisting: true, verbose: false });

    console.log('\n⏳ Pause de 2 secondes...\n');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 4. Validation
    console.log('✅ Étape 4/4: Validation des traductions');
    console.log('=' .repeat(50));
    await runValidation({ verbose: false });

    console.log('\n🎉 Workflow complet terminé !');
    console.log('\n💡 Prochaines étapes recommandées:');
    console.log('   1. Examinez les rapports générés');
    console.log('   2. Lancez la génération avec --auto-save si nécessaire');
    console.log('   3. Complétez les traductions manquantes');
    console.log('   4. Remplacez les textes codés en dur par des appels $_()');

  } catch (error) {
    console.error('❌ Erreur dans le workflow:', error);
    process.exit(1);
  }
}

async function main(...args: any[]): any {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    showHelp();
    return;
  }

  const commandName = args[0];
  const commandArgs = args.slice(1);

  // Commandes spéciales
  switch (commandName) {
    case '--help':
    case '-h':
    case 'help':
      showHelp();
      return;
    
    case '--version':
    case '-v':
    case 'version':
      showVersion();
      return;
    
    case 'workflow':
      await runWorkflow();
      return;
  }

  // Trouver et exécuter la commande
  const command = commands.find(cmd => cmd.name === commandName);
  
  if (!command) {
    console.error(`❌ Commande inconnue: ${commandName}`);
    console.log('\nCommandes disponibles:');
    commands.forEach(cmd => {
      console.log(`  ${cmd.name} - ${cmd.description}`);
    });
    console.log('\nUtilisez --help pour plus d\'informations');
    process.exit(1);
  }

  try {
    await command.handler(commandArgs);
  } catch (error) {
    console.error(`❌ Erreur lors de l'exécution de ${commandName}:`, error);
    process.exit(1);
  }
}

// Exécution du script principal
if (require.main === module) {
  main();
}

export { main, commands };