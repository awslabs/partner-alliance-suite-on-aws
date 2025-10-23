# 📚 Workspaces npm - Référence Rapide

## 🚀 Commandes Essentielles

### Installation

```bash
# À la racine (installe tous les workspaces)
npm install

# Installer une dépendance dans un workspace spécifique
npm install <package> -w @partner-alliance/frontend
npm install <package> -w @partner-alliance/cdk
```

### Build

```bash
# Build tous les packages
npm run build

# Build un workspace spécifique
npm run build -w @partner-alliance/frontend
npm run build -w @partner-alliance/cdk
```

### Déploiement

```bash
# Déploiement complet (unifié)
npm run deploy

# Destruction de l'infrastructure AWS
npm run destroy

# Équivalent à :
npm run deploy -w @partner-alliance/cdk
npm run destroy -w @partner-alliance/cdk
```

### Développement

```bash
# Démarrer le serveur de développement frontend
npm run dev:frontend

# Équivalent à :
npm run dev -w @partner-alliance/frontend
```

### Tests

```bash
# Tester tous les packages
npm run test

# Tester un workspace spécifique
npm run test -w @partner-alliance/frontend
npm run test -w @partner-alliance/cdk
```

## 📦 Gestion des Dépendances

### Ajouter une Dépendance

```bash
# Dans le frontend
npm install svelte-awesome -w @partner-alliance/frontend

# Dans le CDK
npm install @aws-sdk/client-s3 -w @partner-alliance/cdk

# À la racine (pour les scripts racine)
npm install tsx --save-dev
```

### Supprimer une Dépendance

```bash
# Dans un workspace
npm uninstall <package> -w @partner-alliance/frontend

# À la racine
npm uninstall <package>
```

### Mettre à Jour les Dépendances

```bash
# Mettre à jour tous les workspaces
npm update --workspaces

# Mettre à jour un workspace spécifique
npm update -w @partner-alliance/frontend
```

## 🔍 Inspection

### Lister les Workspaces

```bash
# Voir tous les workspaces
npm ls --workspaces --depth=0

# Voir les scripts disponibles
npm run

# Voir les scripts d'un workspace
npm run -w @partner-alliance/frontend
```

### Vérifier les Dépendances

```bash
# Voir les dépendances hoistées
npm ls --depth=0

# Voir les dépendances d'un workspace
npm ls -w @partner-alliance/frontend --depth=0
```

### Audit de Sécurité

```bash
# Audit de tous les workspaces
npm audit

# Audit d'un workspace spécifique
npm audit -w @partner-alliance/frontend

# Corriger les vulnérabilités
npm audit fix
```

## 🎯 Workflows Courants

### Développement Frontend

```bash
# 1. Installer les dépendances
npm install

# 2. Démarrer le serveur de dev
npm run dev:frontend

# 3. Build pour tester
npm run build -w @partner-alliance/frontend
```

### Développement Backend

```bash
# 1. Installer les dépendances
npm install

# 2. Build le CDK
npm run build -w @partner-alliance/cdk

# 3. Tester
npm run test -w @partner-alliance/cdk

# 4. Déployer
npm run deploy
```

### Déploiement Complet

```bash
# 1. Vérifier que tout est à jour
git status

# 2. Build tous les packages
npm run build

# 3. Tester
npm run test

# 4. Déployer
npm run deploy
```

### Destruction de l'Infrastructure

```bash
# Détruire toute l'infrastructure AWS
npm run destroy

# Cette commande :
# 1. Nettoie les ressources retenues (DynamoDB, Cognito)
# 2. Détruit toutes les stacks CloudFormation
# 3. Supprime les ressources AWS
```

**⚠️ Attention** : Cette commande est destructive et irréversible !

### Nettoyage

```bash
# Supprimer tous les node_modules
rm -rf node_modules packages/*/node_modules

# Supprimer les builds
rm -rf packages/frontend/build packages/cdk/dist

# Réinstaller
npm install
```

## 🔧 Dépannage

### Problème : Workspace non trouvé

```bash
# Erreur : npm ERR! No workspaces found

# Solution : Vérifier package.json racine
cat package.json | grep workspaces

# Doit contenir :
"workspaces": [
  "packages/frontend",
  "packages/cdk"
]
```

### Problème : Dépendance manquante

```bash
# Erreur : Cannot find module '@aws-sdk/...'

# Solution : Réinstaller
npm install

# Ou installer dans le bon workspace
npm install @aws-sdk/client-s3 -w @partner-alliance/cdk
```

### Problème : Scripts non trouvés

```bash
# Erreur : Missing script: "deploy"

# Solution : Vérifier les scripts disponibles
npm run -w @partner-alliance/cdk

# Utiliser le nom complet du workspace
npm run deploy -w @partner-alliance/cdk
```

### Problème : Hoisting incorrect

```bash
# Certaines dépendances ne sont pas hoistées

# Solution : Forcer la réinstallation
rm -rf node_modules packages/*/node_modules package-lock.json
npm install
```

## 📚 Ressources

### Documentation npm

- [npm Workspaces](https://docs.npmjs.com/cli/v7/using-npm/workspaces)
- [npm Workspace Commands](https://docs.npmjs.com/cli/v7/commands/npm-workspace)

### Documentation Projet

- **Migration Complétée** : `MIGRATION-COMPLETED.md`
- **Guide de Migration** : `docs/migration-to-workspaces.md`
- **Analyse de Restructuration** : `docs/project-restructuring-analysis.md`

## 💡 Astuces

### Alias Utiles

Ajoutez ces alias à votre shell pour gagner du temps :

```bash
# Dans .bashrc ou .zshrc
alias npm-front="npm run -w @partner-alliance/frontend"
alias npm-cdk="npm run -w @partner-alliance/cdk"
alias npm-deploy="npm run deploy"
alias npm-build-all="npm run build"
```

Usage :
```bash
npm-front dev          # Démarre le dev frontend
npm-cdk build          # Build le CDK
npm-deploy             # Déploie l'application
```

### Scripts Personnalisés

Ajoutez vos propres scripts dans `package.json` racine :

```json
{
  "scripts": {
    "dev": "npm run dev -w @partner-alliance/frontend",
    "clean": "rm -rf node_modules packages/*/node_modules",
    "fresh": "npm run clean && npm install",
    "check": "npm run check --workspaces"
  }
}
```

## ✅ Checklist Quotidienne

### Avant de Commencer

- [ ] `git pull` pour récupérer les dernières modifications
- [ ] `npm install` si package.json a changé
- [ ] Vérifier que les builds fonctionnent : `npm run build`

### Avant de Commiter

- [ ] `npm run test` pour vérifier les tests
- [ ] `npm run console:check` pour vérifier les console.log
- [ ] `git status` pour voir les fichiers modifiés
- [ ] Commit avec un message descriptif

### Avant de Déployer

- [ ] `npm run build` pour vérifier que tout compile
- [ ] `npm run test` pour vérifier les tests
- [ ] `git push` pour pousser les modifications
- [ ] `npm run deploy` pour déployer

---

**Note** : Cette référence couvre les commandes les plus courantes. Pour plus de détails, consultez la documentation complète dans `docs/`.
