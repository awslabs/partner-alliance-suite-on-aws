/**
 * Page load function for enterprise route
 * Ensures navigation domain is loaded before page renders
 */

import { loadTranslationsForRoute } from '$lib/i18n/lazy-loader';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ url }) => {
  // Ensure navigation and enterprise domains are loaded
  await loadTranslationsForRoute(url.pathname);
  
  return {};
};