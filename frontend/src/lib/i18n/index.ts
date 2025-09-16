import { init, register, locale, waitLocale } from 'svelte-i18n';

// Vérifier si on est côté client
const isBrowser = typeof window !== 'undefined';

// Enregistrement des locales
register('fr', () => import('./locales/fr.json'));
register('en', () => import('./locales/en.json'));

// Configuration initiale
init({
  fallbackLocale: 'fr',
  initialLocale: isBrowser ? window.navigator.language.split('-')[0] : 'fr',
});

// Fonction d'initialisation pour SvelteKit
export async function initI18n() {
  if (isBrowser) {
    // Récupérer la locale depuis localStorage ou navigateur
    const savedLocale = localStorage.getItem('locale') || 
                       window.navigator.language.split('-')[0];
    
    if (['fr', 'en'].includes(savedLocale)) {
      locale.set(savedLocale);
    }
  }
  
  // Attendre que la locale soit chargée
  await waitLocale();
}

// Fonction pour changer de langue
export function setLocale(newLocale: string) {
  if (['fr', 'en'].includes(newLocale)) {
    locale.set(newLocale);
    if (isBrowser) {
      localStorage.setItem('locale', newLocale);
    }
  }
}

// Export des stores et fonctions utiles
export { _, locale, t } from 'svelte-i18n';