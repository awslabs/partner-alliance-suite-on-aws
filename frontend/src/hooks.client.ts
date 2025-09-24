import { initializeI18nRobust } from '$lib/i18n';
import type { HandleClientError } from '@sveltejs/kit';
import { _ } from '$lib/i18n';
import { get } from 'svelte/store';

// Fonction d'initialisation côté client
export async function init() {
  if (typeof window !== 'undefined') {
    try {
      await initializeI18nRobust({
        // Configuration personnalisée pour l'initialisation
        essentialKeys: [
          'common.actions.save',
          'common.actions.cancel',
          'common.actions.back',
          'common.states.loading',
          'common.states.error',
          'common.messages.errorGeneric',
          'navigation.main.dashboard'
        ],
        initTimeout: 15000, // 15 secondes pour l'environnement de production
        preloadTimeout: 8000, // 8 secondes pour le préchargement
        maxRetries: 3,
        strictValidation: false // Mode permissif pour éviter les blocages
      });
    } catch (error) {
      console.error('❌ Échec critique de l\'initialisation i18n:', error);
      // L'application continuera en mode fallback
    }
  }
}

// Gestionnaire d'erreurs côté client
export const handleError: HandleClientError = ({ error, event }) => {
  console.error('❌ Erreur côté client:', error);
  
  // Log des détails de l'événement pour le debugging
  if (event) {
    console.error('📍 Détails de l\'événement:', {
      url: event.url?.toString(),
      route: event.route?.id
    });
  }

  // Retourner un message d'erreur utilisateur-friendly
  return {
    message: "Translation: domains.common.general.uneErreurInattendueSEstPr",
    errorId: Date.now().toString()
  };
};