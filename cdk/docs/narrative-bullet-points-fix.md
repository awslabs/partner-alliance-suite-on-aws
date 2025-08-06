# Correction du Problème des Bullet Points dans les Narratives

## Problème Identifié

Malgré une règle explicite interdisant les bullet points dans le fichier [`narrative-rules.json`](../src/domains/narratives/config/narrative-rules.json), les documents générés par Bedrock contenaient encore des listes à puces.

## Analyse de la Cause Racine

### 1. Contradiction dans le Prompt

**Problème** : Une contradiction existait entre :
- **Règle** (ligne 5 de `narrative-rules.json`) : "éviter les bullets points"
- **Contrainte** (ligne 99 de `prompt-builder.service.ts`) : "Utilisez des puces pour les listes"

Cette contradiction envoyait des signaux mixtes à Bedrock, qui privilégiait l'instruction la plus récente (utiliser des puces).

### 2. Architecture du Système

Le prompt Bedrock est construit par [`PromptBuilderService`](../src/domains/narratives/services/prompt-builder.service.ts) qui combine :

1. **Introduction** : Contexte du rôle de l'IA
2. **Règles** : Issues de `narrative-rules.json` via [`NarrativeConfigService`](../src/domains/narratives/config/narrative-config.ts)
3. **Structure** : Sections obligatoires du document
4. **Contraintes** : Instructions de formatage (source du problème)
5. **Données source** : Matrice de solutions ou CVP
6. **Roadmap** : Jalons et workstreams
7. **Instruction finale** : Demande de génération

## Solutions Appliquées

### 1. Correction de la Règle (narrative-rules.json)

```json
// AVANT
"Rédiger des phrases simples et éviter la voix passive et les bullets points pour tout le document"

// APRÈS
"Rédiger des phrases simples et éviter absolument la voix passive et les bullet points (puces, listes à puces, tirets) pour tout le document"
```

**Améliorations** :
- Ajout de "absolument" pour renforcer l'interdiction
- Clarification des termes : "puces, listes à puces, tirets"
- Correction orthographique : "bullet points" au lieu de "bullets points"

### 2. Correction des Contraintes (prompt-builder.service.ts)

```typescript
// AVANT
return `CONTRAINTES:
- Format de sortie: ${format}
- Longueur maximale: ${maxLength} caractères
- Ton: professionnel, humble, basé sur des données
- Utilisez des phrases courtes et précises
- Évitez le jargon technique excessif
- Utilisez des puces pour les listes`; // ❌ CONTRADICTION

// APRÈS
return `CONTRAINTES:
- Format de sortie: ${format}
- Longueur maximale: ${maxLength} caractères
- Ton: professionnel, humble, basé sur des données
- Utilisez des phrases courtes et précises
- Évitez le jargon technique excessif
- Rédigez en paragraphes fluides sans utiliser de puces ou de listes à puces
- Privilégiez un style narratif continu et professionnel`; // ✅ COHÉRENT
```

## Tests de Validation

### 1. Tests de Détection de Contradiction

[`prompt-validation.test.ts`](../test/domains/narratives/services/prompt-validation.test.ts) :
- Vérifie l'absence de contradictions dans le prompt
- Valide la présence des règles renforcées
- Confirme la suppression des instructions contradictoires

### 2. Tests de Cohérence

[`prompt-consistency.test.ts`](../test/domains/narratives/services/prompt-consistency.test.ts) :
- Vérifie la cohérence entre types de sources (CVP vs Solution Matrix)
- Valide la qualité et la structure du prompt
- Teste la compatibilité avec les modèles Bedrock

## Résultats

### ✅ Avant les Corrections
```
RÈGLES À SUIVRE:
- éviter les bullets points

CONTRAINTES:
- Utilisez des puces pour les listes  ❌ CONTRADICTION
```

### ✅ Après les Corrections
```
RÈGLES À SUIVRE:
- éviter absolument les bullet points (puces, listes à puces, tirets)

CONTRAINTES:
- Rédigez en paragraphes fluides sans utiliser de puces
- Privilégiez un style narratif continu et professionnel  ✅ COHÉRENT
```

## Impact Attendu

1. **Élimination des bullet points** dans les documents générés
2. **Style narratif plus fluide** et professionnel
3. **Cohérence** entre les instructions données à Bedrock
4. **Meilleure qualité** des documents générés

## Tests de Régression

Pour vérifier que les corrections fonctionnent :

```bash
cd cdk
npm test -- --testPathPatterns="prompt-validation|prompt-consistency"
```

Tous les tests doivent passer (12/12 ✅).

## Recommandations Futures

1. **Validation automatique** : Ajouter des tests qui détectent automatiquement les contradictions dans les prompts
2. **Revue des règles** : Réviser périodiquement les règles pour s'assurer de leur cohérence
3. **Monitoring** : Surveiller la qualité des documents générés pour détecter d'éventuelles régressions
4. **Documentation** : Maintenir cette documentation à jour lors de modifications futures

## Fichiers Modifiés

- [`narrative-rules.json`](../src/domains/narratives/config/narrative-rules.json) : Règle renforcée
- [`prompt-builder.service.ts`](../src/domains/narratives/services/prompt-builder.service.ts) : Contraintes corrigées
- [`prompt-validation.test.ts`](../test/domains/narratives/services/prompt-validation.test.ts) : Tests de validation
- [`prompt-consistency.test.ts`](../test/domains/narratives/services/prompt-consistency.test.ts) : Tests de cohérence

---

*Document créé le 2025-01-05 - Correction du problème des bullet points dans les narratives générées par Bedrock*