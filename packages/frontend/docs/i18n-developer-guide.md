# Guide du Développeur - Système i18n

## Vue d'Ensemble

Ce guide fournit toutes les informations nécessaires aux développeurs pour utiliser et maintenir le système d'internationalisation (i18n) de l'application Partner Alliance Suite on AWS.

## Architecture du Système

### Structure des Fichiers

```
frontend/src/lib/i18n/
├── index.ts                    # Configuration principale et exports
├── lazy-loader.ts              # Chargement paresseux des traductions
├── translation-cache.ts        # Système de cache côté client
├── compression.ts              # Utilitaires de compression
├── locales/
│   └── domains/               # Traductions organisées par domaine
│       ├── fr/               # Traductions françaises
│       │   ├── common.json
│       │   ├── navigation.json
│       │   ├── business-plan.json
│       │   ├── swot.json
│       │   ├── cvp.json
│       │   ├── solution-matrix.json
│       │   ├── customer-references.json
│       │   └── apn-designations.json
│       └── en/               # Traductions anglaises
│           └── [mêmes fichiers]
├── tools/                    # Outils de développement
│   ├── audit.ts
│   ├── validate.ts
│   └── generate.ts
├── tests/                    # Tests du système i18n
└── scripts/                  # Scripts de maintenance
```

### Composants Principaux

#### 1. Configuration Principale (`index.ts`)
```typescript
import { init, locale, _ } from 'svelte-i18n';
import { TranslationCache } from './translation-cache';
import { LazyLoader } from './lazy-loader';

// Configuration des langues supportées
export const SUPPORTED_LOCALES = ['fr', 'en'];
export const DEFAULT_LOCALE = 'fr';

// Initialisation du système
export async function initI18n() {
  await init({
    fallbackLocale: DEFAULT_LOCALE,
    initialLocale: getInitialLocale()
  });
}
```

#### 2. Chargement Paresseux (`lazy-loader.ts`)
```typescript
export class LazyLoader {
  static async loadDomain(domain: string, locale: string): Promise<any> {
    const translations = await import(`./locales/domains/${locale}/${domain}.json`);
    return translations.default;
  }
}
```

#### 3. Cache des Traductions (`translation-cache.ts`)
```typescript
export class TranslationCache {
  private static cache = new Map<string, any>();
  
  static get(key: string): any {
    return this.cache.get(key);
  }
  
  static set(key: string, value: any): void {
    this.cache.set(key, value);
  }
}
```

## Utilisation dans les Composants

### Import et Configuration

```svelte
<script>
  import { _ } from 'svelte-i18n';
  // ou pour les scripts TypeScript
  import { _ } from '$lib/i18n';
</script>
```

### Traduction de Texte Simple

```svelte
<!-- Dans le template -->
<h1>{$_('common.actions.create')}</h1>
<button>{$_('common.actions.save')}</button>

<!-- Dans les attributs -->
<input placeholder={$_('common.forms.placeholder.search')} />
<img alt={$_('common.images.logo')} />
```

### Traduction avec Interpolation

```svelte
<script>
  let userName = 'John Doe';
  let itemCount = 5;
</script>

<!-- Interpolation simple -->
<p>{$_('common.messages.welcome', { values: { name: userName } })}</p>

<!-- Interpolation avec pluriels -->
<p>{$_('common.messages.itemCount', { values: { count: itemCount } })}</p>
```

### Traduction dans les Scripts

```typescript
import { get } from 'svelte/store';
import { _ } from '$lib/i18n';

function showAlert() {
  const message = get(_)('common.messages.success');
  alert(message);
}

// Ou avec la fonction t pour les contextes non-réactifs
import { t } from '$lib/i18n';

async function processData() {
  try {
    // traitement...
    console.log(t('common.messages.processing'));
  } catch (error) {
    console.error(t('common.messages.error'));
  }
}
```

## Conventions de Nommage des Clés

### Structure Hiérarchique

Les clés de traduction suivent une structure hiérarchique claire :

```
[domaine].[catégorie].[élément].[spécificité]
```

### Exemples de Conventions

#### Domaines
- `common` - Éléments communs à toute l'application
- `navigation` - Éléments de navigation
- `business-plan` - Domaine Business Plan
- `swot` - Domaine SWOT
- `cvp` - Domaine CVP
- `solution-matrix` - Domaine Solution Matrix
- `customer-references` - Domaine Customer References
- `apn-designations` - Domaine APN Designations

#### Catégories Communes
- `actions` - Boutons et actions utilisateur
- `states` - États de l'application (loading, error, success)
- `forms` - Éléments de formulaires
- `messages` - Messages et notifications
- `labels` - Labels et titres
- `descriptions` - Descriptions et textes d'aide

#### Exemples Complets
```json
{
  "common": {
    "actions": {
      "create": "Créer",
      "edit": "Modifier",
      "delete": "Supprimer",
      "save": "Sauvegarder",
      "cancel": "Annuler"
    },
    "states": {
      "loading": "Chargement...",
      "error": "Erreur",
      "success": "Succès",
      "empty": "Aucun élément"
    },
    "forms": {
      "required": "Ce champ est requis",
      "invalid": "Format invalide",
      "placeholder": {
        "search": "Rechercher...",
        "email": "Adresse e-mail",
        "name": "Nom"
      }
    }
  }
}
```

