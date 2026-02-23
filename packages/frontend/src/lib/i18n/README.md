# Système i18n Simplifié

## Vue d'Ensemble

Ce système i18n utilise une architecture ultra-simple avec des fichiers TypeScript par locale et des scripts CLI pour la gestion des traductions.

## Structure des Fichiers

```
frontend/src/lib/i18n/
├── index.ts                     # Initialisation du système i18n
├── fr.ts                        # Traductions françaises
├── en.ts                        # Traductions anglaises
├── ultra-simple.ts              # Ancien système (à supprimer après migration)
└── scripts/                     # Scripts CLI pour la gestion
    ├── add-key.ts              # Ajouter une traduction
    ├── update-key.ts           # Modifier une traduction
    ├── remove-key.ts           # Supprimer une traduction
    ├── coverage-report.ts      # Rapport de couverture
    ├── find-missing.ts         # Détecter les clés manquantes
    ├── find-hardcoded.ts       # Détecter les textes en dur
    └── utils/                  # Utilitaires partagés
```

## Règles Fondamentales

### ❌ INTERDIT ABSOLU
- **Modification directe** des fichiers fr.ts et en.ts
- **Édition manuelle** des traductions dans les fichiers TypeScript
- **Utilisation d'outils externes** pour modifier les traductions

### ✅ OBLIGATOIRE
- **Utiliser uniquement les scripts CLI** pour toute modification
- **Respecter les conventions de nommage** des clés
- **Tester après chaque modification** de traduction

## Scripts CLI Disponibles

### Commandes de Base

```bash
# Ajouter une traduction
npm run i18n:add domains.section.key "Texte français" "English text"

# Modifier une traduction
npm run i18n:update domains.section.key "Nouveau français" "New English"

# Supprimer une traduction
npm run i18n:remove domains.section.key
```

### Commandes de Vérification

```bash
# Rapport de couverture
npm run i18n:coverage

# Détecter les clés manquantes
npm run i18n:find-missing

# Détecter les textes en dur
npm run i18n:find-hardcoded
```

## Utilisation dans le Code

```svelte
<script>
  import { _ } from 'svelte-i18n';
</script>

<h1>{$_('domains.monDomaine.title')}</h1>
<p>{$_('domains.monDomaine.description')}</p>
```

## Initialisation

Le système s'initialise automatiquement au démarrage de l'application via `frontend/src/lib/i18n/index.ts`.

## Changement de Langue

Le changement de langue provoque un rechargement de la page pour appliquer les nouvelles traductions.

```typescript
import { changeLanguage } from '$lib/i18n';

// Changer vers l'anglais
changeLanguage('en');
```

## Conventions de Nommage

### Structure Standard
```
domains.[domaine].[section].[élément]
```

### Exemples
- `domains.customerReferences.card.title`
- `domains.businessPlans.form.labels.name`
- `common.actions.save`
- `navigation.breadcrumbs.home`

Cette approche garantit :
- **Simplicité** : Un fichier par langue, chargement unique
- **Fiabilité** : Scripts CLI pour éviter les erreurs manuelles
- **Performance** : Chargement immédiat de toutes les traductions
- **Maintenance** : Gestion centralisée et automatisée