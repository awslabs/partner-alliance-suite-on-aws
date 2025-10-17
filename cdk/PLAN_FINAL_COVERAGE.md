# Plan Final pour Atteindre 95%+ de Coverage

## 📊 État des Lieux

### Coverage Actuel
- **Global** : 90.9%
- **Tests** : 1896 tests (100% passent)
- **Tests existants** : 84 fichiers de tests

### Tests Comprehensive Existants
✅ Les services ont DÉJÀ des tests comprehensive :
- `bedrock.service.comprehensive.test.ts`
- `narrative-storage.service.comprehensive.test.ts`
- `source-data.service.comprehensive.test.ts`

### Problème Identifié
Les tests comprehensive existent mais ne couvrent pas tout le code.
**Raison** : Ils ne testent pas tous les cas d'erreur et toutes les branches.

## 🎯 Stratégie Finale

### Principe
**Compléter les tests comprehensive existants** au lieu de créer de nouveaux fichiers.

### Approche
1. Ouvrir le rapport HTML pour voir les lignes non couvertes
2. Ajouter des tests dans les fichiers comprehensive existants
3. Valider après chaque ajout

## 📋 Plan d'Exécution Détaillé

### Phase 1 : Narratives Services (90.9% → 93%)

#### Fichier 1 : bedrock.service.comprehensive.test.ts
**Coverage actuel** : 45.23%
**Objectif** : 85%+

**Actions** :
1. Ouvrir `cdk/coverage/src/domains/narratives/services/bedrock.service.ts.html`
2. Identifier les lignes rouges (non couvertes)
3. Ajouter des tests pour :
   - `getAvailableModelsFromAWS()` - méthode non testée
   - `generateText()` - cas d'erreur
   - `isConfigured()` - méthode non testée
   - Gestion des différents formats de réponse (Titan, Llama, etc.)

**Estimation** : 2-3 heures

#### Fichier 2 : source-data.service.comprehensive.test.ts
**Coverage actuel** : 62.6%
**Objectif** : 85%+

**Actions** :
1. Ouvrir le rapport HTML
2. Ajouter des tests pour :
   - Cas d'erreur DynamoDB
   - Branches de validation
   - Méthodes privées appelées indirectement

**Estimation** : 2 heures

#### Fichier 3 : narrative-storage.service.comprehensive.test.ts
**Coverage actuel** : 80.67%
**Objectif** : 95%+

**Actions** :
1. Ouvrir le rapport HTML
2. Ajouter des tests pour :
   - Cas d'erreur de validation
   - Branches manquantes dans les méthodes de récupération

**Estimation** : 1 heure

### Phase 2 : Enterprise & Solution Matrix (93% → 94.5%)

#### Enterprise Domain
**Actions** :
- Compléter les tests existants
- Ajouter des cas d'erreur

**Estimation** : 2 heures

#### Solution Matrix Services
**Actions** :
- Compléter les tests de services
- Tester les cas limites

**Estimation** : 2 heures

### Phase 3 : Branches Manquantes (94.5% → 95%+)

**Actions** :
- Parcourir tous les fichiers avec branches < 95%
- Ajouter des tests pour chaque branche non couverte

**Estimation** : 3 heures

## 🔧 Méthode de Travail

### Pour Chaque Fichier

1. **Ouvrir le rapport HTML**
   ```bash
   start cdk/coverage/src/domains/narratives/services/bedrock.service.ts.html
   ```

2. **Identifier les lignes rouges**
   - Noter les numéros de lignes
   - Comprendre pourquoi elles ne sont pas couvertes

3. **Ouvrir le fichier de test comprehensive**
   ```bash
   code cdk/test/domains/narratives/services/bedrock.service.comprehensive.test.ts
   ```

4. **Ajouter UN test à la fois**
   - Créer un test pour une ligne/branche non couverte
   - Lancer les tests
   - Vérifier que le coverage augmente

5. **Valider**
   ```bash
   npm test
   # Vérifier que le coverage a augmenté
   ```

6. **Répéter** jusqu'à atteindre l'objectif

## ✅ Critères de Validation

### Après Chaque Test Ajouté
- [ ] Le test passe
- [ ] Le coverage du fichier a augmenté
- [ ] Le coverage global a augmenté ou est stable
- [ ] Aucun test existant n'est cassé

### Après Chaque Fichier
- [ ] Coverage du fichier > objectif
- [ ] Tous les tests passent
- [ ] Coverage global a augmenté

### Fin de Phase
- [ ] Coverage global atteint l'objectif de phase
- [ ] Documentation mise à jour
- [ ] Commit des changements

## 📊 Suivi de Progression

| Phase | Fichier | Coverage Initial | Coverage Cible | Status | Temps |
|-------|---------|------------------|----------------|--------|-------|
| 1 | bedrock.service | 45.23% | 85%+ | ⏳ | 2-3h |
| 1 | source-data.service | 62.6% | 85%+ | ⏳ | 2h |
| 1 | narrative-storage.service | 80.67% | 95%+ | ⏳ | 1h |
| 2 | enterprise domain | 82.73% | 90%+ | ⏳ | 2h |
| 2 | solution-matrix services | 87.76% | 92%+ | ⏳ | 2h |
| 3 | branches globales | 89.89% | 95%+ | ⏳ | 3h |

**Total estimé** : 12-14 heures de travail

## 🎯 Objectifs Réalistes

### Court Terme (Cette Semaine)
- **Objectif** : 93%
- **Focus** : Phase 1 complète
- **Livrable** : Tests comprehensive complétés pour narratives services

### Moyen Terme (Semaine Prochaine)
- **Objectif** : 95%
- **Focus** : Phases 2 et 3
- **Livrable** : Coverage global > 95%

### Long Terme (Dans 2 Semaines)
- **Objectif** : 98%+
- **Focus** : Optimisation et code mort
- **Livrable** : Coverage proche de 100%

## 📝 Prochaine Action Immédiate

**MAINTENANT** : Commencer par bedrock.service

1. Ouvrir le rapport HTML
2. Lister les 10 premières lignes non couvertes
3. Ajouter 1 test pour la première ligne
4. Valider que le coverage augmente
5. Continuer

**Commande pour démarrer** :
```bash
# Ouvrir le rapport HTML
start cdk/coverage/src/domains/narratives/services/bedrock.service.ts.html

# Ouvrir le fichier de test
code cdk/test/domains/narratives/services/bedrock.service.comprehensive.test.ts

# Lancer les tests en watch mode
npm run test:watch
```

## 💡 Conseils Pratiques

### ✅ À Faire
1. Travailler sur UN fichier à la fois
2. Ajouter UN test à la fois
3. Valider après CHAQUE ajout
4. Utiliser les rapports HTML comme guide
5. Compléter les tests comprehensive existants

### ❌ À Éviter
1. Créer de nouveaux fichiers de tests
2. Ajouter plusieurs tests d'un coup
3. Mocker les services internes
4. Ignorer les rapports HTML
5. Travailler sans validation continue

## 🎓 Leçons Finales

### Ce que nous avons appris
1. Les tests comprehensive existent déjà
2. Le coverage de 90.9% vient des tests d'intégration
3. Il faut compléter, pas remplacer
4. La validation continue est essentielle

### Ce qui fonctionne
1. Analyse avant action
2. Approche incrémentale
3. Utilisation des rapports HTML
4. Complétion des tests existants

---

**Date** : 2025-10-16
**Status** : Plan finalisé - Prêt à exécuter
**Prochaine étape** : Commencer Phase 1 - bedrock.service
**Durée estimée** : 12-14 heures de travail
**Objectif final** : 95%+ de coverage
