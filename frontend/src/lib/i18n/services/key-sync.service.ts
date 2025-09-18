/**
 * Service d'extraction et synchronisation des clés i18n
 * Gère l'extraction des clés depuis temp-i18n.ts et leur synchronisation avec le système i18n
 */

import fs from 'fs';
import path from 'path';

export interface ExtractedKey {
  key: string;
  value: string;
  metadata: KeyMetadata;
}

export interface KeyMetadata {
  context: string;
  component: string;
  category: string;
  extractedFrom: string;
  extractedAt: string;
}

export interface SyncResult {
  addedToFr: string[];
  addedToEn: string[];
  updated: string[];
  errors: string[];
  totalProcessed: number;
}

export interface ValidationResult {
  missingInFr: string[];
  missingInEn: string[];
  orphanedKeys: string[];
  validKeys: string[];
  isValid: boolean;
}

export class KeySyncService {
  private readonly tempI18nPath: string;
  private readonly frJsonPath: string;
  private readonly enJsonPath: string;

  constructor() {
    const frontendRoot = this.findFrontendRoot();
    this.tempI18nPath = path.join(frontendRoot, 'src/lib/utils/temp-i18n.ts');
    this.frJsonPath = path.join(frontendRoot, 'src/lib/i18n/locales/fr.json');
    this.enJsonPath = path.join(frontendRoot, 'src/lib/i18n/locales/en.json');
  }

  /**
   * Trouve la racine du projet frontend
   */
  private findFrontendRoot(): string {
    let currentDir = process.cwd();
    
    // Si on est déjà dans frontend, utiliser le répertoire courant
    if (currentDir.endsWith('frontend')) {
      return currentDir;
    }
    
    // Sinon, chercher le dossier frontend
    const frontendPath = path.join(currentDir, 'frontend');
    if (fs.existsSync(frontendPath)) {
      return frontendPath;
    }
    
    // Fallback: utiliser le répertoire courant
    return currentDir;
  }

  /**
   * Extrait toutes les clés utilisées dans temp-i18n.ts
   */
  async extractKeysFromTempI18n(): Promise<ExtractedKey[]> {
    try {
      if (!fs.existsSync(this.tempI18nPath)) {
        throw new Error(`Fichier temp-i18n.ts non trouvé: ${this.tempI18nPath}`);
      }

      const content = fs.readFileSync(this.tempI18nPath, 'utf-8');
      const extractedKeys: ExtractedKey[] = [];

      // Parser le contenu pour extraire les clés et valeurs
      const translationsMatch = content.match(/const translations:\s*Record<string,\s*string>\s*=\s*{([^}]+)}/s);
      const additionalTranslationsMatch = content.match(/const additionalTranslations:\s*Record<string,\s*string>\s*=\s*{([^}]+)}/s);

      if (translationsMatch) {
        const keys = this.parseTranslationsObject(translationsMatch[1]);
        extractedKeys.push(...keys.map(k => ({
          ...k,
          metadata: {
            ...k.metadata,
            extractedFrom: 'translations',
            extractedAt: new Date().toISOString()
          }
        })));
      }

      if (additionalTranslationsMatch) {
        const keys = this.parseTranslationsObject(additionalTranslationsMatch[1]);
        extractedKeys.push(...keys.map(k => ({
          ...k,
          metadata: {
            ...k.metadata,
            extractedFrom: 'additionalTranslations',
            extractedAt: new Date().toISOString()
          }
        })));
      }

