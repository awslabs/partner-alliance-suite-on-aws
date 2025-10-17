#!/usr/bin/env node

/**
 * Met à jour le fichier .kiro/coverage-priorities.md avec les priorités actuelles
 * Basé sur coverage/kiro-analysis.json
 */

const fs = require('fs');
const path = require('path');

const KIRO_ANALYSIS = path.join(__dirname, '../coverage/kiro-analysis.json');
const PRIORITIES_FILE = path.join(__dirname, '../.kiro/coverage-priorities.md');

function updatePriorities() {
  // Vérifier que kiro-analysis.json existe
  if (!fs.existsSync(KIRO_ANALYSIS)) {
    console.error('❌ Fichier kiro-analysis.json introuvable');
    console.error('💡 Lancez d\'abord: npm run coverage:kiro');
    process.exit(1);
  }

  // Lire le rapport
  const analysis = JSON.parse(fs.readFileSync(KIRO_ANALYSIS, 'utf8'));
  
  // Extraire les 5 premiers fichiers
  const top5 = analysis.files.slice(0, 5);

  // Générer le contenu markdown
  const content = `# Priorités de Coverage - Généré automatiquement

Ce fichier est généré à partir de \`coverage/kiro-analysis.json\` et liste les fichiers à prioriser pour améliorer le coverage.

**Dernière mise à jour:** ${new Date().toLocaleString('fr-FR')}

## Comment utiliser ce fichier

Quand Kiro reçoit la demande "améliore le coverage", il doit :
1. Lire \`coverage/kiro-analysis.json\`
2. Identifier les 5 fichiers avec le plus de lignes non couvertes
3. Se concentrer sur le premier fichier de cette liste
4. Créer des tests ciblés pour les lignes/branches non couvertes

## Statistiques globales

- **Fichiers analysés:** ${analysis.summary.totalFiles}
- **Fichiers avec problèmes:** ${analysis.summary.filesWithIssues}
- **Lignes non couvertes:** ${analysis.summary.uncoveredLines}
- **Branches non couvertes:** ${analysis.summary.uncoveredBranches}

## Top 5 des fichiers à améliorer

${top5.map((file, index) => {
  const fileName = path.basename(file.path);
  return `${index + 1}. **${fileName}** - ${file.coverage} coverage - ${file.uncoveredLines.length} lignes non couvertes
   - Chemin: \`${file.path}\`
   - Lignes: ${file.uncoveredLines.slice(0, 10).join(', ')}${file.uncoveredLines.length > 10 ? '...' : ''}`;
}).join('\n\n')}

## Règles pour Kiro

- ❌ **NE PAS** commencer par bedrock.service.test.ts juste parce qu'il est ouvert dans l'éditeur
- ✅ **TOUJOURS** lire \`coverage/kiro-analysis.json\` en premier
- ✅ **SE CONCENTRER** sur les fichiers avec le plus de lignes non couvertes
- ✅ **CRÉER** des tests ciblés pour les lignes spécifiques listées dans le rapport
- ✅ **VÉRIFIER** le coverage après chaque amélioration

## Commandes utiles

\`\`\`bash
# Générer le rapport kiro-analysis.json
cd cdk && npm run coverage:kiro

# Lancer les tests avec coverage
cd cdk && npm test

# Voir le coverage d'un fichier spécifique
cd cdk && npx vitest run --coverage path/to/file.test.ts

# Mettre à jour ce fichier de priorités
cd cdk && npm run coverage:update-priorities
\`\`\`
`;

  // Créer le répertoire .kiro s'il n'existe pas
  const kiroDir = path.dirname(PRIORITIES_FILE);
  if (!fs.existsSync(kiroDir)) {
    fs.mkdirSync(kiroDir, { recursive: true });
  }

  // Écrire le fichier
  fs.writeFileSync(PRIORITIES_FILE, content);

  console.log('✅ Fichier de priorités mis à jour');
  console.log(`📄 ${PRIORITIES_FILE}`);
  console.log(`\n🎯 Fichier prioritaire: ${path.basename(top5[0].path)}`);
  console.log(`   Coverage: ${top5[0].coverage}`);
  console.log(`   Lignes non couvertes: ${top5[0].uncoveredLines.length}`);
}

try {
  updatePriorities();
} catch (error) {
  console.error('❌ Erreur:', error.message);
  process.exit(1);
}
