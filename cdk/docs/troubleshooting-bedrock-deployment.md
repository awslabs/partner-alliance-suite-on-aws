# Dépannage - Erreur de Déploiement Bedrock

## 🚨 Problème Identifié

**Erreur**: `The provided foundation model does not support On Demand inference`

**Ressources concernées**:
- `Claude4SonnetInferenceProfile`
- `Claude4OpusInferenceProfile`

## 🔍 Diagnostic

Cette erreur indique que des profils d'inférence Bedrock tentent d'être créés avec des modèles qui ne supportent pas l'inférence "On Demand". Ces profils ne sont **PAS** définis dans notre code CDK actuel.

## 🛠️ Solutions

### Solution 1: Nettoyer les Profils d'Inférence (Recommandé)

```bash
cd cdk
npm run clean-bedrock-profiles
```

Ce script :
- Liste tous les profils d'inférence Bedrock existants
- Supprime les profils problématiques (`Claude4SonnetInferenceProfile`, `Claude4OpusInferenceProfile`)
- Fournit un rapport détaillé des opérations

### Solution 2: Vérification Manuelle des Stacks CloudFormation

```bash
# Lister toutes les stacks CloudFormation
aws cloudformation list-stacks --region us-east-1 --profile dev

# Vérifier les ressources d'une stack spécifique
aws cloudformation describe-stack-resources --stack-name YourStackName --region us-east-1 --profile dev
```

### Solution 3: Suppression Manuelle via AWS CLI

Si le script automatique échoue :

```bash
# Lister les profils d'inférence
aws bedrock list-inference-profiles --region us-east-1 --profile dev

# Supprimer un profil spécifique
aws bedrock delete-inference-profile \
  --inference-profile-identifier Claude4SonnetInferenceProfile \
  --region us-east-1 --profile dev

aws bedrock delete-inference-profile \
  --inference-profile-identifier Claude4OpusInferenceProfile \
  --region us-east-1 --profile dev
```

### Solution 4: Nettoyage Complet de l'Infrastructure

Si les solutions précédentes ne fonctionnent pas :

```bash
cd cdk

# 1. Supprimer toute l'infrastructure existante
npm run destroy

# 2. Nettoyer les profils Bedrock
npm run clean-bedrock-profiles

# 3. Redéployer
npm run deploy
```

## 🔧 Vérifications Préalables

### 1. Permissions AWS

Assurez-vous que votre utilisateur/rôle AWS a les permissions suivantes :

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "bedrock:ListInferenceProfiles",
        "bedrock:GetInferenceProfile",
        "bedrock:DeleteInferenceProfile",
        "cloudformation:DescribeStacks",
        "cloudformation:DescribeStackResources"
      ],
      "Resource": "*"
    }
  ]
}
```

### 2. Région AWS

Vérifiez que vous êtes dans la bonne région :

```bash
# Vérifier la région configurée
aws configure get region

# Ou définir explicitement
export AWS_REGION=us-east-1
```

### 3. Profil AWS

Vérifiez que le bon profil est utilisé :

```bash
# Vérifier le profil actuel
aws configure list

# Définir le profil
export AWS_PROFILE=dev
```

## 📋 Workflow de Résolution Complet

### Étape 1: Diagnostic
```bash
cd cdk
npm run clean-bedrock-profiles
```

### Étape 2: Si des profils sont trouvés et supprimés
```bash
npm run deploy
```

### Étape 3: Si aucun profil n'est trouvé
```bash
# Vérifier les stacks CloudFormation
aws cloudformation list-stacks --stack-status-filter CREATE_FAILED UPDATE_FAILED --region us-east-1 --profile dev

# Supprimer les stacks en échec si nécessaire
aws cloudformation delete-stack --stack-name StackName --region us-east-1 --profile dev
```

### Étape 4: Redéploiement propre
```bash
npm run deploy
```

## 🚫 Causes Possibles

### 1. Infrastructure Précédente
- Ancienne version du code qui créait ces profils
- Ressources orphelines d'un déploiement précédent

### 2. Région Incorrecte
- Les profils peuvent exister dans une autre région
- Vérifiez toutes les régions où vous avez déployé

### 3. Compte AWS Différent
- Les profils peuvent être dans un autre compte AWS
- Vérifiez l'ID du compte : `aws sts get-caller-identity`

### 4. Ressources Externes
- Un autre projet ou service a créé ces profils
- Vérifiez avec votre équipe

## 📞 Support Supplémentaire

Si le problème persiste après avoir essayé toutes les solutions :

1. **Collectez les informations de diagnostic** :
   ```bash
   aws sts get-caller-identity
   aws configure list
   aws bedrock list-inference-profiles --region us-east-1
   aws cloudformation list-stacks --region us-east-1
   ```

2. **Contactez le support AWS** avec :
   - Les messages d'erreur complets
   - Les informations de diagnostic
   - L'historique des déploiements

3. **Vérifiez les limites de service** :
   - Quotas Bedrock dans votre région
   - Limites de profils d'inférence

## 🔄 Prévention Future

Pour éviter ce problème à l'avenir :

1. **Toujours utiliser le script de destruction** :
   ```bash
   npm run destroy  # Inclut le nettoyage automatique
   ```

2. **Vérifier les ressources avant déploiement** :
   ```bash
   npm run clean-bedrock-profiles
   npm run deploy
   ```

3. **Documenter les changements d'infrastructure** dans les commits Git

4. **Utiliser des tags cohérents** pour identifier les ressources du projet

---

**Auteur**: Partner Alliance Suite on AWS Team  
**Version**: 1.0.0  
**Dernière mise à jour**: Janvier 2025