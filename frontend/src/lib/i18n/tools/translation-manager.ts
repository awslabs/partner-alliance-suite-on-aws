/**
 * Gestionnaire de traductions
 * Gère la génération de clés manquantes et la mise à jour des fichiers de traduction
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import type { TranslationFile, TranslationContext, TranslationKeyRegistry } from '../types';
import { SUPPORTED_LOCALES } from '../config';
import { TranslationValidator } from './validate';
import { TranslationAuditor, type HardcodedText } from './audit';
  import { t } from '$lib/utils/temp-i18n';

/**
 * Interface pour les options de génération de clés
 */
export interface GenerateKeysOptions {
  /** Chemin vers les fichiers de traduction */
  localesPath?: string;
  /** Chemin racine pour l'audit */
  auditPath?: string;
  /** Sauvegarder automatiquement les fichiers */
  autoSave?: boolean;
  /** Créer des sauvegardes avant modification */
  createBackup?: boolean;
  /** Mode dry-run (ne pas modifier les fichiers) */
  dryRun?: boolean;
  /** Langues à traiter (par défaut toutes les langues supportées) */
  targetLocales?: string[];
}

/**
 * Interface pour le résultat de génération de clés
 */
export interface GenerateKeysResult {
  /** Nombre de nouvelles clés générées */
  newKeysCount: number;
  /** Nouvelles clés par domaine */
  newKeysByDomain: Record<string, string[]>;
  /** Clés mises à jour */
  updatedKeys: string[];
  /** Erreurs rencontrées */
  errors: string[];
  /** Avertissements */
  warnings: string[];
  /** Fichiers modifiés */
  modifiedFiles: string[];
  /** Durée de l'opération en millisecondes */
  duration: number;
}

/**
 * Interface pour un template de traduction
 */
export interface TranslationTemplate {
  /** Clé de traduction */
  key: string;
  /** Valeur par défaut (langue de référence) */
  defaultValue: string;
  /** Contexte d'utilisation */
  context: TranslationContext;
  /** Domaine métier */
  domain: string;
  /** Fichiers où la clé est utilisée */
  usedIn: string[];
  /** Suggestions de traduction pour d'autres langues */
  suggestions?: Record<string, string>;
}

/**
 * Classe principale pour la gestion des traductions
 */
export class TranslationManager {
  private static keyRegistry: TranslationKeyRegistry = {};
  private static readonly BACKUP_SUFFIX = '.backup';

  /**
   * Enregistre une nouvelle clé avec son contexte
   */
  static registerKey(key: string, context: TranslationContext): void {
    if (!this.keyRegistry[key]) {
      this.keyRegistry[key] = {
        context,
        usedIn: [],
        lastUpdated: new Date().toISOString(),
        translations: {},
        metadata: {
          description: context.description,
          maxLength: context.maxLength,
          interpolations: context.interpolations || [],
          pluralizable: context.pluralizable || false
        }
      };
    }
  }

  /**
   * Valide qu'une clé existe dans toutes les langues
   */
  static validateKey(key: string): boolean {
    const registry = this.keyRegistry[key];
    if (!registry) return false;

    const supportedLocales = SUPPORTED_LOCALES.filter(l => l.enabled).map(l => l.code);
    return supportedLocales.every(locale => 
      registry.translations[locale] && 
      registry.translations[locale].trim() !== ''
    );
  }

  /**
   * Obtient les métadonnées d'une clé
   */
  static getKeyMetadata(key: string): TranslationContext | null {
    const registry = this.keyRegistry[key];
    return registry ? registry.context : null;
  }

