module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  modulePathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/cdk.out/'],
  testMatch: ['**/*.test.ts'],
  // Résolution des modules pour mocks
  moduleNameMapper: {
    '^pptxgenjs$': '<rootDir>/test/__mocks__/pptxgenjs.ts'
  },
  // Configuration pour les modules ES et PptxGenJS
  extensionsToTreatAsEsm: [],
  globals: {
    'ts-jest': {
      useESM: false,
      isolatedModules: true
    }
  },
  // Configuration pour PptxGenJS et les modules dynamiques
  testEnvironmentOptions: {
    node: {
      experimentalVmModules: true
    }
  },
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
  coverageProvider: 'babel',
  coverageReporters: [
    'text',
    'lcov',
    'html',
    'json'
  ],
  // Force Jest to collect coverage for all files, not just those imported by tests
  forceCoverageMatch: ['**/*.ts'],
  setupFiles: ['<rootDir>/test/aws-sdk-polyfill.ts'],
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
  ]
};