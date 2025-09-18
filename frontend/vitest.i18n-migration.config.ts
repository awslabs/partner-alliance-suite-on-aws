import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
	plugins: [sveltekit()],
	test: {
		name: 'i18n-migration-tests',
		globals: true,
		environment: 'jsdom',
		include: ['src/test/i18n-migration/**/*.test.ts'],
		exclude: ['node_modules/**', 'build/**', '.svelte-kit/**'],
		setupFiles: ['src/test-setup.ts'],
		testTimeout: 30000, // 30 secondes pour les tests de migration
		hookTimeout: 10000,
		teardownTimeout: 10000,
		coverage: {
			provider: 'v8',
			reporter: ['text', 'json', 'html'],
			reportsDirectory: 'test-results/i18n-migration/coverage',
			include: [
				'src/lib/i18n/**',
				'src/test/i18n-migration/**',
				'scripts/i18n-*.ts'
			],
			exclude: [
				'**/*.test.ts',
				'**/*.spec.ts',
				'**/node_modules/**',
				'**/build/**',
				'**/.svelte-kit/**'
			],
			thresholds: {
				global: {
					branches: 70,
					functions: 70,
					lines: 70,
					statements: 70
				}
			}
		},
		outputFile: {
			junit: 'test-results/i18n-migration/junit-results.xml',
			json: 'test-results/i18n-migration/test-results.json'
		},
		reporters: process.env.CI 
			? ['junit', 'json', 'github-actions']
			: ['verbose', 'html'],
		pool: 'threads',
		poolOptions: {
			threads: {
				singleThread: false,
				maxThreads: 4,
				minThreads: 1
			}
		}
	}
});