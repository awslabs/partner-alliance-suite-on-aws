#!/usr/bin/env node

import { Command } from 'commander';
import { TranslationFileManager } from './utils/file-manager.js';
import { TranslationKeyParser } from './utils/key-parser.js';
import { BackupManager } from './utils/backup-manager.js';
import { TranslationValidator } from './utils/validation.js';
import { RollbackManager } from './utils/rollback-manager.js';

/**
 * Script CLI pour modifier une clé de traduction existante
 * Usage: npm run i18n:update domains.customerReferences.card.title "Nouveau titre" "New title"
 */

const program = new Command();

program
  .name('i18n-update-key')
  .description('Modifier une clé de traduction existante dans tous les fichiers de langue')
  .argument('<key>', 'Chemin de la clé de traduction (ex: domains.customerReferences.card.title)')
  .argument('<french>', 'Nouvelle traduction française')
  .argument('<english>', 'Nouvelle traduction anglaise')
  .option('--domain <domain>', 'Domaine spécifique à cibler')
  .option('--dry-run', 'Afficher les changements sans les appliquer')
  .option('--lang <language>', 'Mettre à jour seulement une langue spécifique')
  .action(async (key: string, french: string, english: string, options) => {
    try {
      console.log('🔄 Mise à jour d\'une clé de traduction...');
      console.log(`📝 Clé: ${key}`);
      console.log(`🇫🇷 Nouveau français: ${french}`);
      console.log(`🇬🇧 Nouveau anglais: ${english}`);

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

      // Valider les valeurs de traduction
      const frenchValidation = validator.validateTranslationValue(french, key);
      const englishValidation = validator.validateTranslationValue(english, key);

      if (!frenchValidation.isValid || !englishValidation.isValid) {
        console.error('❌ Erreurs de validation des traductions:');
        [...frenchValidation.errors, ...englishValidation.errors].forEach(error => {
          console.error(`   • ${error.message}`);
        });
        throw new Error('Valeurs de traduction invalides');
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
        throw new Error('Aucune langue trouvée. Utilisez d\'abord npm run i18n:add pour créer des traductions.');
      }

      // Filtrer par langue si spécifié
      if (options.lang) {
        if (!languages.includes(options.lang)) {
          throw new Error(`Langue "${options.lang}" non trouvée. Langues disponibles: ${languages.join(', ')}`);
        }
        languages = [options.lang];
        console.log(`🎯 Mise à jour uniquement en ${options.lang}`);
      }

      console.log(`🌍 Langues à traiter: ${languages.join(', ')}`);

      // Préparer les traductions par langue
      const translations: Record<string, string> = {
        'fr': french,
        'en': english
      };

      // Vérifier que la clé existe
      let keyExists = false;
      const currentValues: Record<string, string> = {};

      for (const lang of languages) {
        const existingTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, lang);
        const existingValue = keyParser.findKeyInObject(existingTranslations, parsedKey.section);
        
        if (existingValue !== undefined) {
          keyExists = true;
          currentValues[lang] = existingValue;
          console.log(`📖 Valeur actuelle en ${lang}: "${existingValue}"`);
        }
      }

      if (!keyExists) {
        throw new Error(`La clé "${key}" n'existe dans aucune langue. Utilisez npm run i18n:add pour la créer.`);
      }

      // Pour les autres langues, utiliser la traduction anglaise par défaut
      for (const lang of languages) {
        if (!translations[lang]) {
          translations[lang] = english;
          console.log(`ℹ️ Utilisation de la traduction anglaise pour ${lang}`);
        }
      }

      if (options.dryRun) {
        console.log('\n🔍 Mode dry-run - Aperçu des changements:');
        
        for (const lang of languages) {
          if (currentValues[lang]) {
            console.log(`\n📁 ${lang}/${parsedKey.domain}.json:`);
            console.log(`  - ${parsedKey.section.join('.')}: "${currentValues[lang]}"`);
            console.log(`  + ${parsedKey.section.join('.')}: "${translations[lang]}"`);
          }
        }
        
        console.log('\n✅ Dry-run terminé. Utilisez la commande sans --dry-run pour appliquer les changements.');
        return;
      }

      // Créer une sauvegarde
      const backupId = await backupManager.createBackup('update-key');
      console.log(`💾 Sauvegarde créée: ${backupId}`);

      // Mettre à jour la clé dans toutes les langues
      let updatedCount = 0;
      for (const lang of languages) {
        try {
          // Charger les traductions existantes
          const domainTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, lang);
          
          // Vérifier que la clé existe avant de la modifier
          const existingValue = keyParser.findKeyInObject(domainTranslations, parsedKey.section);
          if (existingValue === undefined) {
            console.log(`⚠️ Clé non trouvée en ${lang}, création...`);
          }
          
          // Mettre à jour la clé
          keyParser.setKeyInObject(domainTranslations, parsedKey.section, translations[lang]);
          
          // Sauvegarder
          await fileManager.saveDomainTranslations(parsedKey.domain, lang, domainTranslations);
          
          console.log(`✅ Mis à jour en ${lang}: "${currentValues[lang] || 'N/A'}" → "${translations[lang]}"`);
          updatedCount++;
          
        } catch (error: any) {
          console.error(`❌ Erreur pour ${lang}:`, error.message);
          throw error;
        }
      }

      console.log(`\n🎉 Clé mise à jour avec succès dans ${updatedCount} langue(s)!`);
      console.log(`📋 Clé: ${key}`);
      console.log(`🔄 Pour restaurer: utiliser la sauvegarde ${backupId}`);

    } catch (error: any) {
      console.error(`❌ Erreur lors de la mise à jour de la clé:`, error.message);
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