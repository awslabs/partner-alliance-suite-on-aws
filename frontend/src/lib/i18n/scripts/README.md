# Scripts i18n - Version Simplifiée

Ce répertoire contient les scripts essentiels pour la gestion des traductions i18n.

## 🚀 Scripts Disponibles

### Scripts de Base (Essentiels)
- `add-key.ts` - Ajouter une nouvelle clé de traduction
- `update-key.ts` - Modifier une clé de traduction existante
- `remove-key.ts` - Supprimer une clé de traduction
- `list-keys.ts` - Lister les clés de traduction

### Scripts d'Analyse
- `coverage-report.ts` - Rapport de couverture des traductions
- `find-missing.ts` - Détecter les clés manquantes dans le code
- `find-hardcoded.ts` - Détecter les textes en dur à traduire

### Scripts d'Automatisation
- `apply-obvious-mappings.ts` - Appliquer automatiquement les mappings évidents (version optimisée)
- `rollback.ts` - Annuler les dernières modifications

### Utilitaires
- `utils/` - Services partagés (file-manager, key-parser, backup-manager)

## 📋 Commandes NPM

```bash
# 🔧 Scripts de base (utilisation quotidienne)
npm run i18n:add domains.section.key "Français" "English"
npm run i18n:update domains.section.key "Nouveau français" "New English"
npm run i18n:remove domains.section.key
npm run i18n:list [domain]

# 📊 Scripts d'analyse
npm run i18n:coverage                    # Rapport de couverture
npm run i18n:find-missing               # Clés manquantes
npm run i18n:find-hardcoded             # Textes en dur

# 🤖 Scripts d'automatisation (mappings évidents)
npm run i18n:apply-obvious              # Aperçu 5 mappings (dry-run)
npm run i18n:apply-obvious:preview      # Aperçu 10 mappings (dry-run)
npm run i18n:apply-obvious:apply        # Appliquer 5 mappings (réel)
npm run i18n:apply-obvious:custom       # Utilisation avec arguments personnalisés

# 🔄 Autres
npm run i18n:rollback                   # Annuler les modifications
```

### 💡 Usage des Mappings Évidents

```bash
# 1. Aperçu rapide (5 mappings max)
npm run i18n:apply-obvious

# 2. Aperçu étendu (10 mappings max)
npm run i18n:apply-obvious:preview

# 3. Application réelle (5 mappings max)
npm run i18n:apply-obvious:apply

# 4. Usage personnalisé avec arguments
npx tsx src/lib/i18n/scripts/apply-obvious-mappings.ts --dry-run --max-mappings 15 --max-files 100
```

## ✅ Scripts Conservés (Nettoyage Effectué)

Après nettoyage, seuls les scripts **essentiels et fonctionnels** ont été conservés :

### ✅ Gardés
- Scripts de base CRUD (add, update, remove, list)
- Scripts d'analyse fonctionnels (coverage, find-missing, find-hardcoded)
- Version optimisée d'apply-obvious-mappings
- Utilitaires partagés dans `utils/`

### ❌ Supprimés
- Scripts redondants (apply-obvious-mappings-safe, apply-obvious-mappings-fixed)
- Scripts de debug temporaires (debug-hardcoded-detector)
- Scripts complexes causant des problèmes (map-hardcoded-to-existing)
- Scripts de migration obsolètes (migrate-existing, migrate-keys, test-migration)
- Scripts de monitoring/validation complexes
- Scripts de compression et synchronisation

## 🎯 Avantages du Nettoyage

1. **Simplicité** : Moins de confusion, scripts clairs et fonctionnels
2. **Performance** : Suppression des scripts causant des blocages
3. **Maintenance** : Plus facile à maintenir et comprendre
4. **Fiabilité** : Seuls les scripts testés et stables sont conservés

## 🚨 Règles Importantes

1. **JAMAIS** modifier directement les fichiers JSON de traduction
2. **TOUJOURS** utiliser les scripts CLI
3. **TESTER** après chaque modification
4. **VÉRIFIER** la couverture régulièrement

## 📁 Architecture

```
locales/
├── fr/
│   ├── common.json              # Actions, états, labels communs
│   ├── navigation.json          # Navigation et breadcrumbs
│   ├── customerReferences.json  # Domaine spécifique
│   └── ...
├── en/
│   └── ... (même structure)
└── index.ts                     # Assemblage automatique
```

## 📚 Documentation

- [Guide complet i18n](../../steering/i18n-translation-management-guide.md)
- [Règles de base](../../steering/i18n-translation-rules.md)
- [Quick Reference](../../steering/i18n-quick-reference.md)