module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  modulePathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/cdk.out/'],
  testMatch: ['**/*.test.ts'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: 'tsconfig.test.json'
    }]
  },
  collectCoverageFrom: [
    'lib/**/*.ts',
    'src/**/*.ts',
    '!**/*.d.ts',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: [
    'text',
    'lcov',
    'html'
  ],
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
  // Configuration pour gérer les handles ouverts
  forceExit: false,
  detectOpenHandles: true,
  maxWorkers: 1,
  // Configuration TypeScript
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  // Configuration pour n'afficher que les tests qui échouent avec un résumé à la fin
  verbose: false,
  // Jest 30 permet de configurer directement le niveau de détail des rapports
  reporters: [
    ["default", {
      "showSuccess": false,
      "showFailed": true,
      "showPending": false,
      "showSkipped": false,
      "showSummary": true
    }]
  ],
  // Groupes de tests
  projects: [
    {
      preset: 'ts-jest',
      displayName: 'unit',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/test/domains/**/*.test.ts'],
      testTimeout: 10000,
      transform: {
        '^.+\\.tsx?$': ['ts-jest', {
          tsconfig: 'tsconfig.test.json'
        }]
      },
      // ← AJOUTER dans chaque projet aussi
      modulePathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/cdk.out/'],
      watchPathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/cdk.out/'],
      testPathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/cdk.out/'],
      // Module resolution for nested dependencies
      modulePaths: ['<rootDir>/src/node_modules', '<rootDir>/node_modules']
    },
    {
      preset: 'ts-jest',
      displayName: 'integration',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/test/integration/**/*.test.ts'],
      testTimeout: 60000,
      transform: {
        '^.+\\.tsx?$': ['ts-jest', {
          tsconfig: 'tsconfig.test.json'
        }]
      },
      // ← AJOUTER dans chaque projet aussi
      modulePathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/cdk.out/'],
      watchPathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/cdk.out/'],
      testPathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/cdk.out/'],
      // Module resolution for nested dependencies
      modulePaths: ['<rootDir>/src/node_modules', '<rootDir>/node_modules']
    },
    {
      preset: 'ts-jest',
      displayName: 'validation',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/test/validation/**/*.test.ts'],
      testTimeout: 30000,
      transform: {
        '^.+\\.tsx?$': ['ts-jest', {
          tsconfig: 'tsconfig.test.json'
        }]
      },
      modulePathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/cdk.out/'],
      watchPathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/cdk.out/'],
      testPathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/cdk.out/'],
      modulePaths: ['<rootDir>/src/node_modules', '<rootDir>/node_modules']
    }
  ]
};