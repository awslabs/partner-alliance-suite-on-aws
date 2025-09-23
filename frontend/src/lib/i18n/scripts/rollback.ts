#!/usr/bin/env node

import { Command } from 'commander';
import { RollbackManager } from './utils/rollback-manager.js';

/**
 * Script CLI pour effectuer des rollbacks des opérations de traduction
 * Usage: npm run i18n:rollback [backup-id]
 */

const program = new Command();

program
  .name('i18n-rollback')
  .description('Effectuer un rollback des opérations de traduction')
  .argument('[backupId]', 'ID de la sauvegarde vers laquelle effectuer le rollback (optionnel)')
  .option('--list', 'Lister les sauvegardes disponibles')
  .option('--last', 'Rollback vers la dernière opération')
  .option('--force', 'Forcer le rollback sans validation de sécurité')
  .option('--dry-run', 'Afficher les informations sans effectuer le rollback')
  .action(async (backupId: string | undefined, options) => {
    try {
      const rollbackManager = new RollbackManager();

      // Lister les sauvegardes si demandé
      if (options.list) {
        console.log('📋 Liste des sauvegardes disponibles...');
        await rollbackManager.listAvailableBackups();
        return;
      }

      // Rollback vers la dernière opération si demandé
      if (options.last) {
        console.log('🔄 Rollback vers la dernière opération...');
        
        if (options.dryRun) {
          const backups = await rollbackManager.listAvailableBackups();
          if (backups.length > 0) {
            const lastBackup = backups.find(b => 
              !b.operation.includes('rollback') && 
              !b.operation.includes('pre_rollback')
            );
            if (lastBackup) {
              console.log(`\n🔍 Rollback prévu vers: ${lastBackup.id}`);
              console.log(`📅 Date: ${lastBackup.timestamp.toLocaleString()}`);
              console.log(`🔧 Opération: ${lastBackup.operation}`);
            }
          }
          console.log('\n✅ Dry-run terminé. Utilisez la commande sans --dry-run pour effectuer le rollback.');
          return;
        }

        await rollbackManager.rollbackLastOperation();
        return;
      }

      // Rollback vers une sauvegarde spécifique
      if (!backupId) {
        console.log('❌ ID de sauvegarde requis ou utilisez --list pour voir les options disponibles');
        console.log('💡 Exemples:');
        console.log('   npm run i18n:rollback --list');
        console.log('   npm run i18n:rollback --last');
        console.log('   npm run i18n:rollback 2025-09-23_07-20-53_add-key');
        process.exit(1);
      }

      console.log(`🔄 Rollback vers la sauvegarde: ${backupId}`);

      // Validation de sécurité si pas forcé
      if (!options.force) {
        console.log('🔍 Validation de la sécurité du rollback...');
        const safety = await rollbackManager.validateRollbackSafety(backupId);
        
        if (!safety.isSafe) {
          console.log('❌ Rollback non sécurisé:');
          safety.errors.forEach(error => console.log(`   • ${error}`));
          console.log('\n💡 Utilisez --force pour forcer le rollback malgré les erreurs');
          process.exit(1);
        }

        if (safety.warnings.length > 0) {
          console.log('⚠️ Avertissements:');
          safety.warnings.forEach(warning => console.log(`   • ${warning}`));
          console.log('');
        }
      }

      if (options.dryRun) {
        console.log('\n🔍 Mode dry-run - Aperçu du rollback:');
        console.log(`   Sauvegarde cible: ${backupId}`);
        console.log('   Action: Restauration des fichiers de traduction');
        console.log('   Sauvegarde pré-rollback: Sera créée automatiquement');
        console.log('\n✅ Dry-run terminé. Utilisez la commande sans --dry-run pour effectuer le rollback.');
        return;
      }

      // Effectuer le rollback
      await rollbackManager.rollbackToBackup(backupId);

      console.log('\n🎉 Rollback terminé avec succès!');
      console.log('💡 Vérifiez que les traductions sont dans l\'état attendu');

    } catch (error: any) {
      console.error(`❌ Erreur lors du rollback:`, error.message);
      process.exit(1);
    }
  });

// Gestion des erreurs non capturées
process.on('uncaughtException', (error) => {
  console.error('❌ Erreur non gérée:', error.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('❌ Promesse rejetée:', reason);
  process.exit(1);
});

program.parse();