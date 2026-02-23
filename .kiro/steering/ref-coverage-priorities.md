---
inclusion: manual
---

# Priorités de Coverage - Généré automatiquement

Ce fichier est généré à partir de `coverage/kiro-analysis.json` et liste les fichiers à prioriser pour améliorer le coverage.

**Dernière mise à jour:** 20/10/2025 17:01:51

## Comment utiliser ce fichier

Quand Kiro reçoit la demande "améliore le coverage", il doit :
1. Lire `coverage/kiro-analysis.json`
2. Identifier les 5 fichiers avec le plus de lignes non couvertes
3. Se concentrer sur le premier fichier de cette liste
4. Créer des tests ciblés pour les lignes/branches non couvertes

## Statistiques globales

- **Fichiers analysés:** 59
- **Fichiers avec problèmes:** 41
- **Lignes non couvertes:** 389
- **Branches non couvertes:** 217

## Top 5 des fichiers à améliorer

1. **matrix-pptx.service.ts** - 79% coverage - 86 lignes non couvertes
   - Chemin: `/src/domains/solution-matrix/services/matrix-pptx.service.ts`
   - Lignes: 358, 359, 360, 361, 362, 365, 366, 368, 369, 372...

2. **bedrock.service.ts** - 90% coverage - 47 lignes non couvertes
   - Chemin: `/src/domains/narratives/services/bedrock.service.ts`
   - Lignes: 153, 154, 156, 157, 158, 159, 572, 573, 574, 575...

3. **narrative-storage.service.ts** - 81% coverage - 40 lignes non couvertes
   - Chemin: `/src/domains/narratives/services/narrative-storage.service.ts`
   - Lignes: 177, 179, 180, 181, 182, 183, 184, 185, 186, 189...

4. **source-data.service.ts** - 90% coverage - 36 lignes non couvertes
   - Chemin: `/src/domains/narratives/services/source-data.service.ts`
   - Lignes: 263, 274, 275, 288, 289, 290, 337, 338, 360, 361...

5. **working-backwards-pptx.service.ts** - 93% coverage - 27 lignes non couvertes
   - Chemin: `/src/domains/cvp/services/working-backwards-pptx.service.ts`
   - Lignes: 53, 54, 57, 58, 126, 127, 134, 135, 138, 139...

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
