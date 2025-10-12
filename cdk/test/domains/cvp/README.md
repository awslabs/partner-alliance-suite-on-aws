# Tests du Domaine CVP (Customer Value Proposition)

## 📋 Vue d'Ensemble

Ce répertoire contient tous les tests pour le domaine CVP, incluant les handlers, services et utilitaires liés à la gestion des Customer Value Propositions et des analyses Working Backwards.

## 📊 Statistiques des Tests

- **Fichiers de tests**: 15
- **Tests totaux**: 284
- **Taux de réussite**: 100%
- **Durée d'exécution**: ~4.8 secondes
- **Framework**: Vitest 2.x

## 🗂️ Structure des Tests

```
test/domains/cvp/
├── handlers/                           # Tests des handlers Lambda
│   ├── cvp-handler.test.ts            # CRUD des CVP
│   ├── working-backwards-handler.test.ts          # Analyses et Post-its
│   ├── working-backwards-export-handler.test.ts   # Export PPTX
│   └── working-backwards-export-handler.simple.test.ts
│
├── services/                           # Tests des services métier
│   ├── cvp.service.test.ts            # Service CVP principal
│   ├── working-backwards.service.test.ts          # Service Working Backwards
│   ├── working-backwards-pptx.service.test.ts     # Génération PPTX
│   ├── working-backwards-pptx.service.unit.test.ts
│   ├── working-backwards-pptx.service.comprehensive.test.ts
│   ├── working-backwards-connection-validation.service.test.ts
│   ├── working-backwards-connection-validation.service.enhanced.test.ts
│   ├── working-backwards-connection-validation.service.comprehensive.test.ts
│   └── working-backwards-postit-sorting.service.test.ts
│
└── test-connections-simple.test.ts     # Tests de structure des connexions
```

## 🧪 Exécution des Tests

### Tous les tests CVP
```bash
cd cdk
npx vitest run test/domains/cvp
```

### Tests avec couverture
```bash
npx vitest run test/domains/cvp --coverage
```

### Tests spécifiques
```bash
# Handler CVP
npx vitest run test/domains/cvp/handlers/cvp-handler.test.ts

# Service Working Backwards
npx vitest run test/domains/cvp/services/working-backwards.service.test.ts

# Génération PPTX
npx vitest run test/domains/cvp/services/working-backwards-pptx.service.test.ts
```

### Mode watch pour le développement
```bash
npx vitest watch test/domains/cvp
```

## 📝 Couverture par Composant

### Handlers (78.18% coverage)
- **cvp-handler.ts**: Tests CRUD complets
  - ✅ Création de CVP
  - ✅ Lecture (get by ID, list)
  - ✅ Mise à jour
  - ✅ Suppression
  - ✅ Validation des données
  - ✅ Gestion d'erreurs

- **working-backwards-handler.ts**: Tests des analyses
  - ✅ CRUD des analyses
  - ✅ CRUD des post-its
  - ✅ Actions (vote/unvote)
  - ✅ Gestion d'erreurs avec détails

- **working-backwards-export-handler.ts**: Tests d'export
  - ✅ Validation des requêtes
  - ✅ Gestion CORS
  - ✅ Validation des données

### Services (48.35% coverage)
- **cvp.service.ts**: Service principal CVP
  - ✅ Opérations DynamoDB
  - ✅ Validation des données
  - ✅ Gestion des erreurs

- **working-backwards.service.ts**: Service Working Backwards
  - ✅ Gestion des analyses
  - ✅ Gestion des post-its
  - ✅ Système de votes

- **working-backwards-pptx.service.ts**: Génération PPTX (79.28% coverage)
  - ✅ Génération de fichiers PPTX valides
  - ✅ Gestion des données vides
  - ✅ Échappement XML
  - ✅ Gestion des caractères spéciaux

- **working-backwards-connection-validation.service.ts**: Validation (100% coverage)
  - ✅ Validation des connexions
  - ✅ Extraction des connexions
  - ✅ Filtrage des connexions valides
  - ✅ Statistiques des connexions

- **working-backwards-postit-sorting.service.ts**: Tri (97.84% coverage)
  - ✅ Tri par question
  - ✅ Tri par votes
  - ✅ Tri par position

## 🔧 Patterns de Test Utilisés

### 1. Mocking avec Vitest
```typescript
// Mock avec hoisting
const { mockServiceInstance } = vi.hoisted(() => ({
  mockServiceInstance: {
    method: vi.fn()
  }
}));

vi.mock('module-path', () => ({
  ServiceClass: vi.fn().mockImplementation(() => mockServiceInstance)
}));
```

### 2. Mock de Modules Externes
```typescript
// Mock JSZip
vi.mock('jszip', () => ({
  default: vi.fn().mockImplementation(() => ({
    file: vi.fn(),
    generateAsync: vi.fn().mockResolvedValue(Buffer.from('mock-content'))
  }))
}));
```

### 3. Mock Partiel de Modules Natifs
```typescript
// Mock crypto avec importActual
vi.mock('crypto', async (importOriginal) => {
  const actual = await importOriginal() as any;
  return {
    ...actual,
    randomUUID: vi.fn(() => 'test-uuid-123')
  };
});
```

