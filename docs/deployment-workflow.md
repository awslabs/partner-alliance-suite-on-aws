# Workflow de Déploiement Simplifié

## Commande Unique

Pour déployer l'application complète, il suffit d'une seule commande :

```bash
cd cdk
npm run deploy
```

Cette commande enchaîne automatiquement :
1. ✅ Build du projet (Lambda + CDK)
2. ✅ Déploiement CDK de toutes les stacks
3. ✅ Mise à jour des callback URLs Cognito avec l'URL CloudFront
4. ✅ Invalidation du cache CloudFront

## Workflow Détaillé

### Étape 1 : Build (automatique)
```bash
npm run build
```
- Compile les Lambdas avec esbuild
- Compile le code CDK avec TypeScript

### Étape 2 : Deploy CDK (automatique)
```bash
npx cdk deploy --all --profile dev --require-approval never
```
- Déploie AuthStack (Cognito)
- Déploie DatabaseStack (DynamoDB)
- Déploie les stacks Lambda
- Déploie ApiStack (API Gateway)
- Déploie FrontendStack (S3 + CloudFront)

### Étape 3 : Update Cognito Callbacks (automatique)
```bash
npm run update-cognito-callbacks
```
- Récupère l'URL CloudFront depuis les outputs CloudFormation
- Met à jour les callback URLs du User Pool Client Cognito
- Ajoute l'URL CloudFront aux URLs autorisées

### Étape 4 : Invalidate Cache (automatique)
```bash
npm run invalidate-cache
```
- Invalide le cache CloudFront
- Force le rechargement des fichiers depuis S3

## Commandes Individuelles

Si besoin d'exécuter des étapes individuellement :

### Déploiement CDK Uniquement
```bash
npm run deploy:cdk-only
```

### Mise à Jour Cognito Uniquement
```bash
npm run update-cognito-callbacks
```

### Invalidation Cache Uniquement
```bash
npm run invalidate-cache
```

### Déploiement Frontend Uniquement
```bash
npm run deploy:frontend
```

### Déploiement Rapide (Hotswap)
```bash
npm run deploy:hot
```
⚠️ Utiliser uniquement en développement, pas en production

## Vérification Post-Déploiement

### 1. Vérifier les Outputs CloudFormation
```bash
# URL CloudFront
aws cloudformation describe-stacks \
  --stack-name FrontendStack \
  --query "Stacks[0].Outputs[?OutputKey=='WebsiteURL'].OutputValue" \
  --output text \
  --profile dev

# User Pool ID
aws cloudformation describe-stacks \
  --stack-name AuthStack \
  --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" \
  --output text \
  --profile dev
```

### 2. Vérifier les Callback URLs Cognito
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

Devrait retourner :
```json
[
  "http://localhost:5173/auth/callback",
  "https://localhost:5173/auth/callback",
  "https://[cloudfront-url]/auth/callback"
]
```

### 3. Tester l'Application
1. Ouvrir l'URL CloudFront dans le navigateur
2. Cliquer sur "Se connecter avec Cognito"
3. Vérifier que la redirection fonctionne
4. Se connecter avec un utilisateur de test
5. Vérifier que l'application fonctionne

## Destruction de l'Infrastructure

Pour détruire complètement l'infrastructure :

```bash
cd cdk
npm run destroy
```

Cette commande :
1. Nettoie automatiquement les ressources retenues (DynamoDB, Cognito)
2. Détruit toutes les stacks CloudFormation

⚠️ **Attention** : Cela supprimera toutes les données !

## Dépannage

### Le Déploiement Échoue

#### Vérifier l'Authentification AWS
```bash
aws sts get-caller-identity --profile dev
```

Si erreur, réauthentifier :
```bash
mwinit -o
```

#### Vérifier les Logs
Les logs de chaque étape sont affichés dans la console pendant le déploiement.

### Les Callback URLs ne Sont pas Mises à Jour

#### Relancer Manuellement
```bash
npm run update-cognito-callbacks
```

#### Vérifier que les Stacks Existent
```bash
aws cloudformation list-stacks \
  --stack-status-filter CREATE_COMPLETE UPDATE_COMPLETE \
  --query "StackSummaries[?contains(StackName, 'AuthStack') || contains(StackName, 'FrontendStack')].StackName" \
  --profile dev
```

### Le Cache CloudFront n'est pas Invalidé

#### Relancer Manuellement
```bash
npm run invalidate-cache
```

#### Attendre la Propagation
L'invalidation peut prendre 2-5 minutes pour se propager.

## Bonnes Pratiques

### ✅ À Faire
- Toujours utiliser `npm run deploy` pour un déploiement complet
- Attendre la fin complète du déploiement avant de tester
- Vérifier les callback URLs après chaque déploiement
- Tester l'authentification après chaque déploiement

### ❌ À Éviter
- Ne pas interrompre le déploiement en cours
- Ne pas modifier manuellement les ressources AWS via la console
- Ne pas oublier de réauthentifier avec `mwinit -o` si nécessaire
- Ne pas utiliser `deploy:hot` en production

## Résumé

**Une seule commande pour tout déployer** :
```bash
cd cdk
npm run deploy
```

C'est tout ! Le script enchaîne automatiquement toutes les étapes nécessaires.
