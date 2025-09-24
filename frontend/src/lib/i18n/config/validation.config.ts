import { _ } from '$lib/i18n';
import { get } from 'svelte/store';
/**
 * Configuration pour la validation automatique des traductions
 * Définit les règles et seuils pour la validation CI/CD
 */

export interface ValidationConfig {
  /** Seuils de validation */
  thresholds: {
    /** Pourcentage minimum de complétude des traductions */
    minCompleteness: number;
    /** Nombre maximum de clés manquantes autorisées */
    maxMissingKeys: number;
    /** Nombre maximum de clés orphelines autorisées */
    maxOrphanedKeys: number;
    /** Temps maximum autorisé pour le chargement des traductions (ms) */
    maxLoadTime: number;
    /** Temps maximum autorisé pour le changement de langue (ms) */
    maxSwitchTime: number;
  };
  
  /** Configuration des rapports */
  reporting: {
    /** Formats de sortie supportés */
    outputFormats: ('json' | 'xml' | 'html' | 'csv')[];
    /** Répertoire de sortie des rapports */
    outputDir: string;
    /** Inclure les détails des erreurs dans les rapports */
    includeErrorDetails: boolean;
    /** Inclure les métriques de performance */
    includePerformanceMetrics: boolean;
  };
  
  /** Configuration de l'audit */
  audit: {
    /** Extensions de fichiers à scanner */
    fileExtensions: string[];
    /** Répertoires à exclure du scan */
    excludeDirectories: string[];
    /** Patterns de texte à ignorer */
    ignorePatterns: RegExp[];
    /** Taille minimum de texte à considérer */
    minTextLength: number;
    /** Échouer si du texte codé en dur est détecté */
    failOnHardcoded: boolean;
  };
  
  /** Configuration des tests */
  testing: {
    /** Timeout pour les tests de performance (ms) */
    performanceTimeout: number;
    /** Nombre d'itérations pour les tests de performance */
    performanceIterations: number;
    /** Seuil de régression de performance (%) */
    performanceRegressionThreshold: number;
  };
  
  /** Configuration CI/CD */
  ci: {
    /** Mode strict (échoue sur les warnings) */
    strictMode: boolean;
    /** Générer des artefacts de test */
    generateArtifacts: boolean;
    /** Envoyer des notifications */
    sendNotifications: boolean;
    /** Formats de rapport pour CI */
    ciReportFormats: ('junit' | 'json' | 'github')[];
  };
}

/**
 * Configuration par défaut pour la validation
 */
export const DEFAULT_VALIDATION_CONFIG: ValidationConfig = {
  thresholds: {
    minCompleteness: 95, // 95% minimum de traductions complètes
    maxMissingKeys: 5,   // Maximum 5 clés manquantes
    maxOrphanedKeys: 10, // Maximum 10 clés orphelines
    maxLoadTime: 100,    // 100ms maximum pour charger les traductions
    maxSwitchTime: 50    // 50ms maximum pour changer de langue
  },
  
  reporting: {
    outputFormats: ['json', 'html'],
    outputDir: 'reports',
    includeErrorDetails: true,
    includePerformanceMetrics: true
  },
  
  audit: {
    fileExtensions: ['.svelte', '.ts', '.js'],
    excludeDirectories: [
      'node_modules',
      '.svelte-kit',
      'build',
      'dist',
      'coverage',
      'test-results'
    ],
    ignorePatterns: [
      /^[A-Z_]+$/, // Constantes en majuscules
      /^\d+$/, // Nombres purs
      /^[a-z-]+$/, // Classes CSS ou identifiants
      /^https?:\/\//, // URLs
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/ // Emails
    ],
    minTextLength: 3,
    failOnHardcoded: false // Warning par défaut, pas d'échec
  },
  
  testing: {
    performanceTimeout: 5000,
    performanceIterations: 10,
    performanceRegressionThreshold: 20 // 20% de régression maximum
  },
  
  ci: {
    strictMode: false,
    generateArtifacts: true,
    sendNotifications: true,
    ciReportFormats: ['junit', 'json']
  }
};

