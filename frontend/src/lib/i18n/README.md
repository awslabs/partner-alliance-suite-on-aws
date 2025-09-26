# Système i18n - Architecture Ultra-Simple

## Vue d'ensemble

Le système i18n utilise une architecture ultra-simple basée sur `svelte-i18n` avec support français/anglais et assemblage automatique des traductions modulaires.

## Architecture

```
frontend/src/lib/i18n/
├── ultra-simple.ts             # Point d'entrée principal
├── locales/
│   ├── fr/                     # Traductions françaises par domaine
│   │   ├── common.json
│   │   ├── navigation.json
│   │   ├── customerReferences.json
│   │   └── ...
│   ├── en/                     # Traductions anglaises par domaine
│   │   └── ... (même structure)
│   └── index.ts                # Assemblage automatique
├── scripts/                    # Scripts CLI de gestion
└── types/                      # Types TypeScript
```

## Utilisation

### Dans les composants Svelte
```svelte
<script>
  import { _ } from 'svelte-i18n';
</script>

<h1>{$_('domains.customerReferences.title')}</h1>
<p>{$_('common.actions.save')}</p>
```

### Initialisation (automatique)
```typescript
// Dans app.html ou +layout.svelte
import '$lib/i18n/ultra-simple';
```

## Scripts CLI Disponibles

### Gestion des traductions
```bash
# Ajouter une traduction
npm run i18n:add domains.section.key "Français" "English"

# Modifier une traduction
npm run i18n:update domains.section.key "Nouveau français" "New English"

# Supprimer une traduction
npm run i18n:remove domains.section.key

# Lister les traductions
npm run i18n:list [domaine]

# Vérifier la couverture
npm run i18n:coverage
```

### Outils de développement
```bash
# Détecter les clés manquantes
npm run i18n:find-missing

# Détecter les textes en dur
npm run i18n:find-hardcoded

# Migrer vers l'architecture modulaire
npm run i18n:migrate

# Aide
npm run i18n:help
```

## Conventions de nommage

### Structure des clés
```
domains.[domaine].[section].[élément]
common.[type].[élément]
navigation.[section].[élément]
```

### Exemples
```json
{
  "domains": {
    "customerReferences": {
      "title": "Références Clients",
      "card": {
        "title": "Titre",
        "client": "Client"
      },
      "form": {
        "labels": {
          "name": "Nom"
        }
      }
    }
  },
  "common": {
    "actions": {
      "save": "Enregistrer",
      "cancel": "Annuler"
    }
  }
}
```

## Règles importantes

### ❌ Interdictions absolues
- **JAMAIS** modifier directement les fichiers JSON dans `locales/`
- **JAMAIS** utiliser PowerShell/shell sur les fichiers de traduction
- **JAMAIS** créer de scripts temporaires pour "réparer" les fichiers

### ✅ Bonnes pratiques
- **TOUJOURS** utiliser les scripts CLI pour toute modification
- **Respecter** les conventions de nommage
- **Tester** l'affichage après chaque modification
- **Vérifier** la couverture avant commit

## Dépannage rapide

### Fichier JSON corrompu
1. **STOP** - Ne pas réparer manuellement
2. Restaurer depuis backup automatique
3. Refaire avec scripts CLI

### Traductions manquantes
```bash
npm run i18n:find-missing
# Suivre les instructions pour créer les clés
```

### Textes en dur détectés
```bash
npm run i18n:find-hardcoded
# Remplacer par des clés de traduction
```

## Documentation complète

- **[Guide Complet](/.kiro/steering/i18n-translation-management-guide.md)** - Documentation détaillée
- **[Règles de Base](/.kiro/steering/i18n-translation-rules.md)** - Interdictions et obligations
- **[Quick Reference](/.kiro/steering/i18n-quick-reference.md)** - Aide-mémoire
- **[Checklist Développeur](/.kiro/steering/i18n-developer-checklist.md)** - Guide pratique

---

**Architecture :** Ultra-simple avec assemblage automatique  
**Version :** 1.0 - Système modulaire par domaine