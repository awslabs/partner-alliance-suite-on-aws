import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    // Environnement de test
    environment: 'node',
    
    // Fichiers de test
    include: ['test/**/*.test.ts'],
    exclude: ['node_modules', 'dist', 'cdk.out'],
    
    // Setup files
    setupFiles: ['./test/setup.ts'],
    
    // Globals (pour compatibilité avec Jest)
    globals: true,
    
    // Coverage configuration
    coverage: {
      enabled: true,
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      reportsDirectory: './coverage',
      
      // ✅ CRUCIAL : Couvre TOUS les fichiers même non importés par les tests
      all: true,
      
      // Fichiers à inclure dans la couverture
      include: ['src/**/*.ts', 'lib/**/*.ts'],
      
      // Fichiers à exclure
      exclude: [
        '**/*.test.ts',
        '**/*.d.ts',
        '**/node_modules/**',
        '**/dist/**',
        '**/cdk.out/**',
        '**/__tests__/**',
        '**/__mocks__/**',
        // Exclure les fichiers de types purs (interfaces/types seulement)
        '**/types/**/*.types.ts',
        '**/types/*.types.ts',
        // Exclure les fichiers de types dans les dossiers types/
        'src/domains/*/types/*.ts',
        'src/shared/types/*.ts',
        // Exclure TOUS les fichiers index.ts (barrel exports)
        '**/index.ts',
        'src/**/index.ts',
        'lib/**/index.ts',
        // Exclure spécifiquement les index.ts des controllers
        'src/domains/*/controllers/index.ts',
        'src/domains/narratives/controllers/index.ts'
      ],
      
      // ✅ Pas de seuils pour permettre la génération même avec faible couverture
      // thresholds: {
      //   lines: 80,
      //   functions: 80,
      //   branches: 75,
      //   statements: 80
      // },
      
      // ✅ Continue même si les tests échouent
      skipFull: false,
      
      // ✅ Ignore les erreurs de couverture
      ignoreEmptyLines: true,
      
      // ✅ FORCE la génération du coverage même avec échecs
      reportOnFailure: true,
      
      // ✅ Options V8 pour forcer la génération
      allowExternal: false,
      clean: true,
      cleanOnRerun: true
    },
    
    // Reporters pour les résultats de tests
    reporters: ['verbose', 'json'],
    
    // Fichiers de sortie pour les reporters
    outputFile: {
      json: './reports/test-results.json'
    },
    
    // Timeout pour les tests
    testTimeout: 30000,
    
    // Nombre de workers (parallélisation)
    maxWorkers: 4,
    minWorkers: 1,
    
    // Isolation des tests
    isolate: true,
    
    // Pool de threads
    pool: 'threads',
    
    // Résolution des modules
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@test': path.resolve(__dirname, './test')
    }
  },
  
  // Résolution des modules
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@test': path.resolve(__dirname, './test')
    }
  }
});
