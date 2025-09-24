#!/usr/bin/env node

/**
 * Script CLI principal pour tous les outils i18n
 * Usage: npx ts-node src/lib/i18n/tools/cli/index.ts <command> [options]
 */

import { runAudit } from './audit';
import { runValidation } from './validate';
import { runGeneration } from './generate';
import { runExtraction } from './extract';
import { _ } from '$lib/i18n';
import { get } from 'svelte/store';

interface CliCommand {
  name: string;
  description: string;
  handler: (args: string[]) => Promise<void>;
}

const commands: CliCommand[] = [
  {
    name: 'audit',
    description: "Translation: domains.common.general.auditerLesTextesCodSEnDu",
    handler: async (args: string[]) => {
      // Réexécuter le parsing pour cette commande
      process.argv = ['node', 'audit.ts', ...args];
      await runAudit();
    }
  },
  {
    name: 'validate',
    description: "Translation: domains.common.general.validerLaCohRenceEtCompl_",
    handler: async (args: string[]) => {
      process.argv = ['node', 'validate.ts', ...args];
      await runValidation({});
    }
  },
  {
    name: 'generate',
    description: "Translation: domains.common.general.gNRerAutomatiquementLesCl",
    handler: async (args: string[]) => {
      process.argv = ['node', 'generate.ts', ...args];
      await runGeneration({});
    }
  },
  {
    name: 'extract',
    description: "Translation: domains.common.general.extraireLesClSDeTraductio",
    handler: async (args: string[]) => {
      process.argv = ['node', 'extract.ts', ...args];
      await runExtraction({});
    }
  }
];

function showHelp(): void {
}

function showVersion(): void {
}

async function runWorkflow(): Promise<void> {

  try {
    // 1. Audit
    await runAudit();

    await new Promise(resolve => setTimeout(resolve, 2000));

    // 2. Génération (dry-run d'abord)
    await runGeneration({ dryRun: true, verbose: false });

    await new Promise(resolve => setTimeout(resolve, 2000));

    // 3. Extraction
    await runExtraction({});

    await new Promise(resolve => setTimeout(resolve, 2000));

    // 4. Validation
    await runValidation({});


  } catch (error) {
    console.error('❌ Erreur dans le workflow:', error);
    process.exit(1);
  }
}

async function main(): Promise<void> {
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
    commands.forEach(cmd => {
    });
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