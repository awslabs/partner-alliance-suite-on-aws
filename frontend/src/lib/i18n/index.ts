/**
 * Point d'entrée principal du système i18n ultra-simple
 * Architecture simplifiée avec assemblage automatique
 */

// Re-export du système ultra-simple
export * from './ultra-simple';

// Exports principaux de svelte-i18n pour compatibilité
export { _, t, locale } from 'svelte-i18n';

// Note: translate function is exported from ultra-simple.ts, not as alias of _

// Types des traductions modulaires
export type {
  TranslationFile,
  DomainTranslations,
  LanguageTranslations
} from './locales';