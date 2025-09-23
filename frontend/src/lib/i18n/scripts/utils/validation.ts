import type { 
  TranslationFile, 
  LanguageTranslations, 
  ValidationResult, 
  ValidationError, 
  ValidationWarning 
} from '../../types/translation-types';

/**
 * Utilitaire de validation pour les fichiers de traduction
 * Valide la syntaxe JSON, l'encodage UTF-8 et la cohérence des structures
 */
export class TranslationValidator {

  /**
   * Valide la syntaxe JSON d'un contenu
   */
  validateJsonSyntax(content: string): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    try {
      const parsed = JSON.parse(content);
      
      // Vérifier que c'est un objet
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        errors.push({
          type: 'structure',
          message: 'Le fichier JSON doit contenir un objet racine'
        });
      }

    } catch (error: any) {
      errors.push({
        type: 'syntax',
        message: `Erreur de syntaxe JSON: ${error.message}`,
        line: this.extractLineNumberFromError(error.message)
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Valide le format d'une clé de traduction
   */
  validateKeyFormat(keyPath: string): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    if (!keyPath || typeof keyPath !== 'string') {
      errors.push({
        type: 'key-format',
        message: 'La clé doit être une chaîne non vide'
      });
      return { isValid: false, errors, warnings };
    }

    // Vérifier le format général
    const keyRegex = /^domains\.[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*)+$/;
    if (!keyRegex.test(keyPath)) {
      errors.push({
        type: 'key-format',
        message: `Format de clé invalide. Attendu: domains.domain.section[.subsection...]. Reçu: ${keyPath}`
      });
    }

    // Vérifier les caractères interdits
    const forbiddenChars = /[\/\\<>:"|?*\s]/;
    if (forbiddenChars.test(keyPath)) {
      errors.push({
        type: 'key-format',
        message: `La clé contient des caractères interdits: ${keyPath}`
      });
    }

    // Vérifier la longueur
    if (keyPath.length > 200) {
      errors.push({
        type: 'key-format',
        message: `La clé est trop longue (max 200 caractères): ${keyPath}`
      });
    }

    // Avertissements pour les bonnes pratiques
    if (keyPath.includes('..')) {
      warnings.push({
        type: 'inconsistent-structure',
        message: `Points doubles détectés dans la clé: ${keyPath}`,
        suggestion: 'Éviter les points doubles dans les clés'
      });
    }

    const parts = keyPath.split('.');
    if (parts.length > 8) {
      warnings.push({
        type: 'inconsistent-structure',
        message: `Clé très profonde (${parts.length} niveaux): ${keyPath}`,
        suggestion: 'Considérer une structure plus plate'
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Valide la structure d'un objet de traduction
   */
  validateTranslationStructure(translations: TranslationFile): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    try {
      this.validateObjectStructure(translations, '', errors, warnings);
    } catch (error: any) {
      errors.push({
        type: 'structure',
        message: `Erreur de validation de structure: ${error.message}`
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Valide la cohérence entre toutes les langues
   */
  validateLanguageConsistency(allLanguages: LanguageTranslations): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    const languages = Object.keys(allLanguages);
    if (languages.length < 2) {
      warnings.push({
        type: 'inconsistent-structure',
        message: 'Moins de 2 langues détectées',
        suggestion: 'Ajouter au moins une langue de référence et une traduction'
      });
      return { isValid: true, errors, warnings };
    }

    // Récupérer tous les domaines de toutes les langues
    const allDomains = new Set<string>();
    languages.forEach(lang => {
      Object.keys(allLanguages[lang] || {}).forEach(domain => {
        allDomains.add(domain);
      });
    });

    // Vérifier la cohérence pour chaque domaine
    allDomains.forEach(domain => {
      const domainKeys: Record<string, string[]> = {};
      
      // Collecter les clés pour chaque langue
      languages.forEach(lang => {
        const domainTranslations = allLanguages[lang]?.[domain];
        if (domainTranslations) {
          domainKeys[lang] = this.getAllKeysFromObject(domainTranslations);
        } else {
          domainKeys[lang] = [];
        }
      });

      // Comparer les clés entre langues
      const referenceLang = languages[0];
      const referenceKeys = new Set(domainKeys[referenceLang]);

      languages.slice(1).forEach(lang => {
        const langKeys = new Set(domainKeys[lang]);

        // Clés manquantes dans cette langue
        referenceKeys.forEach(key => {
          if (!langKeys.has(key)) {
            warnings.push({
              type: 'missing-key',
              message: `Clé manquante dans ${lang} pour le domaine ${domain}: ${key}`,
              suggestion: `Ajouter la traduction pour ${key} en ${lang}`
            });
          }
        });

        // Clés supplémentaires dans cette langue
        langKeys.forEach(key => {
          if (!referenceKeys.has(key)) {
            warnings.push({
              type: 'unused-key',
              message: `Clé supplémentaire dans ${lang} pour le domaine ${domain}: ${key}`,
              suggestion: `Vérifier si ${key} doit être ajouté aux autres langues ou supprimé`
            });
          }
        });
      });
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Détecte les problèmes d'encodage UTF-8
   */
  detectEncodingIssues(content: string): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    try {
      // Vérifier que le contenu peut être encodé/décodé en UTF-8
      const buffer = Buffer.from(content, 'utf-8');
      const decoded = buffer.toString('utf-8');

      if (decoded !== content) {
        errors.push({
          type: 'encoding',
          message: 'Problème d\'encodage UTF-8 détecté'
        });
      }

      // Détecter les caractères de remplacement UTF-8
      if (content.includes('\uFFFD')) {
        errors.push({
          type: 'encoding',
          message: 'Caractères de remplacement UTF-8 détectés (�)'
        });
      }

      // Détecter les séquences d'échappement incorrectes
      const invalidEscapes = /\\u[0-9a-fA-F]{0,3}(?![0-9a-fA-F])/g;
      const matches = content.match(invalidEscapes);
      if (matches) {
        warnings.push({
          type: 'inconsistent-structure',
          message: `Séquences d'échappement Unicode incomplètes détectées: ${matches.join(', ')}`,
          suggestion: 'Vérifier les caractères spéciaux et leur échappement'
        });
      }

    } catch (error: any) {
      errors.push({
        type: 'encoding',
        message: `Erreur d'encodage: ${error.message}`
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Valide qu'une valeur de traduction est acceptable
   */
  validateTranslationValue(value: string, key?: string): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    if (typeof value !== 'string') {
      errors.push({
        type: 'structure',
        message: `La valeur de traduction doit être une chaîne${key ? ` pour la clé ${key}` : ''}`
      });
      return { isValid: false, errors, warnings };
    }

    // Vérifier que la valeur n'est pas vide
    if (value.trim().length === 0) {
      warnings.push({
        type: 'missing-key',
        message: `Valeur de traduction vide${key ? ` pour la clé ${key}` : ''}`,
        suggestion: 'Ajouter une traduction ou supprimer la clé'
      });
    }

    // Vérifier la longueur raisonnable
    if (value.length > 1000) {
      warnings.push({
        type: 'inconsistent-structure',
        message: `Traduction très longue (${value.length} caractères)${key ? ` pour la clé ${key}` : ''}`,
        suggestion: 'Considérer diviser en plusieurs clés plus courtes'
      });
    }

    // Détecter les placeholders non fermés
    const unclosedPlaceholders = /\{[^}]*$/g;
    if (unclosedPlaceholders.test(value)) {
      warnings.push({
        type: 'inconsistent-structure',
        message: `Placeholder potentiellement non fermé${key ? ` dans la clé ${key}` : ''}: ${value}`,
        suggestion: 'Vérifier les accolades dans la traduction'
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  // Méthodes privées

  private validateObjectStructure(
    obj: any, 
    path: string, 
    errors: ValidationError[], 
    warnings: ValidationWarning[],
    depth: number = 0
  ): void {
    if (depth > 10) {
      errors.push({
        type: 'structure',
        message: `Structure trop profonde (max 10 niveaux) au chemin: ${path}`
      });
      return;
    }

    if (typeof obj !== 'object' || obj === null) {
      return;
    }

    Object.entries(obj).forEach(([key, value]) => {
      const currentPath = path ? `${path}.${key}` : key;

      // Valider le nom de la clé (permettre _metadata et autres clés avec underscore)
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)) {
        errors.push({
          type: 'key-format',
          message: `Nom de clé invalide au chemin ${currentPath}: ${key}`
        });
      }

      if (typeof value === 'string') {
        const validation = this.validateTranslationValue(value, currentPath);
        errors.push(...validation.errors);
        warnings.push(...validation.warnings);
      } else if (typeof value === 'object' && value !== null) {
        this.validateObjectStructure(value, currentPath, errors, warnings, depth + 1);
      } else {
        errors.push({
          type: 'structure',
          message: `Type de valeur invalide au chemin ${currentPath}: ${typeof value}`
        });
      }
    });
  }

  private getAllKeysFromObject(obj: TranslationFile, prefix: string = ''): string[] {
    const keys: string[] = [];
    
    Object.entries(obj).forEach(([key, value]) => {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      
      if (typeof value === 'string') {
        keys.push(fullKey);
      } else if (typeof value === 'object' && value !== null) {
        keys.push(...this.getAllKeysFromObject(value, fullKey));
      }
    });
    
    return keys;
  }

  private extractLineNumberFromError(errorMessage: string): number | undefined {
    const lineMatch = errorMessage.match(/line (\d+)/i);
    return lineMatch ? parseInt(lineMatch[1], 10) : undefined;
  }
}