### Règles de Nommage

#### ✅ Bonnes Pratiques
- **Utiliser camelCase** pour les clés : `businessPlan`, `customerReferences`
- **Être descriptif** : `forms.validation.emailInvalid` plutôt que `forms.error1`
- **Grouper logiquement** : Regrouper les éléments liés sous une même catégorie
- **Éviter la redondance** : `actions.create` plutôt que `actions.createAction`
- **Utiliser des verbes** pour les actions : `create`, `edit`, `delete`
- **Utiliser des noms** pour les états : `loading`, `success`, `error`

#### ❌ À Éviter
- **Clés trop génériques** : `text1`, `label`, `button`
- **Clés trop spécifiques** : `businessPlanCreateFormSubmitButtonText`
- **Caractères spéciaux** : Éviter les espaces, tirets dans les clés
- **Abréviations obscures** : `btn`, `txt`, `lbl`

## Ajout de Nouvelles Traductions

### Processus Standard

#### 1. Identifier le Domaine
Déterminer dans quel domaine la nouvelle traduction appartient :
- Élément commun → `common`
- Navigation → `navigation`
- Fonctionnalité spécifique → domaine correspondant

#### 2. Définir la Clé
Suivre les conventions de nommage :
```typescript
// Exemple pour un nouveau bouton d'export
const key = 'business-plan.actions.exportPptx';
```

#### 3. Ajouter dans les Fichiers de Traduction
```json
// frontend/src/lib/i18n/locales/domains/fr/business-plan.json
{
  "actions": {
    "exportPptx": "Exporter PPTX"
  }
}

// frontend/src/lib/i18n/locales/domains/en/business-plan.json
{
  "actions": {
    "exportPptx": "Export PPTX"
  }
}
```

#### 4. Utiliser dans le Code
```svelte
<button on:click={exportToPptx}>
  {$_('business-plan.actions.exportPptx')}
</button>
```

#### 5. Valider
```bash
npm run i18n:validate
```

### Traductions avec Paramètres

#### Définition
```json
{
  "messages": {
    "itemsFound": "{{count}} élément(s) trouvé(s)",
    "welcomeUser": "Bienvenue, {{name}} !",
    "lastUpdated": "Dernière mise à jour : {{date}}"
  }
}
```

#### Utilisation
```svelte
<script>
  let count = 5;
  let userName = 'Marie';
  let lastUpdate = '2024-01-15';
</script>

<p>{$_('messages.itemsFound', { values: { count } })}</p>
<h1>{$_('messages.welcomeUser', { values: { name: userName } })}</h1>
<small>{$_('messages.lastUpdated', { values: { date: lastUpdate } })}</small>
```

### Gestion des Pluriels

#### Définition (Français)
```json
{
  "messages": {
    "itemCount": {
      "zero": "Aucun élément",
      "one": "{{count}} élément",
      "other": "{{count}} éléments"
    }
  }
}
```

#### Définition (Anglais)
```json
{
  "messages": {
    "itemCount": {
      "zero": "No items",
      "one": "{{count}} item",
      "other": "{{count}} items"
    }
  }
}
```

#### Utilisation
```svelte
<p>{$_('messages.itemCount', { values: { count: itemCount } })}</p>
```

## Outils de Développement

### Scripts Disponibles

#### Validation des Traductions
```bash
# Valider toutes les traductions
npm run i18n:validate

# Valider une langue spécifique
npm run i18n:validate -- --locale=en

# Valider un domaine spécifique
npm run i18n:validate -- --domain=business-plan
```

#### Audit des Textes Codés en Dur
```bash
# Audit complet
npm run i18n:audit

# Audit d'un répertoire spécifique
npm run i18n:audit -- --path=src/routes/dashboard

# Générer un rapport HTML
npm run i18n:audit -- --format=html
```

#### Génération de Clés Manquantes
```bash
# Générer les clés manquantes
npm run i18n:generate

# Mode interactif
npm run i18n:generate -- --interactive

# Générer pour une langue spécifique
npm run i18n:generate -- --locale=en
```

### Utilisation Programmatique

#### Validation dans les Tests
```typescript
import { TranslationValidator } from '$lib/i18n/tools/validate';

describe('Translations', () => {
  it('should have all keys in both languages', async () => {
    const report = await TranslationValidator.validateAll();
    expect(report.errors).toHaveLength(0);
  });
});
```

#### Audit Programmatique
```typescript
import { TranslationAuditor } from '$lib/i18n/tools/audit';

const report = await TranslationAuditor.auditProject();
console.log(`Found ${report.totalTexts} hardcoded texts`);
```

## Intégration CI/CD

### Hooks Pre-commit

Le système inclut des hooks pre-commit pour valider les traductions :

```bash
# Installation des hooks
npm run i18n:install-hooks

# Les hooks valident automatiquement :
# - Cohérence entre les langues
# - Syntaxe JSON
# - Clés manquantes
# - Textes codés en dur
```

