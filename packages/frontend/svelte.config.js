import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://svelte.dev/docs/kit/integrations
	// for more information about preprocessors
	preprocess: vitePreprocess(),

	kit: {
		// Configuration pour le mode CSR (Client-Side Rendering)
		adapter: adapter({
			pages: 'build',
			assets: 'build',
			fallback: 'index.html',
			precompress: true, // Enable gzip/brotli precompression
			strict: false // Permet les URLs propres sans hash dans l'URL
		}),
		paths: {
			base: '' // URLs propres : /page1, /page2 (pas de hash dans l'URL)
			// Note: paths.assets n'est pas utilisé car il nécessite une URL absolue
			// Le script prepare-versioned-deployment.js remplace les chemins après le build
		}
	}
};

export default config;
