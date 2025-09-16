/**
 * Types pour les métadonnées de traduction
 * Définit la structure des métadonnées associées aux clés de traduction
 */

export interface TranslationKeyMetadata {
  /** Type de l'élément traduit */
  type: TranslationKeyType;
  
  /** Description du contexte d'utilisation */
  context: string;
  
  /** Longueur maximale recommandée pour l'interface utilisateur */
  maxLength?: number;
  
  /** Contextes d'usage de cette clé */
  usage: TranslationUsageContext[];
  
  /** Paramètres d'interpolation utilisés dans cette clé */
  interpolations: string[];
  
  /** Contraintes spécifiques à cette clé */
  constraints: TranslationConstraints;
  
  /** Exemples de traductions dans différentes langues */
  examples: string[];
}

export type TranslationKeyType = 
  | 'action'              // Boutons d'action, verbes
  | 'state'               // États du système
  | 'validation'          // Messages de validation
  | 'confirmation'        // Messages de confirmation
  | 'navigation'          // Éléments de navigation
  | 'title'               // Titres de pages/sections
  | 'field-label'         // Labels de champs de formulaire
  | 'success-message'     // Messages de succès
  | 'error-message'       // Messages d'erreur
  | 'category'            // Catégories métier
  | 'methodology-term'    // Termes méthodologiques
  | 'designation-level'   // Niveaux de désignation
  | 'description'         // Descriptions longues
  | 'placeholder'         // Textes d'aide dans les champs
  | 'tooltip'             // Textes d'info-bulle
  | 'badge'               // Badges et indicateurs de statut
  | 'menu-item';          // Éléments de menu

export type TranslationUsageContext = 
  | 'buttons'             // Boutons d'interface
  | 'tooltips'            // Info-bulles
  | 'menu-items'          // Éléments de menu
  | 'form-labels'         // Labels de formulaire
  | 'form-validation'     // Messages de validation
  | 'error-messages'      // Messages d'erreur
  | 'notifications'       // Notifications/toasts
  | 'alerts'              // Alertes système
  | 'confirmation-dialogs' // Boîtes de confirmation
  | 'modals'              // Fenêtres modales
  | 'page-titles'         // Titres de page
  | 'headers'             // En-têtes de section
  | 'navigation'          // Navigation principale
  | 'breadcrumbs'         // Fil d'Ariane
  | 'table-headers'       // En-têtes de tableau
  | 'loading-indicators'  // Indicateurs de chargement
  | 'spinners'            // Animations de chargement
  | 'placeholders'        // Textes de substitution
  | 'section-headers'     // Titres de section
  | 'tabs'                // Onglets
  | 'badges'              // Badges de statut
  | 'status-indicators'   // Indicateurs de statut
  | 'filters'             // Filtres et recherche
  | 'context-menus'       // Menus contextuels
  | 'toasts';             // Notifications toast

export interface TranslationConstraints {
  /** Contraintes d'interface utilisateur */
  ui?: string;
  
  /** Contraintes d'accessibilité */
  accessibility?: string;
  
  /** Contraintes de ton et style */
  tone?: string;
  
  /** Contraintes métier */
  business?: string;
  
  /** Contraintes de traduction */
  translation?: string;
  
  /** Contraintes SEO */
  seo?: string;
  
  /** Contraintes de contexte */
  context?: string;
  
  /** Description des interpolations */
  interpolation?: string;
}

export interface ContextualGuideline {
  /** Description du type de contenu */
  description: string;
  
  /** Règles de nommage */
  naming: string;
  
  /** Longueur maximale recommandée */
  maxLength: number;
  
  /** Ton recommandé */
  tone: string;
}

export interface InterpolationPattern {
  /** Description du paramètre */
  description: string;
  
  /** Type de données */
  type: 'string' | 'number' | 'date' | 'boolean';
  
  /** Exemples d'usage */
  examples: string[];
}

export interface TranslationGuideline {
  /** Description de la directive */
  description: string;
  
  /** Règles spécifiques */
  rules: string[];
}

export interface TranslationMetadata {
  /** Métadonnées générales */
  meta: {
    version: string;
    description: string;
    lastUpdated: string;
    maintainer: string;
  };
  
  /** Métadonnées par clé de traduction */
  keyMetadata: Record<string, TranslationKeyMetadata>;
  
  /** Directives contextuelles par type */
  contextualGuidelines: Record<string, ContextualGuideline>;
  
  /** Patterns d'interpolation */
  interpolationPatterns: Record<string, InterpolationPattern>;
  
