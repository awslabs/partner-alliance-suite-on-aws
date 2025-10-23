# 🚀 Déploiement Versionné - Démarrage Rapide

## Installation (Une seule fois)

```bash
cd frontend
npm install --save-dev cross-env
```

## Test du Build Versionné

```bash
cd frontend
npm run build:versioned

# Vérifier le résultat
cat build/index.html | grep "_app"
# Doit afficher : /a1b2c3d/_app/... (hash du commit)
```

## Déploiement Production

```bash
cd cdk
npm run deploy
```

## Vérification

```bash
# Récupérer l'URL CloudFront
aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='WebsiteURL'].OutputValue" \
  --output text \
  --profile dev

# Tester dans le navigateur
# ✅ URLs propres : /dashboard, /customer-references
# ✅ Assets chargés depuis /{hash}/_app/...
```

## Documentation Complète

- **Guide Complet** : `docs/versioned-assets-deployment.md`
- **Installation** : `docs/setup-versioned-deployment.md`
- **Résumé** : `docs/versioned-deployment-summary.md`

## Modifications Appliquées

✅ `frontend/svelte.config.js` - Configuration paths.assets
✅ `frontend/package.json` - Script build:versioned
✅ `frontend/scripts/prepare-versioned-deployment.js` - Remplacement du placeholder
✅ `cdk/lib/frontend-stack.ts` - Pattern CloudFront */_app/*
✅ `cdk/scripts/deploy-complete.ts` - Utilise build:versioned

## Avantages

- 🎯 URLs propres : `/page1`, `/page2`
- 📦 Assets versionnés : `/{hash}/_app/...`
- ⚡ Cache optimal : 365 jours pour assets
- 🔖 Bookmarks fonctionnels
- 🔄 Rollback simple

Prêt à déployer ! 🎉
