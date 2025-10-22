# Fix Configuration Cognito - User Pool Not Found

## Problème

Après un `destroy` complet suivi d'un `deploy`, l'erreur suivante apparaît lors de la connexion :

```
(404): {"message":"User pool us-east-1_VVLy0Vnjp does not exist."}
```

## Cause Racine

Le fichier `aws-config.json` déployé sur S3/CloudFront contient l'ancien User Pool ID au lieu du nouveau créé lors du dernier déploiement. Cela se produit parce que :

1. Le `BucketDeployment` génère `aws-config.json` avec les valeurs passées en props
2. Ces valeurs sont correctes au moment du déploiement CDK
3. MAIS le fichier `aws-config.json` est généré **une seule fois** lors du premier déploiement
4. Les callback URLs Cognito ne contiennent pas l'URL CloudFront

## Solutions Appliquées

### 1. Correction de la Référence au Domaine Cognito

#### Problème
Dans `app.ts`, le domaine Cognito était passé incorrectement :
```typescript
// ❌ INCORRECT
cognitoDomain: `https://${authStack.userPool.userPoolProviderName}`
```

#### Solution
```typescript
// ✅ CORRECT
cognitoDomain: authStack.userPoolDomain.domainName
```

#### Changements dans `auth-stack.ts`
- Ajout de `public readonly userPoolDomain: cognito.UserPoolDomain;`
- Export du domaine pour utilisation dans d'autres stacks

### 2. Script de Mise à Jour des Callback URLs

Création du script `update-cognito-callbacks.ts` qui :
1. Récupère l'URL CloudFront depuis les outputs de la stack
2. Met à jour les callback URLs du User Pool Client pour inclure :
   - `http://localhost:5173/auth/callback` (dev local)
   - `https://localhost:5173/auth/callback` (dev local HTTPS)
   - `https://[cloudfront-url]/auth/callback` (production)

## Procédure de Résolution

### Étape 1 : Authentification AWS
```bash
mwinit -o
```

### Étape 2 : Redéploiement Complet
```bash
cd cdk

# Option A : Déploiement normal (recommandé)
npm run deploy

# Option B : Déploiement avec hotswap (plus rapide pour dev)
npm run deploy:hot
```

Attendre que le déploiement se termine complètement.

### Étape 3 : Mise à Jour des Callback URLs Cognito
```bash
npm run update-cognito-callbacks
```

Ce script va :
- ✅ Récupérer le User Pool ID depuis CloudFormation
- ✅ Récupérer le Client ID depuis CloudFormation
- ✅ Récupérer l'URL CloudFront depuis CloudFormation
- ✅ Mettre à jour les callback URLs avec l'URL CloudFront

### Étape 4 : Invalider le Cache CloudFront
```bash
npm run invalidate-cache
```

Attendre 2-5 minutes pour la propagation.

### Étape 5 : Vérifier le Fichier de Configuration

#### Via AWS CLI
```bash
# Récupérer le nom du bucket
BUCKET_NAME=$(aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='BucketName'].OutputValue" \
  --output text \
  --profile dev)

# Télécharger et afficher aws-config.json
aws s3 cp s3://$BUCKET_NAME/aws-config.json - --profile dev | jq .
```

