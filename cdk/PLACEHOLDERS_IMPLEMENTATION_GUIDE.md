# Guide d'Implémentation des Tests Placeholders

## Vue d'Ensemble

Ce document guide l'implémentation des assertions réelles dans les tests placeholders créés pour atteindre 100% de couverture de code.

## Fichiers Concernés

### 1. source-data.service.coverage-placeholders.test.ts
**Nombre de tests**: ~60 tests placeholders
**Service testé**: `SourceDataService`
**Localisation**: `cdk/test/domains/narratives/services/source-data.service.coverage-placeholders.test.ts`

### 2. bedrock.service.coverage-placeholders.test.ts
**Nombre de tests**: ~80 tests placeholders
**Service testé**: `BedrockService`
**Localisation**: `cdk/test/domains/narratives/services/bedrock.service.coverage-placeholders.test.ts`

## Méthodologie d'Implémentation

### Étape 1: Identifier le Test à Implémenter
Rechercher les tests marqués avec `TODO:` dans leur description.

### Étape 2: Comprendre le Cas de Test
Lire attentivement:
- Le nom du test (description après `TODO:`)
- Le setup du mock (données mockées)
- Le contexte du describe parent

### Étape 3: Implémenter les Assertions
Remplacer les commentaires `// TODO: Add proper assertions` par des assertions réelles.

### Étape 4: Valider
Exécuter le test spécifique pour vérifier qu'il passe.

## Patterns d'Assertions par Type de Test

### Pattern 1: Tests de Récupération de Données
```typescript
it('TODO: should retrieve CVP data with roadmap', async () => {
  // Setup mock...
  const result = await service.getSourceData(SourceType.CVP, 'cvp-123');
  
  // ✅ Assertions à ajouter:
  expect(result).toBeDefined();
  expect(result.id).toBe('cvp-123');
  expect(result.name).toBe('Test CVP');
  expect(result.data).toBeDefined();
  expect(result.data.title).toBe('Test CVP');
  expect(result.roadmap).toBeDefined();
  expect(result.roadmap.workstreams).toHaveLength(1);
  expect(result.roadmap.milestones).toHaveLength(1);
});
```

### Pattern 2: Tests de Gestion d'Erreur
```typescript
it('TODO: should throw error if sourceId is empty', async () => {
  // ✅ Assertions à ajouter:
  await expect(service.getSourceData(SourceType.CVP, ''))
    .rejects.toThrow('Source ID is required');
});
```

### Pattern 3: Tests de Transformation de Données
```typescript
it('TODO: should convert array cells to object format', async () => {
  // Setup mock avec cells en array...
  const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');
  
  // ✅ Assertions à ajouter:
  expect(result.data.cells).toBeDefined();
  expect(typeof result.data.cells).toBe('object');
  expect(result.data.cells['0-0']).toBe('Cell 0-0');
  expect(result.data.cells['0-1']).toBe('Cell 0-1');
});
```

### Pattern 4: Tests de Cas Limites
```typescript
it('TODO: should handle missing optional fields gracefully', async () => {
  // Setup mock avec champs minimaux...
  const result = await service.getSourceData(SourceType.CVP, 'cvp-123');
  
  // ✅ Assertions à ajouter:
  expect(result).toBeDefined();
  expect(result.id).toBe('cvp-123');
  expect(result.data.description).toBeUndefined();
  expect(result.data.benefits).toBeUndefined();
  // Vérifier que les champs obligatoires sont présents
  expect(result.data.title).toBeDefined();
});
```

### Pattern 5: Tests de Configuration
```typescript
it('TODO: should use default model when BEDROCK_MODEL_ID not set', async () => {
  delete process.env.BEDROCK_MODEL_ID;
  service = new BedrockService();
  
  // Setup mock...
  const result = await service.generateText('Test prompt');
  
  // ✅ Assertions à ajouter:
  expect(result).toBeDefined();
  expect(bedrockMock).toHaveBeenCalledWith(
    expect.objectContaining({
      input: expect.objectContaining({
        modelId: 'anthropic.claude-3-haiku-20240307-v1:0' // Default model
      })
    })
  );
});
```

