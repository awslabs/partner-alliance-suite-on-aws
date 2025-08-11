import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'path';

export default defineConfig({
  plugins: [
    svelte({
      hot: !process.env.VITEST,
      compilerOptions: {
        // Enable client-side compilation for tests
        hydratable: true,
        css: 'external'
      }
    })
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