### 4. Tests de Handlers Lambda
```typescript
const createMockEvent = (
  httpMethod: string,
  pathParameters?: Record<string, string>,
  body?: string
): APIGatewayProxyEvent => ({
  httpMethod,
  pathParameters: pathParameters || null,
  body: body || null,
  // ... autres propriétés
});

const event = createMockEvent('POST', { id: 'cvp-1' }, JSON.stringify(data));
const response = await handler(event);

expect(response.statusCode).toBe(200);
const body = JSON.parse(response.body);
expect(body.success).toBe(true);
```

## 🐛 Problèmes Résolus

### 1. Erreurs de Hoisting Vitest
**Problème**: `Cannot access 'mockServiceInstance' before initialization`

**Solution**: Utilisation de `vi.hoisted()` pour les mocks
```typescript
// ❌ AVANT
const mockInstance = { method: vi.fn() };
vi.mock('module', () => ({ Class: vi.fn(() => mockInstance) }));

// ✅ APRÈS
const { mockInstance } = vi.hoisted(() => ({
  mockInstance: { method: vi.fn() }
}));
vi.mock('module', () => ({ Class: vi.fn(() => mockInstance) }));
```

### 2. Mock JSZip Incorrect
**Problème**: `vi.mock("jszip") is not returning an object with a "default" key`

**Solution**: Retourner un objet avec la clé `default`
```typescript
// ❌ AVANT
vi.mock('jszip', () => vi.fn().mockImplementation(() => ({ ... })));

// ✅ APRÈS
vi.mock('jszip', () => ({
  default: vi.fn().mockImplementation(() => ({ ... }))
}));
```

### 3. Mock Crypto avec jest.requireActual
**Problème**: `jest.requireActual is not defined`

**Solution**: Utiliser `vi.importActual` avec async/await
```typescript
// ❌ AVANT
vi.mock('crypto', () => ({
  ...jest.requireActual('crypto'),
  randomUUID: vi.fn()
}));

// ✅ APRÈS
vi.mock('crypto', async (importOriginal) => {
  const actual = await importOriginal() as any;
  return {
    ...actual,
    randomUUID: vi.fn()
  };
});
```

### 4. Champ `details` Manquant dans les Erreurs
**Problème**: Tests attendaient `body.details` mais le handler ne le retournait pas

**Solution**: Modification de la fonction `createResponse()` dans le handler
```typescript
// Ajout du champ details dans les réponses d'erreur
const responseBody = {
  success: false,
  error: data.error || data,
  details: data.details,  // ✅ Ajouté
  message: message || 'Une erreur est survenue',
  timestamp: new Date().toISOString()
};
```

## 📚 Documentation Associée

- [Améliorations des Tests CVP](../../../docs/cvp-test-improvements.md)
- [Guide de Migration Vitest](../../../docs/MIGRATION-VITEST.md)
- [Standards de Tests](../../../docs/test-standards.md)
- [Architecture CVP](../../../src/domains/cvp/README.md)

## 🎯 Bonnes Pratiques

### 1. Organisation des Tests
- Un fichier de test par fichier source
- Tests groupés par fonctionnalité avec `describe()`
- Noms de tests descriptifs avec `it('should ...')`

### 2. Mocking
- Utiliser `vi.hoisted()` pour les variables dans les mocks
- Mocker au niveau du module, pas de l'instance
- Nettoyer les mocks avec `vi.clearAllMocks()` dans `beforeEach()`

### 3. Assertions
- Vérifier le code de statut HTTP
- Vérifier la structure de la réponse
- Vérifier que les mocks ont été appelés correctement
- Tester les cas d'erreur et les edge cases

### 4. Maintenance
- Mettre à jour les tests lors des changements de code
- Maintenir une couverture de code élevée
- Documenter les cas de test complexes
- Refactoriser les tests dupliqués

## 🚀 Contribution

### Ajouter de Nouveaux Tests
1. Créer un fichier `*.test.ts` dans le bon répertoire
2. Suivre les patterns de mocking existants
3. Ajouter des tests pour tous les cas (succès, erreur, edge cases)
4. Vérifier la couverture de code
5. Documenter les cas de test complexes

### Exécuter les Tests Avant de Commiter
```bash
# Tests complets
npx vitest run test/domains/cvp

# Avec couverture
npx vitest run test/domains/cvp --coverage

# Vérifier qu'il n'y a pas de régression
npx vitest run test/domains/cvp --reporter=verbose
```

## 📊 Métriques de Qualité

### Objectifs de Couverture
- **Handlers**: > 80% (actuellement 78.18%)
- **Services critiques**: > 90%
- **Services utilitaires**: > 95%

### Temps d'Exécution
- **Tests unitaires**: < 5 secondes
- **Tests d'intégration**: < 30 secondes
- **Suite complète**: < 1 minute

### Fiabilité
- **Taux de réussite**: 100%
- **Tests flaky**: 0
- **Faux positifs**: 0

---

**Dernière mise à jour**: 2025-10-11  
**Mainteneur**: Équipe Backend  
**Status**: ✅ Tous les tests passent
