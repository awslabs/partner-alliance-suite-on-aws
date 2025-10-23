# Configuration du Déploiement Versionné - Guide d'Installation

## Modifications Appliquées

### ✅ 1. Configuration SvelteKit (`frontend/svelte.config.js`)

```javascript
kit: {
  adapter: adapter({
    pages: 'build',
    assets: 'build',
    fallback: 'index.html',
    precompress: false,
    strict: false // Permet les URLs propres
  }),
  paths: {
    base: '',
    assets: process.env.VITE_ASSETS_BASE || '' // Placeholder via variable d'environnement
  }
}
```

### ✅ 2. Script de Préparation (`frontend/scripts/prepare-versioned-deployment.js`)

Script qui remplace `__ASSETS_BASE__` par le hash du commit dans `index.html`.

### ✅ 3. Script de Build Versionné (`frontend/package.json`)

```json
"build:versioned": "cross-env VITE_ASSETS_BASE=__ASSETS_BASE__ vite build && node scripts/prepare-versioned-deployment.js"
```

### ✅ 4. CloudFront Configuration (`cdk/lib/frontend-stack.ts`)

```typescript
additionalBehaviors: {
  '*/_app/*': {  // Pattern wildcard pour tous les hash de commit
    // ... cache 365 jours
  }
}
```

### ✅ 5. Déploiement Complet (`cdk/scripts/deploy-complete.ts`)

Utilise maintenant `npm run build:versioned` au lieu de `npm run build`.

## Étapes d'Installation

### 1. Installer cross-env

```bash
cd frontend
npm install --save-dev cross-env
```

**Pourquoi ?** : `cross-env` permet de définir des variables d'environnement de manière compatible Windows/Linux/Mac.

### 2. Tester le Build Versionné

```bash
cd frontend
npm run build:versioned
```

**Vérification** :
```bash
# Vérifier que __ASSETS_BASE__ a été remplacé
cat build/index.html | grep "_app"

# Doit contenir : /a1b2c3d/_app/... (hash du commit)
# Ne doit PAS contenir : __ASSETS_BASE__
```

### 3. Tester le Déploiement Complet

```bash
cd cdk
npm run deploy
```

**Ce qui se passe** :
1. Build CDK
2. Deploy Backend
3. Generate Config
4. **Build Frontend versionné** (avec hash du commit)
5. Deploy Frontend (upload vers S3)
6. Update Cognito callbacks

### 4. Vérifier le Déploiement

```bash
# Récupérer l'URL CloudFront
aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='WebsiteURL'].OutputValue" \
  --output text \
  --profile dev
```

Ouvrir l'URL dans le navigateur et vérifier :
- ✅ L'application se charge correctement
- ✅ Les URLs sont propres (`/dashboard`, `/customer-references`)
- ✅ Les assets se chargent depuis `/{hash}/_app/...`

## Vérifications Post-Déploiement

### 1. Vérifier la Structure S3

```bash
aws s3 ls s3://aws-partner-alliance-suite-frontend-[account]/ --profile dev

# Attendu:
# index.html
# a1b2c3d/
# logo.png
```

### 2. Vérifier les Headers CloudFront

```bash
# Assets versionnés (doit avoir cache long terme)
curl -I https://[cloudfront-url]/[hash]/_app/immutable/chunks/[file].js

# Attendu:
# Cache-Control: public, max-age=31536000, immutable
# Content-Encoding: gzip ou br

# index.html (pas de cache)
curl -I https://[cloudfront-url]/

# Attendu:
# Cache-Control: no-cache, no-store, must-revalidate
```

### 3. Tester les Bookmarks

1. Créer un bookmark vers `/dashboard`
2. Faire un nouveau déploiement (nouveau hash)
3. Utiliser le bookmark
4. ✅ L'application doit se charger avec la nouvelle version

## Workflow de Développement

### Développement Local

```bash
cd frontend
npm run dev
```

Utilise le build standard sans versioning (plus rapide).

### Build de Test

```bash
cd frontend
npm run build
```

Build standard pour tester localement avec `npm run preview`.

### Déploiement Production

```bash
cd cdk
npm run deploy
```

Utilise automatiquement `build:versioned` pour le déploiement.

## Rollback

Pour revenir à une version précédente :

```bash
# 1. Checkout du commit précédent
git checkout [commit-hash]

# 2. Rebuild et redeploy
cd cdk
npm run deploy

# 3. Les anciens assets sont toujours en cache CloudFront
```

## Dépannage

### Problème : cross-env non trouvé

**Solution** :
```bash
cd frontend
npm install --save-dev cross-env
```

### Problème : __ASSETS_BASE__ non remplacé

**Vérification** :
```bash
cat frontend/build/index.html | grep "__ASSETS_BASE__"
```

Si présent, vérifier :
1. Le script `prepare-versioned-deployment.js` s'exécute bien
2. Git est configuré (pour récupérer le hash)

**Solution** :
```bash
# Tester le script manuellement
cd frontend
npm run build
node scripts/prepare-versioned-deployment.js
```

### Problème : Assets 404

**Cause** : Pattern CloudFront ne matche pas

**Vérification** :
```bash
# Vérifier le pattern dans FrontendStack
cat cdk/lib/frontend-stack.ts | grep "_app"

# Doit contenir : '*/_app/*'
```

### Problème : Cache non optimal

**Vérification** :
```bash
# Vérifier les Cache Policies
aws cloudfront list-cache-policies \
  --type custom \
  --profile dev \
  --query "CachePolicyList.Items[?contains(CachePolicyConfig.Name, 'partner-alliance')]"
```

## Avantages du Système

✅ **URLs Propres** : `/dashboard`, `/customer-references` (pas de hash)
✅ **Bookmarks Fonctionnels** : Les bookmarks utilisateurs fonctionnent toujours
✅ **Cache Optimal** : Assets cachés 365 jours, index.html toujours à jour
✅ **Pas d'Invalidation** : Nouveau hash = nouveaux fichiers
✅ **Rollback Simple** : Checkout + redeploy

## Prochaines Étapes

1. ✅ Installer `cross-env`
2. ✅ Tester `npm run build:versioned`
3. ✅ Tester le déploiement complet
4. ✅ Vérifier les headers CloudFront
5. ✅ Tester les bookmarks

Une fois ces étapes validées, le système est prêt pour la production ! 🚀
