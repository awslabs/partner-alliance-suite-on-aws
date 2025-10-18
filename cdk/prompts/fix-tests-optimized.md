# Prompt Optimisé : Implémentation de Tests en Échec

## 🎯 Objectif
Implémenter les tests marqués avec `expect(true).toBe(false)` dans UN fichier de test spécifique.

## 📋 Instructions Simplifiées

1. **Fichier cible** : Je te donnerai le nom exact du fichier de test à traiter
2. **Nombre de tests** : Traiter 5-10 tests maximum par session
3. **Approche incrémentale** : On fait plusieurs passes plutôt qu'une grosse passe

## 🔧 Workflow Optimisé

### Étape 1 : Identifier les Tests en Échec
```bash
# Exécuter le fichier de test spécifique
cd cdk
npx vitest run [FICHIER_TEST] --reporter=verbose 2>&1 | Select-String "expect\(true\)\.toBe\(false\)"
```

### Étape 2 : Lire UNIQUEMENT les Sections Nécessaires
- Lire le fichier de test avec `start_line` et `end_line` pour cibler les tests spécifiques
- Lire UNIQUEMENT les méthodes du code source qui sont testées

### Étape 3 : Implémenter les Tests
- Remplacer `expect(true).toBe(false)` par des assertions réelles
- Vérifier que les tests passent

### Étape 4 : Valider
```bash
# Vérifier que les tests passent
npx vitest run [FICHIER_TEST] --reporter=verbose
```

## 💡 Optimisations Token

### ✅ À FAIRE
- Traiter UN seul fichier à la fois
- Lire les fichiers par sections (start_line/end_line)
- Traiter 5-10 tests maximum par session
- Utiliser `--testNamePattern` pour cibler des tests spécifiques

### ❌ À ÉVITER
- Lire le fichier `test-failures.json` complet
- Lire tous les fichiers de test d'un coup
- Lire le code source complet (seulement les méthodes nécessaires)

## 📝 Format de Demande Optimisé

```
Fichier : cdk/test/domains/narratives/services/bedrock.service.test.ts
Tests à implémenter : Lignes 150-200 (5 tests)
Service source : cdk/src/domains/narratives/services/bedrock.service.ts (méthode preparePayload uniquement)
```

## 🎯 Exemple d'Utilisation

**Au lieu de :**
> "Regarde le rapport de tests et implémente les 20 premiers tests en échec"

**Utiliser :**
> "Dans le fichier bedrock.service.test.ts, implémente les tests des lignes 150 à 200 qui testent la méthode preparePayload"

## 📊 Résultat Attendu

- ✅ 5-10 tests implémentés et fonctionnels
- ✅ Aucun `expect(true).toBe(false)` dans la section traitée
- ✅ Tous les tests de la section passent

## 🔄 Itération

Répéter le processus pour les sections suivantes du même fichier ou passer au fichier suivant.

---

**Gain estimé** : 70% de tokens en moins par session
