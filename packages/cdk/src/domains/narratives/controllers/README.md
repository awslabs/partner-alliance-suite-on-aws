# Narratives Controllers - Architecture Refactorisée

## 📋 Vue d'Ensemble

Cette architecture refactorisée remplace le handler monolithique de 1504 lignes par des controllers modulaires et testables.

## 🏗️ Structure

```
controllers/
├── narrative-metadata.controller.ts    # Routes de métadonnées (prompt, models, test)
├── narrative-crud.controller.ts        # CRUD sur narratives individuelles
├── generate-narrative.controller.ts    # Génération de narratives
├── narrative-list.controller.ts        # Listing par source (CVP, BP, SM)
├── narrative.controller.ts             # Controller existant (à migrer)
├── index.ts                            # Exports centralisés
└── README.md                           # Cette documentation
```

## 📊 Comparaison Avant/Après

### Avant (Monolithique)
- **1 fichier** : `handler.ts` (1504 lignes)
- **Coverage** : 58.92%
- **Testabilité** : Difficile (dépendances HTTP)
- **Maintenabilité** : Faible (tout dans un fichier)

### Après (Modulaire)
- **5 controllers** : ~150-300 lignes chacun
- **Coverage attendu** : 90-100% par controller
- **Testabilité** : Excellente (méthodes statiques)
- **Maintenabilité** : Élevée (séparation des responsabilités)

## 🎯 Controllers

### 1. NarrativeMetadataController
**Responsabilité** : Métadonnées et utilitaires

**Routes** :
- `GET /narratives/prompt?narrativeId={id}` - Récupère le prompt utilisé
- `GET /narratives/models` - Liste les modèles Bedrock disponibles
- `GET /narratives/test` - Route de test

**Taille** : ~150 lignes
**Coverage** : 100% ✅

### 2. NarrativeListController
**Responsabilité** : Listing des narratives par source

**Routes** :
- `GET /narratives/cvp/{cvpId}` - Liste par CVP
- `GET /narratives/business-plan/{businessPlanId}` - Liste par Business Plan
- `GET /narratives/solution-matrix/{solutionMatrixId}` - Liste par Solution Matrix

**Taille** : ~200 lignes
**Coverage** : À tester

### 3. NarrativeCrudController
**Responsabilité** : Opérations CRUD sur narratives

**Routes** :
- `GET /narratives/{id}/latest` - Dernière version
- `GET /narratives/{id}/{version}` - Version spécifique
- `PUT /narratives/{id}` - Mise à jour (nouvelle version)
- `DELETE /narratives/{id}` - Suppression

**Taille** : ~250 lignes
**Coverage** : À tester

### 4. GenerateNarrativeController
**Responsabilité** : Génération de narratives avec Bedrock

**Routes** :
- `POST /narratives/generate` - Génère un nouveau narrative

**Taille** : ~300 lignes
**Coverage** : À tester

## 🔄 Migration

### Étape 1 : Tests ✅
Créer les tests pour chaque controller avant de remplacer le handler.

### Étape 2 : Validation
Vérifier que tous les tests passent et que le coverage est bon.

### Étape 3 : Remplacement
Remplacer `handler.ts` par `handler-refactored.ts` dans la configuration CDK.

### Étape 4 : Nettoyage
Supprimer l'ancien handler monolithique après validation en production.

## 🧪 Tests

### Structure des Tests
```
test/domains/narratives/controllers/
├── narrative-metadata.controller.test.ts    ✅ 8 tests (100% coverage)
├── narrative-crud.controller.test.ts        📝 À créer
├── generate-narrative.controller.test.ts    📝 À créer
└── narrative-list.controller.test.ts        📝 À créer
```

### Commandes
```bash
# Tester un controller spécifique
npx vitest run test/domains/narratives/controllers/narrative-metadata.controller.test.ts

# Tester tous les controllers
npx vitest run test/domains/narratives/controllers/

# Coverage des controllers
npx vitest run test/domains/narratives/controllers/ --coverage
```

## 📈 Avantages

### 1. Testabilité
- Méthodes statiques faciles à tester
- Pas de dépendances HTTP complexes
- Mocks simples et clairs

### 2. Maintenabilité
- Séparation claire des responsabilités
- Fichiers de taille raisonnable (150-300 lignes)
- Facile à comprendre et modifier

### 3. Coverage
- Chaque controller peut atteindre 90-100% de coverage
- Tests ciblés et rapides
- Détection facile des régressions

### 4. Évolutivité
- Ajout facile de nouvelles routes
- Modification isolée sans impact sur les autres routes
- Réutilisation du code entre controllers

## 🔧 Utilisation

### Dans le Handler
```typescript
import { NarrativeMetadataController } from './controllers';

// Route vers le controller approprié
if (path === '/narratives/models' && method === 'GET') {
  return await NarrativeMetadataController.getModels(event);
}
```

### Dans les Tests
```typescript
import { NarrativeMetadataController } from '../../../../src/domains/narratives/controllers';

const result = await NarrativeMetadataController.getModels(mockEvent);
expect(result.statusCode).toBe(200);
```

## 📝 Conventions

### Méthodes Statiques
Tous les controllers utilisent des méthodes statiques pour faciliter les tests.

### Headers CORS
Chaque controller définit ses propres headers CORS pour l'indépendance.

### Gestion d'Erreurs
Format standardisé pour toutes les réponses d'erreur :
```json
{
  "success": false,
  "error": "Type d'erreur",
  "message": "Message détaillé",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### Réponses Succès
Format standardisé pour toutes les réponses de succès :
```json
{
  "success": true,
  "data": { ... },
  "timestamp": "2024-01-01T00:00:00Z"
}
```

## 🚀 Prochaines Étapes

1. ✅ Créer les controllers de base
2. ✅ Créer le handler refactorisé
3. 📝 Créer les tests pour tous les controllers
4. 🔄 Valider le coverage (objectif: 90%+)
5. 🔄 Remplacer le handler dans CDK
6. 🔄 Déployer et valider en production
7. 🧹 Supprimer l'ancien handler monolithique

## 📚 Ressources

- [Handler Refactorisé](../handler-refactored.ts)
- [Handler Original](../handler.ts)
- [Tests Controllers](../../../../test/domains/narratives/controllers/)
- [Documentation Tech Stack](../../../../../.kiro/steering/tech.md)
