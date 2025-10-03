#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Script pour nettoyer la documentation obsolète
 */

function cleanObsoleteDocs() {
  console.log('🧹 Nettoyage de la documentation obsolète...');
  
  const rootDir = path.join(__dirname, '..');
  
  // Fichiers et répertoires à supprimer
  const itemsToClean = [
    // Documentation obsolète dans docs/
    'docs/bedrock-inference-profiles.md',
    'docs/deployment-commands.md', 
    'docs/enterprise-narrative-integration.md',
    'docs/narrative-bullet-points-fix.md',
    'docs/narrative-configuration-analysis-final.md',
    'docs/troubleshooting-bedrock-deployment.md',
    'docs/working-backwards-pptx-library.md',
    
    // Répertoire docs complet (sera vide après nettoyage)
    'docs',
    
    // Exemples obsolètes
    'examples/working-backwards-pptx-example.ts',
    'examples',
    
    // Payloads de test obsolètes
    'payloads/README.md',
    'payloads/response.json',
    'payloads/test-delete-all.json',
    'payloads/test-delete-payload.json',
    'payloads/test-generate-payload.json',
    'payloads/test-get-narratives-payload.json',
    'payloads/test-latest-payload.json',
    'payloads/test-payload-complete.json',
    'payloads/test-payload.json',
    'payloads/test-update-payload.json',
    'payloads',
    
    // Documentation racine obsolète
    'BUILD_ARCHITECTURE.md'
  ];
  
  let totalCleaned = 0;
  
  itemsToClean.forEach(item => {
    const itemPath = path.join(rootDir, item);
    
    try {
      if (fs.existsSync(itemPath)) {
        const stats = fs.statSync(itemPath);
        
        if (stats.isDirectory()) {
          // Vérifier si le répertoire est vide avant de le supprimer
          const files = fs.readdirSync(itemPath);
          if (files.length === 0) {
            fs.rmdirSync(itemPath);
            console.log(`  📁 Répertoire supprimé: ${item}`);
            totalCleaned++;
          } else {
            console.log(`  ⚠️  Répertoire non vide ignoré: ${item} (${files.length} fichiers)`);
          }
        } else {
          fs.unlinkSync(itemPath);
          console.log(`  ✅ Fichier supprimé: ${item}`);
          totalCleaned++;
        }
      } else {
        console.log(`  ℹ️  N'existe pas: ${item}`);
      }
    } catch (error) {
      console.log(`  ❌ Erreur avec ${item}: ${error.message}`);
    }
  });
  
  console.log(`\n🎉 Nettoyage terminé: ${totalCleaned} éléments supprimés`);
  
  // Créer une documentation de remplacement minimale
  createMinimalDocs(rootDir);
}

function createMinimalDocs(rootDir) {
  console.log('\n📝 Création de la documentation minimale...');
  
  // Créer un README.md minimal dans le répertoire CDK
  const readmeContent = `# Backend CDK

## Structure du Projet

- \`src/\` - Code source des fonctions Lambda
- \`lib/\` - Stacks CDK (infrastructure)
- \`test/\` - Tests unitaires et d'intégration
- \`scripts/\` - Scripts utilitaires

## Commandes Principales

\`\`\`bash
# Build et tests
npm run build
npm test

# Déploiement
npm run deploy

# Nettoyage
npm run clean:commit
\`\`\`

## Documentation

- [Résumé des Tests](./TEST_FIXES_SUMMARY.md)
- [Résumé du Nettoyage](./COMMIT_CLEANUP_SUMMARY.md)

Pour plus de détails, consultez les steering rules dans le répertoire racine.
`;
  
  const readmePath = path.join(rootDir, 'README.md');
  fs.writeFileSync(readmePath, readmeContent);
  console.log('  ✅ README.md créé');
}

if (require.main === module) {
  cleanObsoleteDocs();
}

module.exports = { cleanObsoleteDocs };