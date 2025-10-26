---
inclusion: fileMatch
fileMatchPattern: 'cdk/**/*'
---

# Coverage Improvement Workflow - Backend CDK

## Déclencheur

Quand l'utilisateur demande d'améliorer le coverage, d'ajouter des tests, ou de compléter les tests manquants.

**Mots-clés déclencheurs :**
- "améliore le coverage"
- "complète les tests"
- "ajoute des tests pour [fichier]"
- "coverage à 100%"
- "tests manquants"

## Procédure Automatique

### 1. Lire le Rapport Kiro (Silencieux)

```bash
# Le fichier est automatiquement généré après npm test
Fichier : cdk/coverage/kiro-analysis.json
```

**Action :**
- Lire le fichier JSON
- Identifier le premier fichier de `files[]` (déjà trié par priorité : plus de lignes non couvertes en premier)
- Extraire `uncoveredLines` et `uncoveredBranches`

### 2. Analyser le Fichier Source

**Actions :**
- Lire le fichier source complet
- Identifier les lignes non couvertes spécifiques
- Comprendre la logique métier de ces lignes
- Identifier les cas d'usage (nominal, erreur, edge cases)

### 3. Créer/Compléter les Tests (Direct)

**Localisation du fichier de test :**
- Si le fichier source est `src/domains/[domain]/services/[service].ts`
- Le fichier de test est `test/domains/[domain]/services/[service].test.ts`

**Contenu des tests :**

#### ✅ Tests avec Vraies Assertions
```typescript
describe('FunctionName', () => {
  it('should handle nominal case', () => {
    // Arrange
    const input = mockData;
    
    // Act
    const result = functionToTest(input);
    
    // Assert
    expect(result).toBeDefined();
    expect(result.property).toBe(expectedValue);
  });

  it('should handle error case', () => {
    // Arrange
    const invalidInput = null;
    
    // Act & Assert
    expect(() => functionToTest(invalidInput)).toThrow('Expected error message');
  });
});
```

#### ✅ Couvrir les Branches
- **If/Else** : Tester les deux branches
- **Switch** : Tester tous les cas
- **Try/Catch** : Tester le cas d'erreur
- **Conditions** : Tester true et false

#### ❌ À Éviter
```typescript
// ❌ Test vide sans assertion
it('should call function', () => {
  functionToTest();
  // Pas d'assertion = test inutile
});

// ❌ Test qui ne teste rien
it('should work', () => {
  expect(true).toBe(true);
});
```

### 4. Synthèse Minimale

**Format de sortie :**
```
✅ Coverage amélioré pour [chemin/fichier.ts]
📝 [X] tests ajoutés
🎯 Lignes ciblées : [78, 80, 82, 86-89, 358-395]
📊 Coverage avant : [77%] → après : [estimation ~95%]
```

**Pas de validation intermédiaire :**
- Ne pas lancer `npm test` après création des tests
- L'utilisateur lancera `npm test` à la fin
- Le nouveau `kiro-analysis.json` sera généré automatiquement

## Règles de Sélection des Fichiers

### Ordre de Priorité (Automatique)
1. **Premier fichier de la liste** dans `kiro-analysis.json`
   - La liste est déjà triée par nombre de lignes non couvertes (décroissant)
   - Pas de choix à faire, prendre le premier

### Fichiers à Ignorer
- Fichiers de test (`*.test.ts`)
- Fichiers de configuration
- Fichiers générés automatiquement

## Types de Tests à Créer

### 1. Tests de Services
```typescript
describe('ServiceName', () => {
  let service: ServiceName;

  beforeEach(() => {
    service = new ServiceName();
  });

  describe('methodName', () => {
    it('should handle valid input', async () => {
      const result = await service.methodName(validInput);
      expect(result).toMatchObject(expectedOutput);
    });

    it('should throw error for invalid input', async () => {
      await expect(service.methodName(invalidInput))
        .rejects.toThrow('Expected error');
    });
  });
});
```