### Pattern 6: Tests de Réponse API
```typescript
it('TODO: should handle Claude 3 response with multiple content blocks', async () => {
  const mockResponse = {
    body: new TextEncoder().encode(JSON.stringify({
      content: [
        { text: 'First block' },
        { text: 'Second block' }
      ]
    }))
  };
  
  bedrockMock.on(InvokeModelCommand).resolves(mockResponse);
  const result = await service.generateText('Test prompt');
  
  // ✅ Assertions à ajouter:
  expect(result).toBe('First block'); // Prend le premier bloc
  expect(service.getLastPrompt()).toBe('Test prompt');
});
```

## Priorités d'Implémentation

### Priorité 1: Tests Critiques (Haute Priorité)
1. Tests de validation des entrées
2. Tests de gestion d'erreur
3. Tests des chemins principaux (happy path)

### Priorité 2: Tests de Transformation (Moyenne Priorité)
1. Tests de conversion de données
2. Tests de formatage
3. Tests de mapping

### Priorité 3: Tests de Cas Limites (Basse Priorité)
1. Tests de champs optionnels
2. Tests de valeurs par défaut
3. Tests de configurations alternatives

## Checklist par Test

Pour chaque test placeholder:

- [ ] Lire et comprendre le cas de test
- [ ] Identifier les données mockées
- [ ] Déterminer le résultat attendu
- [ ] Écrire les assertions appropriées
- [ ] Exécuter le test individuellement
- [ ] Vérifier qu'il passe
- [ ] Vérifier la couverture de code
- [ ] Commiter si le test est complet

## Commandes Utiles

### Exécuter un test spécifique
```bash
cd cdk
npx vitest run --testNamePattern="should handle Business Plan without SWOT"
```

### Exécuter tous les tests d'un fichier
```bash
npx vitest run test/domains/narratives/services/source-data.service.coverage-placeholders.test.ts
```

### Voir la couverture après implémentation
```bash
npm run test:coverage
```

### Exécuter en mode watch pendant l'implémentation
```bash
npx vitest watch test/domains/narratives/services/source-data.service.coverage-placeholders.test.ts
```

## Exemples Complets

### Exemple 1: Test de Récupération CVP
```typescript
it('TODO: should retrieve CVP data with all optional fields', async () => {
  const mockCVP = {
    id: 'cvp-123',
    title: 'Test CVP',
    description: 'Description',
    problem: 'Problem',
    solution: 'Solution',
    benefits: ['Benefit 1'],
    targetAudience: 'Audience',
    successMetrics: ['Metric 1'],
    risks: ['Risk 1'],
    assumptions: ['Assumption 1']
  };

  ddbMock.on(GetCommand).resolves({ Item: mockCVP });

  const result = await service.getSourceData(SourceType.CVP, 'cvp-123');
  
  // ✅ Assertions implémentées:
  expect(result).toBeDefined();
  expect(result.id).toBe('cvp-123');
  expect(result.name).toBe('Test CVP');
  expect(result.data).toBeDefined();
  expect(result.data.title).toBe('Test CVP');
  expect(result.data.description).toBe('Description');
  expect(result.data.problem).toBe('Problem');
  expect(result.data.solution).toBe('Solution');
  expect(result.data.benefits).toEqual(['Benefit 1']);
  expect(result.data.targetAudience).toBe('Audience');
  expect(result.data.successMetrics).toEqual(['Metric 1']);
  expect(result.data.risks).toEqual(['Risk 1']);
  expect(result.data.assumptions).toEqual(['Assumption 1']);
});
```

### Exemple 2: Test de Gestion d'Erreur Bedrock
```typescript
it('TODO: should handle network timeout', async () => {
  bedrockMock.on(InvokeModelCommand).rejects(new Error('Network timeout'));

  // ✅ Assertions implémentées:
  await expect(service.generateText('Test prompt'))
    .rejects.toThrow('Network timeout');
  
  // Vérifier que le prompt n'a pas été enregistré en cas d'erreur
  expect(service.getLastPrompt()).toBe('');
});
```

