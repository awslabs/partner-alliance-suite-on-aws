#!/usr/bin/env tsx

/**
 * Script d'aide pour les commandes i18n
 */

console.log(`
🌐 Scripts i18n - Aide

📋 Commandes Disponibles:

🔧 Scripts de Base:
  npm run i18n:add domains.section.key "Français" "English"
  npm run i18n:update domains.section.key "Nouveau" "New"
  npm run i18n:remove domains.section.key
  npm run i18n:list [domain]

📊 Scripts d'Analyse:
  npm run i18n:coverage                    # Rapport de couverture
  npm run i18n:find-missing               # Clés manquantes
  npm run i18n:find-hardcoded             # Textes en dur

🤖 Scripts d'Automatisation (Mappings Évidents):
  npm run i18n:apply-obvious              # Aperçu 5 mappings (dry-run)
  npm run i18n:apply-obvious:preview      # Aperçu 10 mappings (dry-run)
  npm run i18n:apply-obvious:apply        # Appliquer 5 mappings (réel)
  npm run i18n:apply-obvious:custom       # Usage avec arguments personnalisés

🔄 Autres:
  npm run i18n:rollback                   # Annuler les modifications

💡 Usage Personnalisé:
  npx tsx src/lib/i18n/scripts/apply-obvious-mappings.ts [options]
  
  Options disponibles:
    --dry-run                    Aperçu sans appliquer
    --max-mappings <number>      Nombre max de mappings (défaut: 5)
    --max-files <number>         Nombre max de fichiers (défaut: 50)
    --source-dir <dir>           Répertoire source (défaut: src)

📚 Documentation:
  - README: frontend/src/lib/i18n/scripts/README.md
  - Guide complet: .kiro/steering/i18n-translation-management-guide.md
  - Règles: .kiro/steering/i18n-translation-rules.md

🚨 Règles Importantes:
  1. JAMAIS modifier directement les fichiers JSON
  2. TOUJOURS utiliser les scripts CLI
  3. TESTER après chaque modification
  4. VÉRIFIER la couverture régulièrement
`);

process.exit(0);