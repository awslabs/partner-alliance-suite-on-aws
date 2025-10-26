# Guide de Vérification TypeScript

Ce guide explique comment utiliser les outils de vérification TypeScript améliorés pour diagnostiquer et corriger les erreurs de type de manière efficace.

## Scripts Disponibles

### Scripts de Base

```bash
# Vérification complète de tout le projet
npm run check

# Vérification en mode watch (surveillance continue)
npm run check:watch

# Vérification avec configuration de production
npm run check:prod
```

### Scripts Filtrés

```bash
# Vérification d'un dossier ou fichier spécifique
npm run check:filter -- [chemin]

# Exemples d'utilisation
npm run check:filter -- src/routes/dashboard/cvp
npm run check:filter -- src/lib/components/swot
npm run check:filter -- src/routes/dashboard/cvp/[id]/page.test.ts
```

### Scripts Prédéfinis

```bash
# Vérification par domaine
npm run check:cvp          # Routes CVP
npm run check:components   # Composants UI
npm run check:stores       # Stores Svelte
npm run check:services     # Services API
npm run check:types        # Définitions de types
npm run check:utils        # Utilitaires
```

## Stratégie de Correction par Lots

### Approche Recommandée

1. **Identifier le scope** : Utiliser les scripts filtrés pour isoler les erreurs
2. **Corriger par petits groupes** : Maximum 5-10 erreurs à la fois
3. **Tester après chaque lot** : Vérifier que les corrections n'introduisent pas de nouvelles erreurs
4. **Progresser méthodiquement** : Passer au lot suivant une fois le précédent validé

### Exemple de Workflow

```bash
# 1. Identifier les erreurs dans un domaine spécifique
npm run check:cvp

# 2. Corriger les 5 premières erreurs
# ... modifications de code ...

# 3. Vérifier que les corrections sont valides
npm run check:cvp

# 4. Répéter jusqu'à résolution complète
```

## Types d'Erreurs Courantes

### 1. Propriétés Manquantes dans les Types

**Erreur typique :**
```
Property 'createdBy' is missing in type '{ id: string; version: number; ... }' 
but required in type 'NarrativeMetadata'.
```

**Solution :**
```typescript
// ❌ Avant
const metadata = { id: 'test', version: 1, createdAt: '2024-01-01', isGenerated: true };

// ✅ Après
const metadata = { 
  id: 'test', 
  version: 1, 
  createdAt: '2024-01-01', 
  isGenerated: true,
  createdBy: 'test-user'  // Propriété manquante ajoutée
};
```

### 2. Types d'Import Manquants

**Erreur typique :**
```
Module '"$lib/types"' has no exported member 'CVP'.
```

**Solution :**
```typescript
// Vérifier que le type est bien exporté dans le fichier de types
// ou utiliser le bon chemin d'import
import type { CVP } from '$lib/types/cvp';
// ou
import type { CVP } from '../shared-types';
```

### 3. Structures de Données Incomplètes

**Erreur typique :**
```
Type '{ narratives: NarrativeMetadata[]; }' is missing properties 
'sourceType', 'sourceName' from type 'NarrativeListResponse'.
```

**Solution :**
```typescript
// ❌ Avant
const response = { narratives: [] };

// ✅ Après
const response = { 
  narratives: [],
  sourceType: 'cvp',
  sourceName: 'Test CVP'
};
```

## Conseils d'Optimisation

### Filtrage Efficace

```bash
# Pour un fichier de test spécifique
npm run check:filter -- src/routes/dashboard/cvp/[id]/end-to-end.test.ts

# Pour tous les tests d'un dossier
npm run check:filter -- src/routes/dashboard/cvp/[id]

# Pour un composant spécifique
npm run check:filter -- src/lib/components/narrative
```

### Priorisation des Corrections

1. **Types partagés** : Commencer par `src/shared-types.ts` et `src/lib/types/`
2. **Services** : Corriger les services API qui sont utilisés partout
3. **Composants de base** : Corriger les composants réutilisables
4. **Pages spécifiques** : Terminer par les pages et tests

### Éviter les Régressions

```bash
# Après chaque lot de corrections, vérifier l'impact global
npm run check

# Si trop d'erreurs, revenir à la vérification filtrée
npm run check:filter -- [dossier-modifié]
```

## Debugging Avancé

### Options de svelte-check

Le script utilise `svelte-check` avec les options suivantes :
- `--tsconfig` : Utilise la configuration TypeScript du projet
- `--workspace` : Limite la vérification au dossier spécifié

### Logs Détaillés

Pour plus de détails sur les erreurs :
```bash
# Le script affiche automatiquement :
# - Le chemin vérifié
# - Le workspace utilisé
# - Le statut de chaque étape
```

### Résolution de Problèmes

Si le script ne fonctionne pas :

1. **Vérifier Node.js** : Version 18+ recommandée
2. **Nettoyer les dépendances** :
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```
3. **Synchroniser SvelteKit** :
   ```bash
   npx svelte-kit sync
   ```

## Intégration avec l'IDE

### VS Code

Les erreurs TypeScript apparaissent automatiquement dans l'éditeur. Les scripts de vérification sont complémentaires pour :
- Validation avant commit
- Vérification batch de dossiers entiers
- Intégration dans les pipelines CI/CD

### Configuration Recommandée

```json
// .vscode/settings.json
{
  "typescript.preferences.includePackageJsonAutoImports": "on",
  "typescript.suggest.autoImports": true,
  "svelte.enable-ts-plugin": true
}
```

## Métriques et Suivi

### Suivi des Progrès

```bash
# Compter les erreurs avant correction
npm run check:cvp 2>&1 | grep "Error:" | wc -l

# Compter après correction pour mesurer les progrès
```

### Objectifs de Qualité

- **0 erreur TypeScript** dans les types partagés
- **< 10 erreurs** par domaine fonctionnel
- **0 erreur** dans les nouveaux développements

Cette approche méthodique permet de maintenir la qualité du code TypeScript tout en gardant un workflow de développement efficace.