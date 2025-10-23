# Prompt : Implémentation de Tests Intentionnellement en Échec

Je souhaite que tu implémentes les tests qui sont actuellement en échec intentionnel dans le fichier de rapport de tests. Ces tests contiennent `expect(true).toBe(false)` comme marqueur pour indiquer qu'ils doivent être implémentés.

## Contexte

Les tests ont été créés avec des échecs intentionnels (`expect(true).toBe(false)`) pour servir de TODO list. Maintenant, je veux que tu les transformes en tests fonctionnels réels qui vérifient le comportement attendu du code.

## Instructions

1. **Analyse le fichier de rapport** : Lis le fichier `cdk/reports/test-failures.json` pour identifier les tests en échec
2. **Prends les N premiers tests** : Commence par les 10-20 premiers tests en échec
3. **Lis le fichier de test** : Examine le fichier de test pour comprendre ce qui doit être testé
4. **Lis le code source** : Analyse le service/module testé pour comprendre son implémentation
5. **Implémente les tests** : 
   - Retire les `expect(true).toBe(false)`
   - Ajoute des assertions réelles qui vérifient le comportement
   - Assure-toi que les tests sont significatifs et testent vraiment quelque chose
   - Vérifie les structures de données, les valeurs retournées, les erreurs levées, etc.

## Critères de Qualité

- ✅ **Pas de tests vides** : Chaque test doit avoir au moins une assertion significative
- ✅ **Tests réalistes** : Les tests doivent vérifier le comportement réel du code
- ✅ **Couverture complète** : Tester les cas nominaux ET les cas d'erreur
- ✅ **Assertions multiples** : Quand pertinent, vérifier plusieurs aspects (structure, valeurs, types)
- ✅ **Messages d'erreur** : Pour les tests d'erreur, vérifier que les messages sont appropriés

## Exemple de Transformation

### ❌ Avant (Test intentionnellement en échec)
```typescript
it('should prepare payload for Amazon Titan model', () => {
  const payload = (service as any).preparePayload(
    'amazon.titan-text-express-v1',
    'Test prompt',
    { name: 'Titan', maxTokens: 3000 }
  );
  
  expect(payload.inputText).toBe('Test prompt');
  expect(payload.textGenerationConfig).toBeDefined();
  expect(true).toBe(false); // ❌ À retirer
});
```

### ✅ Après (Test fonctionnel)
```typescript
it('should prepare payload for Amazon Titan model', () => {
  const payload = (service as any).preparePayload(
    'amazon.titan-text-express-v1',
    'Test prompt',
    { name: 'Titan', maxTokens: 3000 }
  );
  
  // Vérifications complètes
  expect(payload.inputText).toBe('Test prompt');
  expect(payload.textGenerationConfig).toBeDefined();
  expect(payload.textGenerationConfig.maxTokenCount).toBeDefined();
  expect(payload.textGenerationConfig.temperature).toBeDefined();
  expect(payload.textGenerationConfig.topP).toBeDefined();
});
```

## Workflow

1. Identifie les tests en échec dans le rapport
2. Pour chaque test :
   - Comprends ce qui doit être testé
   - Examine le code source correspondant
   - Implémente les assertions appropriées
   - Retire le `expect(true).toBe(false)`
3. Exécute les tests pour vérifier qu'ils passent
4. Confirme qu'il ne reste plus de `expect(true).toBe(false)` dans le fichier

## Validation Finale

Après l'implémentation, vérifie que :
- ✅ Tous les tests passent (100% de réussite)
- ✅ Aucun `expect(true).toBe(false)` ne reste dans le fichier
- ✅ Les tests vérifient réellement le comportement du code
- ✅ La couverture de code a augmenté

## Fichiers à Analyser

- **Rapport de tests** : `cdk/reports/test-failures.json`
- **Fichier de test** : [À identifier depuis le rapport]
- **Code source** : [À identifier depuis le fichier de test]

## Commandes Utiles

```bash
# Exécuter un fichier de test spécifique
cd cdk
npx vitest run test/path/to/test-file.test.ts --reporter=verbose

# Vérifier qu'il ne reste plus de expect(true).toBe(false)
npx vitest run test/path/to/test-file.test.ts 2>&1 | Select-String "expect\(true\)\.toBe\(false\)"

# Voir le résumé des tests
npx vitest run test/path/to/test-file.test.ts 2>&1 | Select-String -Pattern "Test Files|Tests|passed|failed"
```

## Résultat Attendu

À la fin de l'implémentation, tu devrais fournir :

1. **Résumé des modifications** :
   - Nombre de tests implémentés
   - Taux de réussite (devrait être 100%)
   - Liste des catégories de tests implémentés

2. **Améliorations apportées** :
   - Description des assertions ajoutées
   - Cas de test couverts (nominaux, erreurs, edge cases)

3. **Validation** :
   - Confirmation que tous les tests passent
   - Confirmation qu'aucun `expect(true).toBe(false)` ne reste

L'objectif n'est pas de retirer simplement les lignes en échec, mais de créer de vrais tests qui valident le comportement du code et augmentent la qualité du projet.

---

**Note** : Ce prompt peut être adapté en changeant :
- Le nombre de tests à implémenter (10, 20, 50, etc.)
- Le fichier de test spécifique à traiter
- Les critères de qualité selon le contexte du projet

## Exemple d'Utilisation

```
Je souhaite que tu regardes le fichier de rapport de tests `cdk/reports/test-failures.json`. 
Tu verras qu'il y a des détails des échecs avec l'ensemble des informations. 
Ce qui se passe c'est que tous les tests sont plantés intentionnellement lors de l'exécution 
avec `expect(true).toBe(false)` - c'est notre TODO list.

Maintenant que j'ai dit ça, est-ce que tu peux prendre les 10 premiers tests et les implémenter 
vraiment pour qu'ils fonctionnent et retirer du coup les `expect(true).toBe(false)` ? 
L'objectif n'est pas de retirer et faire un truc faux, c'est vraiment faire le test correctement.
```