  /** Directives générales de traduction */
  translationGuidelines: Record<string, TranslationGuideline>;
}

/**
 * Interface pour la validation des clés de traduction
 */
export interface TranslationKeyValidation {
  /** Clé de traduction */
  key: string;
  
  /** Valeur traduite */
  value: string;
  
  /** Langue */
  locale: string;
  
  /** Métadonnées associées */
  metadata?: TranslationKeyMetadata;
  
  /** Erreurs de validation */
  errors: TranslationValidationError[];
  
  /** Avertissements */
  warnings: TranslationValidationWarning[];
}

export interface TranslationValidationError {
  /** Type d'erreur */
  type: 'missing-key' | 'missing-translation' | 'invalid-interpolation' | 'length-exceeded' | 'invalid-format';
  
  /** Message d'erreur */
  message: string;
  
  /** Valeur attendue */
  expected?: string;
  
  /** Valeur actuelle */
  actual?: string;
}

export interface TranslationValidationWarning {
  /** Type d'avertissement */
  type: 'length-warning' | 'tone-mismatch' | 'consistency-issue' | 'accessibility-concern';
  
  /** Message d'avertissement */
  message: string;
  
  /** Suggestion d'amélioration */
  suggestion?: string;
}

/**
 * Interface pour le contexte de traduction
 */
export interface TranslationContext {
  /** Clé de traduction */
  key: string;
  
  /** Paramètres d'interpolation */
  params?: Record<string, any>;
  
  /** Langue cible */
  locale?: string;
  
  /** Contexte d'usage */
  usage?: TranslationUsageContext;
  
  /** Métadonnées de contexte */
  metadata?: Partial<TranslationKeyMetadata>;
}

/**
 * Utilitaires pour la gestion des métadonnées
 */
export class TranslationMetadataUtils {
  /**
   * Valide une clé de traduction selon ses métadonnées
   */
  static validateTranslationKey(
    key: string, 
    value: string, 
    locale: string, 
    metadata?: TranslationKeyMetadata
  ): TranslationKeyValidation {
    const errors: TranslationValidationError[] = [];
    const warnings: TranslationValidationWarning[] = [];
    
    if (metadata) {
      // Validation de la longueur
      if (metadata.maxLength && value.length > metadata.maxLength) {
        errors.push({
          type: 'length-exceeded',
          message: `La traduction dépasse la longueur maximale de ${metadata.maxLength} caractères`,
          expected: `<= ${metadata.maxLength} caractères`,
          actual: `${value.length} caractères`
        });
      }
      
      // Avertissement de longueur
      if (metadata.maxLength && value.length > metadata.maxLength * 0.8) {
        warnings.push({
          type: 'length-warning',
          message: `La traduction approche de la longueur maximale`,
          suggestion: `Considérer une version plus courte (${value.length}/${metadata.maxLength} caractères)`
        });
      }
      
      // Validation des interpolations
      const interpolationRegex = /\{(\w+)\}/g;
      const foundInterpolations = [...value.matchAll(interpolationRegex)].map(match => match[1]);
      const missingInterpolations = metadata.interpolations.filter(
        param => !foundInterpolations.includes(param)
      );
      const extraInterpolations = foundInterpolations.filter(
        param => !metadata.interpolations.includes(param)
      );
      
      if (missingInterpolations.length > 0) {
        errors.push({
          type: 'invalid-interpolation',
          message: `Paramètres d'interpolation manquants: ${missingInterpolations.join(', ')}`,
          expected: metadata.interpolations.join(', '),
          actual: foundInterpolations.join(', ')
        });
      }
      
      if (extraInterpolations.length > 0) {
        errors.push({
          type: 'invalid-interpolation',
          message: `Paramètres d'interpolation non attendus: ${extraInterpolations.join(', ')}`,
          expected: metadata.interpolations.join(', '),
          actual: foundInterpolations.join(', ')
        });
      }
    }
    
    return {
      key,
      value,
      locale,
      metadata,
      errors,
      warnings
    };
  }
  
  /**
   * Obtient les métadonnées pour une clé de traduction
   */
  static getKeyMetadata(key: string, metadata: TranslationMetadata): TranslationKeyMetadata | undefined {
    return metadata.keyMetadata[key];
  }
  
  /**
   * Génère une suggestion de clé de traduction basée sur le contexte
   */
  static suggestTranslationKey(
    domain: string, 
    type: TranslationKeyType, 
    context: string
  ): string {
    const normalizedContext = context
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 20);
    
    return `domains.${domain}.${type}s.${normalizedContext}`;
  }
}