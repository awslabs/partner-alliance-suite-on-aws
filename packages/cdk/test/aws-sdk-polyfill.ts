/**
 * Polyfill pour les modules Node.js natifs requis par AWS SDK dans Jest
 */

// Polyfill pour le module crypto
if (!global.crypto) {
  const crypto = require('crypto');
  global.crypto = crypto;
  
  // Assurer que createHash est disponible
  if (!global.crypto.createHash) {
    global.crypto.createHash = crypto.createHash;
  }
}

// Polyfill pour les autres modules Node.js si nécessaire
if (!global.Buffer) {
  global.Buffer = require('buffer').Buffer;
}

// Configuration pour AWS SDK v3
process.env.AWS_SDK_LOAD_CONFIG = '1';
process.env.AWS_NODEJS_CONNECTION_REUSE_ENABLED = '1';

export {};