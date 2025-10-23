# Déploiement d'Assets Versionnés avec URLs Stables

## Vue d'Ensemble

Le système de déploiement utilise une architecture qui permet :
- **Assets versionnés** : Chaque déploiement crée un répertoire avec le hash du commit
- **URLs stables** : Les URLs de navigation restent propres (`/page1`, `/page2`)
- **Bookmarks fonctionnels** : Les bookmarks utilisateurs fonctionnent indépendamment de la version

## Architecture

```
S3 Bucket Structure:
/index.html                    (remplacé à chaque déploiement, cache court)
/{COMMIT_HASH}/_app/...        (assets versionnés, cache immutable)
/logo.png                      (fichiers statiques, cache moyen)

CloudFront Distribution:
- Behavior par défaut : Pas de cache (index.html, routes SPA)
- Behavior */_app/* : Cache 365 jours (assets versionnés)
```

## Configuration SvelteKit

### svelte.config.js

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
    base: '',                    // URLs propres : /page1, /page2
    assets: '/__ASSETS_BASE__'   // Placeholder remplacé au build
  }
}
```

**Explication** :
- `base: ''` : Pas de préfixe dans les URLs de navigation
- `assets: '/__ASSETS_BASE__'` : Placeholder qui sera remplacé par `/{COMMIT_HASH}`
- `strict: false` : Permet le fallback sur index.html pour toutes les routes

## Workflow de Build

### 1. Build Standard (développement)

```bash
cd frontend
npm run build
```

Génère un build avec `__ASSETS_BASE__` non remplacé (pour tests locaux).

### 2. Build Versionné (production)

```bash
cd frontend
npm run build:versioned
```

**Ce qui se passe** :
1. `vite build` : Génère le build SvelteKit
2. `prepare-versioned-deployment.js` :
   - Récupère le hash du commit Git (7 caractères)
   - Remplace `__ASSETS_BASE__` par `/{COMMIT_HASH}` dans index.html
   - Prépare le build pour le déploiement

### 3. Déploiement Complet

```bash
cd cdk
npm run deploy
```

**Étapes** :
1. Build CDK
2. Deploy Backend (Auth, Database, API)
3. Generate Config (aws-config.json)
4. **Build Frontend versionné** (`npm run build:versioned`)
5. Deploy Frontend (FrontendStack)
6. Update Cognito callbacks

## Structure du Build

### Avant Remplacement

```html
<!-- index.html -->
<script type="module" src="/__ASSETS_BASE__/_app/immutable/entry/start.abc123.js"></script>
<link rel="stylesheet" href="/__ASSETS_BASE__/_app/immutable/assets/0.def456.css">
```

### Après Remplacement (commit: a1b2c3d)

```html
<!-- index.html -->
<script type="module" src="/a1b2c3d/_app/immutable/entry/start.abc123.js"></script>
<link rel="stylesheet" href="/a1b2c3d/_app/immutable/assets/0.def456.css">
```

## CloudFront Cache Policies

### No Cache Policy (index.html, routes SPA)

```typescript
const noCachePolicy = new cloudfront.CachePolicy(this, 'NoCachePolicy', {
  defaultTtl: cdk.Duration.seconds(0),
  minTtl: cdk.Duration.seconds(0),
  maxTtl: cdk.Duration.seconds(0)
});
```

**Appliqué à** :
- `/` (index.html)
- `/page1`, `/page2`, etc. (routes SPA)

**Résultat** : Toujours la dernière version de l'application

### Assets Cache Policy (assets versionnés)

```typescript
const assetsCachePolicy = new cloudfront.CachePolicy(this, 'AssetsCachePolicy', {
  defaultTtl: cdk.Duration.days(365),
  minTtl: cdk.Duration.days(365),
  maxTtl: cdk.Duration.days(365),
  enableAcceptEncodingGzip: true,
  enableAcceptEncodingBrotli: true
});
```

**Appliqué à** :
- `*/_app/*` (tous les assets versionnés)

**Résultat** : Cache immutable, compression optimale

## Avantages du Système

### 1. URLs Propres et Stables

```
✅ https://app.example.com/dashboard
✅ https://app.example.com/customer-references
✅ https://app.example.com/business-plans/123

❌ https://app.example.com/a1b2c3d/dashboard (pas de hash dans l'URL)
```

### 2. Bookmarks Fonctionnels

Les utilisateurs peuvent bookmarker n'importe quelle page :
- Le bookmark pointe vers `/dashboard` (pas de hash)
- CloudFront sert toujours le dernier `index.html`
- L'index.html charge les assets depuis `/{COMMIT_HASH}/_app/`

### 3. Cache Optimal

- **index.html** : Pas de cache → Toujours à jour
- **Assets** : Cache 365 jours → Performance maximale
- **Pas d'invalidation** nécessaire (nouveau hash = nouveaux fichiers)

### 4. Rollback Simple

Pour revenir à une version précédente :
1. Checkout du commit précédent
2. Rebuild et redeploy
3. Les anciens assets sont toujours en cache CloudFront

## Gestion des Versions

### Nettoyage Automatique

Le FrontendStack CDK utilise `prune: true` dans BucketDeployment :

```typescript
new s3deploy.BucketDeployment(this, 'DeployWebsite', {
  sources: [s3deploy.Source.asset('../frontend/build')],
  destinationBucket: this.websiteBucket,
  distribution: this.distribution,
  distributionPaths: ['/*'],
  prune: true // Supprime les fichiers non présents dans le nouveau build
});
```

**Comportement** :
- Garde le répertoire `/{COMMIT_HASH}/_app/` du déploiement actuel
- Supprime les anciens répertoires de versions précédentes
- Garde toujours `index.html` à jour

### Versions Multiples (optionnel)

Si vous voulez garder plusieurs versions :
1. Modifier `prune: false` dans FrontendStack
2. Implémenter un script de nettoyage manuel
3. Garder les 3-5 dernières versions pour rollback rapide

## Dépannage

### Problème : Assets 404

**Symptôme** : Les assets ne se chargent pas (404)

**Causes possibles** :
1. Le placeholder n'a pas été remplacé
2. Le pattern CloudFront `*/_app/*` ne matche pas

**Solution** :
```bash
# Vérifier le contenu de index.html
cat frontend/build/index.html | grep "_app"

# Doit contenir : /a1b2c3d/_app/... (pas __ASSETS_BASE__)
```

### Problème : Cache non optimal

**Symptôme** : Les assets ne sont pas cachés

**Solution** :
Vérifier les headers CloudFront :
```bash
curl -I https://[cloudfront-url]/[hash]/_app/immutable/chunks/[file].js

# Attendu:
# Cache-Control: public, max-age=31536000, immutable
# Content-Encoding: gzip ou br
```

### Problème : Bookmarks cassés

**Symptôme** : Les bookmarks ne fonctionnent plus après déploiement

**Cause** : Configuration CloudFront incorrecte

**Solution** :
Vérifier les error responses dans FrontendStack :
```typescript
errorResponses: [
  {
    httpStatus: 404,
    responseHttpStatus: 200,
    responsePagePath: '/index.html',
    ttl: cdk.Duration.seconds(0)
  }
]
```

## Scripts Disponibles

### Frontend

```bash
npm run build              # Build standard (dev)
npm run build:versioned    # Build versionné (prod)
```

### CDK

```bash
npm run deploy             # Déploiement complet (utilise build:versioned)
npm run deploy:frontend    # Déploiement frontend uniquement
```

## Références

- [SvelteKit Static Adapter](https://kit.svelte.dev/docs/adapter-static)
- [CloudFront Cache Policies](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/controlling-the-cache-key.html)
- [S3 BucketDeployment](https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib.aws_s3_deployment-readme.html)

## Conclusion

Ce système offre le meilleur des deux mondes :
- **URLs propres** pour l'expérience utilisateur
- **Assets versionnés** pour la performance et la fiabilité
- **Déploiement simple** sans invalidation de cache manuelle
- **Rollback facile** en cas de problème

Le tout géré automatiquement par le workflow de déploiement existant.
