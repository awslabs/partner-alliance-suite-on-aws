# Guide Rapide : Fixer les Tests en Échec

## 🚀 Workflow Optimisé (Économie de Tokens)

### Étape 1 : Identifier les Tests à Traiter

```bash
cd cdk
node scripts/find-failing-tests.js test/domains/narratives/services/bedrock.service.test.ts
```

**Sortie exemple :**
```
🔍 Trouvé 15 test(s) à implémenter:

1. "should prepare payload for Amazon Titan model"
   📍 Ligne 45 (test commence ligne 42)

2. "should prepare payload for Anthropic Claude model"
   📍 Ligne 58 (test commence ligne 55)

💡 Commande pour traiter les 5 premiers tests:
   Lignes 42 à 95
```

### Étape 2 : Demander à Kiro de Traiter une Section

**Format de demande optimisé :**

```
Fichier: cdk/test/domains/narratives/services/bedrock.service.test.ts
Section: Lignes 42 à 95 (5 tests sur preparePayload)

Peux-tu :
1. Lire cette section du fichier de test
2. Lire UNIQUEMENT la méthode preparePayload du service bedrock
3. Implémenter les 5 tests en remplaçant expect(true).toBe(false) par des assertions réelles
4. Vérifier que les tests passent
```

### Étape 3 : Valider les Changements

```bash
# Tester la section modifiée
npx vitest run test/domains/narratives/services/bedrock.service.test.ts --reporter=verbose

# Vérifier qu'il ne reste plus de expect(true).toBe(false) dans la section
```

### Étape 4 : Répéter pour la Section Suivante

Une fois la première section validée, passer à la suivante (lignes 96-150, etc.)

## 📊 Avantages de cette Approche

| Approche | Tokens Utilisés | Tests Traités | Efficacité |
|----------|----------------|---------------|------------|
| **Ancienne** (tout lire) | ~150k | 20 tests | ❌ Bloquant |
| **Nouvelle** (sections) | ~45k | 5-10 tests | ✅ Optimal |

## 🎯 Fichiers Prioritaires

Ordre de traitement recommandé :

1. **bedrock.service.test.ts** (36k) - Service principal
2. **narrative-generator-factory.test.ts** (77k) - Factory pattern
3. **validation.service.test.ts** (61k) - Validation
4. **narrative-title.service.test.ts** (6k) - Titres

## 💡 Conseils

- **Traiter 5-10 tests maximum** par session Kiro
- **Grouper les tests par fonctionnalité** (ex: tous les tests de preparePayload ensemble)
- **Valider après chaque section** avant de passer à la suivante
- **Utiliser --testNamePattern** pour cibler des tests spécifiques

## 🔧 Commandes Utiles

```bash
# Lister tous les fichiers avec des tests en échec
Get-ChildItem -Path "cdk/test" -Recurse -Filter "*.test.ts" | ForEach-Object {
  $content = Get-Content $_.FullName -Raw
  if ($content -match "expect\(true\)\.toBe\(false\)") {
    Write-Host $_.Name
  }
}

# Compter les tests en échec dans un fichier
(Get-Content "test/path/file.test.ts" -Raw | Select-String -Pattern "expect\(true\)\.toBe\(false\)" -AllMatches).Matches.Count

# Exécuter un test spécifique par nom
npx vitest run --testNamePattern="should prepare payload"
```

## 📝 Template de Demande à Kiro

```
Contexte: Implémentation de tests en échec intentionnel

Fichier: [CHEMIN_FICHIER]
Section: Lignes [START] à [END]
Fonctionnalité testée: [NOM_METHODE]

Actions:
1. Lire la section du fichier de test (lignes [START]-[END])
2. Lire UNIQUEMENT la méthode [NOM_METHODE] du service source
3. Implémenter les [N] tests en remplaçant expect(true).toBe(false)
4. Ajouter des assertions qui vérifient:
   - Structure des données retournées
   - Valeurs attendues
   - Gestion des erreurs
5. Exécuter les tests pour valider

Critères de succès:
- ✅ Tous les tests de la section passent
- ✅ Aucun expect(true).toBe(false) dans la section
- ✅ Assertions significatives (pas de tests vides)
```

---

**Gain estimé** : 70% de réduction de tokens, permettant de traiter les tests par petits lots efficaces.