#### Vérifier les Valeurs
Le fichier doit contenir :
```json
{
  "metadata": {
    "generatedAt": "2025-01-22T...",
    "environment": "production",
    "awsAccountId": "YOUR_ACCOUNT_ID",
    "awsRegion": "us-east-1"
  },
  "aws": {
    "region": "us-east-1",
    "userPoolId": "us-east-1_XXXXXXXXX",  // ← Nouveau User Pool ID
    "userPoolWebClientId": "XXXXXXXXXXXXXXXXXXXXXXXXXX",
    "identityPoolId": "us-east-1:XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX",
    "apiUrl": "https://XXXXXXXXXX.execute-api.us-east-1.amazonaws.com/prod"
  },
  "cognito": {
    "authority": "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_XXXXXXXXX",
    "domainName": "apas-dev-XXXXXXXX",  // ← Nom de domaine correct
    "domainURL": "https://apas-dev-XXXXXXXX.auth.us-east-1.amazoncognito.com"
  },
  "api": {
    "baseUrl": "https://XXXXXXXXXX.execute-api.us-east-1.amazonaws.com/prod",
    "endpoints": {
      "customerReferences": "/customer-references",
      "packagedOfferings": "/packaged-offerings",
      "apnDesignations": "/apn-designations"
    }
  },
  "app": {
    "name": "Partner Alliance Suite on AWS",
    "version": "1.0.0",
    "environment": "production"
  }
}
```

### Étape 6 : Tester la Connexion

1. Ouvrir l'URL CloudFront dans le navigateur
2. Cliquer sur "Se connecter avec Cognito"
3. Vérifier que la redirection vers Cognito fonctionne
4. Se connecter avec un utilisateur de test
5. Vérifier la redirection de retour vers l'application

## Diagnostic Avancé

### Vérifier les Outputs CloudFormation

#### AuthStack
```bash
aws cloudformation describe-stacks \
  --stack-name AuthStack \
  --query "Stacks[0].Outputs" \
  --profile dev
```

Vérifier :
- `UserPoolId` : Doit correspondre à celui dans `aws-config.json`
- `UserPoolClientId` : Doit correspondre à celui dans `aws-config.json`
- `CognitoDomainName` : Doit correspondre à celui dans `aws-config.json`
- `IdentityPoolId` : Doit correspondre à celui dans `aws-config.json`

#### FrontendStack
```bash
aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs" \
  --profile dev
```

Vérifier :
- `WebsiteURL` : URL CloudFront à utiliser
- `BucketName` : Nom du bucket S3
- `DistributionId` : ID de la distribution CloudFront

### Vérifier les Callback URLs Cognito

```bash
USER_POOL_ID=$(aws cloudformation describe-stacks \
  --stack-name AuthStack \
  --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" \
  --output text \
  --profile dev)

CLIENT_ID=$(aws cloudformation describe-stacks \
  --stack-name AuthStack \
  --query "Stacks[0].Outputs[?OutputKey=='UserPoolClientId'].OutputValue" \
  --output text \
  --profile dev)

aws cognito-idp describe-user-pool-client \
  --user-pool-id $USER_POOL_ID \
  --client-id $CLIENT_ID \
  --query "UserPoolClient.CallbackURLs" \
  --profile dev
```

Doit retourner :
```json
[
  "http://localhost:5173/auth/callback",
  "https://localhost:5173/auth/callback",
  "https://[cloudfront-url]/auth/callback"
]
```

### Vérifier le Contenu du Bucket S3

```bash
BUCKET_NAME=$(aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='BucketName'].OutputValue" \
  --output text \
  --profile dev)

# Lister les fichiers
aws s3 ls s3://$BUCKET_NAME/ --recursive --profile dev | grep -E "(index.html|aws-config.json)"
```

Doit afficher :
```
2025-01-22 10:00:00       1234 index.html
2025-01-22 10:00:00        567 aws-config.json
```

## Solutions Alternatives

### Si le Problème Persiste

#### Option 1 : Redéploiement Frontend Uniquement
```bash
cd cdk
npm run deploy:frontend
npm run update-cognito-callbacks
npm run invalidate-cache
```

#### Option 2 : Mise à Jour Manuelle du Fichier de Configuration

