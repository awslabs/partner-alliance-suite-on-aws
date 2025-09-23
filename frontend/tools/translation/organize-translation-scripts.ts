#!/usr/bin/env tsx

/**
 * Script pour organiser les scripts de traduction dans un dossier dédié
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'fs';

const SCRIPTS_TO_MOVE = [
  'fix-translations.ts',
  'find-missing-keys.ts', 
  'extract-and-complete-translations.ts',
  'fix-hardcoded-text.ts',
  'migrate-priority-files.ts',
  'check-translation-status.ts',
  'translation-tools.ts',
  'organize-translation-scripts.ts'
];

const DOCS_TO_MOVE = [
  'TRANSLATION_MIGRATION_GUIDE.md',
  'TRANSLATION_SUMMARY.md'
];

async function organizeScripts(): Promise<void> {
  
  // Créer le dossier tools/translation s'il n'existe pas
  const toolsDir = 'tools';
  const translationDir = 'tools/translation';
  
  if (!existsSync(toolsDir)) {
    mkdirSync(toolsDir);
  }
  
  if (!existsSync(translationDir)) {
    mkdirSync(translationDir);
  }
  
  // Déplacer les scripts
  let movedScripts = 0;
  let movedDocs = 0;
  
  for (const script of SCRIPTS_TO_MOVE) {
    if (existsSync(script)) {
      try {
        renameSync(script, `${translationDir}/${script}`);
        movedScripts++;
      } catch (error) {
      }
    }
  }
  
  for (const doc of DOCS_TO_MOVE) {
    if (existsSync(doc)) {
      try {
        renameSync(doc, `${translationDir}/${doc}`);
        movedDocs++;
      } catch (error) {
      }
    }
  }
  
  // Créer un README dans le dossier tools/translation
  const readmeContent = `# Outils de Traduction

Ce dossier contient tous les outils pour gérer les traductions de l'application.

## 🛠️ Scripts Disponibles

### Outil Principal
- **\`translation-tools.ts\`** - Outil unifié pour toutes les opérations

### Scripts Spécialisés
- **\`fix-translations.ts\`** - Nettoie les fichiers de traduction
- **\`fix-hardcoded-text.ts\`** - Remplace le texte en dur
- **\`migrate-priority-files.ts\`** - Migre les fichiers prioritaires
- **\`check-translation-status.ts\`** - Rapport détaillé des traductions

### Scripts de Développement
- **\`find-missing-keys.ts\`** - Trouve les clés manquantes communes
- **\`extract-and-complete-translations.ts\`** - Extrait et complète les traductions

## 📚 Documentation

- **\`TRANSLATION_MIGRATION_GUIDE.md\`** - Guide complet de migration
- **\`TRANSLATION_SUMMARY.md\`** - Résumé des corrections effectuées

## 🚀 Utilisation Rapide

\`\`\`bash
# Depuis le répertoire frontend
cd tools/translation

# Vérifier l'état
npx tsx translation-tools.ts status

# Nettoyer les traductions
npx tsx translation-tools.ts clean

# Corriger le texte en dur
npx tsx translation-tools.ts fix-hardcoded

# Rapport complet
npx tsx check-translation-status.ts
\`\`\`

## 📈 Workflow Recommandé

1. **Diagnostic** : \`npx tsx translation-tools.ts status\`
2. **Nettoyage** : \`npx tsx translation-tools.ts clean\`
3. **Migration** : \`npx tsx fix-hardcoded-text.ts\`
4. **Validation** : \`npx tsx translation-tools.ts validate\`
5. **Suivi** : \`npx tsx check-translation-status.ts\`

---

**Dernière mise à jour** : 2025-09-17
`;

  writeFileSync(`${translationDir}/README.md`, readmeContent, 'utf-8');
  
  // Créer un script d'accès rapide à la racine
  const quickAccessScript = `#!/usr/bin/env tsx

/**
 * Script d'accès rapide aux outils de traduction
 * Usage: npx tsx translation.ts <commande>
 */

import { spawn } from 'child_process';
import { join } from 'path';

const command = process.argv[2];
const args = process.argv.slice(3);

if (!command) {
  process.exit(0);
}

const scriptMap: Record<string, string> = {
  'status': 'translation-tools.ts',
  'clean': 'translation-tools.ts',
  'fix-hardcoded': 'fix-hardcoded-text.ts',
  'validate': 'translation-tools.ts',
  'report': 'check-translation-status.ts'
};

const scriptName = scriptMap[command];
if (!scriptName) {
  console.error(\`❌ Commande inconnue: \${command}\`);
  process.exit(1);
}

const scriptPath = join('tools', 'translation', scriptName);
const scriptArgs = command === 'status' || command === 'clean' || command === 'validate' 
  ? [command, ...args] 
  : args;

const child = spawn('npx', ['tsx', scriptPath, ...scriptArgs], {
  stdio: 'inherit',
  shell: true
});

child.on('exit', (code) => {
  process.exit(code || 0);
});
`;

  writeFileSync('translation.ts', quickAccessScript, 'utf-8');
  
  // Résumé
  
  
}

organizeScripts().catch(console.error);