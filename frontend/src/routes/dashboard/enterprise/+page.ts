/**
 * Page load function for enterprise route
 * Ensures navigation domain is loaded before page renders
 */

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ url }) => {
  // Note: Lazy loading removed in simplified i18n system
  // All translations are loaded at startup
  
  return {};
};