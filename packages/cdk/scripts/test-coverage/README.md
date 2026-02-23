# Test Coverage Scripts

Scripts pour l'analyse et l'amélioration de la couverture de tests.

## 🎯 Workflow Simplifié (2 Commandes)

### 1. Atteindre 100% de Coverage
```bash
npm run test:coverage    # Créer placeholders jusqu'à 100%
```

### 2. Corriger les Placeholders
```bash
npm run test:fix         # Corriger les tests jusqu'à 0 échec
```

---

## 📁 Scripts Disponibles

### Scripts Principaux (Commandes NPM)

| Script | Commande NPM | Description |
|--------|--------------|-------------|
| `test-coverage.js` | `npm run test:coverage` | **Workflow complet coverage à 100%** |
| `test-fix.js` | `npm run test:fix` | **Correction des placeholders** |
| `test-and-report.js` | `npm test` | Tests + Coverage + Rapports de base |

### Scripts Internes (Appelés Automatiquement)

| Script | Appelé Par | Description |
|--------|------------|-------------|
| `identify-uncovered-lines.js` | `test-coverage.js` | Identifier lignes non couvertes |
| `generate-placeholder-tests.js` | `test-coverage.js` | Générer tests placeholders |
| `analyze-coverage-for-kiro.ts` | `test-and-report.js` | Analyse pour Kiro |
| `update-coverage-priorities.js` | `test-and-report.js` | Priorités de coverage |
| `test-summary.js` | `test-and-report.js` | Résumé des tests |
| `generate-html-report-inline.js` | `test-and-report.js` | Rapport HTML |
| `generate-comprehensive-report.js` | - | Rapport complet (utilitaire) |
| `run-tests-with-coverage.js` | - | Tests avec coverage (utilitaire) |

---

## 📊 Fichiers Générés

### Coverage
- `coverage/index.html` - Rapport HTML interactif
- `coverage/coverage-final.json` - Données brutes de coverage
- `coverage/kiro-analysis.json` - Analyse pour Kiro

### Rapports
- `reports/test-results.json` - Résultats des tests
- `reports/test-failures.json` - Échecs détaillés
- `reports/test-failures.html` - Rapport HTML des échecs
- `reports/uncovered-lines.json` - Lignes non couvertes
- `reports/placeholders-list.json` - Liste des placeholders

---

## 🔧 Exemple d'Utilisation

### Workflow Complet

```bash
# 1. Développer une nouvelle fonctionnalité
# [Vous codez...]

# 2. Atteindre 100% de coverage
npm run test:coverage
# → Crée des placeholders automatiquement
# → Relancer jusqu'à 100%

# 3. Corriger les placeholders
npm run test:fix
# → Affiche 15-20 tests à corriger
# → Copier le prompt pour Kiro

# 4. [Donner le prompt à Kiro]

# 5. Valider
npm test

# 6. Répéter étapes 3-5 jusqu'à 0 échec
npm run test:fix
```

---

## 📝 Prompts pour Kiro

Le répertoire `prompts/` contient des guides pour Kiro :
- `fix-tests.md` - Guide de correction des tests
- `fix-tests-optimized.md` - Version optimisée

---

## 🎯 Notes Importantes

- **Tous les scripts** sont accessibles via npm (pas besoin de `node scripts/...`)
- **Les rapports** sont générés dans `coverage/` et `reports/`
- **Les placeholders** utilisent `expect(true).toBe(false)` pour être facilement identifiables
- **Le workflow** est conçu pour être itératif : identifier → combler → implémenter → valider
