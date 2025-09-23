#!/usr/bin/env node

import { Command } from 'commander';
import { TranslationFileManager } from './utils/file-manager.js';
import { TranslationKeyParser } from './utils/key-parser.js';
import { BackupManager } from './utils/backup-manager.js';
import { TranslationValidator } from './utils/validation.js';
import { RollbackManager } from './utils/rollback-manager.js';

/**
 * Script CLI pour ajouter une nouvelle clé de traduction
 * Usage: npm run i18n:add domains.customerReferences.card.newField "Nouveau champ" "New field"
 */

const program = new Command();

program
  .name('i18n-add-key')
  .description('Ajouter une nouvelle clé de traduction à tous les fichiers de langue')
  .argument('<key>', 'Chemin de la clé de traduction (ex: domains.customerReferences.card.title)')
  .argument('<french>', 'Traduction française')
  .argument('<english>', 'Traduction anglaise')
  .option('--domain <domain>', 'Domaine spécifique à cibler')
  .option('--dry-run', 'Afficher les changements sans les appliquer')
  .option('--force', 'Écraser une clé existante')
  .action(async (key: string, french: string, english: string, options) => {
    try {
      console.log('🚀 Ajout d\'une nouvelle clé de traduction...');
      console.log(`📝 Clé: ${key}`);
      console.log(`🇫🇷 Français: ${french}`);
      console.log(`🇬🇧 Anglais: ${english}`);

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

      // Afficher les avertissements s'il y en a
      if (keyValidation.warnings.length > 0) {
        console.log('⚠️ Avertissements pour la clé:');
        keyValidation.warnings.forEach(warning => {
          console.log(`   • ${warning.message}`);
          if (warning.suggestion) {
            console.log(`     💡 ${warning.suggestion}`);
          }
        });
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

      // Afficher les avertissements pour les traductions
      const allWarnings = [...frenchValidation.warnings, ...englishValidation.warnings];
      if (allWarnings.length > 0) {
        console.log('⚠️ Avertissements pour les traductions:');
        allWarnings.forEach(warning => {
          console.log(`   • ${warning.message}`);
          if (warning.suggestion) {
            console.log(`     💡 ${warning.suggestion}`);
          }
        });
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
      const languages = await fileManager.getAllLanguages();
      if (languages.length === 0) {
        console.log('⚠️ Aucune langue trouvée, création des répertoires fr/ et en/');
        languages.push('fr', 'en');
      }

      console.log(`🌍 Langues détectées: ${languages.join(', ')}`);

      // Préparer les traductions par langue
      const translations: Record<string, string> = {
        'fr': french,
        'en': english
      };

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
          console.log(`\n📁 ${lang}/${parsedKey.domain}.json:`);
          console.log(`  + ${parsedKey.section.join('.')}: "${translations[lang]}"`);
        }
        
        console.log('\n✅ Dry-run terminé. Utilisez la commande sans --dry-run pour appliquer les changements.');
        return;
      }

      // Vérifier si la clé existe déjà
      let keyExists = false;
      for (const lang of languages) {
        const existingTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, lang);
        const existingValue = keyParser.findKeyInObject(existingTranslations, parsedKey.section);
        
        if (existingValue !== undefined) {
          keyExists = true;
          console.log(`⚠️ La clé existe déjà en ${lang}: "${existingValue}"`);
        }
      }

      if (keyExists && !options.force) {
        throw new Error('La clé existe déjà dans au moins une langue. Utilisez --force pour écraser.');
      }

      // Créer une sauvegarde
      const backupId = await backupManager.createBackup('add-key');
      console.log(`💾 Sauvegarde créée: ${backupId}`);

      // Ajouter la clé dans toutes les langues
      let addedCount = 0;
      const processedLanguages: string[] = [];
      
      try {
        for (const lang of languages) {
          // Charger les traductions existantes
          const domainTranslations = await fileManager.loadDomainTranslations(parsedKey.domain, lang);
          
          // Valider la structure existante
          const structureValidation = validator.validateTranslationStructure(domainTranslations);
          if (!structureValidation.isValid) {
            console.warn(`⚠️ Structure invalide détectée en ${lang}, tentative de correction...`);
            structureValidation.errors.forEach(error => {
              console.warn(`   • ${error.message}`);
            });
          }
          
          // Ajouter la nouvelle clé
          keyParser.setKeyInObject(domainTranslations, parsedKey.section, translations[lang]);
          
          // Valider la structure après modification
          const postValidation = validator.validateTranslationStructure(domainTranslations);
          if (!postValidation.isValid) {
            throw new Error(`Structure invalide après ajout de la clé en ${lang}`);
          }
          
          // Sauvegarder
          await fileManager.saveDomainTranslations(parsedKey.domain, lang, domainTranslations);
          
          console.log(`✅ Ajouté en ${lang}: "${translations[lang]}"`);
          addedCount++;
          processedLanguages.push(lang);
        }
      } catch (error: any) {
        console.error(`❌ Erreur lors de l'ajout:`, error.message);
        
        // Rollback automatique en cas d'erreur
        if (processedLanguages.length > 0) {
          console.log(`🔄 Rollback automatique en cours...`);
          try {
            await rollbackManager.rollbackToBackup(backupId);
            console.log(`✅ Rollback terminé. Les modifications ont été annulées.`);
          } catch (rollbackError: any) {
            console.error(`❌ Erreur lors du rollback automatique:`, rollbackError.message);
            console.log(`💡 Rollback manuel requis avec: npm run i18n:rollback-operation ${backupId}`);
          }
        }
        
        throw error;
      }

      console.log(`\n🎉 Clé ajoutée avec succès dans ${addedCount} langue(s)!`);
      console.log(`📋 Clé: ${key}`);
      console.log(`🔧 Pour annuler: npm run i18n:remove ${key}`);

    } catch (error: any) {
      console.error(`❌ Erreur lors de l'ajout de la clé:`, error.message);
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