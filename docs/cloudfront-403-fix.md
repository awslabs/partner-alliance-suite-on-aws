# Fix CloudFront 403 Error - Partner Alliance Suite

## Problème

Erreur 403 "Access Denied" lors de l'accès à l'URL CloudFront :
```
https://d38irr91qsm8hp.cloudfront.net/

403 Forbidden
Code: AccessDenied
Message: Access Denied
```

## Causes Possibles

1. **Bucket S3 vide** - Les fichiers du frontend n'ont pas été déployés
2. **Permissions incorrectes** - CloudFront ne peut pas accéder au bucket S3
3. **Build manquant** - Le répertoire `frontend/build` est vide ou inexistant
4. **Cache CloudFront** - Le cache contient une ancienne version avec erreur

## Solution Appliquée

### 1. Corrections dans `frontend-stack.ts`

#### Ajout CORS au bucket S3
```typescript
cors: [
  {
    allowedMethods: [
      s3.HttpMethods.GET,
      s3.HttpMethods.HEAD,
    ],
    allowedOrigins: ['*'],
    allowedHeaders: ['*'],
  },
],
```

#### Amélioration de la Cache Policy
```typescript
cachePolicy: new cloudfront.CachePolicy(this, 'CachePolicy', {
  cachePolicyName: `partner-alliance-cache-policy-${this.account}`,
  comment: 'Cache policy for Partner Alliance Suite SPA',
  defaultTtl: cdk.Duration.days(1),
  minTtl: cdk.Duration.seconds(0),
  maxTtl: cdk.Duration.days(365),
  enableAcceptEncodingGzip: true,
  enableAcceptEncodingBrotli: true,
}),
```

#### Réduction du TTL des erreurs
```typescript
errorResponses: [
  {
    httpStatus: 403,
    responseHttpStatus: 200,
    responsePagePath: '/index.html',
    ttl: cdk.Duration.seconds(10), // Réduit de 5 minutes à 10 secondes
  },
  {
    httpStatus: 404,
    responseHttpStatus: 200,
    responsePagePath: '/index.html',
    ttl: cdk.Duration.seconds(10),
  },
],
```

### 2. Nouveaux Scripts de Déploiement

#### `deploy-frontend.ts`
Script automatisé qui :
1. Build le frontend
2. Vérifie que le build existe
3. Déploie la stack CDK
4. Affiche les instructions post-déploiement

#### `invalidate-cloudfront-cache.ts`
Script pour invalider le cache CloudFront et forcer le rechargement depuis S3.

### 3. Nouvelles Commandes NPM

```bash
# Déploiement complet du frontend (build + deploy)
npm run deploy:frontend

# Invalidation du cache CloudFront
npm run invalidate-cache
```

## Procédure de Résolution

### Étape 1 : Authentification AWS
```bash
mwinit -o
```

### Étape 2 : Vérifier le Build Frontend
```bash
cd frontend
npm run build
```

Vérifier que `frontend/build/` contient :
- `index.html`
- `_app/` (dossier avec les assets)
- `logo.png`

### Étape 3 : Installer les Dépendances CDK
```bash
cd cdk
npm install
```

Cela installera notamment `@aws-sdk/client-cloudfront` nécessaire pour l'invalidation du cache.

### Étape 4 : Déployer le Frontend
```bash
cd cdk
npm run deploy:frontend
```

Ce script va :
1. ✅ Build le frontend automatiquement
2. ✅ Vérifier que le build existe
3. ✅ Déployer la stack CDK
4. ✅ Uploader les fichiers vers S3

### Étape 5 : Invalider le Cache CloudFront
```bash
cd cdk
npm run invalidate-cache
```

Attendre 2-5 minutes pour la propagation.

### Étape 6 : Tester l'URL CloudFront
```bash
# Récupérer l'URL depuis les outputs CDK
aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='WebsiteURL'].OutputValue" \
  --output text \
  --profile dev
```

Ouvrir l'URL dans le navigateur.

## Diagnostic Manuel

### Vérifier le Contenu du Bucket S3
```bash
# Récupérer le nom du bucket
BUCKET_NAME=$(aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='BucketName'].OutputValue" \
  --output text \
  --profile dev)

# Lister les fichiers
aws s3 ls s3://$BUCKET_NAME/ --recursive --profile dev
```

**Attendu** : Vous devriez voir :
- `index.html`
- `aws-config.json`
- `_app/` avec plusieurs fichiers JS/CSS
- `logo.png`

### Vérifier les Permissions du Bucket
```bash
aws s3api get-bucket-policy \
  --bucket $BUCKET_NAME \
  --profile dev
```

