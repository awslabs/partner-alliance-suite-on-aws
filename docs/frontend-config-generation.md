# Génération de Configuration Frontend

## Vue d'Ensemble

La configuration AWS du frontend (`aws-config.json`) est générée **automatiquement** de deux façons :

1. **Déploiement Production** : Génération automatique dans la FrontendStack CDK
2. **Développement Local** : Script manuel `generate-frontend-config`

## 🚀 Déploiement Production (Automatique)

### Comment ça fonctionne

Lors du déploiement CDK, la **FrontendStack** génère automatiquement le fichier `aws-config.json` avec toutes les valeurs nécessaires :

```typescript
// Dans cdk/lib/frontend-stack.ts
new s3deploy.BucketDeployment(this, 'DeployWebsite', {
  sources: [
    s3deploy.Source.asset('../frontend/build'),
    s3deploy.Source.jsonData('aws-config.json', awsConfig) // ✨ Génération auto
  ],
  destinationBucket: this.websiteBucket,
  distribution: this.distribution,
});
```

### Avantages

- ✅ **Automatique** : Pas besoin de script séparé
- ✅ **Toujours à jour** : Synchronisé avec les outputs CDK
- ✅ **Sécurisé** : Valeurs directement depuis CloudFormation
- ✅ **Pas d'erreur** : Impossible d'oublier de générer le fichier

### Contenu Généré

```json
{
  "metadata": {
    "generatedAt": "2025-01-21T10:30:00.000Z",
    "environment": "production",
    "awsAccountId": "123456789012",
    "awsRegion": "us-east-1"
  },
  "aws": {
    "region": "us-east-1",
    "userPoolId": "us-east-1_ABC123",
    "userPoolWebClientId": "abc123def456",
    "identityPoolId": "us-east-1:12345678-1234-1234-1234-123456789012",
    "apiUrl": "https://api123.execute-api.us-east-1.amazonaws.com/prod"
  },
  "cognito": {
    "authority": "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_ABC123",
    "domainName": "apas-dev-12345678",
    "domainURL": "https://apas-dev-12345678.auth.us-east-1.amazoncognito.com"
  },
  "api": {
    "baseUrl": "https://api123.execute-api.us-east-1.amazonaws.com/prod",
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

## 🛠️ Développement Local (Manuel)

### Quand l'utiliser

Le script `generate-frontend-config` est utile **uniquement pour le développement local** :

- Tester le frontend localement avec les vraies APIs AWS
- Développer sans déployer toute l'infrastructure
- Déboguer les problèmes d'authentification

### Usage

```bash
cd cdk
npm run generate-frontend-config
```

### Ce que fait le script

1. Se connecte à AWS avec le profil `dev`
2. Récupère les outputs des stacks CDK :
   - `AuthStack` : User Pool, Identity Pool, Cognito Domain
   - `ApiStack` : URL de l'API Gateway
   - `DatabaseStack` : Noms des tables (optionnel)
3. Génère le fichier `frontend/src/aws-config.json`

### Options Avancées

```bash
# Lister tous les outputs disponibles
npm run generate-frontend-config -- --list-outputs

# Utiliser un profil AWS différent
npx ts-node scripts/generate-frontend-config.ts my-profile

# Spécifier l'environnement
npx ts-node scripts/generate-frontend-config.ts dev staging
```

## 📋 Workflow Complet

### Développement Local

```bash
# 1. Déployer l'infrastructure
cd cdk
npm run deploy

# 2. Générer la config pour le dev local
npm run generate-frontend-config

# 3. Lancer le frontend en dev
cd ../frontend
npm run dev
```

### Déploiement Production

```bash
# 1. Build le frontend
cd frontend
npm run build

# 2. Déployer tout (frontend + config automatique)
cd ../cdk
npm run deploy
```

Le fichier `aws-config.json` est **automatiquement généré et déployé** ! 🎉

## 🔧 Dépannage

### Erreur : "Valeurs critiques manquantes"

```
Erreur: Valeurs critiques manquantes: UserPoolId, ApiUrl
```

**Solution** : Déployez d'abord les stacks nécessaires :

```bash
cd cdk
npm run deploy
```

### Erreur : "AWS CLI n'est pas configuré"

```
AWS CLI n'est pas configuré correctement pour le profil: dev
```

**Solution** : Configurez votre profil AWS :

```bash
aws configure --profile dev
```

### Fichier non généré en production

Si le fichier `aws-config.json` n'est pas disponible après déploiement :

1. Vérifiez que la FrontendStack est bien déployée
2. Vérifiez les logs CloudFormation
3. Vérifiez que le bucket S3 contient le fichier

```bash
aws s3 ls s3://aws-partner-alliance-suite-frontend-123456789012/ --profile dev
```

## 🎯 Comparaison des Approches

| Aspect | Production (Auto) | Dev Local (Manuel) |
|--------|-------------------|-------------------|
| **Déclenchement** | Automatique (CDK deploy) | Manuel (script) |
| **Fichier généré** | S3 + CloudFront | `frontend/src/` |
| **Mise à jour** | À chaque deploy | Sur demande |
| **Valeurs** | Depuis CloudFormation | Depuis AWS CLI |
| **Usage** | Frontend déployé | Frontend local |

## 📚 Ressources

### Documentation AWS

- [S3 BucketDeployment](https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib.aws_s3_deployment-readme.html)
- [Source.jsonData()](https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib.aws_s3_deployment.Source.html#static-jsondataobjectkey-obj)
- [CloudFormation Outputs](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/outputs-section-structure.html)

### Fichiers Concernés

- `cdk/lib/frontend-stack.ts` - Génération automatique
- `cdk/scripts/generate-frontend-config.ts` - Script dev local
- `frontend/src/aws-config.json` - Fichier généré

## ✅ Avantages de cette Architecture

1. **Pas de script à exécuter** en production
2. **Configuration toujours synchronisée** avec l'infrastructure
3. **Moins d'erreurs humaines** (pas d'oubli de génération)
4. **Déploiement simplifié** (une seule commande)
5. **Développement local facilité** (script optionnel disponible)

Cette approche suit les **best practices AWS CDK** pour la génération de configuration au moment du déploiement.
