# Rapports de Tests Backend (Vitest)

Ce répertoire contient les rapports générés par Vitest.

## 📁 Fichiers Générés

### `test-results.json`
- **Type** : Rapport JSON brut
- **Contenu** :
  - Résultats détaillés de chaque test
  - État (pass/fail) par fichier
  - Messages d'erreur complets
  - Durées d'exécution
- **Usage** : Scripts automatisés, CI/CD, analyse
- **Mise à jour** : À chaque exécution de `npm test`

## 🚀 Génération des Rapports

```bash
cd cdk
npm test  # Génère automatiquement tous les rapports
```

## 📊 Rapport de Coverage

Le rapport de coverage principal se trouve dans :
- **Fichier** : `../coverage/index.html`
- **Contenu** : Coverage interactif avec code source annoté
- **Ouverture** : Automatique dans le navigateur

## 🧹 Nettoyage

Les anciens rapports Jest ont été supprimés lors de la migration vers Vitest (2025-10-11).

Seuls les fichiers Vitest sont conservés :
- ✅ `test-results.json` - Données brutes
- ✅ `.gitignore` - Configuration Git

## 📚 Documentation

Pour plus d'informations, voir :
- **Guide complet** : `../README-TESTS.md`
- **Quick start** : `../QUICK-START.md`
- **Migration** : `../MIGRATION-COMPLETE.md`

---

**Système de tests** : Vitest 2.1.8
**Dernière mise à jour** : 2025-10-11
