/**
 * Types pour le système de gestion des traductions i18n
 */

export interface TranslationFile {
  [key: string]: string | TranslationFile;
}

export interface DomainTranslations {
  [domain: string]: TranslationFile;
}

export interface LanguageTranslations {
  [language: string]: DomainTranslations;
}

export interface TranslationKey {
  path: string;           // "domains.customerReferences.card.title"
  domain: string;         // "customerReferences"
  section: string[];      // ["card", "title"]
  fullPath: string[];     // ["domains", "customerReferences", "card", "title"]
}

export interface MissingTranslation {
  key: string;
  file: string;
  line: number;
  context: string;
}

export interface HardcodedText {
  text: string;
  file: string;
  line: number;
  context: string;
  isUserFacing: boolean;
}

export interface CoverageReport {
  domains: {
    [domain: string]: {
      [language: string]: {
        totalKeys: number;
        missingKeys: string[];
        completionPercentage: number;
      };
    };
  };
  summary: {
    totalDomains: number;
    totalLanguages: number;
    overallCompletion: number;
  };
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  type: 'syntax' | 'encoding' | 'structure' | 'key-format';
  message: string;
  file?: string;
  line?: number;
  details?: any;
}

export interface ValidationWarning {
  type: 'missing-key' | 'unused-key' | 'inconsistent-structure';
  message: string;
  file?: string;
  suggestion?: string;
}

export interface BackupInfo {
  id: string;
  timestamp: Date;
  operation: string;
  files: string[];
}

export interface TranslationMetadata {
  domain: string;
  version: string;
  lastUpdated: string;
  maintainer: string;
}

export interface DomainExportOptions {
  customTitle?: string;
  includeMetadata?: boolean;
  format?: 'json' | 'csv' | 'xlsx';
}