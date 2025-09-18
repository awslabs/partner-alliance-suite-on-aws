#!/usr/bin/env node

/**
 * Script CLI pour synchroniser les clés de temp-i18n.ts vers le système i18n
 * Usage: npx ts-node src/lib/i18n/scripts/sync-keys.ts [options]
 */

import { keySyncService } from '../services/key-sync.service';
import fs from 'fs';
import path from 'path';

interface CliOptions {
  dryRun: boolean;
  verbose: boolean;
  reportOnly: boolean;
  help: boolean;
}

function parseArgs(): CliOptions {
  const args = process.argv.slice(2);
  
  return {
    dryRun: args.includes('--dry-run') || args.includes('-d'),
    verbose: args.includes('--verbose') || args.includes('-v'),
    reportOnly: args.includes('--report-only') || args.includes('-r'),
    help: args.includes('--help') || args.includes('-h')
  };
}

function showHelp(): void {
  console.log(`
🔄 Script de Synchronisation des Clés i18n

USAGE:
  npx ts-node src/lib/i18n/scripts/sync-keys.ts [options]

OPTIONS:
  -d, --dry-run      Simulation sans modification des fichiers
  -v, --verbose      Affichage détaillé des opérations
  -r, --report-only  Génère uniquement un rapport sans synchronisation
  -h, --help         Affiche cette aide

EXEMPLES:
  # Synchronisation complète
  npx ts-node src/lib/i18n/scripts/sync-keys.ts

  # Simulation (aucune modification)
  npx ts-node src/lib/i18n/scripts/sync-keys.ts --dry-run

  # Rapport détaillé uniquement
  npx ts-node src/lib/i18n/scripts/sync-keys.ts --report-only --verbose

DESCRIPTION:
  Ce script extrait toutes les clés de traduction du fichier temp-i18n.ts
  et les synchronise avec les fichiers fr.json et en.json du système i18n.
  
  Les clés manquantes sont automatiquement ajoutées avec des traductions
  générées. Les fichiers existants sont sauvegardés avant modification.
`);
}

async function generateReport(options: CliOptions): Promise<void> {
  try {
    console.log('📊 Génération du rapport de synchronisation...\n');
    
    const report = await keySyncService.generateSyncReport();
    
    if (options.verbose) {
      console.log(report);
    }
    
    // Sauvegarder le rapport dans un fichier
    const reportPath = path.join(process.cwd(), 'i18n-sync-report.md');
    fs.writeFileSync(reportPath, report, 'utf-8');
    
    console.log(`✅ Rapport sauvegardé: ${reportPath}`);
    
  } catch (error: any) {
    console.error('❌ Erreur génération rapport:', error.message);
    process.exit(1);
  }
}

async function performSync(options: CliOptions): Promise<void> {
  try {
    console.log('🔍 Extraction des clés depuis temp-i18n.ts...\n');
    
    // Étape 1: Extraction des clés
    const extractedKeys = await keySyncService.extractKeysFromTempI18n();
    
    if (options.verbose) {
      console.log(`📋 Clés extraites (${extractedKeys.length}):`);
      extractedKeys.forEach(key => {
        console.log(`  • ${key.key} = "${key.value}" [${key.metadata.category}]`);
      });
      console.log('');
    }
    
    // Étape 2: Validation de la structure actuelle
    console.log('🔍 Validation de la structure actuelle...\n');
    const validation = await keySyncService.validateKeyStructure();
    
    console.log(`📊 État actuel:`);
    console.log(`  • Clés valides: ${validation.validKeys.length}`);
    console.log(`  • Manquantes en FR: ${validation.missingInFr.length}`);
    console.log(`  • Manquantes en EN: ${validation.missingInEn.length}`);
    console.log('');
    
    if (options.verbose && validation.missingInFr.length > 0) {
      console.log('❌ Clés manquantes en français:');
      validation.missingInFr.forEach(key => console.log(`  • ${key}`));
      console.log('');
    }
    
    if (options.verbose && validation.missingInEn.length > 0) {
      console.log('❌ Clés manquantes en anglais:');
      validation.missingInEn.forEach(key => console.log(`  • ${key}`));
      console.log('');
    }
    
    // Étape 3: Synchronisation (si pas en mode dry-run)
    if (!options.dryRun) {
      console.log('🔄 Synchronisation des clés...\n');
      
      const syncResult = await keySyncService.syncKeysToI18nSystem(extractedKeys);
      
      console.log(`✅ Synchronisation terminée:`);
      console.log(`  • Clés traitées: ${syncResult.totalProcessed}`);
      console.log(`  • Ajoutées en FR: ${syncResult.addedToFr.length}`);
      console.log(`  • Ajoutées en EN: ${syncResult.addedToEn.length}`);
      console.log(`  • Erreurs: ${syncResult.errors.length}`);
      
      if (options.verbose && syncResult.addedToFr.length > 0) {
        console.log('\n✅ Clés ajoutées en français:');
        syncResult.addedToFr.forEach(key => console.log(`  • ${key}`));
      }
      
      if (options.verbose && syncResult.addedToEn.length > 0) {
        console.log('\n✅ Clés ajoutées en anglais:');
        syncResult.addedToEn.forEach(key => console.log(`  • ${key}`));
      }
      
      if (syncResult.errors.length > 0) {
        console.log('\n❌ Erreurs rencontrées:');
        syncResult.errors.forEach(error => console.log(`  • ${error}`));
      }
      
    } else {
      console.log('🔍 Mode simulation - aucune modification effectuée');
      console.log(`📝 Modifications qui seraient appliquées:`);
      console.log(`  • ${validation.missingInFr.length} clés ajoutées en FR`);
      console.log(`  • ${validation.missingInEn.length} clés ajoutées en EN`);
    }
    
  } catch (error: any) {
    console.error('❌ Erreur lors de la synchronisation:', error.message);
    if (options.verbose) {
      console.error('Stack trace:', error.stack);
    }
    process.exit(1);
  }
}

async function main(): Promise<void> {
  const options = parseArgs();
  
  if (options.help) {
    showHelp();
    return;
  }
  
  console.log('🚀 Synchronisation des Clés i18n\n');
  
  try {
    if (options.reportOnly) {
      await generateReport(options);
    } else {
      await performSync(options);
      
      // Générer un rapport final si en mode verbose
      if (options.verbose) {
        console.log('\n📊 Génération du rapport final...');
        await generateReport(options);
      }
    }
    
    console.log('\n🎉 Opération terminée avec succès !');
    
  } catch (error: any) {
    console.error('\n💥 Erreur fatale:', error.message);
    process.exit(1);
  }
}

export { main as syncKeysMain };

// Exécuter le script directement
main().catch(error => {
  console.error('💥 Erreur non gérée:', error);
  process.exit(1);
});