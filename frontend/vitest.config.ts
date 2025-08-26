import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';
import path from 'path';

export default defineConfig({
  plugins: [
    sveltekit()
  ],
  resolve: {
    alias: {
      '$lib': path.resolve('./src/lib'),
      '$app': path.resolve('./src/app')
    }
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts', './src/test/svelte-setup.ts'],
    environmentOptions: {
      jsdom: {
        resources: 'usable'
      }
    },
    include: ['src/**/*.{test,spec}.{js,ts}'],
    exclude: [
      'node_modules/',
      'src/test/',
      '**/*.d.ts',
      '**/*.config.*',
      'build/',
      '.svelte-kit/'
    ],
    coverage: {
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/test/',
        '**/*.d.ts',
        '**/*.config.*',
        'build/',
        '.svelte-kit/'
      ]
    },
    // Optimiser les dépendances pour les tests
    server: {
      deps: {
        inline: ['@testing-library/svelte', 'svelte']
      }
    }
  },
  define: {
    'process.env.NODE_ENV': '"test"'
  }
});