### Exemple 3: Test de Transformation Solution Matrix
```typescript
it('TODO: should handle Solution Matrix with array-based cells', async () => {
  const mockMatrix = {
    id: 'matrix-123',
    name: 'Test Matrix',
    verticalHeaders: ['Service 1'],
    horizontalHeaders: ['Sector 1'],
    cells: [[{ content: { customText: 'Cell 0-0' } }]]
  };

  ddbMock.on(GetCommand).resolves({ Item: mockMatrix });

  const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');
  
  // ✅ Assertions implémentées:
  expect(result).toBeDefined();
  expect(result.id).toBe('matrix-123');
  expect(result.name).toBe('Test Matrix');
  expect(result.data.cells).toBeDefined();
  expect(typeof result.data.cells).toBe('object');
  expect(result.data.cells['0-0']).toBe('Cell 0-0');
  expect(result.data.verticalHeaders).toEqual(['Service 1']);
  expect(result.data.horizontalHeaders).toEqual(['Sector 1']);
});
```

## Suivi de Progression

### Métriques à Suivre
1. **Nombre de tests TODO restants**: Compter les tests non implémentés
2. **Couverture de code**: Vérifier l'amélioration après chaque batch
3. **Tests passants**: S'assurer que tous les tests passent

### Rapport de Progression
Créer un fichier `IMPLEMENTATION_PROGRESS.md` pour suivre:
```markdown
# Progression de l'Implémentation

## source-data.service.coverage-placeholders.test.ts
- [ ] getSourceData - Additional Coverage (10 tests)
- [ ] extractSourceSpecificData - Coverage (8 tests)
- [ ] formatRoadmapData - Coverage (7 tests)
- [ ] getSwotAnalysis - Coverage (5 tests)
- [ ] getEnterpriseContext - Coverage (4 tests)
- [ ] Edge Cases and Error Paths (5 tests)
- [ ] Business Plan Roadmap Fallback Logic (3 tests)

## bedrock.service.coverage-placeholders.test.ts
- [ ] generateText - Claude 3 Models Coverage (7 tests)
- [ ] generateText - Amazon Titan Models Coverage (7 tests)
- [ ] generateText - Meta Llama Models Coverage (7 tests)
- [ ] Error Handling - Network and API Errors (10 tests)
- [ ] Configuration and Environment Variables (9 tests)
- [ ] Prompt Handling and Edge Cases (5 tests)
- [ ] getLastPrompt - Coverage (3 tests)
- [ ] getAvailableModels - Coverage (4 tests)
- [ ] getModelInfo - Coverage (3 tests)
- [ ] isConfigured - Coverage (2 tests)
- [ ] Integration Scenarios (3 tests)
```

## Conseils et Bonnes Pratiques

### ✅ À Faire
1. **Implémenter par batch**: Faire 5-10 tests à la fois
2. **Tester fréquemment**: Exécuter les tests après chaque implémentation
3. **Vérifier la couverture**: Utiliser le rapport HTML pour voir les progrès
4. **Documenter les cas complexes**: Ajouter des commentaires si nécessaire
5. **Commiter régulièrement**: Commiter après chaque batch réussi

### ❌ À Éviter
1. **Implémenter tous les tests d'un coup**: Trop risqué
2. **Copier-coller les assertions**: Adapter à chaque cas
3. **Ignorer les tests qui échouent**: Corriger immédiatement
4. **Oublier de vérifier la couverture**: Objectif = 100%
5. **Négliger les cas d'erreur**: Aussi importants que les happy paths

## Conclusion

L'implémentation des assertions dans les tests placeholders est une tâche systématique qui nécessite:
- **Rigueur**: Chaque assertion doit être pertinente
- **Patience**: Procéder par petits incréments
- **Validation**: Tester et vérifier constamment
- **Persévérance**: Continuer jusqu'à 100% de couverture

**Objectif final**: Tous les tests avec des assertions réelles et 100% de couverture de code.
