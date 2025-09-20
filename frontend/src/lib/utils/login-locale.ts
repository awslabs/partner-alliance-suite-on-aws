/**
 * Utilitaires pour la gestion de la langue sur la page de login
 * Assure une cohérence linguistique dès l'affichage de la page de connexion
 */

import { detectPreferredLocale, I18N_CONFIG } from '$lib/i18n/config';
import { languagePreferenceService } from '$lib/i18n/services/language-preference.service';
import { setLocale, getCurrentLocale } from '$lib/i18n';

/**
 * Initialise et synchronise la langue pour la page de login
 * Évite les doubles redirections en appliquant la bonne langue dès le début
 */
export async function initializeLoginLocale(): Promise<string> {
  if (typeof window === 'undefined') {
    return I18N_CONFIG.defaultLocale;
  }

  try {
    console.log('🌐 Initialisation de la langue pour la page de login...');

    // 1. Détecter la langue préférée (localStorage > navigateur > défaut)
    const preferredLocale = detectPreferredLocale();
    console.log(`📍 Langue préférée détectée: ${preferredLocale}`);

    // 2. Obtenir la langue actuelle
    const currentLocale = getCurrentLocale();
    console.log(`📍 Langue actuelle: ${currentLocale}`);

    // 3. Si les langues sont différentes, appliquer la langue préférée
    if (preferredLocale !== currentLocale) {
      console.log(`🔄 Changement de langue: ${currentLocale} → ${preferredLocale}`);
      
      // Initialiser le service de préférences si nécessaire
      await languagePreferenceService.initialize();
      
      // Appliquer la langue préférée
      await languagePreferenceService.changeLanguage(preferredLocale, true, 'system');
      
      console.log(`✅ Langue appliquée avec succès: ${preferredLocale}`);
      return preferredLocale;
    }

    console.log(`✅ Langue déjà correcte: ${currentLocale}`);
    return currentLocale;

  } catch (error) {
    console.error('❌ Erreur lors de l\'initialisation de la langue pour la page de login:', error);
    
    // En cas d'erreur, utiliser la langue par défaut
    const fallbackLocale = I18N_CONFIG.defaultLocale;
    
    try {
      await setLocale(fallbackLocale);
      console.log(`🆘 Langue de fallback appliquée: ${fallbackLocale}`);
    } catch (fallbackError) {
      console.error('❌ Erreur lors de l\'application de la langue de fallback:', fallbackError);
    }
    
    return fallbackLocale;
  }
}

/**
 * Vérifie si la langue est persistée dans le localStorage
 */
export function getPersistedLocale(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const stored = localStorage.getItem(I18N_CONFIG.storageKey);
    
    if (!stored) {
      return null;
    }

    // Support de l'ancien format (string simple)
    if (typeof stored === 'string' && !stored.startsWith('{')) {
      return stored;
    }

    // Nouveau format (objet JSON)
    const preference = JSON.parse(stored);
    return preference.locale || null;

  } catch (error) {
    console.warn('⚠️ Erreur lors de la lecture de la langue persistée:', error);
    return null;
  }
}

/**
 * Persiste la langue dans le localStorage
 */
export function persistLocale(locale: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const preference = {
      locale,
      timestamp: new Date().toISOString(),
      source: 'user',
      persistent: true
    };

    localStorage.setItem(I18N_CONFIG.storageKey, JSON.stringify(preference));
    console.log(`💾 Langue persistée: ${locale}`);

  } catch (error) {
    console.warn('⚠️ Erreur lors de la persistance de la langue:', error);
  }
}

/**
 * Efface la langue persistée
 */
export function clearPersistedLocale(): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.removeItem(I18N_CONFIG.storageKey);
    console.log('🗑️ Langue persistée effacée');
  } catch (error) {
    console.warn('⚠️ Erreur lors de l\'effacement de la langue persistée:', error);
  }
}

/**
 * Obtient des informations de debug sur la langue
 */
export function getLocaleDebugInfo(): {
  current: string;
  persisted: string | null;
  browser: string[];
  preferred: string;
  config: {
    default: string;
    fallback: string;
    autoDetect: boolean;
    persistLocale: boolean;
  };
} {
  const browserLanguages = typeof navigator !== 'undefined' 
    ? (navigator.languages || [navigator.language])
    : [];

  return {
    current: getCurrentLocale(),
    persisted: getPersistedLocale(),
    browser: browserLanguages,
    preferred: detectPreferredLocale(),
    config: {
      default: I18N_CONFIG.defaultLocale,
      fallback: I18N_CONFIG.fallbackLocale,
      autoDetect: I18N_CONFIG.autoDetect,
      persistLocale: I18N_CONFIG.persistLocale
    }
  };
}