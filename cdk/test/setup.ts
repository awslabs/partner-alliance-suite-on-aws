// Configuration globale pour les tests Jest

// Importer le polyfill AWS SDK en premier
import './aws-sdk-polyfill';

// Sauvegarde de la console Jest pour pouvoir la restaurer si nécessaire
const jestConsole = console;

// Remplacer la console Jest par la console Node.js standard pour éviter les logs verbeux
// Solution proposée par h3xstream pour résoudre le problème de verbosité des logs Jest sur Windows
beforeEach(() => {
  global.console = require('console');
});

// Restaurer la console Jest après chaque test
afterEach(() => {
  global.console = jestConsole;
});

// Configuration AWS pour les tests
beforeAll(() => {
  // Configuration du timeout par défaut pour les opérations AWS
  jest.setTimeout(60000);
  
  // Variables d'environnement pour les tests
  process.env.NODE_ENV = 'test';
  process.env.AWS_REGION = process.env.AWS_REGION || 'us-east-1';
  
  // Configuration pour résoudre le problème avec le module crypto
  // Assurer que les modules Node.js natifs sont disponibles
  if (!global.crypto) {
    global.crypto = require('crypto');
  }
  
  console.log('🔧 Configuration des tests initialisée');
  console.log(`   AWS Region: ${process.env.AWS_REGION}`);
  console.log(`   AWS Profile: ${process.env.AWS_PROFILE || 'default'}`);
});

// Nettoyage après tous les tests
afterAll(() => {
  console.log('🧹 Nettoyage des tests terminé');
});

// Gestion des erreurs non capturées
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});