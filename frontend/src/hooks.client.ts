import { initializeI18nRobust } from '$lib/i18n';

// Initialisation robuste de l'i18n côté client
if (typeof window !== 'undefined') {
  initializeI18nRobust({
    // Configuration personnalisée pour l'initialisation
    essentialKeys: [
      'common.actions.save',
      'common.actions.cancel',
      'common.actions.back',
      'common.states.loading',
      'common.states.error',
      'common.messages.errorGeneric',
      'navigation.main.dashboard',
      'navigation.breadcrumbs.home'
    ],
    initTimeout: 15000, // 15 secondes pour l'environnement de production
    preloadTimeout: 8000, // 8 secondes pour le préchargement
    maxRetries: 3,
    strictValidation: false // Mode permissif pour éviter les blocages
  }).catch(error => {
    console.error('❌ Échec critique de l\'initialisation i18n:', error);
    // L'application continuera en mode fallback
  });
}