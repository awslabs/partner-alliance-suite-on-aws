/**
 * Outil de validation des traductions
 * Valide la complétude, cohérence et qualité des fichiers de traduction
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import type { TranslationFile, TranslationContext } from '../types';
import { SUPPORTED_LOCALES } from '../config';
  import { t } from '$lib/utils/temp-i18n';

/**
 * Interface pour une erreur de validation
 */
export interface ValidationError {
  /** Type d'erreur */
  type: 'missing_key' | 'missing_translation' | 'orphaned_key' | 'interpolation_mismatch' | 'context_mismatch' | 'invalid_json' | 'file_not_found';
  /** Clé de traduction concernée */
  key: string;
  /** Langue concernée (optionnel) */
  locale?: string;
  /** Message d'erreur descriptif */
  message: string;
  /** Niveau de sévérité */
  severity: 'error' | 'warning' | 'info';
  /** Fichier concerné */
  file?: string;
  /** Détails additionnels */
  details?: any;
}

/**
 * Interface pour le rapport de validation
 */
export interface ValidationReport {
  /** Erreurs critiques */
  errors: ValidationError[];
  /** Avertissements */
  warnings: ValidationError[];
  /** Informations */
  info: ValidationError[];
  /** Résumé des statistiques */
  summary: {
    /** Nombre total de clés */
    totalKeys: number;
    /** Nombre de clés traduites par langue */
    translatedKeys: Record<string, number>;
    /** Pourcentage de complétude par langue */
    completeness: Record<string, number>;
    /** Nombre d'erreurs par type */
    errorsByType: Record<string, number>;
  };
  /** Métadonnées du rapport */
  metadata: {
    /** Date de génération */
    generatedAt: string;
    /** Durée de validation en millisecondes */
    validationDuration: number;
    /** Langues validées */
    validatedLocales: string[];
  };
}

/**
 * Interface pour les statistiques d'une langue
 */
export interface LocaleStats {
  /** Code de la langue */
  locale: string;
  /** Nombre total de clés */
  totalKeys: number;
  /** Nombre de clés traduites */
  translatedKeys: number;
  /** Pourcentage de complétude */
  completeness: number;
  /** Clés manquantes */
  missingKeys: string[];
  /** Clés avec des problèmes d'interpolation */
  interpolationIssues: string[];
}

/**
 * Classe principale pour la validation des traductions
 */
