---
inclusion: fileMatch
fileMatchPattern: 'frontend/**/*'
---

# Guide i18n Simplifié - OPÉRATIONNEL ✅

## Vue d'Ensemble

Le système i18n utilise une architecture ultra-simple avec des fichiers TypeScript par locale et des scripts CLI pour la gestion des traductions.

## Architecture

### Structure des Fichiers
```
frontend/src/lib/i18n/
├── index.ts                     # ✅ Système principal avec initialisation
├── fr.ts                        # ✅ Traductions françaises (2400+ clés)
├── en.ts                        # ✅ Traductions anglaises (2400+ clés)
├── services/                    # ✅ Services de compatibilité
│   ├── language-preference.service.ts
│   └── multi-language.service.ts
└── scripts/                     # Scripts CLI pour la gestion
    ├── add-key.ts              # Ajouter une traduction
    ├── update-key.ts           # Modifier une traduction
    ├── remove-key.ts           # Supprimer une traduction
    ├── coverage-report.ts      # Rapport de couverture
    ├── find-missing.ts         # Détecter les clés manquantes
    ├── find-hardcoded.ts       # Détecter les textes en dur
    └── utils/                  # Utilitaires partagés
```

### Principe de Fonctionnement
- **Fichiers TypeScript** : Un fichier `.ts` par locale (fr.ts, en.ts) ✅
- **Chargement unique** : Toutes les traductions sont chargées au démarrage de l'application ✅
- **Changement de langue** : Rechargement de la page pour changer de langue ✅
- **Scripts CLI** : Seule méthode autorisée pour modifier les traductions ✅
- **Compatibilité** : Services de compatibilité pour les composants existants ✅

## Règles Fondamentales

### ❌ INTERDIT ABSOLU
- **Modification directe** des fichiers de locale (fr.ts, en.ts)
- **Édition manuelle** des traductions dans les fichiers TypeScript
- **Utilisation d'outils externes** pour modifier les traductions

### ✅ OBLIGATOIRE
- **Utiliser uniquement les scripts CLI** pour toute modification
- **Respecter les conventions de nommage** des clés
- **Tester après chaque modification** de traduction

## Scripts CLI Disponibles

### Commandes de Base

#### Ajouter une Traduction
```bash
npm run i18n:add domains.section.key "Texte français" "English text"
```

#### Modifier une Traduction
```bash
npm run i18n:update domains.section.key "Nouveau français" "New English"
```

#### Supprimer une Traduction
```bash
npm run i18n:remove domains.section.key
```

### Commandes de Vérification

#### Rapport de Couverture
```bash
npm run i18n:coverage
```

#### Détecter les Clés Manquantes
```bash
npm run i18n:find-missing
```

#### Détecter les Textes en Dur
```bash
npm run i18n:find-hardcoded
```

## Conventions de Nommage

### Structure Standard
```
domains.[domaine].[section].[élément]
```

### Exemples
```bash
# Domaines métier
domains.customerReferences.card.title
domains.businessPlans.form.labels.name
domains.packagedOfferings.messages.createSuccess

# Éléments communs
common.actions.save
common.states.loading
common.messages.error

# Navigation
navigation.breadcrumbs.home
navigation.menu.dashboard
```

### Sections Communes
- `title` - Titre principal
- `description` - Description
- `card.*` - Éléments de carte
- `list.*` - Éléments de liste
- `form.labels.*` - Labels de formulaire
- `form.placeholders.*` - Placeholders
- `form.validation.*` - Messages de validation
- `messages.*` - Messages d'état
- `actions.*` - Actions disponibles

## Workflow de Développement

### 1. Nouveau Composant
```bash
# Ajouter les traductions de base
npm run i18n:add domains.monDomaine.title "Mon Titre" "My Title"
npm run i18n:add domains.monDomaine.description "Description" "Description"

# Vérifier la couverture
npm run i18n:coverage
```

### 2. Utilisation dans le Code
```svelte
<script>
  import { _ } from 'svelte-i18n';
</script>

<h1>{$_('domains.monDomaine.title')}</h1>
<p>{$_('domains.monDomaine.description')}</p>
```

### 3. Modification de Traductions Existantes
```bash
# Modifier une traduction existante
npm run i18n:update domains.monDomaine.title "Nouveau Titre" "New Title"

# ⚡ Pas besoin de build - les changements sont automatiques !
# Tester directement dans le navigateur
```

### 4. Avant de Commiter
```bash
# Vérifier les clés manquantes
npm run i18n:find-missing

# Vérifier les textes en dur
npm run i18n:find-hardcoded

# Vérifier la couverture
npm run i18n:coverage

# ⚡ Build uniquement si nouveaux composants ou logique modifiée
```

## État Actuel - Migration Terminée ✅

### Migration Complétée
1. ✅ **Fichiers fr.ts et en.ts créés** avec 2400+ traductions chacun
2. ✅ **Scripts adaptés** pour modifier les fichiers TypeScript
3. ✅ **Initialisation mise à jour** avec `initI18n()` dans `index.ts`
4. ✅ **Ancien système supprimé** - ultra-simple.ts et fichiers temporaires nettoyés
5. ✅ **Services de compatibilité** créés pour les composants existants
6. ✅ **Build fonctionnel** - Le frontend compile et fonctionne correctement

