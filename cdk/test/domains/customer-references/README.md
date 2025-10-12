# Tests Customer References

## Vue d'Ensemble

Tests complets pour le domaine Customer References avec une couverture de **85.58%**.

## Structure des Tests

### Fichier Principal
- `customer-references.test.ts` : Tests complets du handler

### Couverture
- **Statements** : 85.58%
- **Branches** : 75.45%
- **Functions** : 100%
- **Lines** : 85.58%

## Tests Implémentés

### 1. GET /customer-references (6 tests)
- ✅ Liste des références avec pagination
- ✅ Paramètres de pagination personnalisés
- ✅ Filtrage par status
- ✅ Filtrage par industry
- ✅ Recherche textuelle (clientName, projectName, description)
- ✅ Tri par date de création (plus récent en premier)

### 2. GET /customer-references/stats (2 tests)
- ✅ Statistiques complètes (total, active, byIndustry, byStatus, recentlyAdded)
- ✅ Gestion de la base de données vide

### 3. POST /customer-references/batch (3 tests)
- ✅ Récupération par IDs multiples
- ✅ Validation du tableau d'IDs requis
- ✅ Validation du maximum de 100 IDs

### 4. GET /customer-references/{id} (2 tests)
- ✅ Récupération d'une référence spécifique
- ✅ Gestion de référence inexistante (404)

### 5. POST /customer-references (5 tests)
- ✅ Création d'une nouvelle référence
- ✅ Validation des champs requis
- ✅ Validation des types de champs
- ✅ Validation des longueurs de chaînes
- ✅ Validation des formats d'URL

### 6. PUT /customer-references/{id} (3 tests)
- ✅ Mise à jour d'une référence existante
- ✅ Gestion de référence inexistante
- ✅ Validation des champs de mise à jour

### 7. DELETE /customer-references/{id} (2 tests)
- ✅ Suppression d'une référence existante
- ✅ Gestion de référence inexistante

### 8. OPTIONS /customer-references (1 test)
- ✅ Gestion des requêtes CORS preflight

### 9. Méthodes non supportées (1 test)
- ✅ Retour 405 pour méthodes non autorisées

### 10. Gestion d'erreurs (2 tests)
- ✅ Gestion du JSON malformé
- ✅ Gestion des erreurs de repository

## Validations Testées

### Champs Requis
- clientName
- projectName
- description
- industry
- region
- services (array non vide)
- outcomes (array non vide)
- status
- isPublic
- tags (array)

### Validations de Format
- **Longueurs** :
  - clientName : 2-100 caractères
  - projectName : 2-200 caractères
  - description : 10-2000 caractères
- **URLs** : logoUrl, caseStudyUrl
- **Dates** : publishedDate (format ISO)
- **Status** : active, inactive, pending, archived

### Validations de Type
- isPublic : boolean
- services : array
- outcomes : array
- tags : array

## Fonctionnalités Spéciales

### Filtrage et Recherche
- **Par status** : Filtrage des références par statut
- **Par industry** : Filtrage par secteur d'activité
- **Recherche textuelle** : Recherche dans clientName, projectName, description

### Statistiques
- Total de références
- Références actives
- Répartition par industrie
- Répartition par statut
- Références ajoutées récemment (30 derniers jours)

### Batch Operations
- Récupération de plusieurs références par IDs
- Limite de 100 IDs par requête
- Gestion des IDs inexistants

## Exécution des Tests

```bash
# Tests du domaine customer-references uniquement
npx vitest run test/domains/customer-references

# Avec couverture
npx vitest run test/domains/customer-references --coverage

# Mode watch
npx vitest watch test/domains/customer-references
```

## Améliorations Futures

### Pour atteindre 90%+ de couverture
1. Ajouter des tests pour les cas limites de sanitizeForDynamoDB
2. Tester le mode production vs test pour les opérations de scan
3. Ajouter des tests pour les validations de contactPerson
4. Tester les cas de dates limites pour recentlyAdded

### Tests d'Intégration
- Tests avec DynamoDB local
- Tests de performance pour les scans
- Tests de concurrence pour les mises à jour

## Notes Techniques

### Mocking
- Utilisation de `vi.hoisted()` pour éviter les problèmes de hoisting
- Mocks du repository DynamoDB
- Mocks des modules AWS SDK

### Patterns de Test
- Tests organisés par endpoint HTTP
- Assertions complètes (statusCode, body structure, data)
- Gestion des erreurs testée exhaustivement

---

**Dernière mise à jour** : 2025-10-11
**Tests** : 27 passés / 27 total
**Couverture** : 85.58%
