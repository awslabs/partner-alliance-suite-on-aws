#!/usr/bin/env node

import { Command } from 'commander';
import { TranslationFileManager } from './utils/file-manager.js';
import { TranslationKeyParser } from './utils/key-parser.js';

/**
 * Script CLI pour lister les clés de traduction par domaine
 * Usage: npm run i18n:list [domaine]
 */

const program = new Command();

program
  .name('i18n-list-keys')
  .description('Lister les clés de traduction par domaine')
  .argument('[domain]', 'Domaine spécifique à lister (optionnel)')
  .option('--lang <language>', 'Langue spécifique à analyser (défaut: fr)')
  .option('--format <format>', 'Format de sortie: table, json, keys-only', 'table')
  .option('--filter <pattern>', 'Filtrer les clés par motif (regex)')
  .option('--show-values', 'Afficher les valeurs des traductions')
  .option('--missing-only', 'Afficher seulement les clés manquantes entre langues')
  .action(async (domain: string | undefined, options) => {
    try {
      console.log('📋 Liste des clés de traduction...');

      // Initialiser les services
      const fileManager = new TranslationFileManager();
      const keyParser = new TranslationKeyParser();

      // Obtenir toutes les langues disponibles
      const languages = await fileManager.getAllLanguages();
      if (languages.length === 0) {
        console.log('⚠️ Aucune langue trouvée.');
        return;
      }

      // Déterminer la langue de référence
      const referenceLang = options.lang || 'fr';
      if (!languages.includes(referenceLang)) {
        throw new Error(`Langue "${referenceLang}" non trouvée. Langues disponibles: ${languages.join(', ')}`);
      }

      console.log(`🌍 Langues disponibles: ${languages.join(', ')}`);
      console.log(`📖 Langue de référence: ${referenceLang}`);

      // Obtenir tous les domaines ou le domaine spécifique
      let domains: string[];
      if (domain) {
        // Vérifier que le domaine existe
        const allDomains = await fileManager.getAllDomains();
        if (!allDomains.includes(domain)) {
          throw new Error(`Domaine "${domain}" non trouvé. Domaines disponibles: ${allDomains.join(', ')}`);
        }
        domains = [domain];
      } else {
        domains = await fileManager.getAllDomains();
      }

      if (domains.length === 0) {
        console.log('⚠️ Aucun domaine trouvé.');
        return;
      }

      console.log(`📂 Domaines à analyser: ${domains.join(', ')}`);

      // Collecter toutes les clés par domaine
      const domainKeys: Record<string, {
        keys: string[];
        values: Record<string, string>;
        coverage: Record<string, boolean>;
      }> = {};

      for (const domainName of domains) {
        const translations = await fileManager.loadDomainTranslations(domainName, referenceLang);
        const keys = keyParser.getAllKeysFromObject(translations);
        
        // Construire les clés complètes avec le préfixe domains
        const fullKeys = keys.map(key => `domains.${domainName}.${key}`);
        
        // Collecter les valeurs si demandé
        const values: Record<string, string> = {};
        if (options.showValues) {
          for (const key of keys) {
            const sections = key.split('.');
            const value = keyParser.findKeyInObject(translations, sections);
            if (typeof value === 'string') {
              values[`domains.${domainName}.${key}`] = value;
            }
          }
        }

        // Vérifier la couverture entre langues si demandé
        const coverage: Record<string, boolean> = {};
        if (options.missingOnly) {
          for (const lang of languages) {
            const langTranslations = await fileManager.loadDomainTranslations(domainName, lang);
            coverage[lang] = true;
            
            for (const key of keys) {
              const sections = key.split('.');
              const value = keyParser.findKeyInObject(langTranslations, sections);
              if (value === undefined) {
                coverage[lang] = false;
                break;
              }
            }
          }
        }

        domainKeys[domainName] = {
          keys: fullKeys,
          values,
          coverage
        };
      }

      // Appliquer le filtre si spécifié
      let filteredKeys: string[] = [];
      if (options.filter) {
        const filterRegex = new RegExp(options.filter, 'i');
        for (const domainName of domains) {
          const filtered = domainKeys[domainName].keys.filter(key => filterRegex.test(key));
          filteredKeys.push(...filtered);
        }
      } else {
        for (const domainName of domains) {
          filteredKeys.push(...domainKeys[domainName].keys);
        }
      }

      // Filtrer pour les clés manquantes seulement si demandé
      if (options.missingOnly) {
        const missingKeys: string[] = [];
        for (const domainName of domains) {
          for (const key of domainKeys[domainName].keys) {
            // Vérifier si la clé manque dans au moins une langue
            let isMissing = false;
            for (const lang of languages) {
              const keyWithoutDomain = key.replace(`domains.${domainName}.`, '');
              const sections = keyWithoutDomain.split('.');
              const langTranslations = await fileManager.loadDomainTranslations(domainName, lang);
              const value = keyParser.findKeyInObject(langTranslations, sections);
              if (value === undefined) {
                isMissing = true;
                break;
              }
            }
            if (isMissing) {
              missingKeys.push(key);
            }
          }
        }
        filteredKeys = missingKeys;
      }

      // Afficher les résultats selon le format demandé
      switch (options.format) {
        case 'json':
          const jsonOutput = {
            languages,
            referenceLang,
            domains,
            totalKeys: filteredKeys.length,
            keys: options.showValues 
              ? filteredKeys.map(key => {
                  const domainName = key.split('.')[1];
                  return {
                    key,
                    value: domainKeys[domainName]?.values[key] || null
                  };
                })
              : filteredKeys
          };
          console.log(JSON.stringify(jsonOutput, null, 2));
          break;

        case 'keys-only':
          filteredKeys.forEach(key => console.log(key));
          break;

        case 'table':
        default:
          console.log('\n📊 Résultats:');
          console.log('═'.repeat(80));
          
          if (filteredKeys.length === 0) {
            console.log('Aucune clé trouvée avec les critères spécifiés.');
            break;
          }

          // Grouper par domaine pour l'affichage
          const keysByDomain: Record<string, string[]> = {};
          for (const key of filteredKeys) {
            const domainName = key.split('.')[1];
            if (!keysByDomain[domainName]) {
              keysByDomain[domainName] = [];
            }
            keysByDomain[domainName].push(key);
          }

          for (const [domainName, keys] of Object.entries(keysByDomain)) {
            console.log(`\n📂 Domaine: ${domainName} (${keys.length} clé(s))`);
            console.log('─'.repeat(60));
            
            for (const key of keys.sort()) {
              const shortKey = key.replace(`domains.${domainName}.`, '');
              
              if (options.showValues) {
                const value = domainKeys[domainName]?.values[key];
                console.log(`  📝 ${shortKey}`);
                if (value) {
                  console.log(`     💬 "${value}"`);
                }
              } else {
                console.log(`  📝 ${shortKey}`);
              }

              // Afficher la couverture si en mode missing-only
              if (options.missingOnly) {
                const missingLangs: string[] = [];
                for (const lang of languages) {
                  const keyWithoutDomain = key.replace(`domains.${domainName}.`, '');
                  const sections = keyWithoutDomain.split('.');
                  const langTranslations = await fileManager.loadDomainTranslations(domainName, lang);
                  const value = keyParser.findKeyInObject(langTranslations, sections);
                  if (value === undefined) {
                    missingLangs.push(lang);
                  }
                }
                if (missingLangs.length > 0) {
                  console.log(`     ❌ Manquant en: ${missingLangs.join(', ')}`);
                }
              }
            }
          }

          console.log('\n═'.repeat(80));
          console.log(`📊 Total: ${filteredKeys.length} clé(s) trouvée(s)`);
          
          if (options.filter) {
            console.log(`🔍 Filtre appliqué: ${options.filter}`);
          }
          
          if (options.missingOnly) {
            console.log(`⚠️ Affichage des clés manquantes uniquement`);
          }
          break;
      }

    } catch (error: any) {
      console.error(`❌ Erreur lors de la liste des clés:`, error.message);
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