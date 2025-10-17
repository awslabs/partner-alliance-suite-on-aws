---
title: Workflow d'Amélioration du Coverage
inclusion: manual
contextKey: coverage
---

# Workflow d'Amélioration du Coverage

## 🎯 Objectif

Quand l'utilisateur demande "améliore le coverage", suivre un processus systématique basé sur les données réelles de coverage, pas sur les fichiers ouverts dans l'éditeur.

## 📋 Processus Obligatoire

### Étape 1: Lire les Priorités

**TOUJOURS** commencer par lire le fichier de priorités :

```
cdk/.kiro/coverage-priorities.md
```

Ce fichier contient :
- Les 5 fichiers avec le plus de lignes non couvertes
- Les lignes spécifiques à couvrir
- Les statistiques globales

### Étape 2: Identifier le Fichier Cible

Prendre le **premier fichier** de la liste des priorités, PAS le fichier ouvert dans l'éditeur.

Exemple :
- ✅ Si `coverage-priorities.md` dit "matrix-pptx.service.ts" → travailler sur ce fichier
- ❌ Si l'éditeur a `bedrock.service.test.ts` ouvert → l'ignorer

### Étape 3: Analyser le Coverage Actuel

Lire le fichier de test existant (s'il existe) pour comprendre :
- Quels tests existent déjà
- Quelle est la structure des tests
- Quels patterns sont utilisés

### Étape 4: Lire les Lignes Non Couvertes

Dans `coverage/kiro-analysis.json`, trouver le fichier cible et noter :
- Les lignes non couvertes exactes
- Les branches non couvertes
- Le pourcentage de coverage actuel

### Étape 5: Créer des Tests Ciblés

Créer des tests **spécifiquement** pour les lignes non couvertes :

```typescript
describe('Coverage improvement for [specific feature]', () => {
  it('should cover line X - [description]', () => {
    // Test ciblé pour la ligne X
  });
  
  it('should cover branch Y - [description]', () => {
    // Test ciblé pour la branche Y
  });
});
```

### Étape 6: Vérifier l'Amélioration

Après avoir ajouté les tests :

```bash
cd cdk
npm test
```

Vérifier que :
- Les nouveaux tests passent
- Le coverage a augmenté
- Les lignes ciblées sont maintenant couvertes

## ❌ Erreurs à Éviter

### Erreur #1: Suivre l'Éditeur

```
❌ MAUVAIS:
User: "améliore le coverage"
Kiro: *voit bedrock.service.test.ts ouvert*
Kiro: "Je vais améliorer bedrock.service.test.ts"
```

```
✅ BON:
User: "améliore le coverage"
Kiro: *lit coverage-priorities.md*
Kiro: "Le fichier prioritaire est matrix-pptx.service.ts avec 93 lignes non couvertes"
```

### Erreur #2: Tests Génériques

```
❌ MAUVAIS:
it('should work correctly', () => {
  // Test vague qui ne cible pas les lignes spécifiques
});
```

```
✅ BON:
it('should handle error case on line 358 when template is missing', () => {
  // Test précis pour la ligne 358 identifiée dans le rapport
});
```

### Erreur #3: Ignorer le Rapport

```
❌ MAUVAIS:
Kiro: "Je vais ajouter des tests pour améliorer le coverage"
*ajoute des tests au hasard*
```

```
✅ BON:
Kiro: "Selon kiro-analysis.json, les lignes 78, 80, 82 ne sont pas couvertes"
*crée des tests spécifiques pour ces lignes*
```

## 📊 Métriques de Succès

Après chaque amélioration, vérifier :

- ✅ Le coverage du fichier a augmenté d'au moins 5%
- ✅ Au moins 10 lignes non couvertes ont été couvertes
- ✅ Tous les nouveaux tests passent
- ✅ Le fichier de priorités a été mis à jour

## 🔄 Workflow Complet

```mermaid
graph TD
    A[User: améliore le coverage] --> B[Lire coverage-priorities.md]
    B --> C[Identifier fichier #1]
    C --> D[Lire kiro-analysis.json]
    D --> E[Noter lignes non couvertes]
    E --> F[Lire fichier de test existant]
    F --> G[Créer tests ciblés]
    G --> H[Lancer npm test]
    H --> I{Tests passent?}
    I -->|Non| J[Corriger tests]
    J --> H
    I -->|Oui| K[Vérifier coverage]
    K --> L{Coverage amélioré?}
    L -->|Non| M[Analyser pourquoi]
    M --> G
    L -->|Oui| N[Succès!]
```

## 🛠️ Commandes Utiles

```bash
# Générer le rapport de priorités
cd cdk && npm run coverage:kiro && npm run coverage:update-priorities

# Lancer les tests avec coverage
cd cdk && npm test

# Voir le coverage d'un fichier spécifique
cd cdk && npx vitest run --coverage test/path/to/file.test.ts

# Lire les priorités
cat cdk/.kiro/coverage-priorities.md

# Lire le rapport détaillé
cat cdk/coverage/kiro-analysis.json | jq '.files[0]'
```

## 📝 Template de Réponse

Quand l'utilisateur demande "améliore le coverage", répondre :

```
D'accord ! Je vais améliorer le coverage en me basant sur le rapport kiro-analysis.json.

*Lecture de coverage-priorities.md...*

Le fichier prioritaire est **[nom-fichier]** avec :
- Coverage actuel: [X]%
- Lignes non couvertes: [N] lignes
- Lignes spécifiques: [liste des premières lignes]

Je vais créer des tests ciblés pour ces lignes.
```

## 🎓 Apprentissage

Chaque fois que tu améliores le coverage :

1. **Note** les patterns de tests qui fonctionnent bien
2. **Documente** les cas edge découverts
3. **Partage** les insights avec l'utilisateur
4. **Suggère** des améliorations pour le prochain fichier

## ✅ Checklist Finale

Avant de considérer le travail terminé :

- [ ] J'ai lu `coverage-priorities.md`
- [ ] J'ai identifié le fichier #1 de la liste
- [ ] J'ai lu `kiro-analysis.json` pour ce fichier
- [ ] J'ai créé des tests pour les lignes spécifiques
- [ ] J'ai lancé `npm test` et tous les tests passent
- [ ] Le coverage du fichier a augmenté
- [ ] J'ai vérifié que les lignes ciblées sont maintenant couvertes

---

**Note**: Ce workflow est conçu pour maximiser l'efficacité et éviter de perdre du temps sur des fichiers qui ne sont pas prioritaires.
