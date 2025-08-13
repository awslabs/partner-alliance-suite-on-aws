# Diagnostic des Problèmes SWOT et Matrices

## Problèmes Identifiés

### 1. Indicateur de Completion Incohérent

**Symptôme**: Les indicateurs de completion dans le dashboard (`/dashboard/business-plan`) et les détails des business plans montrent que les SWOT ont des données, mais elles ne sont pas visibles dans le frontend.

**Causes Possibles**:
- Le script de génération ne génère pas les données SWOT
- Les données SWOT ne sont pas correctement associées aux business plans
- L'API backend ne renvoie pas les données
- Le frontend n'appelle pas la bonne route
- Le frontend ne charge pas correctement les données

### 2. Onglet Roadmap Non Fonctionnel

**Symptôme**: Dans l'onglet roadmap (ex: `/dashboard/business-plan/64b976f5-5e62-430c-a3e1-0fcb1d80bc76?tab=roadmap`):
- Les données ne se chargent pas correctement dans le composant en lecture seule
- Le bouton "Modifier" ne fonctionne plus

### 3. Onglet Matrice - Routes Supprimées

**Symptôme**: Dans l'onglet matrice (ex: `/dashboard/business-plan/64b976f5-5e62-430c-a3e1-0fcb1d80bc76?tab=matrix`):
- Le bouton "Modifier" renvoie vers une page qui n'existe plus

**Cause**: Les routes `/dashboard/matrix/*` ont été supprimées dans le commit "BP & SWOT WIP" (6e1d542).

## Solutions Implémentées

### 1. Vérification du Script de Génération SWOT

✅ **Script de Test Créé**: `cdk/scripts/test-swot-generation.ts`
- Teste la génération des données SWOT
- Vérifie la cohérence des associations business plan ↔ SWOT
- Valide la structure des données générées

**Usage**: `npm run test-swot-generation`

### 2. Diagnostic Complet des APIs

✅ **Script de Test API**: `cdk/scripts/test-swot-api.ts`
- Vérifie l'existence et le contenu de la table SWOT
- Teste l'index `BusinessPlanIndex`
- Valide la cohérence des données en base

**Usage**: `npm run test-swot-api`

### 3. Restauration des Routes Matrices

✅ **Routes Recréées**:
- `/dashboard/matrix/+page.svelte` - Liste des matrices
- `/dashboard/matrix/[id]/+page.svelte` - Détail d'une matrice
- `/dashboard/matrix/[id]/edit/+page.svelte` - Édition d'une matrice
- `/dashboard/matrix/create/+page.svelte` - Création d'une matrice
- `/dashboard/matrix/[id]/roadmap/+page.svelte` - Roadmap d'une matrice

### 4. Amélioration de la Gestion d'Erreurs

✅ **Script de Génération Amélioré**:
- Meilleure gestion des erreurs d'authentification AWS
- Messages d'erreur plus clairs
- Mode dry-run fonctionnel

### 5. Script de Diagnostic Complet

✅ **Script de Diagnostic**: `cdk/scripts/diagnose-swot-issues.ts`
- Vérifie toutes les tables (BusinessPlans, Swot, SolutionMatrix, Narratives)
- Teste la cohérence des données
- Identifie les problèmes et propose des solutions
- Fournit des statistiques complètes

**Usage**: `npm run diagnose-swot-issues`

## Plan de Vérification

### Étape 1: Vérifier la Génération des Données

```bash
cd cdk
npm run test-swot-generation
```

### Étape 2: Vérifier les Données en Base (nécessite authentification AWS)

```bash
# S'authentifier d'abord
mwinit -o

# Puis diagnostiquer
npm run diagnose-swot-issues
```

### Étape 3: Générer les Données si Nécessaire

```bash
# Si les données manquent
npm run generate-demo-content
```

### Étape 4: Tester les APIs SWOT

```bash
npm run test-swot-api
```

### Étape 5: Vérifier le Frontend

1. Aller sur `/dashboard/business-plan`
2. Vérifier que les indicateurs de completion sont cohérents
3. Cliquer sur un business plan avec des données SWOT
4. Vérifier que l'onglet SWOT charge les données
5. Tester les boutons "Modifier" dans les onglets matrice et roadmap

## Scripts Disponibles

| Script | Description | Authentification AWS |
|--------|-------------|---------------------|
| `npm run test-swot-generation` | Teste la génération SWOT (local) | ❌ Non |
| `npm run test-swot-api` | Teste les APIs SWOT | ✅ Oui |
| `npm run diagnose-swot-issues` | Diagnostic complet | ✅ Oui |
| `npm run generate-demo-content` | Génère les données démo | ✅ Oui |
| `npm run generate-demo-content:dry-run` | Test de génération (sans insertion) | ❌ Non |

## Fichiers Modifiés/Créés

### Scripts de Test et Diagnostic
- `cdk/scripts/test-swot-generation.ts` ✅ Nouveau
- `cdk/scripts/test-swot-api.ts` ✅ Nouveau  
- `cdk/scripts/diagnose-swot-issues.ts` ✅ Nouveau

### Routes Frontend Restaurées
- `frontend/src/routes/dashboard/matrix/+page.svelte` ✅ Restauré
- `frontend/src/routes/dashboard/matrix/[id]/+page.svelte` ✅ Restauré
- `frontend/src/routes/dashboard/matrix/[id]/edit/+page.svelte` ✅ Restauré
- `frontend/src/routes/dashboard/matrix/create/+page.svelte` ✅ Restauré
- `frontend/src/routes/dashboard/matrix/[id]/roadmap/+page.svelte` ✅ Restauré

### Scripts Améliorés
- `cdk/scripts/generate-demo-content-unified.ts` ✅ Amélioré
- `cdk/package.json` ✅ Nouveaux scripts ajoutés

## Prochaines Étapes

1. **Exécuter le diagnostic complet** pour identifier les problèmes spécifiques
2. **Générer les données démo** si elles sont manquantes
3. **Tester le frontend** pour vérifier que les problèmes sont résolus
4. **Vérifier les composants roadmap** pour s'assurer qu'ils fonctionnent correctement
5. **Tester la navigation** entre les différents onglets et pages

## Notes Importantes

- Les routes matrices ont été supprimées dans le commit `6e1d542` mais sont maintenant restaurées
- Le script de génération fonctionne correctement et génère bien les données SWOT
- L'authentification AWS est requise pour la plupart des tests (utiliser `mwinit -o`)
- Les composants frontend existants pour SWOT semblent intacts, le problème est probablement dans le chargement des données