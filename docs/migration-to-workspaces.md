# Guide de Migration vers Workspaces npm

## 🎯 Objectif

Migrer le projet vers une architecture monorepo avec workspaces npm pour :
- Unifier les scripts de déploiement (`npm run deploy` unique)
- Optimiser les dépendances partagées
- Simplifier la maintenance

## ⚠️ Avant de Commencer

### Prérequis

- [ ] Commit de tous les changements en cours
- [ ] Backup du projet (ou tag Git)
- [ ] npm >= 7.0.0 (pour workspaces)
- [ ] Tests passants sur frontend et cdk

### Vérifications

```bash
# Vérifier la version npm
npm --version  # Doit être >= 7.0.0

# Vérifier l'état Git
git status     # Doit être clean

# Créer un tag de sauvegarde
git tag pre-workspaces-migration
```

## 📋 Plan de Migration

### Phase 1 : Structure Workspaces (30 min)

#### 1.1 Créer la Structure

```bash
# À la racine du projet
mkdir packages
```

#### 1.2 Déplacer les Packages

```bash
# Déplacer frontend
git mv frontend packages/frontend

# Déplacer cdk
git mv cdk packages/cdk
```

#### 1.3 Mettre à Jour package.json Racine

```json
{
  "name": "partner-alliance-suite-on-aws",
  "version": "1.0.0",
  "description": "Partner Alliance Suite on AWS - Monorepo",
  "private": true,
  "type": "module",
  "workspaces": [
    "packages/frontend",
    "packages/cdk"
  ],
  "scripts": {
    "deploy": "npm run deploy -w @partner-alliance/cdk",
    "build": "npm run build --workspaces --if-present",
    "test": "npm run test --workspaces --if-present",
    "dev:frontend": "npm run dev -w @partner-alliance/frontend",
    "console:check": "node scripts/console-logs.js check all",
    "console:clean": "node scripts/console-logs.js clean all"
  },
  "keywords": ["aws", "cdk", "svelte", "typescript"],
  "author": "Partner Alliance Suite on AWS Team",
  "license": "Apache-2.0",
  "devDependencies": {
    "tsx": "^4.20.5"
  }
}
```

#### 1.4 Mettre à Jour package.json des Workspaces

**packages/frontend/package.json** :
```json
{
  "name": "@partner-alliance/frontend",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  ...
}
```

**packages/cdk/package.json** :
```json
{
  "name": "@partner-alliance/cdk",
  "version": "0.1.0",
  "private": true,
  ...
}
```

### Phase 2 : Mise à Jour des Chemins (45 min)

#### 2.1 Scripts CDK

**packages/cdk/scripts/deploy-complete.ts** :
```typescript
const CDK_DIR = path.join(__dirname, '..');
const FRONTEND_DIR = path.join(__dirname, '../../frontend');  // Nouveau chemin
```

**packages/cdk/scripts/generate-frontend-config.ts** :
```typescript
const frontendConfigPath = path.join(projectDir, '..', 'frontend', 'src', 'aws-config.json');
```

#### 2.2 FrontendStack

**packages/cdk/lib/frontend-stack.ts** :
```typescript
new s3deploy.BucketDeployment(this, 'DeployWebsite', {
  sources: [
    s3deploy.Source.asset('../frontend/build'),  // Nouveau chemin
    s3deploy.Source.jsonData('aws-config.json', awsConfig)
  ],
  ...
});
```

#### 2.3 Scripts Racine

**scripts/console-logs.js** :
```javascript
const FRONTEND_DIR = path.join(__dirname, '..', 'packages', 'frontend');
const CDK_DIR = path.join(__dirname, '..', 'packages', 'cdk');
```

### Phase 3 : Installation et Tests (30 min)

#### 3.1 Nettoyer les Anciens node_modules

```bash
# Supprimer tous les node_modules
rm -rf node_modules
rm -rf packages/frontend/node_modules
rm -rf packages/cdk/node_modules

# Supprimer les lock files
rm -f package-lock.json
rm -f packages/frontend/package-lock.json
rm -f packages/cdk/package-lock.json
```

#### 3.2 Installer avec Workspaces

```bash
# À la racine
npm install
```

**Vérifications** :
- [ ] `node_modules/` créé à la racine
- [ ] `packages/frontend/node_modules/` créé (dépendances spécifiques)
- [ ] `packages/cdk/node_modules/` créé (dépendances spécifiques)
- [ ] Dépendances communes hoistées à la racine

#### 3.3 Tester les Builds

```bash
# Build frontend
npm run build -w @partner-alliance/frontend

# Build CDK
npm run build -w @partner-alliance/cdk

# Build tous les packages
npm run build
```

#### 3.4 Tester le Déploiement

```bash
# Déploiement complet
npm run deploy
```

### Phase 4 : Script Unifié (Optionnel - 30 min)

