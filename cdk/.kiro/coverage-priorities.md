# Priorités de Coverage - Généré automatiquement

Ce fichier est généré à partir de `coverage/kiro-analysis.json` et liste les fichiers à prioriser pour améliorer le coverage.

**Dernière mise à jour:** 18/10/2025 17:17:42

## Comment utiliser ce fichier

Quand Kiro reçoit la demande "améliore le coverage", il doit :
1. Lire `coverage/kiro-analysis.json`
2. Identifier les 5 fichiers avec le plus de lignes non couvertes
3. Se concentrer sur le premier fichier de cette liste
4. Créer des tests ciblés pour les lignes/branches non couvertes

## Statistiques globales

- **Fichiers analysés:** 59
- **Fichiers avec problèmes:** 42
- **Lignes non couvertes:** 280
- **Branches non couvertes:** 210

## Top 5 des fichiers à améliorer

1. **matrix-pptx.service.ts** - 77% coverage - 93 lignes non couvertes
   - Chemin: `/src/domains/solution-matrix/services/matrix-pptx.service.ts`
   - Lignes: 78, 80, 82, 86, 87, 88, 89, 358, 359, 360...

2. **completion-calculator.service.ts** - 94% coverage - 19 lignes non couvertes
   - Chemin: `/src/shared/services/completion-calculator.service.ts`
   - Lignes: 295, 296, 297, 321, 322, 323, 347, 348, 349, 380...

3. **handler.ts** - 95% coverage - 17 lignes non couvertes
   - Chemin: `/src/domains/apn-designations/handler.ts`
   - Lignes: 239, 243, 244, 326, 327, 329, 330, 353, 354, 361...

4. **handler.ts** - 93% coverage - 17 lignes non couvertes
   - Chemin: `/src/domains/business-plan/handler.ts`
   - Lignes: 256, 257, 288, 289, 368, 369, 370, 371, 372, 373...

5. **working-backwards-export-handler.ts** - 88% coverage - 14 lignes non couvertes
   - Chemin: `/src/domains/cvp/handlers/working-backwards-export-handler.ts`
   - Lignes: 14, 15, 58, 59, 60, 82, 83, 84, 85, 86...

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