### Pipeline CI

```yaml
# .github/workflows/i18n-validation.yml
name: I18n Validation

on: [push, pull_request]

jobs:
  validate-translations:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run i18n:validate
      - run: npm run i18n:audit
```

## Optimisation et Performance

### Chargement Paresseux

Le système charge automatiquement les traductions par domaine :

```typescript
// Chargement automatique lors de l'accès à une route
// /dashboard/business-plan → charge business-plan.json
// /dashboard/swot → charge swot.json
```

### Cache des Traductions

```typescript
import { TranslationCache } from '$lib/i18n/translation-cache';

// Le cache est automatiquement géré
// Invalidation lors du changement de langue
// Persistance dans localStorage
```

### Compression

```typescript
// Les fichiers de traduction sont automatiquement compressés
// Réduction de ~40% de la taille des bundles
// Décompression transparente côté client
```

## Débogage et Dépannage

### Mode Debug

```typescript
// Activer le mode debug
localStorage.setItem('i18n-debug', 'true');

// Logs détaillés dans la console :
// - Clés manquantes
// - Chargements de domaines
// - Erreurs d'interpolation
```

### Problèmes Courants

#### Clé de Traduction Manquante
```
Symptôme : Affichage de la clé au lieu du texte traduit
Solution : Vérifier que la clé existe dans tous les fichiers de langue
```

#### Interpolation Échouée
```
Symptôme : Paramètres non remplacés ({{name}} affiché tel quel)
Solution : Vérifier la syntaxe des paramètres et leur passage
```

#### Chargement de Domaine Échoué
```
Symptôme : Traductions non chargées pour un domaine
Solution : Vérifier l'existence du fichier JSON et sa syntaxe
```

### Outils de Debug

```typescript
// Vérifier l'état du cache
console.log(TranslationCache.getStats());

// Vérifier les domaines chargés
console.log(LazyLoader.getLoadedDomains());

// Forcer le rechargement d'un domaine
await LazyLoader.reloadDomain('business-plan', 'fr');
```

## Tests

### Tests Unitaires

```typescript
import { render } from '@testing-library/svelte';
import { init, locale } from 'svelte-i18n';
import Component from './Component.svelte';

describe('Component with i18n', () => {
  beforeEach(async () => {
    await init({ fallbackLocale: 'fr', initialLocale: 'fr' });
  });

  it('should display translated text', () => {
    const { getByText } = render(Component);
    expect(getByText('Créer')).toBeInTheDocument();
  });

  it('should change language', async () => {
    const { getByText } = render(Component);
    
    locale.set('en');
    await tick();
    
    expect(getByText('Create')).toBeInTheDocument();
  });
});
```

### Tests d'Intégration

```typescript
import { TranslationValidator } from '$lib/i18n/tools/validate';

describe('Translation Integration', () => {
  it('should have consistent translations across languages', async () => {
    const report = await TranslationValidator.validateConsistency();
    expect(report.errors).toHaveLength(0);
  });
});
```

## Bonnes Pratiques

### ✅ À Faire

1. **Utiliser les clés descriptives** : `business-plan.actions.create` plutôt que `bp.btn1`
2. **Grouper logiquement** : Organiser les clés par domaine et catégorie
3. **Valider régulièrement** : Lancer `npm run i18n:validate` avant chaque commit
4. **Tester dans les deux langues** : Vérifier l'affichage en français et anglais
5. **Utiliser les outils** : Exploiter l'audit et la génération automatique
6. **Documenter les contextes** : Ajouter des commentaires pour les traducteurs
7. **Prévoir l'extensibilité** : Structure permettant l'ajout de nouvelles langues

### ❌ À Éviter

1. **Textes codés en dur** : Toujours utiliser le système de traduction
2. **Clés dupliquées** : Réutiliser les clés existantes quand possible
3. **Traductions littérales** : Adapter au contexte culturel
4. **Oublier les pluriels** : Gérer les formes singulier/pluriel
5. **Ignorer les erreurs** : Corriger immédiatement les problèmes détectés
6. **Modifications directes** : Utiliser les outils plutôt que l'édition manuelle
7. **Tests incomplets** : Tester tous les scénarios d'usage

## Ressources Supplémentaires

### Documentation Externe
- [svelte-i18n Documentation](https://github.com/kaisermann/svelte-i18n)
- [ICU Message Format](https://formatjs.io/docs/core-concepts/icu-syntax/)
- [Pluralization Rules](https://unicode-org.github.io/cldr-staging/charts/37/supplemental/language_plural_rules.html)

### Fichiers de Référence
- `frontend/docs/i18n-translator-guide.md` - Guide pour les traducteurs
- `frontend/docs/i18n-tools.md` - Documentation des outils
- `frontend/src/lib/i18n/tests/` - Exemples de tests

### Support
- **Issues GitHub** : Pour signaler des bugs ou demander des fonctionnalités
- **Documentation interne** : Guides spécifiques au projet
- **Code Review** : Validation par l'équipe des modifications i18n

---

**Dernière mise à jour** : 2024-01-15
**Version** : 1.0.0