/**
 * Configuration pour l'environnement de développement
 */
export const DEV_VALIDATION_CONFIG: ValidationConfig = {
  ...DEFAULT_VALIDATION_CONFIG,
  thresholds: {
    ...DEFAULT_VALIDATION_CONFIG.thresholds,
    minCompleteness: 80, // Plus permissif en dev
    maxMissingKeys: 20,
    maxOrphanedKeys: 50
  },
  audit: {
    ...DEFAULT_VALIDATION_CONFIG.audit,
    failOnHardcoded: false // Jamais d'échec en dev
  },
  ci: {
    ...DEFAULT_VALIDATION_CONFIG.ci,
    strictMode: false
  }
};

/**
 * Configuration pour l'environnement de production
 */
export const PROD_VALIDATION_CONFIG: ValidationConfig = {
  ...DEFAULT_VALIDATION_CONFIG,
  thresholds: {
    ...DEFAULT_VALIDATION_CONFIG.thresholds,
    minCompleteness: 100, // 100% requis en prod
    maxMissingKeys: 0,
    maxOrphanedKeys: 0
  },
  audit: {
    ...DEFAULT_VALIDATION_CONFIG.audit,
    failOnHardcoded: true // Échec si texte codé en dur en prod
  },
  ci: {
    ...DEFAULT_VALIDATION_CONFIG.ci,
    strictMode: true
  }
};

/**
 * Configuration pour les tests CI/CD
 */
export const CI_VALIDATION_CONFIG: ValidationConfig = {
  ...DEFAULT_VALIDATION_CONFIG,
  reporting: {
    ...DEFAULT_VALIDATION_CONFIG.reporting,
    outputFormats: ['json', 'xml'],
    includeErrorDetails: true,
    includePerformanceMetrics: true
  },
  ci: {
    ...DEFAULT_VALIDATION_CONFIG.ci,
    generateArtifacts: true,
    ciReportFormats: ['junit', 'json', 'github']
  }
};

/**
 * Obtient la configuration de validation selon l'environnement
 */
export function getValidationConfig(environment?: string): ValidationConfig {
  switch (environment?.toLowerCase()) {
    case 'development':
    case 'dev':
      return DEV_VALIDATION_CONFIG;
    case 'production':
    case 'prod':
      return PROD_VALIDATION_CONFIG;
    case 'ci':
    case 'test':
      return CI_VALIDATION_CONFIG;
    default:
      return DEFAULT_VALIDATION_CONFIG;
  }
}

/**
 * Valide la configuration de validation
 */
export function validateConfig(config: ValidationConfig): string[] {
  const errors: string[] = [];
  
  // Valider les seuils
  if (config.thresholds.minCompleteness < 0 || config.thresholds.minCompleteness > 100) {
    errors.push("Translation: domains.common.general.leSeuilDeComplTudeDoitTr");
  }
  
  if (config.thresholds.maxMissingKeys < 0) {
    errors.push("Translation: domains.common.general.leNombreMaximumDeClSManq");
  }
  
  if (config.thresholds.maxOrphanedKeys < 0) {
    errors.push("Translation: domains.common.general.leNombreMaximumDeClSOrph");
  }
  
  if (config.thresholds.maxLoadTime <= 0) {
    errors.push("Translation: domains.common.general.leTempsMaximumDeChargement");
  }
  
  if (config.thresholds.maxSwitchTime <= 0) {
    errors.push("Translation: domains.common.general.leTempsMaximumDeChangement");
  }
  
  // Valider les formats de rapport
  const validFormats = ['json', 'xml', 'html', 'csv'];
  config.reporting.outputFormats.forEach(format => {
    if (!validFormats.includes(format)) {
      errors.push(`Format de rapport invalide: ${format}`);
    }
  });
  
  // Valider les extensions de fichiers
  config.audit.fileExtensions.forEach(ext => {
    if (!ext.startsWith('.')) {
      errors.push(`Extension de fichier invalide: ${ext} (doit commencer par '.')`);
    }
  });
  
  return errors;
}