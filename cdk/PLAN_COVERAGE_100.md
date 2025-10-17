# Plan d'Action pour Atteindre 100% de Coverage

## 📊 État Actuel (2025-10-16)
- **Coverage global** : 90.93% (10655/11717 lignes)
- **Branches** : 89.89% (2616/2910)
- **Functions** : 95.43% (460/482)
- **Tests** : 1907 tests (100% passent)

## 🎯 Objectif
Atteindre **100% de coverage** en ajoutant des tests SANS mocks excessifs, en testant le code réel.

## 📋 Méthodologie

### Principe Fondamental
**TESTER LE CODE RÉEL, PAS LES MOCKS**

1. ✅ Utiliser les rapports HTML Istanbul pour identifier les lignes non couvertes
2. ✅ Créer des tests qui exécutent le code réel
3. ✅ Utiliser `aws-sdk-client-mock` UNIQUEMENT pour AWS SDK (DynamoDB, Bedrock)
4. ✅ NE PAS mocker les services internes avec `vi.mock()`
5. ✅ Valider après chaque ajout que le coverage AUGMENTE

### Validation Continue
Après CHAQUE fichier de test créé :
```bash
npm test
# Vérifier que le coverage a augmenté
# Si le coverage baisse, SUPPRIMER le test immédiatement
```

## 🔍 Analyse des Fichiers à Améliorer

### Priorité 1 : Narratives Services (67.19% → 95%+)

#### 1.1 bedrock.service.ts (45.23% ❌)
**Lignes non couvertes** : 247/451 lignes
**Fichier HTML** : `cdk/coverage/src/domains/narratives/services/bedrock.service.ts.html`

**Actions** :
- [ ] Ouvrir le fichier HTML pour voir EXACTEMENT les lignes non couvertes
- [ ] Créer des tests pour les méthodes non testées
- [ ] Utiliser `mockClient(BedrockRuntimeClient)` pour AWS SDK uniquement
- [ ] NE PAS mocker le service lui-même
- [ ] Valider : coverage doit passer de 45.23% à 85%+

**Estimation** : 2-3 heures

#### 1.2 source-data.service.ts (62.6% ⚠️)
**Lignes non couvertes** : 135/361 lignes
**Fichier HTML** : `cdk/coverage/src/domains/narratives/services/source-data.service.ts.html`

**Actions** :
- [ ] Ouvrir le fichier HTML pour identifier les branches non testées
- [ ] Créer des tests pour les cas d'erreur
- [ ] Tester les différents types de sources (CVP, Matrix, Business Plan)
- [ ] Utiliser `mockClient(DynamoDBDocumentClient)` pour DynamoDB uniquement
- [ ] Valider : coverage doit passer de 62.6% à 90%+

**Estimation** : 2-3 heures

#### 1.3 narrative-storage.service.ts (80.67% ⚠️)
**Lignes non couvertes** : 40/207 lignes

**Actions** :
- [ ] Identifier les méthodes non testées
- [ ] Tester les cas d'erreur DynamoDB
- [ ] Valider : coverage doit passer de 80.67% à 95%+

**Estimation** : 1-2 heures

### Priorité 2 : Enterprise Domain (82.73% → 95%+)

#### 2.1 enterprise/handler.ts
**Actions** :
- [ ] Analyser le fichier HTML de coverage
- [ ] Créer des tests pour les endpoints non couverts
- [ ] Tester les cas d'erreur

**Estimation** : 1-2 heures

### Priorité 3 : Solution Matrix Services (87.76% → 95%+)

#### 3.1 Identifier les fichiers avec coverage < 90%
**Actions** :
- [ ] Lister tous les fichiers du domaine
- [ ] Ouvrir les rapports HTML
- [ ] Créer des tests ciblés

**Estimation** : 2-3 heures

### Priorité 4 : CVP Handlers (89.56% → 95%+)

#### 4.1 Tester les branches manquantes
**Actions** :
- [ ] Identifier les if/else non testés
- [ ] Créer des tests pour chaque branche
- [ ] Tester les cas d'erreur

**Estimation** : 1-2 heures

### Priorité 5 : Branches Globales (89.89% → 95%+)

#### 5.1 Analyse systématique
**Actions** :
- [ ] Parcourir tous les fichiers avec branches < 95%
- [ ] Créer des tests pour chaque branche non couverte

**Estimation** : 3-4 heures

## 📝 Template de Test CORRECT

### ✅ BON EXEMPLE (sans mocks excessifs)
```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { MonService } from '../../../src/path/to/service';

const ddbMock = mockClient(DynamoDBDocumentClient);

describe('MonService', () => {
  let service: MonService;

  beforeEach(() => {
    ddbMock.reset();
    service = new MonService(); // Instance RÉELLE
  });

  it('should execute real code with mocked AWS SDK', async () => {
    // Mock UNIQUEMENT AWS SDK
    ddbMock.on(GetCommand).resolves({
      Item: { id: 'test', data: 'value' }
    });

    // Appel du code RÉEL
    const result = await service.getData('test');

    // Le code du service s'exécute vraiment
    expect(result).toBeDefined();
  });
});
```