**Attendu** : Une policy autorisant CloudFront OAI à lire les objets.

### Vérifier la Distribution CloudFront
```bash
# Récupérer l'ID de la distribution
DISTRIBUTION_ID=$(aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='DistributionId'].OutputValue" \
  --output text \
  --profile dev)

# Vérifier le statut
aws cloudfront get-distribution \
  --id $DISTRIBUTION_ID \
  --profile dev \
  --query "Distribution.Status"
```

**Attendu** : `"Deployed"`

### Tester l'Accès Direct au Bucket (Debug)
```bash
# Tester si index.html existe
aws s3api head-object \
  --bucket $BUCKET_NAME \
  --key index.html \
  --profile dev
```

Si cette commande échoue, le fichier n'existe pas dans S3.

## Solutions Alternatives

### Si le Déploiement Automatique Échoue

#### Option 1 : Déploiement Manuel S3
```bash
cd frontend
npm run build

cd ../cdk
BUCKET_NAME=$(aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='BucketName'].OutputValue" \
  --output text \
  --profile dev)

aws s3 sync ../frontend/build/ s3://$BUCKET_NAME/ \
  --delete \
  --profile dev
```

#### Option 2 : Redéploiement Complet de la Stack
```bash
cd cdk
npm run destroy  # Détruit tout
npm run deploy   # Redéploie tout
```

⚠️ **Attention** : Cela supprimera toutes les données !

### Si le Cache CloudFront Persiste

#### Invalidation Manuelle via Console AWS
1. Aller sur la console CloudFront
2. Sélectionner la distribution
3. Onglet "Invalidations"
4. Créer une invalidation avec le path : `/*`

#### Invalidation via CLI
```bash
DISTRIBUTION_ID=$(aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='DistributionId'].OutputValue" \
  --output text \
  --profile dev)

aws cloudfront create-invalidation \
  --distribution-id $DISTRIBUTION_ID \
  --paths "/*" \
  --profile dev
```

## Vérification Post-Déploiement

### Checklist
- [ ] Le bucket S3 contient les fichiers du build
- [ ] `index.html` existe à la racine du bucket
- [ ] `aws-config.json` existe à la racine du bucket
- [ ] La distribution CloudFront est en statut "Deployed"
- [ ] L'URL CloudFront retourne 200 (pas 403)
- [ ] La page s'affiche correctement dans le navigateur
- [ ] Les assets (JS, CSS, images) se chargent correctement

### Tests Fonctionnels
1. **Page d'accueil** : Doit afficher le dashboard
2. **Navigation** : Les routes doivent fonctionner (pas de 404)
3. **Authentification** : Le login Cognito doit fonctionner
4. **API** : Les appels API doivent fonctionner

## Monitoring

### Logs CloudFront
Pour activer les logs CloudFront (optionnel) :
```typescript
// Dans frontend-stack.ts
this.distribution = new cloudfront.Distribution(this, 'Distribution', {
  // ... autres configs
  enableLogging: true,
  logBucket: logBucket, // Créer un bucket de logs
  logFilePrefix: 'cloudfront-logs/',
});
```

### Métriques CloudWatch
Surveiller dans CloudWatch :
- **4xxErrorRate** : Doit être proche de 0%
- **5xxErrorRate** : Doit être proche de 0%
- **Requests** : Nombre de requêtes
- **BytesDownloaded** : Trafic sortant

## Prévention

### Avant Chaque Déploiement
1. ✅ Toujours builder le frontend : `cd frontend && npm run build`
2. ✅ Vérifier que `frontend/build/` n'est pas vide
3. ✅ Utiliser `npm run deploy:frontend` pour un déploiement complet
4. ✅ Invalider le cache après déploiement : `npm run invalidate-cache`

### Automatisation CI/CD
Pour un pipeline CI/CD, utiliser cette séquence :
```bash
# Build
cd frontend && npm run build

# Deploy
cd ../cdk && npm run deploy

# Invalidate cache
npm run invalidate-cache

# Wait for propagation
sleep 120

# Test
curl -I https://$(aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='WebsiteURL'].OutputValue" \
  --output text \
  --profile dev)
```

## Ressources

- [AWS CloudFront Documentation](https://docs.aws.amazon.com/cloudfront/)
- [S3 Static Website Hosting](https://docs.aws.amazon.com/AmazonS3/latest/userguide/WebsiteHosting.html)
- [CDK CloudFront Construct](https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib.aws_cloudfront-readme.html)

## Support

Si le problème persiste après avoir suivi toutes ces étapes :
1. Vérifier les logs CloudWatch
2. Vérifier les métriques CloudFront
3. Contacter le support AWS si nécessaire
