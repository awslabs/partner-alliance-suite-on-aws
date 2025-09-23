#!/usr/bin/env node

import { Command } from 'commander';
import { TranslationFileManager } from './utils/file-manager.js';
import { TranslationKeyParser } from './utils/key-parser.js';
import { BackupManager } from './utils/backup-manager.js';
import { TranslationValidator } from './utils/validation.js';
import { RollbackManager } from './utils/rollback-manager.js';

/**
 * Script CLI pour supprimer une clé de traduction
 * Usage: npm run i18n:remove domains.customerReferences.card.oldField
 */

const program = new Command();

program
  .name('i18n-remove-key')
  .description('Supprimer une clé de traduction de tous les fichiers de langue')
  .argument('<key>', 'Chemin de la clé de traduction (ex: domains.customerReferences.card.title)')
  .option('--domain <domain>', 'Domaine spécifique à cibler')
  .option('--dry-run', 'Afficher les changements sans les appliquer')
  .option('--lang <language>', 'Supprimer seulement d\'une langue spécifique')
  .option('--force', 'Supprimer même si la clé n\'existe pas dans toutes les langues')
  .action(async (key: string, options) => {
    try {
      console.log('🗑️ Suppression d\'une clé de traduction...');
      console.log(`📝 Clé: ${key}`);

      // Initialiser les services
      const fileManager = new TranslationFileManager();
      const keyParser = new TranslationKeyParser();
      const backupManager = new BackupManager();
      const validator = new TranslationValidator();
      const rollbackManager = new RollbackManager();

      // Valider le format de la clé
      const keyValidation = validator.validateKeyFormat(key);
      if (!keyValidation.isValid) {
        console.error('❌ Erreurs de validation de la clé:');
        keyValidation.errors.forEach(error => console.error(`   • ${error.message}`));
        throw new Error(`Format de clé invalide: ${key}`);
      }

      // Parser la clé
      const parsedKey = keyParser.parseKeyPath(key);
      console.log(`🎯 Domaine: ${parsedKey.domain}`);
      console.log(`📂 Section: ${parsedKey.section.join('.')}`);

      // Vérifier si le domaine spécifique est demandé
      if (options.domain && parsedKey.domain !== options.domain) {
        throw new Error(`La clé appartient au domaine "${parsedKey.domain}" mais le domaine "${options.domain}" a été spécifié`);
      }

      // Obtenir toutes les langues disponibles
      let languages = await fileManager.getAllLanguages();
      if (languages.length === 0) {
        throw new Error('Aucune langue trouvée. Aucune clé à supprimer.');
      }

      // Filtrer par langue si spécifié
      if (options.lang) {
        if (!languages.includes(options.lang)) {
          throw new Error(`Langue "${options.lang}" non trouvée. Langues disponibles: ${languages.join(', ')}`);
        }
        languages = [options.lang];
        console.log(`🎯 Suppression uniquement en ${options.lang}`);
      }

      console.log(`🌍 Langues à traiter: ${languages.join(', ')}`);

      // Vérifier que la clé existe et collecter les valeurs actuelles
      const currentValues: Record<string, string> = {};
      let keyExistsCount = 0;

      for (const lang of languages) {
        const existingTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, lang);
        const existingValue = keyParser.findKeyInObject(existingTranslations, parsedKey.section);
        
        if (existingValue !== undefined) {
          keyExistsCount++;
          currentValues[lang] = existingValue;
          console.log(`📖 Valeur actuelle en ${lang}: "${existingValue}"`);
        } else {
          console.log(`⚠️ Clé non trouvée en ${lang}`);
        }
      }

      if (keyExistsCount === 0) {
        throw new Error(`La clé "${key}" n'existe dans aucune langue.`);
      }

      if (keyExistsCount < languages.length && !options.force) {
        throw new Error(`La clé n'existe que dans ${keyExistsCount}/${languages.length} langue(s). Utilisez --force pour supprimer partiellement.`);
      }

      if (options.dryRun) {
        console.log('\n🔍 Mode dry-run - Aperçu des changements:');
        
        for (const lang of languages) {
          if (currentValues[lang]) {
            console.log(`\n📁 ${lang}/${parsedKey.domain}.json:`);
            console.log(`  - ${parsedKey.section.join('.')}: "${currentValues[lang]}"`);
          }
        }
        
        console.log('\n✅ Dry-run terminé. Utilisez la commande sans --dry-run pour appliquer les changements.');
        return;
      }

      // Demander confirmation si pas en mode force
      if (!options.force && keyExistsCount > 0) {
        console.log(`\n⚠️ Vous êtes sur le point de supprimer la clé "${key}" de ${keyExistsCount} langue(s).`);
        console.log('Cette action est irréversible (sauf restauration depuis sauvegarde).');
        
        // En mode CLI, on procède directement (pas d'interaction utilisateur dans les scripts)
        console.log('🔄 Procédure de suppression...');
      }

      // Créer une sauvegarde
      const backupId = await backupManager.createBackup('remove-key');
      console.log(`💾 Sauvegarde créée: ${backupId}`);

      // Supprimer la clé dans toutes les langues
      let removedCount = 0;
      for (const lang of languages) {
        try {
          // Charger les traductions existantes
          const domainTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, lang);
          
          // Supprimer la clé
          const wasRemoved = keyParser.removeKeyFromObject(domainTranslations, parsedKey.section);
          
          if (wasRemoved) {
            // Sauvegarder
            await fileManager.saveDomainTranslations(parsedKey.domain, lang, domainTranslations);
            console.log(`✅ Supprimé de ${lang}: "${currentValues[lang]}"`);
            removedCount++;
          } else {
            console.log(`ℹ️ Clé non trouvée en ${lang} (déjà supprimée)`);
          }
          
        } catch (error: any) {
          console.error(`❌ Erreur pour ${lang}:`, error.message);
          throw error;
        }
      }

      if (removedCount > 0) {
        console.log(`\n🎉 Clé supprimée avec succès de ${removedCount} langue(s)!`);
        console.log(`📋 Clé: ${key}`);
        console.log(`🔄 Pour restaurer: utiliser la sauvegarde ${backupId}`);
      } else {
        console.log(`\nℹ️ Aucune suppression effectuée (clé déjà absente).`);
      }

    } catch (error: any) {
      console.error(`❌ Erreur lors de la suppression de la clé:`, error.message);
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