Créer un script de déploiement unifié à la racine.

**scripts/deploy.ts** :
```typescript
#!/usr/bin/env node
import { execSync } from 'child_process';

console.log('🚀 Déploiement Partner Alliance Suite\n');

// Build et deploy via workspace
execSync('npm run deploy -w @partner-alliance/cdk', {
  stdio: 'inherit',
  cwd: process.cwd()
});

console.log('\n✅ Déploiement terminé !');
```

**package.json racine** :
```json
{
  "scripts": {
    "deploy": "tsx scripts/deploy.ts"
  }
}
```

## 🧪 Tests de Validation

### Test 1 : Installation

```bash
rm -rf node_modules packages/*/node_modules
npm install
```

**Attendu** :
- Installation réussie
- Workspaces détectés
- Dépendances hoistées

### Test 2 : Build Frontend

```bash
npm run build -w @partner-alliance/frontend
```

**Attendu** :
- Build réussi
- `packages/frontend/build/` créé
- Assets versionnés

### Test 3 : Build CDK

```bash
npm run build -w @partner-alliance/cdk
```

**Attendu** :
- Compilation TypeScript réussie
- `packages/cdk/dist/` créé
- Lambdas compilées

### Test 4 : Déploiement

```bash
npm run deploy
```

**Attendu** :
- Backend déployé
- Config générée
- Frontend buildé et déployé
- Application accessible

## 🔧 Dépannage

### Problème : Workspaces non détectés

**Symptôme** :
```
npm ERR! Workspaces not supported for node v14.x
```

**Solution** :
```bash
# Mettre à jour npm
npm install -g npm@latest

# Vérifier la version
npm --version  # Doit être >= 7.0.0
```

### Problème : Dépendances manquantes

**Symptôme** :
```
Error: Cannot find module '@aws-sdk/...'
```

**Solution** :
```bash
# Réinstaller depuis la racine
npm install

# Ou installer dans le workspace spécifique
npm install @aws-sdk/client-s3 -w @partner-alliance/cdk
```

### Problème : Chemins incorrects

**Symptôme** :
```
Error: ENOENT: no such file or directory '../frontend/build'
```

**Solution** :
Vérifier tous les chemins relatifs :
- `deploy-complete.ts` : `../../frontend`
- `frontend-stack.ts` : `../frontend/build`
- `console-logs.js` : `packages/frontend`

### Problème : Scripts non trouvés

**Symptôme** :
```
npm ERR! Missing script: "deploy"
```

**Solution** :
```bash
# Vérifier les scripts disponibles
npm run -w @partner-alliance/cdk

# Utiliser le nom complet du workspace
npm run deploy -w @partner-alliance/cdk
```

## 📊 Vérification Post-Migration

### Checklist Complète

- [ ] `npm install` fonctionne sans erreur
- [ ] `npm run build` compile frontend et cdk
- [ ] `npm run test` exécute tous les tests
- [ ] `npm run deploy` déploie l'application
- [ ] Application accessible via CloudFront
- [ ] Authentification Cognito fonctionne
- [ ] Assets versionnés chargés correctement
- [ ] Pas de régression fonctionnelle

### Commandes de Vérification

```bash
# Structure des workspaces
npm ls --workspaces

# Dépendances hoistées
npm ls --depth=0

# Scripts disponibles
npm run

# Scripts par workspace
npm run -w @partner-alliance/frontend
npm run -w @partner-alliance/cdk
```

## 🎉 Avantages Obtenus

Après la migration :

✅ **Un seul `npm install`** à la racine
✅ **Scripts unifiés** : `npm run deploy`, `npm run build`, `npm run test`
✅ **Dépendances optimisées** : Hoisting automatique des dépendances communes
✅ **Développement isolé** : `npm run dev -w @partner-alliance/frontend`
✅ **Architecture évolutive** : Facile d'ajouter de nouveaux packages

## 🔄 Rollback

Si la migration échoue :

```bash
# Revenir au tag de sauvegarde
git reset --hard pre-workspaces-migration

# Ou revenir au commit précédent
git reset --hard HEAD~1

# Réinstaller les dépendances
cd frontend && npm install
cd ../cdk && npm install
```

## 📚 Ressources

- [npm Workspaces Documentation](https://docs.npmjs.com/cli/v7/using-npm/workspaces)
- [Monorepo Best Practices](https://monorepo.tools/)
- [npm Workspace Commands](https://docs.npmjs.com/cli/v7/commands/npm-workspace)

## ✅ Conclusion

La migration vers workspaces npm offre :
- **Simplicité** : Standard npm, pas de tooling externe
- **Performance** : Dépendances optimisées
- **Maintenabilité** : Architecture claire et évolutive

Temps total estimé : **2-3 heures**
Risque : **Faible** (rollback facile)
