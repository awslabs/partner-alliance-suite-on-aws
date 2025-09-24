#!/usr/bin/env tsx

/**
 * Script pour appliquer automatiquement les mappings évidents des textes en dur
 * Version optimisée avec limitations et timeouts pour éviter les blocages
 */

import { Command } from 'commander';
import { promises as fs } from 'fs';
import { glob } from 'glob';
import path from 'path';

/**
 * Mapping évident simple
 */
interface SimpleMapping {
  text: string;
  key: string;
  file: string;
  line: number;
  translations: Record<string, string>;
}

/**
 * Service pour appliquer les mappings évidents
 */
export class ObviousMappingService {

  /**
   * Applique automatiquement les mappings évidents avec limitations
   */
  async applyObviousMappings(options: {
    dryRun?: boolean;
    maxMappings?: number;
    maxFiles?: number;
    sourceDir?: string;
  } = {}): Promise<void> {
    const maxMappings = options.maxMappings || 5;
    const maxFiles = options.maxFiles || 50;
    const sourceDir = options.sourceDir || 'src';

    console.log('🎯 Application des mappings évidents...');
    console.log(`📊 Limites: ${maxMappings} mappings, ${maxFiles} fichiers max`);

    try {
      // Utiliser une approche limitée et sécurisée
      const mappings = await this.findLimitedObviousMappings(sourceDir, maxFiles, maxMappings);

      console.log(`\n📋 Mappings évidents trouvés: ${mappings.length}`);
      
      if (mappings.length === 0) {
        console.log('✅ Aucun mapping évident à appliquer');
        return;
      }

      if (options.dryRun) {
        console.log('\n🔍 Mode dry-run - Aperçu des mappings:');
        this.previewMappings(mappings);
        return;
      }

      // Appliquer les mappings
      let applied = 0;
      let failed = 0;

      console.log('\n🚀 Application des mappings...');

      for (const mapping of mappings) {
        try {
          await this.applyMapping(mapping);
          applied++;
          console.log(`✅ "${mapping.text}" → ${mapping.key}`);
        } catch (error: any) {
          console.error(`❌ "${mapping.text}": ${error.message}`);
          failed++;
        }
      }

      console.log(`\n📊 Résultats:`);
      console.log(`✅ Appliqués: ${applied}`);
      console.log(`❌ Échoués: ${failed}`);
      
      if (applied > 0) {
        console.log('\n💡 Conseil: Vérifiez les changements et testez l\'application');
      }

    } catch (error: any) {
      console.error('❌ Erreur lors de l\'application des mappings:', error.message);
      throw error;
    }
  }