  /**
   * Génère automatiquement les clés manquantes
   */
  static async generateMissingKeys(options: GenerateKeysOptions = {}): Promise<GenerateKeysResult> {
    const startTime = Date.now();
    const {
      localesPath = 'frontend/src/lib/i18n/locales',
      auditPath = 'frontend/src',
      autoSave = false,
      createBackup = true,
      dryRun = false,
      targetLocales = SUPPORTED_LOCALES.filter(l => l.enabled).map(l => l.code)
    } = options;

    console.log('🔧 Début de la génération des clés manquantes...');

    const result: GenerateKeysResult = {
      newKeysCount: 0,
      newKeysByDomain: {},
      updatedKeys: [],
      errors: [],
      warnings: [],
      modifiedFiles: [],
      duration: 0
    };

    try {
      // 1. Effectuer l'audit pour identifier les textes codés en dur
      console.log('🔍 Audit des textes codés en dur...');
      const auditReport = await TranslationAuditor.auditProject(auditPath);
      
      if (auditReport.totalTexts === 0) {
        console.log('✅ Aucun texte codé en dur détecté');
        result.duration = Date.now() - startTime;
        return result;
      }

      console.log(`📊 ${auditReport.totalTexts} textes détectés dans ${auditReport.totalFiles} fichiers`);

      // 2. Charger les fichiers de traduction existants
      const translationFiles: Record<string, TranslationFile> = {};
      
      for (const locale of targetLocales) {
        const filePath = join(localesPath, `${locale}.json`);
        
        try {
          if (existsSync(filePath)) {
            const content = readFileSync(filePath, 'utf-8');
            translationFiles[locale] = JSON.parse(content);
            console.log(`📁 Fichier ${locale}.json chargé`);
          } else {
            // Créer un fichier de base si il n'existe pas
            translationFiles[locale] = this.createBaseTranslationFile(locale);
            console.log(`📁 Fichier ${locale}.json créé (nouveau)`);
          }
        } catch (error) {
          result.errors.push(`Erreur lors du chargement de ${locale}.json: ${error}`);
          continue;
        }
      }

      // 3. Générer les templates de traduction
      console.log('🏗️ Génération des templates de traduction...');
      const templates = this.generateTranslationTemplates(auditReport);
      
      console.log(`📝 ${templates.length} templates générés`);

      // 4. Intégrer les nouvelles clés dans les fichiers
      for (const locale of targetLocales) {
        if (!translationFiles[locale]) continue;

        const filePath = join(localesPath, `${locale}.json`);
        let fileModified: boolean = false;

        // Créer une sauvegarde si demandé
        if (createBackup && !dryRun && existsSync(filePath)) {
          const backupPath = filePath + this.BACKUP_SUFFIX;
          writeFileSync(backupPath, readFileSync(filePath));
          console.log(`💾 Sauvegarde créée: ${backupPath}`);
        }

        for (const template of templates) {
          const keyExists = this.keyExistsInFile(translationFiles[locale], template.key);
          
          if (!keyExists) {
            // Ajouter la nouvelle clé
            this.addKeyToFile(translationFiles[locale], template, locale);
            fileModified = true;
            result.newKeysCount++;

            // Grouper par domaine
            if (!result.newKeysByDomain[template.domain]) {
              result.newKeysByDomain[template.domain] = [];
            }
            result.newKeysByDomain[template.domain].push(template.key);

            console.log(`➕ Nouvelle clé ajoutée [${locale}]: ${template.key}`);
          } else {
            // Vérifier si la clé existe mais est vide
            const currentValue = this.getKeyValue(translationFiles[locale], template.key);
            if (!currentValue || currentValue.trim() === '') {
              this.updateKeyInFile(translationFiles[locale], template, locale);
              result.updatedKeys.push(template.key);
              fileModified = true;
              console.log(`🔄 Clé mise à jour [${locale}]: ${template.key}`);
            }
          }
        }

        // Mettre à jour les métadonnées du fichier
        if (fileModified) {
          this.updateFileMetadata(translationFiles[locale], locale);
          
          // Sauvegarder le fichier si demandé
          if (autoSave && !dryRun) {
            writeFileSync(filePath, JSON.stringify(translationFiles[locale], null, 2), 'utf-8');
            result.modifiedFiles.push(filePath);
            console.log(`💾 Fichier sauvegardé: ${filePath}`);
          }
        }
      }

      // 5. Validation finale
      if (!dryRun && result.modifiedFiles.length > 0) {
        console.log('✅ Validation des fichiers modifiés...');
        const validationReport = await TranslationValidator.validateAll(localesPath);
        
        if (validationReport.errors.length > 0) {
          result.warnings.push(`${validationReport.errors.length} erreurs de validation détectées après génération`);
        }
      }

      result.duration = Date.now() - startTime;
      
      console.log(`✅ Génération terminée: ${result.newKeysCount} nouvelles clés, ${result.updatedKeys.length} clés mises à jour`);
      
      return result;

    } catch (error) {
      result.errors.push(`Erreur lors de la génération: ${error}`);
      result.duration = Date.now() - startTime;
      return result;
    }
  }

