# Guide de Migration I18n

## Vue d'Ensemble

Ce guide vous aide à migrer progressivement l'application vers l'internationalisation avec `svelte-i18n`.

## 🎯 Stratégie de Migration

### Phase 1: Configuration ✅
- [x] Installation de `svelte-i18n`
- [x] Configuration de base
- [x] Fichiers de traduction FR/EN
- [x] Scripts de validation
- [x] Tests unitaires

### Phase 2: Composants Core (En cours)
- [ ] Navigation principale
- [ ] Composants UI communs (boutons, modales, etc.)
- [ ] Messages d'erreur globaux
- [ ] Composants de formulaire

### Phase 3: Pages Principales
- [x] Dashboard (exemple terminé)
- [ ] Pages de liste (customer-references, etc.)
- [ ] Pages de détail
- [ ] Pages d'édition

### Phase 4: Domaines Métier
- [ ] Business Plans
- [ ] CVP
- [ ] SWOT Analysis
- [ ] Solution Matrix
- [ ] Working Backwards

## 🔧 Outils Disponibles

### Scripts NPM
```bash
# Extraire les textes hardcodés
npm run i18n:extract

# Valider les traductions
npm run i18n:validate

# Vérifier les types TypeScript
npm run check:filter -- src/lib/i18n
```

### Composants Utiles
- `LanguageSelector.svelte` - Sélecteur de langue
- `$_()` - Fonction de traduction principale
- `$locale` - Store de la locale courante

## 📝 Patterns de Migration

### 1. Textes Simples
```svelte
<!-- ❌ AVANT -->
<h1>Tableau de bord</h1>

<!-- ✅ APRÈS -->
<script>
  import { _ } from '$lib/i18n';
</script>
<h1>{$_('dashboard.title')}</h1>
```

### 2. Textes avec Variables
```svelte
<!-- ❌ AVANT -->
<p>Bienvenue {userName}</p>

<!-- ✅ APRÈS -->
<p>{$_('welcome.message', { values: { name: userName } })}</p>
```

### 3. Pluralisation
```json
// fr.json
{
  "items": {
    "zero": "Aucun élément",
    "one": "Un élément", 
    "other": "{count} éléments"
  }
}
```

```svelte
<p>{$_('items', { values: { count: itemCount } })}</p>
```

### 4. Formatage de Dates
```svelte
<!-- ❌ AVANT -->
<span>{new Date(date).toLocaleDateString('fr-FR')}</span>

<!-- ✅ APRÈS -->
<script>
  import { locale } from '$lib/i18n';
  
  $: formattedDate = new Date(date).toLocaleDateString($locale);
</script>
<span>{formattedDate}</span>
```

## 🗂️ Organisation des Traductions

### Structure Recommandée
```json
{
  "common": {
    "actions": { "save": "...", "cancel": "..." },
    "states": { "loading": "...", "error": "..." },
    "navigation": { "back": "...", "next": "..." }
  },
  "dashboard": {
    "title": "...",
    "metrics": { ... }
  },
  "businessPlan": {
    "title": "...",
    "form": { ... },
    "validation": { ... }
  }
}
```

### Conventions de Nommage
- **Domaines** : `dashboard`, `businessPlan`, `cvp`
- **Sections** : `title`, `form`, `validation`, `messages`
- **Actions** : `save`, `cancel`, `delete`, `create`
- **États** : `loading`, `error`, `success`, `empty`

## 🧪 Tests

### Test d'un Composant
```typescript
import { render } from '@testing-library/svelte';
import { setupI18nForTests } from '$lib/i18n/test-utils';
import MyComponent from './MyComponent.svelte';

describe('MyComponent', () => {
  beforeAll(async () => {
    await setupI18nForTests();
  });

  it('should display translated text', () => {
    const { getByText } = render(MyComponent);
    expect(getByText('Tableau de bord')).toBeInTheDocument();
  });
});
```

### Mock pour Tests Unitaires
```typescript
// Pour les tests rapides sans chargement complet
vi.mock('$lib/i18n', () => ({
  _: vi.fn().mockImplementation((key) => mockTranslations[key] || key),
  locale: { subscribe: vi.fn() }
}));
```

## 📋 Checklist par Composant

Pour chaque composant à migrer :

- [ ] **Identifier** tous les textes hardcodés
- [ ] **Ajouter** les traductions dans `fr.json` et `en.json`
- [ ] **Importer** `{ _ }` depuis `$lib/i18n`
- [ ] **Remplacer** les textes par `$_('key')`
- [ ] **Tester** visuellement en FR et EN
- [ ] **Ajouter** des tests unitaires
- [ ] **Valider** avec `npm run i18n:validate`

## 🚨 Pièges à Éviter

### ❌ Ne Pas Faire
```svelte
<!-- Traduction dans le script -->
<script>
  const title = $_('dashboard.title'); // ❌ Pas réactif
</script>

<!-- Clés dynamiques -->
<p>{$_(`dynamic.${variable}.key`)}</p> <!-- ❌ Difficile à maintenir -->

<!-- Traductions imbriquées -->
<p>{$_('welcome')} {$_('user.name')}</p> <!-- ❌ Préférer une seule clé -->
```

### ✅ Bonnes Pratiques
```svelte
<!-- Réactivité -->
<h1>{$_('dashboard.title')}</h1> <!-- ✅ Réactif -->

<!-- Clés statiques -->
<p>{$_('dashboard.welcome.message', { values: { name: userName } })}</p>

<!-- Traductions complètes -->
<p>{$_('dashboard.welcome.full', { values: { name: userName } })}</p>
```

## 📊 Suivi des Progrès

### Métriques
- **Composants migrés** : 1/50+ (Dashboard terminé)
- **Clés de traduction** : 31 clés disponibles
- **Couverture de tests** : 100% pour l'i18n core
- **Langues supportées** : FR (100%), EN (100%)

### Prochaines Étapes
1. **Navigation** - Migrer le menu principal
2. **Composants UI** - Boutons, modales, formulaires
3. **Pages de liste** - Customer references, etc.
4. **Domaines métier** - Business plans, CVP, etc.

## 🔗 Ressources

- [Documentation svelte-i18n](https://github.com/kaisermann/svelte-i18n)
- [Guide SvelteKit i18n](https://kit.svelte.dev/docs/i18n)
- [Intl API](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl)

Cette migration progressive garantit une internationalisation robuste sans casser l'application existante.