# Priorités de Coverage - Généré automatiquement

Ce fichier est généré à partir de `coverage/kiro-analysis.json` et liste les fichiers à prioriser pour améliorer le coverage.

**Dernière mise à jour:** 17/10/2025 14:33:04

## Comment utiliser ce fichier

Quand Kiro reçoit la demande "améliore le coverage", il doit :
1. Lire `coverage/kiro-analysis.json`
2. Identifier les 5 fichiers avec le plus de lignes non couvertes
3. Se concentrer sur le premier fichier de cette liste
4. Créer des tests ciblés pour les lignes/branches non couvertes

## Statistiques globales

- **Fichiers analysés:** 59
- **Fichiers avec problèmes:** 43
- **Lignes non couvertes:** 468
- **Branches non couvertes:** 255

## Top 5 des fichiers à améliorer

1. **matrix-pptx.service.ts** - 77% coverage - 93 lignes non couvertes
   - Chemin: `/src/domains/solution-matrix/services/matrix-pptx.service.ts`
   - Lignes: 78, 80, 82, 86, 87, 88, 89, 358, 359, 360...

2. **narrative.controller.ts** - 85% coverage - 35 lignes non couvertes
   - Chemin: `/src/domains/narratives/controllers/narrative.controller.ts`
   - Lignes: 78, 80, 82, 83, 84, 87, 90, 91, 92, 93...

3. **cvp-handler.ts** - 77% coverage - 32 lignes non couvertes
   - Chemin: `/src/domains/cvp/handlers/cvp-handler.ts`
   - Lignes: 49, 60, 61, 75, 76, 77, 78, 79, 116, 117...

4. **cvp-generator.ts** - 76% coverage - 31 lignes non couvertes
   - Chemin: `/src/domains/narratives/services/generators/cvp-generator.ts`
   - Lignes: 276, 278, 279, 280, 281, 282, 283, 284, 286, 287...

5. **handler.ts** - 83% coverage - 29 lignes non couvertes
   - Chemin: `/src/domains/enterprise/handler.ts`
   - Lignes: 70, 71, 115, 116, 141, 142, 145, 146, 184, 186...

## Règles pour Kiro

- ❌ **NE PAS** commencer par bedrock.service.test.ts juste parce qu'il est ouvert dans l'éditeur
- ✅ **TOUJOURS** lire `coverage/kiro-analysis.json` en premier
- ✅ **SE CONCENTRER** sur les fichiers avec le plus de lignes non couvertes
- ✅ **CRÉER** des tests ciblés pour les lignes spécifiques listées dans le rapport
- ✅ **VÉRIFIER** le coverage après chaque amélioration

## Commandes utiles

```bash
# Générer le rapport kiro-analysis.json
cd cdk && npm run coverage:kiro

# Lancer les tests avec coverage
cd cdk && npm test

# Voir le coverage d'un fichier spécifique
cd cdk && npx vitest run --coverage path/to/file.test.ts

# Mettre à jour ce fichier de priorités
cd cdk && npm run coverage:update-priorities
```
