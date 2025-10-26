---
inclusion: fileMatch
fileMatchPattern: 'cdk/**/*'
---

# Workflow de Débogage des Tests

## 🎯 Règle d'Or

**TOUJOURS lire le rapport HTML des échecs AVANT de relancer les tests !**

Le rapport est généré automatiquement à chaque exécution de `npm test` et contient toutes les informations nécessaires.

## 📍 Localisation du Rapport

```
cdk/reports/test-failures.html
```

Ce fichier contient :
- Nombre exact de tests en échec
- Fichiers concernés
- Messages d'erreur détaillés avec stack traces
- Numéros de ligne précis

## ✅ Workflow Recommandé

### 1. Lire le Rapport HTML (TOUJOURS EN PREMIER)

```bash
# Le rapport est déjà généré, il suffit de le lire
```

**Fichier à lire** : `cdk/reports/test-failures.html`

**Informations disponibles** :
- Tests en échec : Nombre exact
- Fichiers concernés : Liste complète
- Erreurs détaillées : Messages + stack traces
- Lignes de code : Numéros précis

### 2. Analyser les Erreurs

Identifier les patterns d'erreurs :
- Même type d'erreur sur plusieurs tests → Problème systémique
- Erreurs différentes → Problèmes spécifiques par test
- Même fichier → Problème de configuration du fichier de test

### 3. Corriger les Tests

Corriger par groupe de tests similaires pour maximiser l'efficacité.

### 4. Vérifier les Corrections

**SEULEMENT APRÈS avoir corrigé** :
```bash
npm test
```

## ❌ À NE PAS FAIRE

### ❌ Relancer les tests sans lire le rapport

```bash
# ❌ MAUVAIS - Perte de temps (30-35 secondes)
npx vitest run
npx vitest run --reporter=verbose
npx vitest run test/specific-file.test.ts
```

**Pourquoi c'est mauvais** :
- Perte de 30-35 secondes à chaque fois
- Informations déjà disponibles dans le rapport
- Risque d'oublier le contexte entre les exécutions

### ❌ Chercher les erreurs dans la console

```bash
# ❌ MAUVAIS - Informations déjà dans le rapport
npx vitest run 2>&1 | Select-String "failed"
npx vitest run 2>&1 | Select-String "AssertionError"
```

**Pourquoi c'est mauvais** :
- Le rapport HTML est plus lisible
- Contient déjà toutes les informations
- Perte de temps à parser la sortie console

## ✅ Workflow Optimal

```
1. Lire cdk/reports/test-failures.html
   ↓
2. Identifier les patterns d'erreurs
   ↓
3. Corriger les tests par groupe
   ↓
4. Relancer npm test UNE SEULE FOIS
   ↓
5. Vérifier le nouveau rapport
```

## 📊 Exemple de Lecture du Rapport

### Informations Clés à Extraire

```html
<!-- Résumé -->
<div class="value">11</div>  <!-- Tests en échec -->
<div class="value">1982</div> <!-- Tests réussis -->
<div class="value">99.45%</div> <!-- Taux de réussite -->

<!-- Détails des échecs -->
<div class="failure-title">1. Business Plan and SWOT Integration Tests...</div>
<div class="failure-file">business-plan-swot-integration.test.ts</div>
<div class="failure-error">AssertionError: expected [] to have a length of 4...</div>
```

### Pattern d'Erreurs Identifié

Si plusieurs tests ont la même erreur :
```
expected [] to have a length of X but got +0
```

→ Problème systémique : Les mocks ne retournent pas de données

## 🔧 Cas d'Usage Spécifiques

### Cas 1 : Tests d'Intégration avec Mocks DynamoDB

**Symptôme dans le rapport** :
```
expected [] to have a length of 4 but got +0
```

**Fichier** : `business-plan-swot-integration.test.ts`

**Solution** : Vérifier la configuration des mocks DynamoDB

### Cas 2 : Tests de Handler avec Erreurs 404

**Symptôme dans le rapport** :
```
expected 404 to be 200
```

**Fichier** : `handler.export.test.ts`

**Solution** : Configurer les mocks de repository dans chaque test

## 📝 Mise à Jour de la Documentation

Après chaque session de correction, mettre à jour :
- `TEST-FIXES-SESSION-X.md` - Document de travail
- `TEST-FIXES-SESSION-X-SUMMARY.md` - Résumé exécutif

## 🎓 Leçons Apprises

1. **Le rapport HTML est la source de vérité**
   - Toujours le consulter en premier
   - Ne pas relancer les tests inutilement

2. **Corriger par groupe**
   - Identifier les patterns d'erreurs
   - Corriger tous les tests similaires ensemble

3. **Vérifier une seule fois**
   - Relancer les tests APRÈS avoir tout corrigé
   - Pas de vérifications intermédiaires

## 🚀 Gain de Temps

**Avant** (mauvaise pratique) :
- Relancer les tests : 35s
- Analyser la sortie : 2min
- Corriger un test : 5min
- Relancer pour vérifier : 35s
- **Total par test** : ~8min
- **Pour 11 tests** : ~88min

**Après** (bonne pratique) :
- Lire le rapport : 2min
- Analyser tous les patterns : 3min
- Corriger tous les tests : 30min
- Relancer UNE fois : 35s
- **Total** : ~36min

**Gain** : **52 minutes économisées** (59% plus rapide)
