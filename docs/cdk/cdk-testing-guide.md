# Guide d'Utilisation des Tests Backend

## 🎯 Workflow Simplifié en 2 Commandes

### Commande 1 : Atteindre 100% de Coverage 📊

```bash
cd cdk
npm run test:coverage
```

**Ce que ça fait** :
1. ✅ Lance tous les tests + coverage
2. ✅ Identifie les lignes non couvertes
3. ✅ Crée automatiquement des tests placeholders (`expect(true).toBe(false)`)
4. ✅ Affiche le résumé du coverage

**À relancer** : Jusqu'à atteindre 100% de coverage

**Durée** : ~40 secondes

---

### Commande 2 : Corriger les Tests Placeholders 🔧

```bash
npm run test:fix
```

**Ce que ça fait** :
1. ✅ Lit les tests en échec
2. ✅ Filtre les placeholders (`expect(true).toBe(false)`)
3. ✅ Extrait 15-20 tests du MÊME fichier
4. ✅ Génère un prompt pour Kiro
5. ✅ Affiche les détails et commandes de validation

**À relancer** : Jusqu'à avoir 0 test en échec

**Durée** : Instantané

---

## 📖 Exemple d'Utilisation Complète

### Scénario : Nouveau Code Sans Tests

```bash
# 1. Développer une nouvelle fonctionnalité
# [Vous codez...]

# 2. Atteindre 100% de coverage
npm run test:coverage
# → Crée des placeholders pour le nouveau code

# 3. Relancer si nécessaire
npm run test:coverage
# → Répéter jusqu'à 100%

# 4. Corriger les placeholders
npm run test:fix
# → Affiche 15-20 tests à corriger avec prompt Kiro

# 5. [Copier le prompt et le donner à Kiro]

# 6. Valider les corrections
npm test

# 7. Répéter étape 4-6 jusqu'à 0 échec
npm run test:fix
```

---

## 📊 Rapports Générés

Après `npm test`, vous obtenez **plusieurs rapports** :

### 1. Coverage HTML Interactif ⭐ (Principal)
- **Fichier** : `cdk/coverage/index.html`
- **Contenu** : 
  - Vue d'ensemble de la couverture globale
  - Navigation par fichier/dossier
  - Code source annoté (lignes couvertes en vert, non couvertes en rouge)
  - Métriques détaillées (statements, branches, functions, lines)
- **S'ouvre automatiquement** dans votre navigateur

### 2. Rapport des Échecs
- **Fichier** : `cdk/reports/test-failures.html`
- **Contenu** :
  - Liste des tests en échec
  - Messages d'erreur détaillés
  - Groupement par fichier

### 3. Analyse Kiro
- **Fichier** : `cdk/coverage/kiro-analysis.json`
- **Contenu** :
  - Fichiers avec coverage incomplet
  - Lignes et branches non couvertes
  - Priorités pour amélioration

**Structure du fichier** :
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

Ce rapport est généré automatiquement après `npm test` et utilisé par Kiro pour améliorer le coverage de manière ciblée.

### 4. Gaps de Coverage
- **Fichier** : `cdk/reports/uncovered-lines.json`
- **Contenu** :
  - Lignes non couvertes par fichier
  - Fonctions non testées
  - Branches manquantes

### 5. Liste des Placeholders
- **Fichier** : `cdk/reports/placeholders-list.json`
- **Contenu** :
  - Tous les tests avec `expect(true).toBe(false)`
  - Groupement par domaine et fichier

---

## 🎯 Commandes Disponibles

### Workflow Principal (2 Commandes)

```bash
npm run test:coverage    # Atteindre 100% de coverage (créer placeholders)
npm run test:fix         # Corriger les tests placeholders (0 échec)
```

### Tests de Base

```bash
npm test                 # Tests + Coverage + Rapports (commande de base)
npm run coverage:kiro    # Régénérer l'analyse Kiro (sans relancer les tests)
```

**Note** : `npm run coverage:kiro` est utile si vous voulez relancer l'analyse Kiro sans refaire tous les tests. Cette commande lit `coverage-final.json` existant et régénère `coverage/kiro-analysis.json`.

---

## 🎯 Objectifs du Workflow

### Objectif 1 : Coverage à 100%
- **Commande** : `npm run test:coverage`
- **But** : S'assurer que tout le code est couvert par des tests
- **Méthode** : Crée des placeholders automatiquement
- **Critère de succès** : Coverage = 100%

### Objectif 2 : Tests à 0 Échec
- **Commande** : `npm run test:fix`
- **But** : Remplacer les placeholders par de vrais tests
- **Méthode** : Extrait 15-20 tests à corriger avec prompt Kiro
- **Critère de succès** : Échecs = 0

---

## 📁 Structure des Fichiers de Tests