  /**
   * Génère des templates de traduction à partir du rapport d'audit
   */
  private static generateTranslationTemplates(auditReport: any): TranslationTemplate[] {
    const templates: TranslationTemplate[] = [];
    const processedTexts = new Set<string>();

    // Traiter tous les textes détectés
    for (const domain of Object.keys(auditReport.textsByDomain)) {
      const texts: HardcodedText[] = auditReport.textsByDomain[domain];

      for (const text of texts) {
        // Éviter les doublons
        const textKey = `${text.text.toLowerCase()}_${text.context}`;
        if (processedTexts.has(textKey)) continue;
        processedTexts.add(textKey);

        // Créer le template
        const template: TranslationTemplate = {
          key: text.suggestedKey || this.generateKeyFromText(text.text, domain, text.elementType || 'label'),
          defaultValue: text.text,
          context: {
            type: text.elementType || 'label',
            component: this.extractComponentName(text.file),
            domain: text.domain || domain,
            description: `Texte extrait de ${text.file}:${text.line}`,
            maxLength: this.estimateMaxLength(text.text, text.elementType)
          },
          domain: text.domain || domain,
          usedIn: [text.file],
          suggestions: this.generateTranslationSuggestions(text.text, text.elementType)
        };

        templates.push(template);
      }
    }

    return templates;
  }

  /**
   * Génère une clé de traduction à partir d'un texte
   */
  private static generateKeyFromText(text: string, domain: string, elementType: string): string {
    // Nettoyer le texte pour créer une clé
    const cleanText = text
      .toLowerCase()
      .replace(/[àâäéèêëïîôöùûüÿç]/g, (char: any) => {
        const map: Record<string, string> = {
          'à': 'a', 'â': 'a', 'ä': 'a',
          'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
          'ï': 'i', 'î': 'i',
          'ô': 'o', 'ö': 'o',
          'ù': 'u', 'û': 'u', 'ü': 'u',
          'ÿ': 'y',
          'ç': 'c'
        };
        return map[char] || char;
      })
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, '_')
      .substring(0, 30);

