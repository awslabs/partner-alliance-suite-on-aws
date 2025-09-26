import { initUltraSimpleI18n } from '$lib/i18n/ultra-simple';
import type { HandleClientError } from '@sveltejs/kit';

// Initialisation immédiate côté client
if (typeof window !== 'undefined') {
  try {
    initUltraSimpleI18n();
    console.log('✅ i18n ultra-simple initialisé côté client');
  } catch (error) {
    console.error('❌ Erreur initialisation i18n:', error);
  }
}

// Export de la fonction init pour SvelteKit (même si elle ne fait rien)
export function init() {
  // L'initialisation a déjà été faite ci-dessus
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

  // Retourner un message d'erreur simple
  return {
    message: "Une erreur inattendue s'est produite",
    errorId: Date.now().toString()
  };
};