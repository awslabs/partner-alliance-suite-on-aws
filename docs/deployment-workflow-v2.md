# Workflow de Déploiement v2 - Résolution Problème Config

## 🎯 Problème Résolu

Le fichier `frontend/src/aws-config.json` était bundlé dans le build avec l'**ancien** User Pool ID, causant l'erreur 404 lors de l'authentification.

## ✅ Solution Implémentée

### Workflow en 2 Étapes

```bash
npm run deploy
```

Cette commande exécute automatiquement :

**Étape 1 : Backend + Config**
1. Build CDK
2. Deploy Backend (Auth, Database, Lambdas, API)
3. Extract CloudFormation outputs
4. Generate `frontend/src/aws-config.json` avec les NOUVEAUX IDs

**Étape 2 : Frontend**
5. Build Frontend (avec le nouveau config bundlé)
6. Deploy FrontendStack
7. Update Cognito callbacks

## 📊 Modes d'Exécution

### Mode Normal (Concis)
```bash
npm run deploy
```

Affichage :
```
🚀 Déploiement Partner Alliance Suite

[1/6] Build...          ✅
[2/6] Deploy Backend... ✅
[3/6] Generate Config...✅
[4/6] Build Frontend... ✅
[5/6] Deploy Frontend...✅
[6/6] Configuration...  ✅

╔════════════════════════════════════════════╗
║  🎉 Déploiement Réussi                     ║
╚════════════════════════════════════════════╝

🌐 Application : https://d1nsffv14sajxi.cloudfront.net
```

### Mode Verbose (Détaillé)
```bash
npm run deploy -- --verbose
```

Affiche tous les logs de build et déploiement.

## 🚀 Optimisations CloudFront

### Cache Policies

**index.html et routes SPA** : Pas de cache
- Toujours la dernière version
- Pas besoin d'invalidation

**Assets `_app/*`** : Cache 365 jours
- SvelteKit génère déjà des hash
- Cache infini pour les assets immutables

### Configuration

```typescript
// Behavior par défaut (index.html, routes)
cachePolicy: {
  defaultTtl: 0s,
  minTtl: 0s,
  maxTtl: 0s,
}

// Behavior pour _app/* (assets)
cachePolicy: {
  defaultTtl: 365 jours,
  minTtl: 365 jours,
  maxTtl: 365 jours,
}
```

## 🧹 CleanupStack (Nettoyage Automatique)

### Lambda de Nettoyage

**Déclenchement** : Hebdomadaire (dimanche 2h du matin)
**Action** : Garde uniquement la dernière version
**Cible** : Anciennes versions dans S3 (futures, avec versioning)

### Configuration

```typescript
environment: {
  BUCKET_NAME: frontendBucketName,
  KEEP_VERSIONS: '1', // Garder 1 version
}
```

### Exécution Manuelle

```bash
# Invoquer la Lambda manuellement
aws lambda invoke \
  --function-name CleanupStack-CleanupFunction... \
  --profile dev \
  response.json
```

## 📋 Structure des Stacks

```
App
├── AuthStack (Cognito)
├── DatabaseStack (DynamoDB)
├── CatalogLambdasStack
├── PlanningLambdasStack
├── AnalyticsLambdasStack
├── ApiStack (API Gateway)
├── FrontendStack (S3 + CloudFront)
└── CleanupStack (Lambda + EventBridge)
```

## 🔧 Commandes Disponibles

### Déploiement
```bash
npm run deploy                    # Déploiement complet (recommandé)
npm run deploy -- --verbose       # Mode verbose
npm run deploy:cdk-only           # CDK uniquement (sans config)
npm run deploy:hot                # Hotswap (dev uniquement)
```

### Utilitaires
```bash
npm run update-cognito-callbacks  # Mise à jour callbacks uniquement
npm run invalidate-cache          # Invalidation CloudFront (si nécessaire)
npm run destroy                   # Destruction complète
```

## ✅ Avantages de la Solution

1. **Config toujours à jour** : Générée après chaque déploiement backend
2. **Pas d'invalidation nécessaire** : Cache optimisé par type de fichier
3. **Workflow simplifié** : Une seule commande
4. **Mode verbose** : Debug facile si problème
5. **Nettoyage automatique** : Lambda hebdomadaire (prêt pour versioning futur)

## 🔮 Évolution Future : Versioning avec Commit Hash

**Prévu mais pas encore implémenté** :

```
S3 Structure (future):
├── index.html (pointe vers /abc123/)
├── abc123/ (commit hash actuel)
│   └── _app/...
└── def456/ (ancien commit, nettoyé par Lambda)
```

**Avantages** :
- Rollback facile
- Pas de collision de cache
- Traçabilité parfaite

**Nécessite** :
- Modification config SvelteKit
- CloudFront Functions pour routing
- À implémenter plus tard

## 📝 Notes Importantes

### Première Utilisation

Après un `destroy` complet :
1. Lancer `npm run deploy`
2. Attendre la fin complète (5-10 minutes)
3. Vider le cache navigateur
4. Tester l'application

### Développement Local

Pour le développement local, utiliser :
```bash
npm run generate-frontend-config
```

Cela génère `frontend/src/aws-config.json` pour dev local.

### Troubleshooting

**Erreur "User pool does not exist"** :
- Vérifier que `frontend/src/aws-config.json` contient le bon User Pool ID
- Relancer `npm run deploy` pour régénérer la config

**Cache navigateur** :
- Vider le cache (Ctrl+Shift+Delete)
- Recharger (Ctrl+F5)
- Ou utiliser navigation privée

## 🎉 Résultat

Après déploiement :
- ✅ Config frontend à jour
- ✅ Authentification fonctionnelle
- ✅ Cache optimisé
- ✅ Workflow simplifié
- ✅ Nettoyage automatique (prêt pour versioning)
