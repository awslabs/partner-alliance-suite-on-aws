# Guide Ultra-Simple : Corriger les Tests en 2 Étapes

## 🎯 Workflow Simplifié

### Étape 1 : Générer le Prompt pour Kiro

```bash
cd cdk
node scripts/extract-test-batch.js 5
```

**Ou avec filtre par fichier :**
```bash
node scripts/extract-test-batch.js 5 bedrock
node scripts/extract-test-batch.js 10 validation
node scripts/extract-test-batch.js 3 narrative-generation
```

### Étape 2 : Copier-Coller le Prompt à Kiro

Le script génère automatiquement un prompt prêt à l'emploi. Tu n'as qu'à copier-coller la section entre les `---`.

## 📋 Exemple Complet

### Tu exécutes :
```bash
node scripts/extract-test-batch.js 5 bedrock
```

### Le script affiche :
```
================================================================================
📦 BATCH DE 5 TESTS À CORRIGER
🔍 Filtre: "bedrock"
================================================================================

📄 Fichier: test/domains/narratives/services/bedrock.service.test.ts
   5 test(s) à corriger

   1. should prepare payload for Amazon Titan model
      📍 Ligne 45
   2. should prepare payload for Anthropic Claude model
      📍 Ligne 58
   3. should handle model-specific configurations
      📍 Ligne 72
   4. should validate payload structure
      📍 Ligne 89
   5. should throw error for invalid model
      📍 Ligne 103

================================================================================
📋 PROMPT POUR KIRO
================================================================================

Copie-colle ceci pour Kiro:

---

Peux-tu corriger ces 5 tests en échec ?

Fichier: cdk/test/domains/narratives/services/bedrock.service.test.ts
Tests concernés (lignes 45-103):

- "should prepare payload for Amazon Titan model" (ligne 45)
- "should prepare payload for Anthropic Claude model" (ligne 58)
- "should handle model-specific configurations" (ligne 72)
- "should validate payload structure" (ligne 89)
- "should throw error for invalid model" (ligne 103)

Actions:
1. Lis les tests concernés dans le fichier
2. Lis UNIQUEMENT les méthodes testées dans le service source
3. Remplace expect(true).toBe(false) par des assertions réelles
4. Vérifie que les tests passent

---

💡 Commande de validation après correction:
   cd cdk
   npx vitest run test/domains/narratives/services/bedrock.service.test.ts

📊 Progression: 5/204 tests (2%)
```

### Tu copies la partie entre `---` et tu me la donnes

C'est tout ! 🎉

## 🔧 Options du Script

| Commande | Description |
|----------|-------------|
| `node scripts/extract-test-batch.js 5` | 5 premiers tests (tous fichiers) |
| `node scripts/extract-test-batch.js 10` | 10 premiers tests |
| `node scripts/extract-test-batch.js 5 bedrock` | 5 tests du fichier bedrock |
| `node scripts/extract-test-batch.js 3 validation` | 3 tests du fichier validation |

## 📊 Stratégie Recommandée

1. **Commence petit** : 5 tests à la fois
2. **Groupe par fichier** : Utilise le filtre pour rester sur un fichier
3. **Valide entre chaque batch** : Vérifie que les tests passent
4. **Augmente progressivement** : Passe à 10 tests quand tu es à l'aise

## 🎯 Ordre Recommandé

```bash
# 1. Bedrock (service principal)
node scripts/extract-test-batch.js 5 bedrock

# 2. Validation (plus simple)
node scripts/extract-test-batch.js 5 validation

# 3. Narrative Generation
node scripts/extract-test-batch.js 5 narrative-generation

# 4. Source Data
node scripts/extract-test-batch.js 5 source-data

# 5. Storage
node scripts/extract-test-batch.js 5 storage
```

## ✅ Validation

Après chaque batch corrigé :

```bash
cd cdk
npm test
```

Le rapport HTML sera mis à jour automatiquement avec les nouveaux résultats.

## 💡 Astuce

Si tu veux voir combien de tests restent pour un fichier spécifique :

```bash
node scripts/extract-test-batch.js 999 bedrock
```

Ça affichera tous les tests en échec pour ce fichier.

---

**C'est tout !** Plus besoin de chercher les lignes, les fichiers, etc. Le script fait tout pour toi. 🚀