  /**
   * Trouve les mappings évidents avec limitations strictes
   */
  private async findLimitedObviousMappings(
    sourceDir: string, 
    maxFiles: number, 
    maxMappings: number
  ): Promise<SimpleMapping[]> {
    const mappings: SimpleMapping[] = [];
    
    // Patterns évidents prédéfinis
    const obviousPatterns = [
      { text: 'Créer', key: 'common.actions.create', translations: { fr: 'Créer', en: 'Create' } },
      { text: 'Modifier', key: 'common.actions.edit', translations: { fr: 'Modifier', en: 'Edit' } },
      { text: 'Supprimer', key: 'common.actions.delete', translations: { fr: 'Supprimer', en: 'Delete' } },
      { text: 'Sauvegarder', key: 'common.actions.save', translations: { fr: 'Sauvegarder', en: 'Save' } },
      { text: 'Annuler', key: 'common.actions.cancel', translations: { fr: 'Annuler', en: 'Cancel' } },
      { text: 'Retour', key: 'common.actions.back', translations: { fr: 'Retour', en: 'Back' } },
      { text: 'Fermer', key: 'common.actions.close', translations: { fr: 'Fermer', en: 'Close' } },
      { text: 'Ouvrir', key: 'common.actions.open', translations: { fr: 'Ouvrir', en: 'Open' } },
      { text: 'Ajouter', key: 'common.actions.add', translations: { fr: 'Ajouter', en: 'Add' } },
      { text: 'Chargement...', key: 'common.states.loading', translations: { fr: 'Chargement...', en: 'Loading...' } },
      { text: 'Erreur', key: 'common.states.error', translations: { fr: 'Erreur', en: 'Error' } },
      { text: 'Succès', key: 'common.states.success', translations: { fr: 'Succès', en: 'Success' } },
      { text: 'Titre', key: 'common.labels.title', translations: { fr: 'Titre', en: 'Title' } },
      { text: 'Description', key: 'common.labels.description', translations: { fr: 'Description', en: 'Description' } },
      { text: 'Nom', key: 'common.labels.name', translations: { fr: 'Nom', en: 'Name' } }
    ];

    console.log(`🔍 Recherche dans les fichiers .svelte (max ${maxFiles})...`);

    // Obtenir les fichiers .svelte avec limitation
    const files = await glob(`${sourceDir}/**/*.svelte`, { 
      ignore: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.svelte-kit/**'] 
    });
    
    const limitedFiles = files.slice(0, maxFiles);
    console.log(`📄 Analyse de ${limitedFiles.length} fichiers sur ${files.length} trouvés`);

    for (const file of limitedFiles) {
      if (mappings.length >= maxMappings) {
        console.log(`⚠️ Limite de ${maxMappings} mappings atteinte`);
        break;
      }

      try {
        const fileStartTime = Date.now();
        
        // Timeout par fichier
        const fileResult = await Promise.race([
          this.scanFileForObviousPatterns(file, obviousPatterns),
          this.createTimeout(5000, `Timeout sur ${file}`)
        ]);
        
        const fileDuration = Date.now() - fileStartTime;
        
        if (fileDuration > 2000) {
          console.log(`⚠️ Fichier lent: ${path.relative(process.cwd(), file)} (${fileDuration}ms)`);
        }

        mappings.push(...fileResult);
        
      } catch (error: any) {
        if (error.message.includes('Timeout')) {
          console.warn(`⚠️ Timeout sur ${file}, ignoré`);
        } else {
          console.warn(`⚠️ Erreur lors du scan de ${file}: ${error.message}`);
        }
      }
    }

    return mappings.slice(0, maxMappings);
  }

  /**
   * Scanne un fichier pour les patterns évidents
   */
  private async scanFileForObviousPatterns(
    file: string, 
    patterns: any[]
  ): Promise<SimpleMapping[]> {
    const mappings: SimpleMapping[] = [];
    const content = await fs.readFile(file, 'utf-8');
    
    // Vérification rapide si le fichier contient déjà des traductions
    if (content.includes('$_("') || content.includes('t("')) {
      // Fichier déjà partiellement traduit, analyser plus finement
    }

    for (const pattern of patterns) {
      // Recherche simple et sécurisée
      const quotedText = `"${pattern.text}"`;
      const singleQuotedText = `'${pattern.text}'`;
      
      if (content.includes(quotedText) || content.includes(singleQuotedText)) {
        // Vérifier que ce n'est pas déjà traduit
        const alreadyTranslated = 
          content.includes(`$_("${pattern.key}")`) || 
          content.includes(`t("${pattern.key}")`);
        
        if (!alreadyTranslated) {
          const lines = content.split('\n');
          const lineIndex = lines.findIndex(line => 
            (line.includes(quotedText) || line.includes(singleQuotedText)) &&
            !line.includes('$_("') && !line.includes('t("')
          );
          
          if (lineIndex >= 0) {
            mappings.push({
              text: pattern.text,
              key: pattern.key,
              file,
              line: lineIndex + 1,
              translations: pattern.translations
            });
          }
        }
      }
    }

    return mappings;
  }

  /**
   * Affiche un aperçu des mappings
   */
  private previewMappings(mappings: SimpleMapping[]): void {
    for (const mapping of mappings) {
      console.log(`🔄 "${mapping.text}"`);
      console.log(`   📍 ${path.relative(process.cwd(), mapping.file)}:${mapping.line}`);
      console.log(`   🔑 ${mapping.key}`);
      console.log(`   🌐 ${mapping.translations.fr} → ${mapping.translations.en}`);
      console.log('');
    }
  }

  /**
   * Applique un mapping
   */
  private async applyMapping(mapping: SimpleMapping): Promise<void> {
    // 1. Créer les clés de traduction
    await this.ensureTranslationKeys(mapping);
    
    // 2. Remplacer dans le fichier source
    await this.replaceInSourceFile(mapping);
  }

  /**
   * S'assure que les clés de traduction existent
   */
  private async ensureTranslationKeys(mapping: SimpleMapping): Promise<void> {
    const keyParts = mapping.key.split('.');
    
    if (keyParts[0] === 'common') {
      // Créer dans common.json pour chaque langue
      for (const [lang, translation] of Object.entries(mapping.translations)) {
        const filePath = `src/lib/i18n/locales/${lang}/common.json`;
        
        try {
          // Créer le répertoire si nécessaire
          await fs.mkdir(path.dirname(filePath), { recursive: true });
          
          // Charger ou créer le fichier
          let content = '{}';
          try {
            content = await fs.readFile(filePath, 'utf-8');
          } catch {
            // Fichier n'existe pas
          }
          
          const translations = JSON.parse(content);
          
          // Créer la structure imbriquée
          let current = translations;
          for (let i = 1; i < keyParts.length - 1; i++) {
            if (!current[keyParts[i]]) {
              current[keyParts[i]] = {};
            }
            current = current[keyParts[i]];
          }
          
          // Ajouter la traduction si elle n'existe pas
          const finalKey = keyParts[keyParts.length - 1];
          if (!current[finalKey]) {
            current[finalKey] = translation;
            
            // Sauvegarder avec formatage propre
            await fs.writeFile(filePath, JSON.stringify(translations, null, 2), 'utf-8');
          }
        } catch (error) {
          throw new Error(`Erreur création clé ${mapping.key} pour ${lang}: ${error}`);
        }
      }
    }
  }

  /**
   * Remplace le texte dans le fichier source
   */
  private async replaceInSourceFile(mapping: SimpleMapping): Promise<void> {
    const content = await fs.readFile(mapping.file, 'utf-8');
    
    const replacement = `$_("${mapping.key}")`;
    let newContent = content;
    
    // Remplacements sécurisés
    const quotedText = `"${mapping.text.replace(/"/g, '\\"')}"`;
    const singleQuotedText = `'${mapping.text.replace(/'/g, "\\'")}'`;
    
    if (content.includes(quotedText)) {
      newContent = newContent.replace(quotedText, replacement);
    } else if (content.includes(singleQuotedText)) {
      newContent = newContent.replace(singleQuotedText, replacement);
    } else {
      throw new Error(`Texte "${mapping.text}" non trouvé dans le fichier`);
    }
    
    if (newContent === content) {
      throw new Error('Aucun remplacement effectué');
    }
    
    await fs.writeFile(mapping.file, newContent, 'utf-8');
  }

  /**
   * Crée une promesse de timeout
   */
  private createTimeout(ms: number, message: string): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => reject(new Error(message)), ms);
    });
  }
}

// CLI Interface
const program = new Command();

program
  .name('i18n-apply-obvious')
  .description('Applique automatiquement les mappings évidents des textes en dur')
  .option('--max-mappings <number>', 'Nombre maximum de mappings à appliquer', '5')
  .option('--max-files <number>', 'Nombre maximum de fichiers à analyser', '50')
  .option('--source-dir <dir>', 'Répertoire source à scanner', 'src')
  .option('--dry-run', 'Afficher un aperçu sans appliquer les changements')
  .action(async (options) => {
    try {
      const service = new ObviousMappingService();
      
      await service.applyObviousMappings({
        maxMappings: parseInt(options.maxMappings),
        maxFiles: parseInt(options.maxFiles),
        sourceDir: options.sourceDir,
        dryRun: options.dryRun
      });
      
      console.log('\n✅ Script terminé avec succès');
      process.exit(0);
    } catch (error: any) {
      console.error('❌ Erreur lors de l\'application des mappings:', error.message);
      process.exit(1);
    }
  });

// Exécuter si appelé directement
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1].endsWith('apply-obvious-mappings.ts')) {
  program.parse();
}