      console.log(`✅ Extraction réussie: ${extractedKeys.length} clés trouvées dans temp-i18n.ts`);
      return extractedKeys;

    } catch (error: any) {
      console.error('❌ Erreur lors de l\'extraction des clés:', error.message);
      throw new Error(`Erreur extraction clés temp-i18n: ${error.message}`);
    }
  }

  /**
   * Parse un objet de traductions depuis le code TypeScript
   */
  private parseTranslationsObject(objectContent: string): ExtractedKey[] {
    const keys: ExtractedKey[] = [];
    
    // Regex pour matcher les paires clé-valeur
    const keyValueRegex = /['"`]([^'"`]+)['"`]\s*:\s*['"`]([^'"`]+)['"`]/g;
    let match;

    while ((match = keyValueRegex.exec(objectContent)) !== null) {
      const [, key, value] = match;
      
      keys.push({
        key: key.trim(),
        value: value.trim(),
        metadata: this.generateKeyMetadata(key, value)
      });
    }

    return keys;
  }

  /**
   * Génère les métadonnées contextuelles pour une clé
   */
  private generateKeyMetadata(key: string, value: string): KeyMetadata {
    const keyParts = key.split('.');
    
    // Déterminer la catégorie basée sur le préfixe de la clé
    let category = 'general';
    let context = 'Application générale';
    let component = 'temp-i18n';

    if (keyParts.length > 0) {
      const prefix = keyParts[0];
      
      switch (prefix) {
        case 'states':
          category = 'states';
          context = 'États et messages de statut';
          break;
        case 'navigation':
          category = 'navigation';
          context = 'Navigation et menus';
          break;
        case 'domains':
          category = 'business';
          context = 'Domaines métier';
          break;
        case 'actions':
          category = 'actions';
          context = 'Actions utilisateur';
          break;
        case 'common':
          category = 'common';
          context = 'Éléments communs';
          break;
        case 'forms':
          category = 'forms';
          context = 'Formulaires et validation';
          break;
        case 'messages':
          category = 'messages';
          context = 'Messages et notifications';
          break;
        default:
          category = 'general';
          context = 'Général';
      }
    }

    // Déterminer le composant basé sur le contenu de la clé
    if (key.includes('cvp') || key.includes('Cvp')) {
      component = 'CVP';
    } else if (key.includes('swot') || key.includes('Swot')) {
      component = 'SWOT';
    } else if (key.includes('business') || key.includes('Business')) {
      component = 'BusinessPlan';
    } else if (key.includes('matrix') || key.includes('Matrix')) {
      component = 'SolutionMatrix';
    } else if (key.includes('roadmap') || key.includes('Roadmap')) {
      component = 'Roadmap';
    }

    return {
      context,
      component,
      category,
      extractedFrom: 'temp-i18n.ts',
      extractedAt: new Date().toISOString()
    };
  }

  /**
   * Synchronise les clés extraites avec le système i18n
   */
  async syncKeysToI18nSystem(extractedKeys: ExtractedKey[]): Promise<SyncResult> {
    const result: SyncResult = {
      addedToFr: [],
      addedToEn: [],
      updated: [],
      errors: [],
      totalProcessed: 0
    };

    try {
      // Charger les fichiers JSON existants
      const frData = this.loadJsonFile(this.frJsonPath);
      const enData = this.loadJsonFile(this.enJsonPath);

      for (const extractedKey of extractedKeys) {
        try {
          result.totalProcessed++;

          // Ajouter à fr.json si manquant
          if (!this.hasNestedKey(frData, extractedKey.key)) {
            this.setNestedKey(frData, extractedKey.key, extractedKey.value);
            result.addedToFr.push(extractedKey.key);
          }

          // Générer traduction anglaise et ajouter à en.json si manquant
          if (!this.hasNestedKey(enData, extractedKey.key)) {
            const englishTranslation = this.generateEnglishTranslation(extractedKey.value);
            this.setNestedKey(enData, extractedKey.key, englishTranslation);
            result.addedToEn.push(extractedKey.key);
          }

        } catch (error: any) {
          result.errors.push(`Erreur pour la clé "${extractedKey.key}": ${error.message}`);
        }
      }

      // Sauvegarder les fichiers JSON modifiés
      if (result.addedToFr.length > 0) {
        this.saveJsonFile(this.frJsonPath, frData);
        console.log(`✅ ${result.addedToFr.length} clés ajoutées à fr.json`);
      }

      if (result.addedToEn.length > 0) {
        this.saveJsonFile(this.enJsonPath, enData);
        console.log(`✅ ${result.addedToEn.length} clés ajoutées à en.json`);
      }

      console.log(`✅ Synchronisation terminée: ${result.totalProcessed} clés traitées`);
      return result;

    } catch (error: any) {
      console.error('❌ Erreur lors de la synchronisation:', error.message);
      throw new Error(`Erreur synchronisation clés: ${error.message}`);
    }
  }

  /**
   * Valide la structure des clés dans les fichiers JSON
   */
  async validateKeyStructure(): Promise<ValidationResult> {
    try {
      const extractedKeys = await this.extractKeysFromTempI18n();
      const frData = this.loadJsonFile(this.frJsonPath);
      const enData = this.loadJsonFile(this.enJsonPath);

      const result: ValidationResult = {
        missingInFr: [],
        missingInEn: [],
        orphanedKeys: [],
        validKeys: [],
        isValid: true
      };

      // Vérifier les clés manquantes
      for (const extractedKey of extractedKeys) {
        if (!this.hasNestedKey(frData, extractedKey.key)) {
          result.missingInFr.push(extractedKey.key);
          result.isValid = false;
        }

        if (!this.hasNestedKey(enData, extractedKey.key)) {
          result.missingInEn.push(extractedKey.key);
          result.isValid = false;
        }

        if (this.hasNestedKey(frData, extractedKey.key) && this.hasNestedKey(enData, extractedKey.key)) {
          result.validKeys.push(extractedKey.key);
        }
      }

      // TODO: Détecter les clés orphelines (dans JSON mais pas dans temp-i18n)
      // Cette fonctionnalité sera ajoutée dans une version future

      console.log(`✅ Validation terminée: ${result.validKeys.length} clés valides, ${result.missingInFr.length} manquantes en FR, ${result.missingInEn.length} manquantes en EN`);
      return result;

    } catch (error: any) {
      console.error('❌ Erreur lors de la validation:', error.message);
      throw new Error(`Erreur validation structure: ${error.message}`);
    }
  }

  /**
   * Génère une traduction anglaise basique
   */
  private generateEnglishTranslation(frenchText: string): string {
    // Mapping basique français -> anglais pour les termes courants
    const translations: Record<string, string> = {
      'Erreur': 'Error',
      'Chargement': 'Loading',
      'Création': 'Creation',
      'Sauvegarde': 'Save',
      'Modification': 'Edit',
      'Suppression': 'Delete',
      'Succès': 'Success',
      'Échec': 'Failure',
      'Entreprise': 'Company',
      'Business Plan': 'Business Plan',
      'CVP': 'CVP',
      'SWOT': 'SWOT',
      'Matrice': 'Matrix',
      'Roadmap': 'Roadmap',
      'Ajouter': 'Add',
      'Modifier': 'Edit',
      'Supprimer': 'Delete',
      'Sauvegarder': 'Save',
      'Annuler': 'Cancel',
      'Confirmer': 'Confirm',
      'Retour': 'Back',
      'Suivant': 'Next',
      'Précédent': 'Previous',
      'Terminer': 'Finish',
      'Continuer': 'Continue'
    };

    let englishText = frenchText;

    // Remplacer les termes connus
    for (const [french, english] of Object.entries(translations)) {
      const regex = new RegExp(`\\b${french}\\b`, 'gi');
      englishText = englishText.replace(regex, english);
    }

    // Si aucune traduction n'a été trouvée, préfixer avec un indicateur
    if (englishText === frenchText) {
      englishText = `[FR] ${frenchText}`;
    }

    return englishText;
  }

  /**
   * Charge un fichier JSON
   */
  private loadJsonFile(filePath: string): any {
    try {
      if (!fs.existsSync(filePath)) {
        throw new Error(`Fichier non trouvé: ${filePath}`);
      }

      const content = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(content);
    } catch (error: any) {
      throw new Error(`Erreur chargement JSON ${filePath}: ${error.message}`);
    }
  }

  /**
   * Sauvegarde un fichier JSON avec validation syntaxique
   */
  private saveJsonFile(filePath: string, data: any): void {
    try {
      // Valider que les données peuvent être sérialisées en JSON
      const jsonString = JSON.stringify(data, null, 2);
      
      // Valider que le JSON peut être parsé
      JSON.parse(jsonString);
      
      // Créer une sauvegarde avant modification
      if (fs.existsSync(filePath)) {
        const backupPath = `${filePath}.backup.${Date.now()}`;
        fs.copyFileSync(filePath, backupPath);
      }

      // Sauvegarder le fichier
      fs.writeFileSync(filePath, jsonString, 'utf-8');
      
    } catch (error: any) {
      throw new Error(`Erreur sauvegarde JSON ${filePath}: ${error.message}`);
    }
  }

  /**
   * Vérifie si une clé imbriquée existe dans un objet
   */
  private hasNestedKey(obj: any, key: string): boolean {
    const keys = key.split('.');
    let current = obj;

    for (const k of keys) {
      if (current === null || current === undefined || typeof current !== 'object') {
        return false;
      }
      if (!(k in current)) {
        return false;
      }
      current = current[k];
    }

    return true;
  }

  /**
   * Définit une valeur pour une clé imbriquée dans un objet
   */
  private setNestedKey(obj: any, key: string, value: string): void {
    const keys = key.split('.');
    let current = obj;

    for (let i = 0; i < keys.length - 1; i++) {
      const k = keys[i];
      if (!(k in current) || typeof current[k] !== 'object' || current[k] === null) {
        current[k] = {};
      }
      current = current[k];
    }

    current[keys[keys.length - 1]] = value;
  }

  /**
   * Génère un rapport de synchronisation
   */
  async generateSyncReport(): Promise<string> {
    try {
      const extractedKeys = await this.extractKeysFromTempI18n();
      const validation = await this.validateKeyStructure();

      const report = [
        '# Rapport de Synchronisation des Clés i18n',
        '',
        `**Date:** ${new Date().toLocaleString('fr-FR')}`,
        `**Fichier source:** ${this.tempI18nPath}`,
        '',
        '## Statistiques',
        '',
        `- **Clés extraites:** ${extractedKeys.length}`,
        `- **Clés valides:** ${validation.validKeys.length}`,
        `- **Clés manquantes en FR:** ${validation.missingInFr.length}`,
        `- **Clés manquantes en EN:** ${validation.missingInEn.length}`,
        '',
        '## Répartition par catégorie',
        ''
      ];

      // Grouper par catégorie
      const categories = extractedKeys.reduce((acc, key) => {
        const category = key.metadata.category;
        if (!acc[category]) acc[category] = 0;
        acc[category]++;
        return acc;
      }, {} as Record<string, number>);

      for (const [category, count] of Object.entries(categories)) {
        report.push(`- **${category}:** ${count} clés`);
      }

      if (validation.missingInFr.length > 0) {
        report.push('', '## Clés manquantes en français', '');
        validation.missingInFr.forEach(key => {
          report.push(`- \`${key}\``);
        });
      }

      if (validation.missingInEn.length > 0) {
        report.push('', '## Clés manquantes en anglais', '');
        validation.missingInEn.forEach(key => {
          report.push(`- \`${key}\``);
        });
      }

      return report.join('\n');

    } catch (error: any) {
      throw new Error(`Erreur génération rapport: ${error.message}`);
    }
  }
}

// Export d'une instance par défaut
export const keySyncService = new KeySyncService();