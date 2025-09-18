#!/usr/bin/env node

/**
 * Service de synchronisation des clés de traduction
 * 
 * Ce script extrait toutes les clés utilisées dans temp-i18n et les synchronise
 * avec le système i18n complet (fr.json et en.json).
 * 
 * Usage:
 *   npm run i18n:sync-keys
 *   npm run i18n:sync-keys -- --dry-run
 *   npm run i18n:sync-keys -- --force
 */

import { promises as fs } from 'fs';
import * as path from 'path';

// Configuration
const CONFIG = {
  projectRoot: process.cwd(),
  tempI18nFile: 'frontend/src/lib/utils/temp-i18n.ts',
  frJsonFile: 'frontend/src/lib/i18n/locales/fr.json',
  enJsonFile: 'frontend/src/lib/i18n/locales/en.json',
  backupDir: path.join(process.cwd(), '.i18n-sync-backup'),
  logFile: 'i18n-sync.log'
};

// Types
interface ExtractedKey {
  key: string;
  value: string;
  context: string;
  component: string;
  category: string;
}

interface KeyMetadata {
  context: string;
  component: string;
  category: string;
  addedAt: string;
  source: 'temp-i18n';
}

interface SyncResult {
  addedToFr: string[];
  addedToEn: string[];
  updated: string[];
  errors: string[];
  skipped: string[];
}

class I18nKeySyncService {
  private logger: (message: string, level?: 'info' | 'warn' | 'error') => void;

  constructor() {
    this.logger = (message: string, level: 'info' | 'warn' | 'error' = 'info') => {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
      console.log(logMessage);
      
      // Écrire dans le fichier de log
      fs.appendFile(CONFIG.logFile, logMessage + '\n').catch(console.error);
    };
  }

  /**
   * Point d'entrée principal de la synchronisation
   */
  async syncKeys(options: { dryRun?: boolean; force?: boolean } = {}): Promise<void> {
    this.logger('🔄 Début de la synchronisation des clés i18n');

    try {
      // 1. Extraire les clés de temp-i18n
      const extractedKeys = await this.extractKeysFromTempI18n();
      this.logger(`📊 ${extractedKeys.length} clés extraites de temp-i18n`);

      // 2. Créer une sauvegarde
      if (!options.dryRun) {
        await this.createBackup();
      }

      // 3. Synchroniser avec le système i18n
      const syncResult = await this.syncKeysToI18nSystem(extractedKeys, options);

      // 4. Valider la structure des fichiers JSON
      if (!options.dryRun) {
        await this.validateJsonStructure();
      }

      // 5. Afficher le résumé
      this.printSyncSummary(syncResult, options.dryRun || false);

      this.logger('✅ Synchronisation terminée avec succès');

    } catch (error) {
      this.logger(`❌ Erreur lors de la synchronisation: ${error}`, 'error');
      throw error;
    }
  }

