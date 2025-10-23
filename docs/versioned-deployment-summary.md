# Résumé : Configuration du Déploiement Versionné

## 🎯 Objectif

Permettre le déploiement d'assets versionnés par hash de commit tout en conservant des URLs propres pour la navigation.

## 📦 Architecture Cible

```
S3/CloudFront:
/index.html                    → Cache court, toujours à jour
/{COMMIT_HASH}/_app/...        → Cache immutable (365 jours)

URLs Utilisateur:
https://app.example.com/dashboard           ✅ Propre
https://app.example.com/customer-references ✅ Propre
```

## ✅ Modifications Appliquées

### 1. Frontend Configuration

**Fichier** : `frontend/svelte.config.js`

```javascript
paths: {
  base: '',                                    // URLs propres
  assets: process.env.VITE_ASSETS_BASE || ''  // Placeholder via env var
}
```

**Fichier** : `frontend/package.json`

```json
"build:versioned": "cross-env VITE_ASSETS_BASE=__ASSETS_BASE__ vite build && node scripts/prepare-versioned-deployment.js"
```

### 2. Script de Préparation

**Fichier** : `frontend/scripts/prepare-versioned-deployment.cjs`

- Récupère le hash du commit Git (7 caractères)
- Remplace `__ASSETS_BASE__` par `/{COMMIT_HASH}` dans index.html
- Valide la structure du build

### 3. CloudFront Configuration

**Fichier** : `cdk/lib/frontend-stack.ts`

```typescript
additionalBehaviors: {
  '*/_app/*': {  // Pattern wildcard pour tous les hash
    cachePolicy: assetsCachePolicy  // Cache 365 jours
  }
}
```

### 4. Déploiement Automatique

**Fichier** : `cdk/scripts/deploy-complete.ts`

```typescript
// Étape 4 : Build Frontend avec versioning
execSync('npm run build:versioned', { cwd: FRONTEND_DIR });
```

## 📋 Installation Requise

```bash
cd frontend
npm install --save-dev cross-env
```

## 🧪 Test du Système

### 1. Build Versionné

```bash
cd frontend
npm run build:versioned
```

**Vérification** :
```bash
cat build/index.html | grep "_app"
# Doit contenir : /a1b2c3d/_app/... (hash du commit)
```

### 2. Déploiement Complet

```bash
cd cdk
npm run deploy
```

### 3. Vérification CloudFront

```bash
# Assets versionnés
curl -I https://[cloudfront-url]/[hash]/_app/immutable/chunks/[file].js
# Attendu: Cache-Control: public, max-age=31536000, immutable

# index.html
curl -I https://[cloudfront-url]/
# Attendu: Cache-Control: no-cache, no-store, must-revalidate
```

## 🔄 Workflow

### Développement

```bash
npm run dev        # Pas de versioning (rapide)
npm run build      # Build standard pour tests locaux
```

### Production

```bash
npm run deploy     # Utilise automatiquement build:versioned
```

## 📚 Documentation

- **Guide Complet** : `docs/versioned-assets-deployment.md`
- **Guide d'Installation** : `docs/setup-versioned-deployment.md`
- **Ce Résumé** : `docs/versioned-deployment-summary.md`

## ✨ Avantages

| Aspect | Avant | Après |
|--------|-------|-------|
| **URLs** | `/dashboard` | `/dashboard` ✅ |
| **Assets** | `/_app/...` | `/{hash}/_app/...` ✅ |
| **Cache** | Invalidation manuelle | Automatique ✅ |
| **Bookmarks** | Fonctionnels | Fonctionnels ✅ |
| **Rollback** | Complexe | Simple ✅ |

## 🚀 Prochaines Étapes

1. [ ] Installer `cross-env` dans frontend
2. [ ] Tester `npm run build:versioned`
3. [ ] Tester le déploiement complet
4. [ ] Valider les headers CloudFront
5. [ ] Tester les bookmarks après redéploiement

## 📝 Notes Importantes

- **Pas de modification du FrontendStack** : Le déploiement S3 existant fonctionne tel quel
- **Pas de script CDK supplémentaire** : Tout est géré par le workflow existant
- **Configuration SvelteKit uniquement** : Les changements sont côté frontend
- **Compatible avec l'existant** : Le système actuel continue de fonctionner

Le système est prêt à être testé ! 🎉
