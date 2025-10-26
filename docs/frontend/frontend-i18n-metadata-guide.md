# Guide des Métadonnées i18n

## Vue d'Ensemble

Ce guide explique comment utiliser le système de métadonnées pour les traductions dans Partner Alliance Suite on AWS. Les métadonnées fournissent un contexte essentiel pour les traducteurs et garantissent la cohérence des traductions.

## Structure des Métadonnées

### 1. Métadonnées dans les Fichiers JSON

Les fichiers de traduction (`fr.json`, `en.json`) incluent des commentaires contextuels :

```json
{
  "_comment": "Description du fichier",
  "_metadata": {
    "version": "1.0.0",
    "locale": "fr",
    "maintainer": "Équipe i18n"
  },
  "common": {
    "_comment": "Section des éléments communs",
    "actions": {
      "_comment": "Actions utilisateur - Max 25 caractères",
      "create": "Créer",
      "_create_context": "Bouton d'action principal - Utilisé dans formulaires, listes, menus"
    }
  }
}
```

### 2. Fichier de Métadonnées Détaillées

Le fichier `translation-metadata.json` contient des métadonnées structurées :

```json
{
  "keyMetadata": {
    "common.actions.create": {
      "type": "action",
      "context": "Bouton d'action pour créer un nouvel élément",
      "maxLength": 20,
      "usage": ["buttons", "tooltips", "menu-items"],
      "interpolations": [],
      "constraints": {
        "ui": "Doit être court pour les boutons",
        "accessibility": "Utilisé dans aria-label"
      }
    }
  }
}
```

## Types de Métadonnées

### Types de Clés de Traduction

| Type | Description | Exemple |
|------|-------------|---------|
| `action` | Verbes d'action pour boutons | "Créer", "Modifier" |
| `state` | États du système | "Chargement...", "Erreur" |
| `validation` | Messages de validation | "Ce champ est requis" |
| `confirmation` | Messages de confirmation | "Êtes-vous sûr ?" |
| `navigation` | Éléments de navigation | "Tableau de bord" |
| `title` | Titres de pages/sections | "Business Plans" |
| `field-label` | Labels de formulaire | "Nom", "Description" |
| `methodology-term` | Termes méthodologiques | "Working Backwards" |

### Contextes d'Usage

| Contexte | Description | Contraintes |
|----------|-------------|-------------|
| `buttons` | Boutons d'interface | Court, actionnable |
| `tooltips` | Info-bulles | Descriptif, max 100 char |
| `form-labels` | Labels de formulaire | Clair, accessible |
| `error-messages` | Messages d'erreur | Informatif, constructif |
| `page-titles` | Titres de page | SEO-friendly, descriptif |
| `navigation` | Navigation principale | Reconnaissable, cohérent |

## Contraintes et Directives

### Contraintes d'Interface Utilisateur

```typescript
interface TranslationConstraints {
  ui?: string;           // "Doit être court pour les boutons"
  accessibility?: string; // "Utilisé dans aria-label"
  tone?: string;         // "Sérieux mais pas alarmant"
  business?: string;     // "Terminologie AWS officielle"
  translation?: string;  // "Peut être conservé en anglais"
  seo?: string;         // "Utilisé dans les titres HTML"
}
```

### Directives par Type

#### Actions
- **Longueur** : Maximum 25 caractères
- **Ton** : Direct et actionnable
- **Format** : Infinitif en français, impératif en anglais

#### Messages d'Erreur
- **Longueur** : Maximum 100 caractères
- **Ton** : Informatif et constructif, pas accusateur
- **Format** : Expliquer l'erreur et comment la corriger

#### Navigation
- **Longueur** : Maximum 40 caractères
- **Ton** : Professionnel et descriptif
- **Format** : Noms clairs et reconnaissables

## Interpolations

### Paramètres Supportés

| Paramètre | Type | Description | Exemple |
|-----------|------|-------------|---------|
| `{count}` | number | Nombre d'éléments | "{count} éléments" |
| `{min}` | number | Valeur minimale | "minimum {min} caractères" |
| `{max}` | number | Valeur maximale | "maximum {max} caractères" |
| `{name}` | string | Nom d'utilisateur/élément | "Bonjour {name}" |
| `{date}` | string | Date formatée | "Créé le {date}" |

### Validation des Interpolations

