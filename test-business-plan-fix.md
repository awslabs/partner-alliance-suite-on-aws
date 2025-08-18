# Test du fix business-plan

## Problème identifié dans les logs

```
Source cvp avec ID fc906a02-0411-4ac9-a50b-ef55d63418bb non trouvée
```

## Cause racine
Dans `handler.ts` ligne 349, le mapping des types était incorrect :
```typescript
// AVANT (incorrect)
const sourceTypeEnum = sourceType === 'solution-matrix' ? SourceType.SOLUTION_MATRIX : SourceType.CVP;

// APRÈS (corrigé)
let sourceTypeEnum: SourceType;
if (sourceType === 'solution-matrix') {
  sourceTypeEnum = SourceType.SOLUTION_MATRIX;
} else if (sourceType === 'business-plan') {
  sourceTypeEnum = SourceType.BUSINESS_PLAN;
} else {
  sourceTypeEnum = SourceType.CVP;
}
```

## Fix appliqué
✅ Correction du mapping des types dans `handler.ts`
✅ Code compilé et déployé avec succès
✅ Lambda function `NarrativesFunction` mise à jour

## Test à effectuer
1. Générer un narrative depuis un business plan
2. Vérifier que l'erreur "Source cvp avec ID ... non trouvée" n'apparaît plus
3. Vérifier que le prompt v1 restauré fonctionne correctement

## Prochaines étapes
- Tester la génération depuis l'interface
- Vérifier les logs AWS pour confirmer le fix
- Valider que le prompt v1 produit le bon format (sans titres/listes)