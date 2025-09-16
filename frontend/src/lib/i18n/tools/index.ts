/**
 * Export de tous les outils d'audit et validation i18n
 */

export { TranslationAuditor } from './audit';
export type { HardcodedText, AuditReport } from './audit';

export { TranslationValidator } from './validate';
export type { ValidationError, ValidationReport, LocaleStats } from './validate';

export { TranslationManager } from './translation-manager';
export type { 
  GenerateKeysOptions, 
  GenerateKeysResult, 
  TranslationTemplate 
} from './translation-manager';

export { TranslationExtractor } from './extract';
export type { 
  ExtractionOptions, 
  ExtractionResult, 
  ExtractedKey 
} from './extract';