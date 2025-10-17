# Workflow d'Amélioration du Coverage avec Kiro

## Vue d'Ensemble

Ce workflow permet à Kiro d'analyser et d'améliorer le coverage de code de manière efficace en utilisant un rapport JSON optimisé.

## Commandes

### 1. Générer le Coverage
```bash
npm test
```
Cette commande génère le coverage complet et crée `coverage/coverage-final.json`.

### 2. Analyser pour Kiro
```bash
npm run coverage:kiro
```
Cette commande lit `coverage-final.json` et génère `coverage/kiro-analysis.json` avec uniquement les zones non couvertes.

## Structure du Rapport JSON

```json
{
  "timestamp": "2025-10-17T07:27:39.077Z",
  "summary": {
    "totalFiles": 59,
    "filesWithIssues": 43,
    "uncoveredLines": 577,
    "uncoveredBranches": 285
  },
  "files": [
    {
      "path": "/src/domains/solution-matrix/services/matrix-pptx.service.ts",
      "coverage": "77%",
      "uncoveredLines": [78, 80, 82, 86, ...],
      "uncoveredBranches": ["77 (branch)", "79 (branch)", ...]
    }
  ]
}
```

## Workflow Kiro

### Étape 1 : Lire le Rapport
```bash
npm run coverage:kiro
```
Puis lire `coverage/kiro-analysis.json`

### Étape 2 : Identifier les Priorités
Les fichiers sont triés par nombre de lignes non couvertes (décroissant).
Commencer par les fichiers avec le plus de lignes non couvertes.

### Étape 3 : Analyser le Fichier Source
Pour chaque fichier avec couverture incomplète :
1. Lire le fichier source
2. Identifier les lignes non couvertes
3. Comprendre la logique métier

### Étape 4 : Créer/Compléter les Tests
1. Ouvrir le fichier de test correspondant
2. Ajouter les tests manquants pour couvrir les lignes identifiées
3. Exécuter les tests pour vérifier

### Étape 5 : Vérifier l'Amélioration
```bash
npm test
npm run coverage:kiro
```
Comparer les statistiques avant/après.

## Exemple de Workflow

```bash
# 1. Générer le coverage initial
npm test

# 2. Analyser pour Kiro
npm run coverage:kiro
# Output: 43/59 fichiers avec couverture incomplète, 577 lignes non couvertes

# 3. Lire le rapport
cat coverage/kiro-analysis.json

# 4. Identifier le premier fichier prioritaire
# Exemple: /src/domains/solution-matrix/services/matrix-pptx.service.ts (77%)

# 5. Lire le fichier source et identifier les lignes 78, 80, 82, etc.

# 6. Créer/compléter les tests dans test/domains/solution-matrix/services/matrix-pptx.service.test.ts

# 7. Vérifier l'amélioration
npm test
npm run coverage:kiro
# Output: 42/59 fichiers avec couverture incomplète, 490 lignes non couvertes
```

## Avantages de cette Approche

1. **Concis** : Seules les zones non couvertes sont listées
2. **Rapide** : Pas besoin de parser des fichiers HTML volumineux
3. **Ciblé** : Focus sur les fichiers avec le plus de problèmes
4. **Mesurable** : Statistiques claires avant/après
5. **Efficace** : Kiro peut lire directement le JSON sans surcharge

## Fichiers Générés

- `coverage/coverage-final.json` : Rapport Istanbul complet (généré par Vitest)
- `coverage/kiro-analysis.json` : Rapport optimisé pour Kiro (généré par le script)

## Notes

- Le script ignore automatiquement `node_modules` et les fichiers de test
- Les fichiers sont triés par nombre de lignes non couvertes (priorité)
- Le coverage est calculé en pourcentage pour chaque fichier
- Les branches non couvertes incluent le type (if/else, switch, etc.)