### Structure des Fichiers TypeScript
```typescript
// fr.ts
export const frTranslations = {
  "domains.customerReferences.title": "Références Clients",
  "domains.businessPlans.title": "Plans d'Affaires",
  "common.actions.save": "Sauvegarder",
  // ... toutes les traductions françaises
};

// en.ts
export const enTranslations = {
  "domains.customerReferences.title": "Customer References",
  "domains.businessPlans.title": "Business Plans", 
  "common.actions.save": "Save",
  // ... toutes les traductions anglaises
};
```

## Dépannage

### Problèmes Courants

#### Clé Déjà Existante
```bash
❌ npm run i18n:add domains.test.title "Titre" "Title"
✅ npm run i18n:update domains.test.title "Nouveau Titre" "New Title"
```

#### Format de Clé Invalide
```bash
❌ domains..invalid.key
✅ domains.valid.key.name
```

#### Traductions Incohérentes
```bash
# Vérifier la couverture pour identifier les problèmes
npm run i18n:coverage
```

## Checklist Développeur

### ✅ Avant de Commencer
- [ ] Comprendre l'interdiction de modification directe des fichiers
- [ ] Connaître les scripts CLI de base
- [ ] Respecter les conventions de nommage

### ✅ Pendant le Développement
- [ ] Utiliser uniquement les scripts CLI
- [ ] Tester l'affichage après chaque ajout
- [ ] Grouper logiquement les traductions

### ✅ Avant de Commiter
- [ ] Exécuter `npm run i18n:find-missing`
- [ ] Exécuter `npm run i18n:find-hardcoded`
- [ ] Vérifier `npm run i18n:coverage`
- [ ] Tester l'affichage en français et anglais

### 🚀 Optimisation du Workflow
**Important** : Lorsqu'une clé/traduction existante est modifiée, **il n'est pas nécessaire de faire un build**. 
- Les modifications de traductions sont prises en compte automatiquement
- Le build n'est requis que pour les nouveaux composants ou la logique applicative
- Cela accélère considérablement le workflow de localisation

## Commandes Rapides

```bash
# Les 4 commandes essentielles
npm run i18n:add <clé> <français> <anglais>    # Ajouter
npm run i18n:update <clé> <français> <anglais> # Modifier  
npm run i18n:remove <clé>                      # Supprimer
npm run i18n:coverage                          # Vérifier
```

Cette approche garantit :
- **Simplicité** : Un fichier par langue, chargement unique
- **Fiabilité** : Scripts CLI pour éviter les erreurs manuelles
- **Performance** : Chargement immédiat de toutes les traductions
- **Maintenance** : Gestion centralisée et automatisée

## État Final du Système

### ✅ Fonctionnalités Opérationnelles
- **Système i18n fonctionnel** : Toutes les traductions sont chargées et accessibles
- **Compatibilité préservée** : Tous les composants existants fonctionnent sans modification
- **Build réussi** : Le frontend compile sans erreur
- **Architecture simplifiée** : Un fichier par langue, pas de complexité inutile
- **Services de compatibilité** : Fonctions de transition pour l'ancien système

### 🧹 Nettoyage Effectué
- **Fichiers temporaires supprimés** : Tous les fichiers de test et de documentation obsolètes
- **Doublons corrigés** : 7 clés dupliquées supprimées dans fr.ts et en.ts
- **Imports corrigés** : Tous les imports pointent vers le nouveau système
- **Services manquants créés** : language-preference.service.ts et multi-language.service.ts

### 🎯 Prêt à l'Utilisation
Le système est maintenant prêt pour :
- **Développement normal** : Utilisation des traductions avec `$_('key')`
- **Gestion via scripts CLI** : Ajout/modification/suppression de traductions
- **Maintenance simplifiée** : Architecture claire et documentée

**Le système i18n ultra-simple est opérationnel et respecte toutes les exigences définies.**
## 🚀 Bon
nes Pratiques de Performance

### Quand Faire un Build
- ✅ **Nouveaux composants** ajoutés
- ✅ **Logique applicative** modifiée
- ✅ **Nouvelles dépendances** ajoutées
- ✅ **Structure de fichiers** changée

### Quand NE PAS Faire de Build
- ❌ **Traductions modifiées** (clés existantes)
- ❌ **Corrections d'encodage** (caractères spéciaux)
- ❌ **Ajout de nouvelles clés** de traduction
- ❌ **Corrections de typos** dans les traductions

### Workflow Optimisé
1. **Modifier les traductions** avec les scripts CLI
2. **Tester immédiatement** dans le navigateur (rechargement automatique)
3. **Valider visuellement** les changements
4. **Commiter** sans build préalable

Cette approche permet de **gagner plusieurs minutes** par modification de traduction et améliore significativement l'expérience développeur pour la localisation.