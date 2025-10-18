# 🚀 Comment Corriger les Tests en 2 Étapes

## Étape 1 : Génère le Prompt

```bash
cd cdk
node scripts/extract-test-batch.js 5
```

## Étape 2 : Copie-Colle à Kiro

Le script affiche un prompt prêt à l'emploi entre les `---`. 

**Tu copies juste ça et tu me le donnes !**

---

## 🎯 Exemples

### Corriger 5 tests (n'importe quel fichier)
```bash
node scripts/extract-test-batch.js 5
```

### Corriger 10 tests du fichier validation
```bash
node scripts/extract-test-batch.js 10 validation
```

### Corriger 3 tests du fichier narrative-generation
```bash
node scripts/extract-test-batch.js 3 narrative-generation
```

---

## 📊 Fichiers Disponibles

- `validation` - Tests de validation
- `narrative-generation` - Tests de génération de narratives
- `source-data` - Tests de récupération de données
- `narrative-storage` - Tests de stockage

---

## ✅ C'est Tout !

1. Tu exécutes le script
2. Tu copies le prompt entre les `---`
3. Tu me le donnes
4. Je corrige les tests
5. On recommence pour le batch suivant

**Pas besoin de chercher les fichiers, les lignes, rien !** 🎉