  /**
   * Extraire toutes les clés du fichier temp-i18n
   */
  private async extractKeysFromTempI18n(): Promise<ExtractedKey[]> {
    this.logger('🔍 Extraction des clés de temp-i18n...');

    const tempI18nPath = path.join(CONFIG.projectRoot, CONFIG.tempI18nFile);
    const content = await fs.readFile(tempI18nPath, 'utf-8');

    const extractedKeys: ExtractedKey[] = [];

    // Pattern pour extraire les clés et valeurs
    const keyPattern = /['"`]([^'"`]+)['"`]\s*:\s*['"`]([^'"`]+)['"`]/g;
    let match;

    while ((match = keyPattern.exec(content)) !== null) {
      const key = match[1];
      const value = match[2];

      // Analyser la clé pour extraire les métadonnées
      const metadata = this.analyzeKeyMetadata(key, value);

      extractedKeys.push({
        key,
        value,
        context: metadata.context,
        component: metadata.component,
        category: metadata.category
      });
    }

    return extractedKeys;
  }

  /**
   * Analyser les métadonnées d'une clé
   */
  private analyzeKeyMetadata(key: string, value: string): KeyMetadata {
    const parts = key.split('.');
    
    let category = 'common';
    let context = 'general';
    let component = 'unknown';

    // Analyser la structure de la clé
    if (parts.length >= 2) {
      category = parts[0]; // ex: 'states', 'actions', 'forms'
      context = parts[1]; // ex: 'erreurChargement', 'save'
      
      if (parts.length >= 3) {
        component = parts[2]; // ex: 'cvp', 'businessPlan'
      }
    }

    // Catégoriser selon le contenu
    if (key.includes('erreur') || key.includes('error')) {
      category = 'states';
      context = 'error';
    } else if (key.includes('action') || value.match(/^(Créer|Modifier|Supprimer|Sauvegarder)/)) {
      category = 'actions';
    } else if (key.includes('form') || key.includes('nom') || key.includes('description')) {
      category = 'forms';
    } else if (key.includes('navigation') || key.includes('breadcrumb')) {
      category = 'navigation';
    } else if (key.includes('domain') || key.includes('cvp') || key.includes('swot') || key.includes('businessPlan')) {
      category = 'domains';
    }

    return {
      context,
      component,
      category,
      addedAt: new Date().toISOString(),
      source: 'temp-i18n'
    };
  }

  /**
   * Synchroniser les clés avec le système i18n
   */
  private async syncKeysToI18nSystem(
    extractedKeys: ExtractedKey[], 
    options: { dryRun?: boolean; force?: boolean } = {}
  ): Promise<SyncResult> {
    this.logger('🔄 Synchronisation avec le système i18n...');

    const result: SyncResult = {
      addedToFr: [],
      addedToEn: [],
      updated: [],
      errors: [],
      skipped: []
    };

    try {
      // Charger les fichiers JSON existants
      const frJsonPath = path.join(CONFIG.projectRoot, CONFIG.frJsonFile);
      const enJsonPath = path.join(CONFIG.projectRoot, CONFIG.enJsonFile);

      const frContent = await fs.readFile(frJsonPath, 'utf-8');
      const enContent = await fs.readFile(enJsonPath, 'utf-8');

      const frTranslations = JSON.parse(frContent);
      const enTranslations = JSON.parse(enContent);

      // Traiter chaque clé extraite
      for (const extractedKey of extractedKeys) {
        try {
          const keyPath = extractedKey.key.split('.');
          
          // Vérifier si la clé existe déjà
          const existsInFr = this.keyExists(frTranslations, keyPath);
          const existsInEn = this.keyExists(enTranslations, keyPath);

          if (existsInFr && !options.force) {
            result.skipped.push(extractedKey.key);
            continue;
          }

          // Ajouter à fr.json
          if (!existsInFr || options.force) {
            this.setNestedKey(frTranslations, keyPath, extractedKey.value);
            result.addedToFr.push(extractedKey.key);
          }

          // Générer la traduction anglaise et ajouter à en.json
          if (!existsInEn || options.force) {
            const englishTranslation = await this.generateEnglishTranslation(extractedKey.value, extractedKey.key);
            this.setNestedKey(enTranslations, keyPath, englishTranslation);
            result.addedToEn.push(extractedKey.key);
          }

        } catch (error) {
          result.errors.push(`${extractedKey.key}: ${error}`);
          this.logger(`⚠️ Erreur pour la clé ${extractedKey.key}: ${error}`, 'warn');
        }
      }

      // Sauvegarder les fichiers modifiés (si pas en mode dry-run)
      if (!options.dryRun) {
        await fs.writeFile(frJsonPath, JSON.stringify(frTranslations, null, 2));
        await fs.writeFile(enJsonPath, JSON.stringify(enTranslations, null, 2));
        this.logger('💾 Fichiers JSON mis à jour');
      }

    } catch (error) {
      this.logger(`❌ Erreur lors de la synchronisation: ${error}`, 'error');
      throw error;
    }

    return result;
  }

  /**
   * Vérifier si une clé existe dans l'objet de traductions
   */
  private keyExists(translations: any, keyPath: string[]): boolean {
    let current = translations;
    for (const part of keyPath) {
      if (current[part] === undefined) {
        return false;
      }
      current = current[part];
    }
    return true;
  }

  /**
   * Définir une clé imbriquée dans l'objet de traductions
   */
  private setNestedKey(obj: any, keyPath: string[], value: string): void {
    let current = obj;
    
    // Naviguer jusqu'au parent de la clé finale
    for (let i = 0; i < keyPath.length - 1; i++) {
      const part = keyPath[i];
      if (current[part] === undefined) {
        current[part] = {};
      }
      current = current[part];
    }
    
    // Définir la valeur finale
    const finalKey = keyPath[keyPath.length - 1];
    current[finalKey] = value;
  }

  /**
   * Générer une traduction anglaise (basique pour l'instant)
   */
  private async generateEnglishTranslation(frenchText: string, key: string): Promise<string> {
    // Pour l'instant, on utilise un mapping basique
    // Dans une version future, on pourrait utiliser un service de traduction
    
    const basicTranslations: Record<string, string> = {
      // Actions
      'Créer': 'Create',
      'Modifier': 'Edit',
      'Supprimer': 'Delete',
      'Sauvegarder': 'Save',
      'Annuler': 'Cancel',
      'Retour': 'Back',
      'Ajouter': 'Add',
      'Générer': 'Generate',
      
      // États
      'Chargement': 'Loading',
      'Erreur': 'Error',
      'Succès': 'Success',
      'Terminé': 'Completed',
      'En cours': 'In Progress',
      
      // Domaines
      'Business Plan': 'Business Plan',
      'CVP': 'CVP',
      'SWOT': 'SWOT',
      'Matrice': 'Matrix',
      'Roadmap': 'Roadmap',
      'Entreprise': 'Company',
      
      // Messages courants
      'Impossible de charger': 'Unable to load',
      'Erreur lors du chargement': 'Error loading',
      'Erreur lors de la création': 'Error creating',
      'Erreur lors de la sauvegarde': 'Error saving',
      'créé avec succès': 'created successfully',
      'sauvegardé avec succès': 'saved successfully'
    };

    let translation = frenchText;

    // Appliquer les traductions basiques
    for (const [fr, en] of Object.entries(basicTranslations)) {
      translation = translation.replace(new RegExp(fr, 'gi'), en);
    }

    // Si aucune traduction trouvée, garder le texte français avec un préfixe
    if (translation === frenchText) {
      translation = frenchText; // Pour l'instant, on garde le français
    }

    return translation;
  }

  /**
   * Créer une sauvegarde des fichiers JSON
   */
  private async createBackup(): Promise<void> {
    this.logger('💾 Création de la sauvegarde...');

    try {
      await fs.mkdir(CONFIG.backupDir, { recursive: true });

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      
      // Sauvegarder fr.json
      const frJsonPath = path.join(CONFIG.projectRoot, CONFIG.frJsonFile);
      const frBackupPath = path.join(CONFIG.backupDir, `fr-${timestamp}.json`);
      await fs.copyFile(frJsonPath, frBackupPath);

      // Sauvegarder en.json
      const enJsonPath = path.join(CONFIG.projectRoot, CONFIG.enJsonFile);
      const enBackupPath = path.join(CONFIG.backupDir, `en-${timestamp}.json`);
      await fs.copyFile(enJsonPath, enBackupPath);

      this.logger('✅ Sauvegarde créée');
    } catch (error) {
      this.logger(`⚠️ Erreur lors de la sauvegarde: ${error}`, 'warn');
    }
  }

  /**
   * Valider la structure des fichiers JSON
   */
  private async validateJsonStructure(): Promise<void> {
    this.logger('🔍 Validation de la structure JSON...');

    try {
      // Valider fr.json
      const frJsonPath = path.join(CONFIG.projectRoot, CONFIG.frJsonFile);
      const frContent = await fs.readFile(frJsonPath, 'utf-8');
      JSON.parse(frContent); // Lancer une exception si invalide

      // Valider en.json
      const enJsonPath = path.join(CONFIG.projectRoot, CONFIG.enJsonFile);
      const enContent = await fs.readFile(enJsonPath, 'utf-8');
      JSON.parse(enContent); // Lancer une exception si invalide

      this.logger('✅ Structure JSON validée');
    } catch (error) {
      this.logger(`❌ Structure JSON invalide: ${error}`, 'error');
      throw error;
    }
  }

  /**
   * Afficher le résumé de la synchronisation
   */
  private printSyncSummary(result: SyncResult, isDryRun: boolean): void {
    console.log('\n' + '='.repeat(60));
    console.log(`📊 RÉSUMÉ DE LA SYNCHRONISATION${isDryRun ? ' (DRY RUN)' : ''}`);
    console.log('='.repeat(60));
    console.log(`✅ Ajoutées à fr.json: ${result.addedToFr.length}`);
    console.log(`✅ Ajoutées à en.json: ${result.addedToEn.length}`);
    console.log(`🔄 Mises à jour: ${result.updated.length}`);
    console.log(`⏭️ Ignorées (existantes): ${result.skipped.length}`);
    console.log(`❌ Erreurs: ${result.errors.length}`);

    if (result.errors.length > 0) {
      console.log('\n❌ Erreurs rencontrées:');
      result.errors.forEach(error => console.log(`   - ${error}`));
    }

    if (result.addedToFr.length > 0) {
      console.log('\n✅ Nouvelles clés ajoutées (échantillon):');
      result.addedToFr.slice(0, 10).forEach(key => console.log(`   - ${key}`));
      if (result.addedToFr.length > 10) {
        console.log(`   ... et ${result.addedToFr.length - 10} autres`);
      }
    }

    if (isDryRun) {
      console.log('\n💡 Exécutez sans --dry-run pour appliquer les changements');
    } else {
      console.log(`\n💾 Sauvegarde disponible dans: ${CONFIG.backupDir}`);
    }

    console.log('='.repeat(60));
  }
}

// Point d'entrée du script
async function main() {
  const args = process.argv.slice(2);
  const options = {
    dryRun: args.includes('--dry-run'),
    force: args.includes('--force')
  };

  const syncService = new I18nKeySyncService();
  
  try {
    await syncService.syncKeys(options);
    process.exit(0);
  } catch (error) {
    console.error('❌ Échec de la synchronisation:', error);
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { I18nKeySyncService };