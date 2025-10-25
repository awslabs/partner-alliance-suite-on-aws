import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [sveltekit()],
	css: {
		postcss: './postcss.config.cjs'
	},
	build: {
		// Force CSS injection in HTML for CSR mode
		cssCodeSplit: false,
		rollupOptions: {
			output: {
				// Ensure CSS is always linked in HTML
				manualChunks: undefined,
				assetFileNames: (assetInfo) => {
					if (assetInfo.name && assetInfo.name.endsWith('.css')) {
						return '_app/immutable/assets/[name]-[hash][extname]';
					}
					return '_app/immutable/assets/[name]-[hash][extname]';
				}
			}
		}
	}
});