1. Récupérer les valeurs correctes :
```bash
USER_POOL_ID=$(aws cloudformation describe-stacks \
  --stack-name AuthStack \
  --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" \
  --output text \
  --profile dev)

CLIENT_ID=$(aws cloudformation describe-stacks \
  --stack-name AuthStack \
  --query "Stacks[0].Outputs[?OutputKey=='UserPoolClientId'].OutputValue" \
  --output text \
  --profile dev)

DOMAIN_NAME=$(aws cloudformation describe-stacks \
  --stack-name AuthStack \
  --query "Stacks[0].Outputs[?OutputKey=='CognitoDomainName'].OutputValue" \
  --output text \
  --profile dev)

API_URL=$(aws cloudformation describe-stacks \
  --stack-name ApiStack \
  --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" \
  --output text \
  --profile dev)

IDENTITY_POOL_ID=$(aws cloudformation describe-stacks \
  --stack-name AuthStack \
  --query "Stacks[0].Outputs[?OutputKey=='IdentityPoolId'].OutputValue" \
  --output text \
  --profile dev)
```

2. Créer le fichier `aws-config.json` localement avec les bonnes valeurs

3. Uploader manuellement :
```bash
BUCKET_NAME=$(aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='BucketName'].OutputValue" \
  --output text \
  --profile dev)

aws s3 cp aws-config.json s3://$BUCKET_NAME/aws-config.json --profile dev
```

4. Invalider le cache :
```bash
npm run invalidate-cache
```

#### Option 3 : Destroy et Redeploy Complet
```bash
cd cdk
npm run destroy
npm run deploy
npm run update-cognito-callbacks
npm run invalidate-cache
```

⚠️ **Attention** : Cela supprimera toutes les données !

## Prévention

### Workflow de Déploiement Recommandé

Pour éviter ce problème à l'avenir, toujours suivre cette séquence :

```bash
# 1. Build
cd cdk
npm run build

# 2. Deploy
npm run deploy

# 3. Update Cognito callbacks
npm run update-cognito-callbacks

# 4. Invalidate cache
npm run invalidate-cache

# 5. Wait for propagation
sleep 120

# 6. Test
curl -I https://$(aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='WebsiteURL'].OutputValue" \
  --output text \
  --profile dev)
```

### Automatisation Future

Créer un script `deploy-all.sh` qui enchaîne toutes ces étapes :

```bash
#!/bin/bash
set -e

echo "🚀 Déploiement complet de l'application"

cd cdk

echo "📦 Build..."
npm run build

echo "☁️  Deploy..."
npm run deploy

echo "🔧 Update Cognito callbacks..."
npm run update-cognito-callbacks

echo "🔄 Invalidate CloudFront cache..."
npm run invalidate-cache

echo "⏳ Waiting for propagation (2 minutes)..."
sleep 120

echo "✅ Déploiement terminé !"
echo "🌐 URL: $(aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='WebsiteURL'].OutputValue" \
  --output text \
  --profile dev)"
```

## Checklist de Vérification

Après le déploiement, vérifier :

- [ ] Le User Pool existe dans Cognito
- [ ] Le User Pool Client existe avec les bons scopes
- [ ] Le domaine Cognito est configuré
- [ ] Les callback URLs incluent l'URL CloudFront
- [ ] Le fichier `aws-config.json` contient les bons IDs
- [ ] Le bucket S3 contient tous les fichiers du build
- [ ] La distribution CloudFront est en statut "Deployed"
- [ ] L'URL CloudFront retourne 200 (pas 403)
- [ ] La page de login s'affiche correctement
- [ ] Le bouton "Se connecter avec Cognito" fonctionne
- [ ] La redirection vers Cognito fonctionne
- [ ] La connexion avec un utilisateur de test fonctionne
- [ ] La redirection de retour vers l'application fonctionne

## Ressources

- [AWS Cognito User Pools](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-identity-pools.html)
- [Cognito Hosted UI](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-app-integration.html)
- [CloudFront Invalidation](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Invalidation.html)

## Support

Si le problème persiste après avoir suivi toutes ces étapes :
1. Vérifier les logs CloudWatch pour les Lambdas
2. Vérifier les logs du navigateur (Console DevTools)
3. Vérifier les métriques CloudFront
4. Contacter le support AWS si nécessaire
