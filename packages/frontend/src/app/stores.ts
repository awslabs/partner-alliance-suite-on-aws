import { writable } from 'svelte/store';
// import { browser } from '$app/environment'; // TODO: Add proper SvelteKit setup

// Fonction helper pour créer une URL sûre
function createSafeUrl(url: string): any {
  if (typeof URL !== 'undefined') {
    try {
      return new URL(url);
    } catch (error) {
      // Fallback si URL constructor échoue
    }
  }

  // Fallback pour l'environnement serveur/test
  return {
    href: url,
    origin: 'http://localhost',
    pathname: '/',
    search: '',
    searchParams: {
      get: () => null,
      set: () => { },
      delete: () => { },
      has: () => false,
      forEach: () => { },
      toString: () => ''
    },
    hash: ''
  };
}

export const page = writable({
  url: createSafeUrl('http://localhost/'),
  params: {},
  route: { id: '/' },
  status: 200,
  error: null,
  data: {},
  form: null
});

export const navigating = writable(null);
export const updated = writable(false);