### 2. Tests de Générateurs (Narratives, PPTX)
```typescript
describe('GeneratorService', () => {
  it('should generate valid output', async () => {
    const result = await generator.generate(mockData);
    expect(result).toBeInstanceOf(Buffer);
    expect(result.length).toBeGreaterThan(0);
  });

  it('should handle missing data', async () => {
    await expect(generator.generate(null))
      .rejects.toThrow('Data is required');
  });
});
```

### 3. Tests de Handlers Lambda
```typescript
describe('LambdaHandler', () => {
  it('should return 200 for valid request', async () => {
    const result = await handler(mockEvent, mockContext);
    expect(result.statusCode).toBe(200);
    expect(JSON.parse(result.body)).toMatchObject(expectedData);
  });

  it('should return 400 for invalid request', async () => {
    const result = await handler(invalidEvent, mockContext);
    expect(result.statusCode).toBe(400);
  });
});
```

## Mocking AWS SDK v3

### Pattern Standard
```typescript
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';

const ddbMock = mockClient(DynamoDBDocumentClient);

beforeEach(() => {
  ddbMock.reset();
});

it('should get item from DynamoDB', async () => {
  ddbMock.on(GetCommand).resolves({
    Item: mockItem
  });

  const result = await service.getItem('test-id');
  expect(result).toEqual(mockItem);
});
```

## Workflow Complet

### Étape 1 : Déclenchement
```
Utilisateur : "améliore le coverage"
```

### Étape 2 : Lecture Automatique
```
Kiro lit : cdk/coverage/kiro-analysis.json
Identifie : /src/domains/solution-matrix/services/matrix-pptx.service.ts
Lignes non couvertes : [78, 80, 82, 86-89, 358-395, ...]
Coverage actuel : 77%
```

### Étape 3 : Analyse du Code
```
Kiro lit : src/domains/solution-matrix/services/matrix-pptx.service.ts
Identifie : Méthodes non testées, branches if/else, cas d'erreur
```

### Étape 4 : Création des Tests
```
Kiro ouvre/crée : test/domains/solution-matrix/services/matrix-pptx.service.test.ts
Ajoute : 5-10 tests ciblant les lignes non couvertes
```

### Étape 5 : Synthèse
```
✅ Coverage amélioré pour solution-matrix/services/matrix-pptx.service.ts
📝 8 tests ajoutés
🎯 Lignes ciblées : [78, 80, 82, 86-89, 358-395]
📊 Coverage avant : 77% → après : ~95% (estimation)
```

### Étape 6 : Validation Utilisateur
```
Utilisateur lance : npm test
Résultat : Nouveau kiro-analysis.json généré automatiquement
```

## Optimisations

### Pas de Validation Intermédiaire
- **Raison** : `npm test` prend du temps (~35 secondes)
- **Solution** : Créer tous les tests d'un coup, l'utilisateur valide à la fin
- **Avantage** : Gain de temps significatif

### Batch de Tests
Si l'utilisateur demande "améliore le coverage de plusieurs fichiers" :
1. Lire les 3-5 premiers fichiers de `kiro-analysis.json`
2. Créer les tests pour chacun
3. Une seule synthèse globale à la fin

### Estimation du Coverage
Calculer approximativement le nouveau coverage :
```
Lignes non couvertes : 90
Tests ajoutés couvrant : ~70 lignes
Nouveau coverage estimé : 77% + (70/total_lines * 100) ≈ 95%
```

## Métriques de Succès

### Objectifs
- **Coverage global** : ≥ 90%
- **Services critiques** : 100%
- **Branches** : ≥ 85%

### Services Critiques (100% requis)
- `domains/narratives/services/*`
- `domains/*/services/*pptx*`
- `shared/infrastructure/*`
- `shared/auth/*`

## Notes Importantes

### Qualité > Quantité
- Préférer 5 tests pertinents à 20 tests vides
- Chaque test doit vérifier un comportement spécifique
- Les assertions doivent être significatives

### Maintenance
- Les tests doivent être maintenables
- Utiliser des mocks clairs et réutilisables
- Grouper logiquement avec `describe`

### Documentation
- Noms de tests explicites (`should handle X when Y`)
- Commentaires pour les cas complexes
- Exemples de données de test clairs

---

**Ce workflow est automatique et déterministe. Pas de choix à faire, pas de validation intermédiaire, exécution directe.**
