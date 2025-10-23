# 🎉 Projet Migré vers npm Workspaces

## ✅ Migration Terminée avec Succès

Ce projet utilise maintenant **npm workspaces** pour gérer le monorepo.

## 🚀 Démarrage Rapide

### Installation

```bash
npm install
```

### Développement

```bash
# Frontend
npm run dev:frontend

# Backend (CDK)
npm run build -w @partner-alliance/cdk
```

### Déploiement

```bash
npm run deploy
```

C'est tout ! 🎉

## 📦 Structure du Projet

```
aws-partner-alliance-suite/
├── packages/
│   ├── frontend/          # Application SvelteKit
│   └── cdk/               # Infrastructure AWS CDK
├── scripts/               # Scripts racine
├── docs/                  # Documentation
└── package.json           # Configuration workspaces
```

## 📚 Documentation

### Guides Essentiels

- **[Référence Rapide](WORKSPACES-QUICK-REFERENCE.md)** - Commandes courantes
- **[Migration Complétée](MIGRATION-COMPLETED.md)** - Détails de la migration
- **[Déploiement Versionné](VERSIONED-DEPLOYMENT-QUICKSTART.md)** - Guide de déploiement

### Documentation Complète

- **[Guide de Migration](docs/migration-to-workspaces.md)** - Processus complet
- **[Analyse de Restructuration](docs/project-restructuring-analysis.md)** - Décisions architecturales
- **[Assets Versionnés](docs/versioned-assets-deployment.md)** - Système de versioning

## 🎯 Commandes Principales

| Commande | Description |
|----------|-------------|
| `npm install` | Installe toutes les dépendances |
| `npm run build` | Build tous les packages |
| `npm run test` | Teste tous les packages |
| `npm run deploy` | Déploie l'application complète |
| `npm run destroy` | Détruit l'infrastructure AWS |
| `npm run dev:frontend` | Démarre le serveur de dev frontend |

## 💡 Avantages des Workspaces

✅ **Un seul `npm install`** - Plus besoin de naviguer entre les répertoires
✅ **Scripts unifiés** - Commandes simples à la racine
✅ **Dépendances optimisées** - Hoisting automatique réduit la duplication
✅ **Architecture évolutive** - Facile d'ajouter de nouveaux packages
✅ **Standard npm** - Pas de tooling externe requis

## 🔧 Développement

### Frontend

```bash
# Développement
npm run dev -w @partner-alliance/frontend

# Build
npm run build -w @partner-alliance/frontend

# Tests
npm run test -w @partner-alliance/frontend
```

### Backend (CDK)

```bash
# Build
npm run build -w @partner-alliance/cdk

# Tests
npm run test -w @partner-alliance/cdk

# Déploiement
npm run deploy -w @partner-alliance/cdk
```

## 🆘 Besoin d'Aide ?

- **Référence Rapide** : `WORKSPACES-QUICK-REFERENCE.md`
- **Dépannage** : Voir la section "Dépannage" dans la référence rapide
- **Documentation npm** : https://docs.npmjs.com/cli/v7/using-npm/workspaces

## 🎊 Prêt à Déployer !

Le projet est maintenant configuré avec npm workspaces et prêt pour le déploiement :

```bash
npm run deploy
```

---

**Note** : Cette migration a été effectuée le 23 octobre 2025 et tous les tests sont passés avec succès.