    return `${domain}.${elementType}.${cleanText}`;
  }

  /**
   * Extrait le nom du composant à partir du chemin de fichier
   */
  private static extractComponentName(filePath: string): string {
    const parts = filePath.split('/');
    const fileName = parts[parts.length - 1];
    return fileName.replace(/\.(svelte|ts|js)$/, '');
  }

  /**
   * Estime la longueur maximale recommandée pour un type d'élément
   */
  private static estimateMaxLength(text: string, elementType?: string): number {
    const currentLength = text.length;
    
    switch (elementType) {
      case 'title':
        return Math.max(currentLength, 60);
      case 'action':
        return Math.max(currentLength, 20);
      case 'description':
        return Math.max(currentLength, 200);
      case 'error':
        return Math.max(currentLength, 100);
      case 'placeholder':
        return Math.max(currentLength, 50);
      case 'tooltip':
        return Math.max(currentLength, 80);
      default:
        return Math.max(currentLength, 50);
    }
  }

  /**
   * Génère des suggestions de traduction pour d'autres langues
   */
  private static generateTranslationSuggestions(text: string, elementType?: string): Record<string, string> {
    const suggestions: Record<string, string> = {};

    // Suggestions basiques français -> anglais
    const commonTranslations: Record<string, string> = {
      // Actions
      'Créer': 'Create',
      'Modifier': 'Edit',
      'Supprimer': 'Delete',
      'Sauvegarder': 'Save',
      'Annuler': 'Cancel',
      'Confirmer': 'Confirm',
      'Retour': 'Back',
      'Suivant': 'Next',
      'Précédent': 'Previous',
      'Fermer': 'Close',
      'Ouvrir': 'Open',
      
      // États
      'Chargement...': 'Loading...',
      'Erreur': 'Error',
      'Succès': 'Success',
      'Terminé': 'Completed',
      'En cours': 'In Progress',
      
      // Formulaires
      'Nom': 'Name',
      'Titre': 'Title',
      'Description': 'Description',
      'Date': 'Date',
      'Statut': 'Status',
      'Type': 'Type',
      
      // Navigation
      'Accueil': 'Home',
      'Tableau de bord': 'Dashboard',
      'Paramètres': 'Settings',
      'Profil': 'Profile',
      'Aide': 'Help'
    };

    // Chercher une traduction directe
    if (commonTranslations[text]) {
      suggestions['en'] = commonTranslations[text];
    } else {
      // Suggestion générique basée sur le contexte
      suggestions['en'] = `[TO_TRANSLATE] ${text}`;
    }

    return suggestions;
  }

  /**
   * Vérifie si une clé existe dans un fichier de traduction
   */
  private static keyExistsInFile(translationFile: TranslationFile, key: string): boolean {
    const parts = key.split('.');
    let current: any = translationFile;

    for (const part of parts) {
      if (current && typeof current === 'object' && part in current) {
        current = current[part];
      } else {
        return false;
      }
    }

    return current !== undefined;
  }

  /**
   * Obtient la valeur d'une clé dans un fichier de traduction
   */
  private static getKeyValue(translationFile: TranslationFile, key: string): string | undefined {
    const parts = key.split('.');
    let current: any = translationFile;

    for (const part of parts) {
      if (current && typeof current === 'object' && part in current) {
        current = current[part];
      } else {
        return undefined;
      }
    }

    return typeof current === 'string' ? current : undefined;
  }

  /**
   * Ajoute une nouvelle clé à un fichier de traduction
   */
  private static addKeyToFile(translationFile: TranslationFile, template: TranslationTemplate, locale: string): void {
    const parts = template.key.split('.');
    let current: any = translationFile;

    // Naviguer jusqu'au parent de la clé finale
    for (let i: number = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!current[part] || typeof current[part] !== 'object') {
        current[part] = {};
      }
      current = current[part];
    }

    // Ajouter la valeur finale
    const finalKey = parts[parts.length - 1];
    const value = locale === 'fr' ? template.defaultValue : 
                  template?.suggestions.[locale] || `[TO_TRANSLATE] ${template.defaultValue}`;
    
    current[finalKey] = value;
  }

  /**
   * Met à jour une clé existante dans un fichier de traduction
   */
  private static updateKeyInFile(translationFile: TranslationFile, template: TranslationTemplate, locale: string): void {
    // Même logique que addKeyToFile pour l'instant
    this.addKeyToFile(translationFile, template, locale);
  }

  /**
   * Met à jour les métadonnées d'un fichier de traduction
   */
  private static updateFileMetadata(translationFile: TranslationFile, locale: string): void {
    if (!translationFile.meta) {
      translationFile.meta = {
        version: '1.0.0',
        lastUpdated: new Date().toISOString(),
        completeness: 0,
        locale
      };
    } else {
      translationFile.meta.lastUpdated = new Date().toISOString();
    }

    // Calculer la complétude (approximative)
    const allKeys = this.countAllKeys(translationFile);
    const translatedKeys = this.countTranslatedKeys(translationFile);
    translationFile.meta.completeness = allKeys > 0 ? Math.round((translatedKeys / allKeys) * 100) : 0;
  }

  /**
   * Compte toutes les clés dans un fichier de traduction
   */
  private static countAllKeys(obj: any, prefix: string = ''): number {
    let count: number = 0;

    for (const [key, value] of Object.entries(obj)) {
      if (key === 'meta') continue; // Ignorer les métadonnées
      
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        count += this.countAllKeys(value, prefix ? `${prefix}.${key}` : key);
      } else {
        count++;
      }
    }

    return count;
  }

  /**
   * Compte les clés traduites (non vides) dans un fichier de traduction
   */
  private static countTranslatedKeys(obj: any, prefix: string = ''): number {
    let count: number = 0;

    for (const [key, value] of Object.entries(obj)) {
      if (key === 'meta') continue; // Ignorer les métadonnées
      
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        count += this.countTranslatedKeys(value, prefix ? `${prefix}.${key}` : key);
      } else if (typeof value === 'string' && value.trim() !== '' && !value.startsWith('[TO_TRANSLATE]')) {
        count++;
      }
    }

    return count;
  }

  /**
   * Crée un fichier de traduction de base
   */
  private static createBaseTranslationFile(locale: string): TranslationFile {
    return {
      meta: {
        version: '1.0.0',
        lastUpdated: new Date().toISOString(),
        completeness: 0,
        locale
      },
      common: {
        actions: {},
        states: {},
        forms: {},
        messages: {}
      },
      navigation: {
        main: {},
        breadcrumbs: {}
      },
      domains: {}
    };
  }

  /**
   * Exporte le résultat de génération en JSON
   */
  static exportResultAsJSON(result: GenerateKeysResult): string {
    return JSON.stringify(result, null, 2);
  }

  /**
   * Exporte le résultat de génération en HTML
   */
  static exportResultAsHTML(result: GenerateKeysResult): string {
    const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rapport de Génération de Clés i18n</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background: #f5f5f5; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
        .stats { display: flex; gap: 20px; margin-bottom: 20px; flex-wrap: wrap; }
        .stat { background: #e3f2fd; padding: 15px; border-radius: 5px; text-align: center; min-width: 150px; }
        .stat h3 { margin: 0; color: #1976d2; }
        .stat p { margin: 5px 0 0 0; font-size: 24px; font-weight: bold; }
        .section { margin-bottom: 30px; }
        .section h2 { color: #333; border-bottom: 2px solid #ddd; padding-bottom: 10px; }
        .success { background: #e8f5e8; border-left: 4px solid #4caf50; padding: 15px; margin: 10px 0; }
        .warning { background: #fff3e0; border-left: 4px solid #ff9800; padding: 15px; margin: 10px 0; }
        .error { background: #ffebee; border-left: 4px solid #f44336; padding: 15px; margin: 10px 0; }
        .domain-tag { background: #4caf50; color: white; padding: 2px 6px; border-radius: 3px; font-size: 12px; }
        ul { list-style-type: none; padding: 0; }
        li { margin: 5px 0; padding: 5px; background: #f9f9f9; border-radius: 3px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>🔧 Rapport de Génération de Clés i18n</h1>
        <p>Durée de l'opération: ${result.duration}ms</p>
    </div>

    <div class="stats">
        <div class="stat">
            <h3>Nouvelles clés</h3>
            <p style="color: #4caf50;">${result.newKeysCount}</p>
        </div>
        <div class="stat">
            <h3>Clés mises à jour</h3>
            <p style="color: #2196f3;">${result.updatedKeys.length}</p>
        </div>
        <div class="stat">
            <h3>Fichiers modifiés</h3>
            <p>${result.modifiedFiles.length}</p>
        </div>
        <div class="stat">
            <h3>Erreurs</h3>
            <p style="color: #f44336;">${result.errors.length}</p>
        </div>
    </div>

    ${Object.keys(result.newKeysByDomain).length > 0 ? `
    <div class="section">
        <h2>📊 Nouvelles clés par domaine</h2>
        ${Object.entries(result.newKeysByDomain)
          .map(([domain, keys]) => `
            <div class="success">
                <h3><span class="domain-tag">${domain}</span> (${keys.length} clés)</h3>
                <ul>
                    ${keys.slice(0, 10).map(key => `<li>${key}</li>`).join('')}
                    ${keys.length > 10 ? `<li><em>... et ${keys.length - 10} autres</em></li>` : ''}
                </ul>
            </div>
          `).join('')}
    </div>
    ` : ''}

    ${result.updatedKeys.length > 0 ? `
    <div class="section">
        <h2>🔄 Clés mises à jour</h2>
        <div class="success">
            <ul>
                ${result.updatedKeys.slice(0, 20).map(key => `<li>${key}</li>`).join('')}
                ${result.updatedKeys.length > 20 ? `<li><em>... et ${result.updatedKeys.length - 20} autres</em></li>` : ''}
            </ul>
        </div>
    </div>
    ` : ''}

    ${result.modifiedFiles.length > 0 ? `
    <div class="section">
        <h2>📁 Fichiers modifiés</h2>
        <div class="success">
            <ul>
                ${result.modifiedFiles.map(file => `<li>${file}</li>`).join('')}
            </ul>
        </div>
    </div>
    ` : ''}

    ${result.warnings.length > 0 ? `
    <div class="section">
        <h2>⚠️ Avertissements</h2>
        ${result.warnings.map(warning => `<div class="warning">${warning}</div>`).join('')}
    </div>
    ` : ''}

    ${result.errors.length > 0 ? `
    <div class="section">
        <h2>❌ Erreurs</h2>
        ${result.errors.map(error => `<div class="error">${error}</div>`).join('')}
    </div>
    ` : ''}
</body>
</html>`;

    return html;
  }
}