export class TranslationValidator {
  private static readonly INTERPOLATION_PATTERN = /\{([^}]+)\}/g;
  private static readonly PLURAL_PATTERN = /\{count\s*,\s*plural\s*,([^}]+)\}/g;

  /**
   * Valide toutes les traductions
   */
  static async validateAll(localesPath: string = 'frontend/src/lib/i18n/locales'): Promise<ValidationReport> {
    const startTime = Date.now();
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];
    const info: ValidationError[] = [];
    const validatedLocales: string[] = [];

    console.log('🔍 Début de la validation des traductions...');

    try {
      // Charger tous les fichiers de traduction
      const translationFiles: Record<string, TranslationFile> = {};
      
      for (const localeConfig of SUPPORTED_LOCALES) {
        if (!localeConfig.enabled) continue;
        
        const filePath = join(localesPath, `${localeConfig.code}.json`);
        
        try {
          const translationFile = await this.loadTranslationFile(filePath);
          translationFiles[localeConfig.code] = translationFile;
          validatedLocales.push(localeConfig.code);
          console.log(`✅ Fichier ${localeConfig.code}.json chargé`);
        } catch (error) {
          errors.push({
            type: 'file_not_found',
            key: '',
            locale: localeConfig.code,
            message: `Impossible de charger le fichier de traduction: ${error}`,
            severity: 'error',
            file: filePath
          });
        }
      }

      if (Object.keys(translationFiles).length === 0) {
        throw new Error('Aucun fichier de traduction valide trouvé');
      }

      // Validation de cohérence entre langues
      const consistencyErrors = await this.validateConsistency(translationFiles);
      errors.push(...consistencyErrors.filter(e => e.severity === 'error'));
      warnings.push(...consistencyErrors.filter(e => e.severity === 'warning'));
      info.push(...consistencyErrors.filter(e => e.severity === 'info'));

      // Validation de chaque langue
      for (const [locale, translationFile] of Object.entries(translationFiles)) {
        const localeErrors = await this.validateLocale(locale, translationFile, translationFiles);
        errors.push(...localeErrors.filter(e => e.severity === 'error'));
        warnings.push(...localeErrors.filter(e => e.severity === 'warning'));
        info.push(...localeErrors.filter(e => e.severity === 'info'));
      }

      // Générer le résumé
      const summary = this.generateSummary(translationFiles, errors, warnings, info);

      const report: ValidationReport = {
        errors,
        warnings,
        info,
        summary,
        metadata: {
          generatedAt: new Date().toISOString(),
          validationDuration: Date.now() - startTime,
          validatedLocales
        }
      };

      console.log(`✅ Validation terminée: ${errors.length} erreurs, ${warnings.length} avertissements, ${info.length} infos`);
      return report;

    } catch (error) {
      console.error('❌ Erreur lors de la validation:', error);
      throw error;
    }
  }

  /**
   * Valide une langue spécifique
   */
  static async validateLocale(
    locale: string, 
    translationFile: TranslationFile,
    allTranslationFiles: Record<string, TranslationFile>
  ): Promise<ValidationError[]> {
    const errors: ValidationError[] = [];

    console.log(`🔍 Validation de la langue ${locale}...`);

    try {
      // Validation de la structure du fichier
      errors.push(...this.validateFileStructure(locale, translationFile));

      // Validation des interpolations
      errors.push(...this.validateInterpolations(locale, translationFile, allTranslationFiles));

      // Validation des métadonnées
      errors.push(...this.validateMetadata(locale, translationFile));

      // Validation des clés vides ou manquantes
      errors.push(...this.validateEmptyKeys(locale, translationFile));

      console.log(`✅ Langue ${locale}: ${errors.filter(e => e.severity === 'error').length} erreurs détectées`);

    } catch (error) {
      errors.push({
        type: 'invalid_json',
        key: '',
        locale,
        message: `Erreur lors de la validation de ${locale}: ${error}`,
        severity: 'error'
      });
    }

    return errors;
  }

  /**
   * Valide la cohérence entre langues
   */
  static async validateConsistency(translationFiles: Record<string, TranslationFile>): Promise<ValidationError[]> {
    const errors: ValidationError[] = [];
    const locales = Object.keys(translationFiles);

    if (locales.length < 2) {
      return errors;
    }

    console.log('🔍 Validation de la cohérence entre langues...');

    // Obtenir toutes les clés de la langue de référence (première langue)
    const referenceLocale = locales[0];
    const referenceKeys = this.getAllKeys(translationFiles[referenceLocale]);

    // Vérifier que toutes les autres langues ont les mêmes clés
    for (const locale of locales.slice(1)) {
      const localeKeys = this.getAllKeys(translationFiles[locale]);
      
      // Clés manquantes dans cette langue
      for (const key of referenceKeys) {
        if (!localeKeys.has(key)) {
          errors.push({
            type: 'missing_key',
            key,
            locale,
            message: `Clé manquante dans ${locale}: ${key}`,
            severity: 'error'
          });
        }
      }

      // Clés orphelines dans cette langue
      for (const key of localeKeys) {
        if (!referenceKeys.has(key)) {
          errors.push({
            type: 'orphaned_key',
            key,
            locale,
            message: `Clé orpheline dans ${locale}: ${key} (absente de ${referenceLocale})`,
            severity: 'warning'
          });
        }
      }
    }

    console.log(`✅ Cohérence: ${errors.filter(e => e.severity === 'error').length} erreurs détectées`);
    return errors;
  }

  /**
   * Valide les paramètres d'interpolation
   */
  static validateInterpolations(
    locale: string,
    translationFile: TranslationFile,
    allTranslationFiles: Record<string, TranslationFile>
  ): ValidationError[] {
    const errors: ValidationError[] = [];
    const referenceLocale = Object.keys(allTranslationFiles)[0];

    if (locale === referenceLocale) {
      return errors; // Pas de validation d'interpolation pour la langue de référence
    }

    const referenceTranslations = allTranslationFiles[referenceLocale];
    const currentTranslations = translationFile;

    // Comparer les interpolations entre langues
    const allKeys = this.getAllKeys(currentTranslations);

    for (const key of allKeys) {
      const currentValue = this.getValueByKey(currentTranslations, key);
      const referenceValue = this.getValueByKey(referenceTranslations, key);

      if (!currentValue || !referenceValue) continue;

      const currentInterpolations = this.extractInterpolations(currentValue);
      const referenceInterpolations = this.extractInterpolations(referenceValue);

      // Vérifier que les interpolations correspondent
      if (currentInterpolations.length !== referenceInterpolations.length) {
        errors.push({
          type: 'interpolation_mismatch',
          key,
          locale,
          message: `Nombre d'interpolations différent pour ${key}: ${currentInterpolations.length} vs ${referenceInterpolations.length}`,
          severity: 'error',
          details: {
            current: currentInterpolations,
            reference: referenceInterpolations
          }
        });
        continue;
      }

      // Vérifier que les noms des paramètres correspondent
      for (const refParam of referenceInterpolations) {
        if (!currentInterpolations.includes(refParam)) {
          errors.push({
            type: 'interpolation_mismatch',
            key,
            locale,
            message: `Paramètre d'interpolation manquant pour ${key}: {${refParam}}`,
            severity: 'error',
            details: {
              missing: refParam,
              current: currentInterpolations,
              reference: referenceInterpolations
            }
          });
        }
      }
    }

    return errors;
  }

  /**
   * Valide la structure du fichier de traduction
   */
  private static validateFileStructure(locale: string, translationFile: TranslationFile): ValidationError[] {
    const errors: ValidationError[] = [];

    // Vérifier la présence des sections obligatoires
    const requiredSections = ['meta', 'common', 'navigation', 'domains'];
    
    for (const section of requiredSections) {
      if (!translationFile[section]) {
        errors.push({
          type: 'missing_key',
          key: section,
          locale,
          message: `Section obligatoire manquante: ${section}`,
          severity: 'error'
        });
      }
    }

    // Vérifier la structure de la section meta
    if (translationFile.meta) {
      const requiredMetaFields = ['version', 'lastUpdated', 'completeness', 'locale'];
      
      for (const field of requiredMetaFields) {
        if (!translationFile.meta[field]) {
          errors.push({
            type: 'missing_key',
            key: `meta.${field}`,
            locale,
            message: `Champ meta obligatoire manquant: ${field}`,
            severity: 'warning'
          });
        }
      }

      // Vérifier que le locale dans meta correspond au fichier
      if (translationFile.meta.locale && translationFile.meta.locale !== locale) {
        errors.push({
          type: 'context_mismatch',
          key: 'meta.locale',
          locale,
          message: `Locale dans meta (${translationFile.meta.locale}) ne correspond pas au fichier (${locale})`,
          severity: 'warning'
        });
      }
    }

    return errors;
  }

  /**
   * Valide les métadonnées du fichier
   */
  private static validateMetadata(locale: string, translationFile: TranslationFile): ValidationError[] {
    const errors: ValidationError[] = [];

    if (!translationFile.meta) {
      return errors;
    }

    const meta = translationFile.meta;

    // Valider le format de version
    if (meta.version && !/^\d+\.\d+\.\d+$/.test(meta.version)) {
      errors.push({
        type: 'context_mismatch',
        key: 'meta.version',
        locale,
        message: `Format de version invalide: ${meta.version} (attendu: x.y.z)`,
        severity: 'warning'
      });
    }

    // Valider le format de date
    if (meta.lastUpdated && isNaN(Date.parse(meta.lastUpdated))) {
      errors.push({
        type: 'context_mismatch',
        key: 'meta.lastUpdated',
        locale,
        message: `Format de date invalide: ${meta.lastUpdated}`,
        severity: 'warning'
      });
    }

    // Valider le pourcentage de complétude
    if (meta.completeness !== undefined) {
      if (typeof meta.completeness !== 'number' || meta.completeness < 0 || meta.completeness > 100) {
        errors.push({
          type: 'context_mismatch',
          key: 'meta.completeness',
          locale,
          message: `Pourcentage de complétude invalide: ${meta.completeness} (attendu: 0-100)`,
          severity: 'warning'
        });
      }
    }

    return errors;
  }

  /**
   * Valide les clés vides ou manquantes
   */
  private static validateEmptyKeys(locale: string, translationFile: TranslationFile): ValidationError[] {
    const errors: ValidationError[] = [];
    const allKeys = this.getAllKeys(translationFile);

    for (const key of allKeys) {
      const value = this.getValueByKey(translationFile, key);
      
      if (!value || (typeof value === 'string' && value.trim() === '')) {
        errors.push({
          type: 'missing_translation',
          key,
          locale,
          message: `Traduction vide ou manquante pour: ${key}`,
          severity: 'error'
        });
      }
    }

    return errors;
  }

  /**
   * Charge un fichier de traduction
   */
  private static async loadTranslationFile(filePath: string): Promise<TranslationFile> {
    if (!existsSync(filePath)) {
      throw new Error(`Fichier non trouvé: ${filePath}`);
    }

    try {
      const content = readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(content);
      
      // Validation basique de la structure
      if (typeof parsed !== 'object' || parsed === null) {
        throw new Error('Le fichier ne contient pas un objet JSON valide');
      }

      return parsed as TranslationFile;
    } catch (error) {
      throw new Error(`Erreur lors du parsing JSON: ${error}`);
    }
  }

  /**
   * Obtient toutes les clés d'un fichier de traduction (format dot notation)
   */
  private static getAllKeys(obj: any, prefix: string = ''): Set<string> {
    const keys = new Set<string>();

    for (const [key, value] of Object.entries(obj)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      
      // Ignorer les clés de métadonnées qui ne sont pas des traductions
      if (this.isMetadataKey(fullKey)) {
        continue;
      }
      
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        // Récursion pour les objets imbriqués
        const nestedKeys = this.getAllKeys(value, fullKey);
        nestedKeys.forEach(k => keys.add(k));
      } else if (typeof value === 'string') {
        // Seules les valeurs string sont des traductions
        keys.add(fullKey);
      }
    }

    return keys;
  }

  /**
   * Vérifie si une clé est une métadonnée (non-traduction)
   */
  private static isMetadataKey(key: string): boolean {
    const metadataPatterns = [
      /^_metadata\./,           // Métadonnées privées
      /^meta\.(version|lastUpdated|completeness|locale)$/,  // Métadonnées structurelles
      /^_comment$/,             // Commentaires
      /.*_comment$/,            // Commentaires contextuels
      /.*_context$/,            // Contextes de traduction
    ];
    
    return metadataPatterns.some(pattern => pattern.test(key));
  }

  /**
   * Obtient la valeur d'une clé en notation pointée
   */
  private static getValueByKey(obj: any, key: string): string | undefined {
    const parts = key.split('.');
    let current = obj;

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
   * Extrait les paramètres d'interpolation d'une chaîne
   */
  private static extractInterpolations(text: string): string[] {
    const interpolations: string[] = [];
    let match;

    // Réinitialiser le regex
    this.INTERPOLATION_PATTERN.lastIndex = 0;
    
    while ((match = this.INTERPOLATION_PATTERN.exec(text)) !== null) {
      interpolations.push(match[1].trim());
    }

    return interpolations;
  }

  /**
   * Génère le résumé du rapport de validation
   */
  private static generateSummary(
    translationFiles: Record<string, TranslationFile>,
    errors: ValidationError[],
    warnings: ValidationError[],
    info: ValidationError[]
  ): ValidationReport['summary'] {
    const totalKeys = Math.max(...Object.values(translationFiles).map(file => this.getAllKeys(file).size));
    const translatedKeys: Record<string, number> = {};
    const completeness: Record<string, number> = {};
    const errorsByType: Record<string, number> = {};

    // Calculer les statistiques par langue
    for (const [locale, file] of Object.entries(translationFiles)) {
      const keys = this.getAllKeys(file);
      const nonEmptyKeys = Array.from(keys).filter(key => {
        const value = this.getValueByKey(file, key);
        return value && value.trim() !== '';
      });

      translatedKeys[locale] = nonEmptyKeys.length;
      completeness[locale] = totalKeys > 0 ? Math.round((nonEmptyKeys.length / totalKeys) * 100) : 0;
    }

    // Compter les erreurs par type
    const allErrors = [...errors, ...warnings, ...info];
    for (const error of allErrors) {
      errorsByType[error.type] = (errorsByType[error.type] || 0) + 1;
    }

    return {
      totalKeys,
      translatedKeys,
      completeness,
      errorsByType
    };
  }

  /**
   * Exporte le rapport de validation en JSON
   */
  static exportReportAsJSON(report: ValidationReport): string {
    return JSON.stringify(report, null, 2);
  }

  /**
   * Exporte le rapport de validation en HTML
   */
  static exportReportAsHTML(report: ValidationReport): string {
    const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rapport de Validation i18n</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background: #f5f5f5; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
        .stats { display: flex; gap: 20px; margin-bottom: 20px; flex-wrap: wrap; }
        .stat { background: #e3f2fd; padding: 15px; border-radius: 5px; text-align: center; min-width: 150px; }
        .stat h3 { margin: 0; color: #1976d2; }
        .stat p { margin: 5px 0 0 0; font-size: 24px; font-weight: bold; }
        .section { margin-bottom: 30px; }
        .section h2 { color: #333; border-bottom: 2px solid #ddd; padding-bottom: 10px; }
        .error-section { background: #ffebee; border-left: 4px solid #f44336; padding: 15px; margin: 10px 0; }
        .warning-section { background: #fff3e0; border-left: 4px solid #ff9800; padding: 15px; margin: 10px 0; }
        .info-section { background: #e8f5e8; border-left: 4px solid #4caf50; padding: 15px; margin: 10px 0; }
        .error-item { margin: 10px 0; padding: 10px; background: white; border-radius: 3px; }
        .error-type { background: #333; color: white; padding: 2px 6px; border-radius: 3px; font-size: 12px; }
        .locale-tag { background: #2196f3; color: white; padding: 2px 6px; border-radius: 3px; font-size: 12px; }
        .completeness-bar { width: 100%; height: 20px; background: #f0f0f0; border-radius: 10px; overflow: hidden; }
        .completeness-fill { height: 100%; background: linear-gradient(90deg, #f44336 0%, #ff9800 50%, #4caf50 100%); }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f5f5f5; }
    </style>
</head>
<body>
    <div class="header">
        <h1>✅ Rapport de Validation i18n</h1>
        <p>Généré le ${new Date(report.metadata.generatedAt).toLocaleString('fr-FR')}</p>
        <p>Durée de validation: ${report.metadata.validationDuration}ms</p>
        <p>Langues validées: ${report.metadata.validatedLocales.join(', ')}</p>
    </div>

    <div class="stats">
        <div class="stat">
            <h3>Clés totales</h3>
            <p>${report.summary.totalKeys}</p>
        </div>
        <div class="stat">
            <h3>Erreurs</h3>
            <p style="color: #f44336;">${report.errors.length}</p>
        </div>
        <div class="stat">
            <h3>Avertissements</h3>
            <p style="color: #ff9800;">${report.warnings.length}</p>
        </div>
        <div class="stat">
            <h3>Infos</h3>
            <p style="color: #4caf50;">${report.info.length}</p>
        </div>
    </div>

    <div class="section">
        <h2>📊 Complétude par langue</h2>
        <table>
            <thead>
                <tr>
                    <th>Langue</th>
                    <th>Clés traduites</th>
                    <th>Complétude</th>
                    <th>Progression</th>
                </tr>
            </thead>
            <tbody>
                ${Object.entries(report.summary.completeness)
                  .map(([locale, percentage]) => `
                    <tr>
                        <td><span class="locale-tag">${locale}</span></td>
                        <td>${report.summary.translatedKeys[locale] || 0} / ${report.summary.totalKeys}</td>
                        <td>${percentage}%</td>
                        <td>
                            <div class="completeness-bar">
                                <div class="completeness-fill" style="width: ${percentage}%"></div>
                            </div>
                        </td>
                    </tr>
                  `).join('')}
            </tbody>
        </table>
    </div>

    ${report.errors.length > 0 ? `
    <div class="section">
        <h2>❌ Erreurs (${report.errors.length})</h2>
        <div class="error-section">
            ${report.errors.slice(0, 50).map(error => `
                <div class="error-item">
                    <span class="error-type">${error.type}</span>
                    ${error?.locale `<span class="locale-tag">${error.locale}</span>` : ''}
                    <strong>${error.key}</strong>: ${error.message}
                </div>
            `).join('')}
            ${report.errors.length > 50 ? `<p><em>Affichage limité aux 50 premières erreurs. Total: ${report.errors.length}</em></p>` : ''}
        </div>
    </div>
    ` : ''}

    ${report.warnings.length > 0 ? `
    <div class="section">
        <h2>⚠️ Avertissements (${report.warnings.length})</h2>
        <div class="warning-section">
            ${report.warnings.slice(0, 30).map(warning => `
                <div class="error-item">
                    <span class="error-type">${warning.type}</span>
                    ${warning?.locale `<span class="locale-tag">${warning.locale}</span>` : ''}
                    <strong>${warning.key}</strong>: ${warning.message}
                </div>
            `).join('')}
            ${report.warnings.length > 30 ? `<p><em>Affichage limité aux 30 premiers avertissements. Total: ${report.warnings.length}</em></p>` : ''}
        </div>
    </div>
    ` : ''}

    <div class="section">
        <h2>📈 Répartition des erreurs par type</h2>
        <table>
            <thead>
                <tr>
                    <th>Type d'erreur</th>
                    <th>Nombre</th>
                    <th>Pourcentage</th>
                </tr>
            </thead>
            <tbody>
                ${Object.entries(report.summary.errorsByType)
                  .sort(([,a], [,b]) => b - a)
                  .map(([type, count]) => {
                    const total = report.errors.length + report.warnings.length + report.info.length;
                    const percentage = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
                    return `
                      <tr>
                          <td><span class="error-type">${type}</span></td>
                          <td>${count}</td>
                          <td>${percentage}%</td>
                      </tr>
                    `;
                  }).join('')}
            </tbody>
        </table>
    </div>
</body>
</html>`;

    return html;
  }

  /**
   * Génère un rapport de complétude simple
   */
  static generateCompletenessReport(translationFiles: Record<string, TranslationFile>): LocaleStats[] {
    const stats: LocaleStats[] = [];

    for (const [locale, file] of Object.entries(translationFiles)) {
      const allKeys = this.getAllKeys(file);
      const translatedKeys = Array.from(allKeys).filter(key => {
        const value = this.getValueByKey(file, key);
        return value && value.trim() !== '';
      });

      const missingKeys = Array.from(allKeys).filter(key => {
        const value = this.getValueByKey(file, key);
        return !value || value.trim() === '';
      });

      stats.push({
        locale,
        totalKeys: allKeys.size,
        translatedKeys: translatedKeys.length,
        completeness: allKeys.size > 0 ? Math.round((translatedKeys.length / allKeys.size) * 100) : 0,
        missingKeys,
        interpolationIssues: [] // À implémenter si nécessaire
      });
    }

    return stats;
  }
}