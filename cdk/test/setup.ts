// Configuration globale pour les tests Jest

// Configuration AWS pour les tests
beforeAll(() => {
  // Configuration du timeout par défaut pour les opérations AWS
  jest.setTimeout(60000);
  
  // Variables d'environnement pour les tests
  process.env.NODE_ENV = 'test';
  process.env.AWS_REGION = process.env.AWS_REGION || 'us-east-1';
  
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