### ❌ MAUVAIS EXEMPLE (mocks excessifs)
```typescript
// NE PAS FAIRE ÇA
vi.mock('../../../src/path/to/service', () => ({
  MonService: vi.fn() // Remplace tout le service
}));
```

## 🚀 Plan d'Exécution

### Phase 1 : Narratives Services (Semaine 1)
**Objectif** : Passer de 67.19% à 90%+

**Jour 1-2** : bedrock.service.ts
- Analyser le HTML
- Créer les tests
- Valider le coverage

**Jour 3-4** : source-data.service.ts
- Analyser le HTML
- Créer les tests
- Valider le coverage

**Jour 5** : narrative-storage.service.ts
- Créer les tests manquants
- Valider le coverage

**Validation Phase 1** : Coverage narratives/services doit être > 90%

### Phase 2 : Enterprise & Solution Matrix (Semaine 2)
**Objectif** : Passer de 82-87% à 95%+

**Jour 1-2** : Enterprise domain
**Jour 3-5** : Solution Matrix services

**Validation Phase 2** : Coverage global doit être > 93%

### Phase 3 : CVP & Branches (Semaine 3)
**Objectif** : Atteindre 95%+

**Jour 1-2** : CVP handlers
**Jour 3-5** : Branches manquantes

**Validation Phase 3** : Coverage global doit être > 95%

### Phase 4 : Optimisation Finale (Semaine 4)
**Objectif** : Atteindre 100%

**Jour 1-5** : Identifier et tester les dernières lignes non couvertes

## ✅ Checklist de Validation

Avant de considérer un fichier de test comme terminé :

- [ ] Le fichier de test existe et compile
- [ ] Tous les tests passent (100%)
- [ ] Le coverage du fichier cible a AUGMENTÉ
- [ ] Le coverage global a AUGMENTÉ
- [ ] Aucun mock excessif (vi.mock de services internes)
- [ ] Les tests exécutent le code réel
- [ ] Les rapports HTML montrent les lignes couvertes en vert

## 📊 Suivi de Progression

| Phase | Domaine | Coverage Initial | Coverage Cible | Status |
|-------|---------|------------------|----------------|--------|
| 1 | narratives/services | 67.19% | 90%+ | ⏳ À faire |
| 2 | enterprise | 82.73% | 95%+ | ⏳ À faire |
| 3 | solution-matrix/services | 87.76% | 95%+ | ⏳ À faire |
| 4 | cvp/handlers | 89.56% | 95%+ | ⏳ À faire |
| 5 | branches globales | 89.89% | 95%+ | ⏳ À faire |
| 6 | optimisation finale | 95%+ | 100% | ⏳ À faire |

## 🎯 Critères de Succès

### Succès Partiel (95%)
- Coverage global > 95%
- Tous les domaines critiques > 90%
- Tous les tests passent

### Succès Total (100%)
- Coverage global = 100%
- Tous les domaines = 100%
- Tous les tests passent
- Aucun code mort identifié

## 🔧 Outils et Commandes

### Analyse du Coverage
```bash
# Générer le coverage
npm test

# Ouvrir le rapport HTML
start cdk/coverage/index.html

# Voir un fichier spécifique
start cdk/coverage/src/domains/narratives/services/bedrock.service.ts.html
```

### Validation Continue
```bash
# Tester un fichier spécifique
npx vitest run path/to/test.test.ts

# Voir le coverage en temps réel
npm run test:watch
```

## 📝 Notes Importantes

1. **NE JAMAIS** créer de tests avec `vi.mock()` pour les services internes
2. **TOUJOURS** valider que le coverage augmente après chaque ajout
3. **SUPPRIMER IMMÉDIATEMENT** tout test qui fait baisser le coverage
4. **UTILISER** les rapports HTML Istanbul comme source de vérité
5. **TESTER** le code réel, pas les mocks

## 🎓 Leçons Apprises

### ❌ Erreurs à Éviter
1. Mocker les services internes avec `vi.mock()`
2. Créer des tests sans vérifier le coverage
3. Ignorer les rapports HTML
4. Tester les mocks au lieu du code réel

### ✅ Bonnes Pratiques
1. Utiliser `aws-sdk-client-mock` pour AWS SDK uniquement
2. Créer des instances réelles des services
3. Vérifier le coverage après chaque test
4. Consulter les rapports HTML pour identifier les lignes non couvertes

---

**Date de création** : 2025-10-16
**Objectif** : 100% de coverage
**Timeline** : 3-4 semaines
**Approche** : Incrémentale et validée
