import { initI18n } from '$lib/i18n';

// Initialisation de l'i18n côté client
if (typeof window !== 'undefined') {
  initI18n();
}