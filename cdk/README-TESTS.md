# Guide d'Utilisation des Tests Backend

## 🚀 Commande Principale (Tout-en-Un)

```bash
cd cdk
npm test
```

**Cette commande fait TOUT automatiquement** :
1. ✅ Exécute tous les tests avec Vitest
2. ✅ Génère le coverage complet (même si tests échouent)
3. ✅ Crée le rapport HTML interactif
4. ✅ **Ouvre automatiquement les rapports dans votre navigateur**

**Durée** : ~35 secondes (vs 2 minutes avec Jest !)

---

## 📊 Rapports Générés

Après `npm test`, vous obtenez **3 rapports** :

### 1. Coverage HTML Interactif ⭐ (Principal)
- **Fichier** : `cdk/coverage/index.html`
- **Contenu** : 
  - Vue d'ensemble de la couverture globale
  - Navigation par fichier/dossier
  - Code source annoté (lignes couvertes en vert, non couvertes en rouge)
  - Métriques détaillées (statements, branches, functions, lines)
- **S'ouvre automatiquement** dans votre navigateur

### 2. Rapport Personnalisé HTML
- **Fichier** : `cdk/reports/latest-test-report.html`
- **Contenu** :
  - Statistiques des tests (réussis/échoués)
  - Graphiques de couverture
  - Liens vers le rapport détaillé
- **S'ouvre automatiquement** après le coverage

### 3. Rapport JSON (Pour Scripts/CI)
- **Fichier** : `cdk/reports/test-results.json`
- **Contenu** :
  - Résultats détaillés de chaque test
  - État (pass/fail) par fichier
  - Messages d'erreur complets
  - Durées d'exécution

---

## 🎯 Autres Commandes Utiles

### Tests en Mode Watch (Développement)
```bash
npm run test:watch
```
- Relance automatiquement les tests modifiés
- Idéal pendant le développement
- Pas de coverage (plus rapide)

### Tests avec Interface UI
```bash
npm run test:ui
```
- Interface web interactive
- Visualisation en temps réel
- Filtrage et recherche de tests
- Ouvre automatiquement `http://localhost:51204/__vitest__/`

### Coverage Seul (Sans Rapport)
```bash
npm run test:coverage
```
- Génère uniquement le coverage
- Pas d'ouverture automatique
- Plus rapide si vous voulez juste les métriques

### Régénérer le Rapport HTML
```bash
npm run test:report
```
- Régénère le rapport personnalisé
- Utilise les données existantes
- Utile si vous voulez juste mettre à jour le HTML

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