```
cdk/
├── test/                          # Tous les tests
│   ├── domains/                   # Tests par domaine métier
│   │   ├── narratives/
│   │   ├── business-plan/
│   │   ├── cvp/
│   │   └── ...
│   ├── integration/               # Tests d'intégration
│   ├── lib/                       # Tests des stacks CDK
│   ├── setup.ts                   # Configuration globale
│   └── aws-sdk-polyfill.ts       # Polyfills AWS SDK
├── coverage/                      # Rapports de coverage (généré)
│   └── index.html                # ⭐ Rapport principal
├── reports/                       # Rapports personnalisés (généré)
│   ├── latest-test-report.html   # Rapport visuel
│   └── test-results.json         # Données brutes
└── vitest.config.ts              # Configuration Vitest
```

---

## 🔍 Interpréter les Résultats

### Métriques de Coverage

| Métrique | Description | Objectif |
|----------|-------------|----------|
| **Statements** | % d'instructions exécutées | ≥ 80% |
| **Branches** | % de branches conditionnelles testées | ≥ 75% |
| **Functions** | % de fonctions appelées | ≥ 80% |
| **Lines** | % de lignes de code exécutées | ≥ 80% |

### Code Couleur dans le Rapport HTML

- 🟢 **Vert** : Ligne couverte par les tests
- 🔴 **Rouge** : Ligne NON couverte
- 🟡 **Jaune** : Branche partiellement couverte
- ⚪ **Gris** : Code non exécutable (commentaires, etc.)

### Statistiques des Tests

```
Test Files  43 passed | 41 failed (84)
Tests       1108 passed | 227 failed (1335)
Duration    33.60s
```

- **Test Files** : Nombre de fichiers de tests
- **Tests** : Nombre total de tests individuels
- **Duration** : Temps d'exécution total

---

## 🐛 Dépannage

### Le Coverage ne se Génère Pas

**Symptôme** : Pas de dossier `coverage/` après `npm test`

**Solutions** :
1. Vérifier que Vitest est installé : `npm list vitest`
2. Réinstaller les dépendances : `npm install`
3. Nettoyer et relancer : `rm -rf coverage && npm test`

### Les Rapports ne s'Ouvrent Pas Automatiquement

**Symptôme** : Tests terminés mais navigateur ne s'ouvre pas

**Solution** : Ouvrir manuellement les fichiers :
- Coverage : `cdk/coverage/index.html`
- Rapport : `cdk/reports/latest-test-report.html`

### Tests Très Lents

**Symptôme** : Tests prennent plus de 1 minute

**Solutions** :
1. Utiliser le mode watch : `npm run test:watch`
2. Exécuter un seul fichier : `npx vitest run test/domains/narratives/handler.test.ts`
3. Désactiver le coverage temporairement : `npx vitest run`

### Erreurs de Mémoire

**Symptôme** : `JavaScript heap out of memory`

**Solution** : Augmenter la mémoire Node.js
```bash
# Windows
set NODE_OPTIONS=--max-old-space-size=4096 && npm test

# Linux/Mac
NODE_OPTIONS=--max-old-space-size=4096 npm test
```

---

## 📈 Amélioration Continue

### Objectifs de Couverture

| Phase | Objectif | Délai |
|-------|----------|-------|
| **Phase 1** | 80% statements | 1 mois |
| **Phase 2** | 85% statements + 80% branches | 2 mois |
| **Phase 3** | 90% statements + 85% branches | 3 mois |

### Bonnes Pratiques

1. **Exécuter les tests avant chaque commit**
   ```bash
   npm test
   ```

2. **Utiliser le mode watch pendant le développement**
   ```bash
   npm run test:watch
   ```

3. **Vérifier le coverage des nouveaux fichiers**
   - Ouvrir `coverage/index.html`
   - Naviguer vers le nouveau fichier
   - S'assurer que coverage ≥ 80%

4. **Corriger les tests échoués rapidement**
   - Ne pas laisser s'accumuler les échecs
   - Fixer dans les 24h maximum

---

## 🎓 Ressources

### Documentation Vitest
- [Guide officiel](https://vitest.dev/guide/)
- [API Reference](https://vitest.dev/api/)
- [Configuration](https://vitest.dev/config/)

### Exemples de Tests
- Tests unitaires : `test/domains/narratives/services/`
- Tests d'intégration : `test/integration/`
- Tests de stacks : `test/lib/`

### Scripts Utiles
- Migration : `scripts/migrate-tests-to-vitest.js`
- Correction imports : `scripts/fix-double-imports.js`
- Rapport : `scripts/generate-vitest-report.js`

---

## ✨ Avantages de Vitest

| Aspect | Jest | Vitest | Gain |
|--------|------|--------|------|
| **Vitesse** | ~2 min | ~35s | **70% plus rapide** |
| **Coverage avec échecs** | ❌ Non | ✅ Oui | **Résout le problème principal** |
| **Watch mode** | Lent | Rapide | **Meilleure DX** |
| **TypeScript** | Via ts-jest | Natif | **Plus simple** |
| **Interface UI** | ❌ Non | ✅ Oui | **Meilleure visualisation** |

---

**Dernière mise à jour** : 2025-10-11
**Version Vitest** : 2.1.8
**Tests** : 1335 tests / 84 fichiers
