/**
 * Types TypeScript pour le système de traduction i18n
 * Définit les interfaces pour les fichiers de traduction, contextes et configuration
 */

/**
 * Interface pour les métadonnées d'un fichier de traduction
 */
export interface TranslationFileMeta {
  version: string;
  lastUpdated: string;
  completeness: number;
  locale: string;
}

/**
 * Interface pour le contexte d'une clé de traduction
 * Fournit des informations sur l'utilisation et les contraintes
 */
export interface TranslationContext {
  /** Type d'élément UI où la traduction est utilisée */
  type: 'title' | 'action' | 'description' | 'error' | 'placeholder' | 'tooltip' | 'message' | 'label';
  /** Longueur maximale recommandée pour l'affichage */
  maxLength?: number;
  /** Composant où cette clé est utilisée */
  component?: string;
  /** Domaine métier associé */
  domain?: string;
  /** Description du contexte d'utilisation */
  description?: string;
  /** Contraintes d'affichage spécifiques */
  displayConstraints?: {
    /** Largeur maximale en pixels */
    maxWidth?: number;
    /** Nombre de lignes maximum */
    maxLines?: number;
    /** Indique si le texte peut être tronqué */
    truncatable?: boolean;
  };
  /** Variables d'interpolation utilisées */
  interpolations?: string[];
  /** Indique si la clé supporte la pluralisation */
  pluralizable?: boolean;
}

/**
 * Configuration d'une langue supportée
 */
export interface LocaleConfig {
  /** Code ISO de la langue (ex: 'fr', 'en') */
  code: string;
  /** Nom affiché de la langue */
  name: string;
  /** Emoji du drapeau pour l'affichage */
  flag: string;
  /** Langue de fallback si cette langue n'est pas disponible */
  fallback?: string;
  /** Indique si la langue s'écrit de droite à gauche */
  rtl?: boolean;
  /** Format de date par défaut pour cette langue */
  dateFormat?: string;
  /** Configuration de formatage des nombres */
  numberFormat?: Intl.NumberFormatOptions;
  /** Indique si cette langue est activée */
  enabled?: boolean;
}

/**
 * Registre des clés de traduction avec leurs métadonnées
 */
export interface TranslationKeyRegistry {
  [key: string]: {
    /** Contexte d'utilisation de la clé */
    context: TranslationContext;
    /** Liste des fichiers utilisant cette clé */
    usedIn: string[];
    /** Date de dernière mise à jour */
    lastUpdated: string;
    /** Traductions disponibles par langue */
    translations: Record<string, string>;
    /** Métadonnées additionnelles */
    metadata?: {
      /** Longueur maximale recommandée */
      maxLength?: number;
      /** Indique si la clé supporte la pluralisation */
      pluralizable?: boolean;
      /** Variables d'interpolation */
      interpolations?: string[];
      /** Description pour les traducteurs */
      description?: string;
      /** Exemples d'utilisation */
      examples?: string[];
    };
  };
}

/**
 * Structure des traductions communes (actions, états, formulaires)
 */
export interface CommonTranslations {
  /** Actions utilisateur (créer, modifier, supprimer, etc.) */
  actions: Record<string, string>;
  /** États de l'application (chargement, erreur, succès, etc.) */
  states: Record<string, string>;
  /** Éléments de formulaire (validation, labels, etc.) */
  forms: Record<string, string>;
  /** Messages système et notifications */
  messages: Record<string, string>;
}

/**
 * Structure des traductions de navigation
 */
export interface NavigationTranslations {
  /** Navigation principale */
  main: Record<string, string>;
  /** Breadcrumbs dynamiques */
  breadcrumbs: Record<string, string>;
  /** Menus contextuels */
  contextual?: Record<string, string>;
}

/**
 * Structure des traductions par domaine métier
 */
export interface DomainTranslations {
  /** Traductions pour les Business Plans */
  businessPlan?: {
    title: string;
    create: string;
    fields: Record<string, string>;
    tabs: Record<string, string>;
    actions?: Record<string, string>;
  };
  /** Traductions pour l'analyse SWOT */
  swot?: {
    title: string;
    categories: Record<string, string>;
    fields: Record<string, string>;
    actions?: Record<string, string>;
  };
  /** Traductions pour CVP */
  cvp?: {
    title: string;
    sections: Record<string, string>;
    fields: Record<string, string>;
    actions?: Record<string, string>;
  };
  /** Traductions pour Solution Matrix */
  solutionMatrix?: {
    title: string;
    elements: Record<string, string>;
    fields: Record<string, string>;
    actions?: Record<string, string>;
  };
  /** Traductions pour Customer References */
  customerReferences?: {
    title: string;
    fields: Record<string, string>;
    actions?: Record<string, string>;
  };
  /** Traductions pour APN Designations */
  apnDesignations?: {
    title: string;
    fields: Record<string, string>;
    actions?: Record<string, string>;
  };
}

/**
 * Structure complète d'un fichier de traduction
 */
export interface TranslationFile {
  /** Métadonnées du fichier */
  meta: TranslationFileMeta;
  /** Traductions communes */
  common: CommonTranslations;
  /** Traductions de navigation */
  navigation: NavigationTranslations;
  /** Traductions par domaine métier */
  domains: DomainTranslations;
  /** Sections additionnelles extensibles */
  [key: string]: any;
}

/**
 * Configuration globale du système i18n
 */
export interface I18nConfig {
  /** Langues supportées */
  supportedLocales: LocaleConfig[];
  /** Langue par défaut */
  defaultLocale: string;
  /** Langue de fallback */
  fallbackLocale: string;
  /** Détection automatique de la langue */
  autoDetect: boolean;
  /** Persistance de la langue sélectionnée */
  persistLocale: boolean;
  /** Clé de stockage dans localStorage */
  storageKey: string;
  /** Mode de développement (affichage des clés manquantes) */
  devMode: boolean;
}

/**
 * Erreur de traduction avec contexte
 */
export interface TranslationError {
  /** Type d'erreur */
  type: 'missing_key' | 'missing_translation' | 'interpolation_error' | 'file_load_error';
  /** Clé de traduction concernée */
  key: string;
  /** Langue concernée */
  locale?: string;
  /** Message d'erreur */
  message: string;
  /** Contexte additionnel */
  context?: any;
  /** Timestamp de l'erreur */
  timestamp: string;
}

/**
 * Statistiques d'utilisation des traductions
 */
export interface TranslationStats {
  /** Nombre total de clés */
  totalKeys: number;
  /** Nombre de clés traduites par langue */
  translatedKeys: Record<string, number>;
  /** Pourcentage de complétude par langue */
  completeness: Record<string, number>;
  /** Clés manquantes par langue */
  missingKeys: Record<string, string[]>;
  /** Clés orphelines (non utilisées) */
  orphanedKeys: string[];
  /** Date de dernière analyse */
  lastAnalysis: string;
}