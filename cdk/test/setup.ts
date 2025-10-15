// Configuration globale pour les tests Vitest

// ⚠️ IMPORTANT: Définir les variables d'environnement AVANT tout import
// pour qu'elles soient disponibles lors du chargement des modules
process.env.NODE_ENV = 'test';
process.env.AWS_REGION = process.env.AWS_REGION || 'us-east-1';
process.env.SWOT_TABLE_NAME = process.env.SWOT_TABLE_NAME || 'test-swot-table';
process.env.BUSINESS_PLANS_TABLE_NAME = process.env.BUSINESS_PLANS_TABLE_NAME || 'test-business-plans-table';

// Importer le polyfill AWS SDK en premier
import './aws-sdk-polyfill';
import { beforeAll, afterAll, beforeEach, afterEach } from 'vitest';

// Sauvegarde de la console pour pouvoir la restaurer si nécessaire
const originalConsole = console;

// Remplacer la console par la console Node.js standard pour éviter les logs verbeux
beforeEach(() => {
  global.console = require('console');
});

// Restaurer la console après chaque test
afterEach(() => {
  global.console = originalConsole;
});

// Configuration AWS pour les tests
beforeAll(() => {
  // Configuration pour résoudre le problème avec le module crypto
  // Assurer que les modules Node.js natifs sont disponibles
  if (!global.crypto) {
    global.crypto = require('crypto');
  }
  
  console.log('🔧 Configuration des tests Vitest initialisée');
  console.log(`   AWS Region: ${process.env.AWS_REGION}`);
  console.log(`   AWS Profile: ${process.env.AWS_PROFILE || 'default'}`);
  console.log(`   SWOT Table: ${process.env.SWOT_TABLE_NAME}`);
  console.log(`   Business Plans Table: ${process.env.BUSINESS_PLANS_TABLE_NAME}`);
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