```typescript
// Exemple de validation
const metadata = {
  interpolations: ["count"],
  // ...
};

const translation = "Supprimer ces {count} éléments ?";
// ✅ Valide - contient le paramètre {count}

const invalidTranslation = "Supprimer ces éléments ?";
// ❌ Invalide - paramètre {count} manquant
```

## Utilisation Pratique

### 1. Ajout d'une Nouvelle Clé

```typescript
// 1. Ajouter dans fr.json et en.json
{
  "domains.newFeature.title": "Nouvelle Fonctionnalité",
  "_newFeature_title_context": "Titre principal du module - Max 50 caractères"
}

// 2. Ajouter les métadonnées dans translation-metadata.json
{
  "keyMetadata": {
    "domains.newFeature.title": {
      "type": "title",
      "context": "Titre principal du nouveau module",
      "maxLength": 50,
      "usage": ["page-titles", "headers", "navigation"],
      "interpolations": [],
      "constraints": {
        "ui": "Titre de page principal",
        "seo": "Utilisé dans les titres HTML"
      }
    }
  }
}
```

### 2. Validation d'une Traduction

```typescript
import { TranslationMetadataUtils } from './types/translation-metadata';

const validation = TranslationMetadataUtils.validateTranslationKey(
  'common.actions.create',
  'Créer un nouvel élément',
  'fr',
  metadata
);

if (validation.errors.length > 0) {
  console.error('Erreurs de validation:', validation.errors);
}
```

### 3. Génération de Suggestions

```typescript
const suggestedKey = TranslationMetadataUtils.suggestTranslationKey(
  'businessPlan',
  'action',
  'duplicate plan'
);
// Résultat: "domains.businessPlan.actions.duplicateplan"
```

## Bonnes Pratiques

### ✅ À Faire

1. **Documenter le contexte** : Toujours expliquer où et comment la traduction est utilisée
2. **Spécifier les contraintes** : Longueur max, ton, usage spécifique
3. **Valider les interpolations** : S'assurer que tous les paramètres sont présents
4. **Tester dans l'interface** : Vérifier que la traduction s'affiche correctement
5. **Maintenir la cohérence** : Utiliser les mêmes termes pour les mêmes concepts

### ❌ À Éviter

1. **Traductions sans contexte** : Ne pas ajouter de clés sans documentation
2. **Longueurs excessives** : Respecter les contraintes d'espace de l'UI
3. **Interpolations manquantes** : Vérifier que tous les paramètres sont traduits
4. **Incohérence terminologique** : Utiliser différents termes pour le même concept
5. **Ton inapproprié** : Adapter le ton au contexte (erreur vs succès)

## Outils de Validation

### Script de Validation

```bash
# Valider toutes les traductions
npm run i18n:validate

# Valider une langue spécifique
npm run i18n:validate -- --locale fr

# Valider avec métadonnées
npm run i18n:validate -- --with-metadata
```

### Intégration CI/CD

```yaml
# .github/workflows/i18n-validation.yml
- name: Validate translations
  run: |
    npm run i18n:validate
    npm run i18n:check-completeness
    npm run i18n:check-consistency
```

## Maintenance

### Mise à Jour des Métadonnées

1. **Révision régulière** : Vérifier la pertinence des métadonnées
2. **Feedback utilisateur** : Intégrer les retours sur les traductions
3. **Évolution de l'interface** : Adapter aux changements d'UI
4. **Nouveaux domaines** : Ajouter les métadonnées pour les nouvelles fonctionnalités

### Métriques de Qualité

- **Couverture** : % de clés avec métadonnées complètes
- **Cohérence** : Respect des conventions de nommage
- **Validation** : % de traductions sans erreurs
- **Utilisation** : Clés utilisées vs définies

## Ressources

### Fichiers de Référence

- `frontend/src/lib/i18n/translation-metadata.json` - Métadonnées détaillées
- `frontend/src/lib/i18n/types/translation-metadata.ts` - Types TypeScript
- `frontend/src/lib/i18n/locales/fr.json` - Traductions françaises avec contexte
- `frontend/src/lib/i18n/locales/en.json` - Traductions anglaises avec contexte

### Documentation Complémentaire

- [Guide du développeur i18n](./i18n-developer-guide.md)
- [Guide du traducteur](./i18n-translator-guide.md)
- [Outils de validation](./i18n-tools.md)

---

*Guide mis à jour le 2024-01-01 - Version 1.0.0*