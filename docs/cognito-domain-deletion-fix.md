# Fix : Suppression des Domaines Cognito

## 🐛 Problème Initial

Lors de l'exécution de `npm run clean-retained-resources`, l'erreur suivante se produisait :

```
❌ Erreur pour aws-partner-alliance-suite-users: User pool cannot be deleted. 
   It has a domain configured that should be deleted first.
```

## 🔍 Cause Racine

Le script essayait de supprimer le **User Pool avant son domaine**, ce qui est interdit par AWS. L'ordre de suppression doit être :

1. **Domaine Cognito** (obligatoire en premier)
2. **User Pool** (après suppression du domaine)

## ✅ Solution Implémentée

### 1. Récupération du Domaine depuis CloudFormation

Ajout d'une fonction pour récupérer le nom du domaine depuis les outputs CloudFormation :

```typescript
async function getCognitoDomainFromStack(cloudformation: CloudFormationClient): Promise<string | null> {
  try {
    const response = await cloudformation.send(new DescribeStacksCommand({
      StackName: 'AuthStack'
    }));
    
    const domainOutput = stack.Outputs.find(o => o.OutputKey === 'CognitoDomainName');
    return domainOutput?.OutputValue || null;
  } catch (error) {
    return null;
  }
}
```

### 2. Suppression dans le Bon Ordre

```typescript
// 1. Récupérer le domaine depuis CloudFormation
const cognitoDomainFromStack = await getCognitoDomainFromStack(cloudformation);

// 2. Supprimer le domaine EN PREMIER
if (cognitoDomainFromStack) {
  await cognito.send(new DeleteUserPoolDomainCommand({
    Domain: cognitoDomainFromStack,
    UserPoolId: pool.Id!
  }));
  
  // 3. ATTENDRE la propagation (CRITIQUE !)
  await new Promise(resolve => setTimeout(resolve, 10000));
}

// 4. Supprimer le User Pool APRÈS
await cognito.send(new DeleteUserPoolCommand({
  UserPoolId: pool.Id!
}));
```

### 3. Ajout du Client CloudFormation

```typescript
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';

async function createClients() {
  return {
    dynamodb: new DynamoDBClient({ region: REGION, credentials }),
    cognito: new CognitoIdentityProviderClient({ region: REGION, credentials }),
    cognitoIdentity: new CognitoIdentityClient({ region: REGION, credentials }),
    cloudformation: new CloudFormationClient({ region: REGION, credentials }) // ← Nouveau
  };
}
```

## 🎯 Résultat

Le script fonctionne maintenant parfaitement :

```bash
npm run clean-retained-resources
```

**Output** :
```
3️⃣  Suppression des User Pools Cognito et leurs domaines
────────────────────────────────────────────────────────────
ℹ️  Domaine Cognito trouvé dans CloudFormation: apas-dev-35864922
ℹ️  1 User Pools trouvés
ℹ️  Traitement du User Pool aws-partner-alliance-suite-users...
ℹ️    Suppression du domaine apas-dev-35864922...
✅   Domaine apas-dev-35864922 supprimé
ℹ️    Attente de la propagation (10 secondes)...
ℹ️    Suppression du User Pool aws-partner-alliance-suite-users...
✅ User Pool aws-partner-alliance-suite-users supprimé avec succès
```

## 🔑 Points Clés

### 1. Ordre de Suppression Critique

AWS **impose** l'ordre suivant :
1. Domaine Cognito
2. User Pool

Inverser cet ordre provoque une erreur.

### 2. Temps de Propagation

Après la suppression du domaine, il faut **attendre 10 secondes** pour que AWS propage la suppression avant de supprimer le User Pool.

```typescript
await new Promise(resolve => setTimeout(resolve, 10000)); // CRITIQUE !
```

### 3. Récupération du Domaine

Le nom du domaine est récupéré depuis les **outputs CloudFormation** de l'AuthStack :
- Output Key : `CognitoDomainName`
- Valeur : `apas-dev-{accountId}`

Cette approche est **plus fiable** que de deviner les noms de domaines possibles.

## 📊 Architecture Cognito Complète

```
AuthStack (CloudFormation)
    ↓
User Pool
    ↓
User Pool Domain (apas-dev-35864922)
    ↓
User Pool Client
    ↓
Identity Pool
```

**Ordre de suppression** :
1. Identity Pool (indépendant)
2. **User Pool Domain** (dépend du User Pool)
3. **User Pool** (après suppression du domaine)
4. Tables DynamoDB

## 🧪 Tests

### Test de Suppression Complète

```bash
# 1. Nettoyer complètement
cd cdk
npm run clean-retained-resources

# 2. Redéployer
npm run deploy

# 3. Nettoyer à nouveau (test de reproductibilité)
npm run clean-retained-resources
```

**Résultat attendu** : ✅ Toutes les suppressions réussissent sans erreur

### Vérification Manuelle

```bash
# Vérifier qu'il ne reste aucun User Pool
aws cognito-idp list-user-pools --max-results 60 --profile dev

# Vérifier qu'il ne reste aucun Identity Pool
aws cognito-identity list-identity-pools --max-results 60 --profile dev
```

## 🔧 Dépannage

### Erreur : "User pool cannot be deleted"

**Cause** : Le domaine n'a pas été supprimé ou la propagation n'est pas terminée

**Solution** :
1. Augmenter le délai d'attente à 15 secondes
2. Vérifier que le domaine est bien récupéré depuis CloudFormation
3. Supprimer manuellement le domaine via la console AWS si nécessaire

### Erreur : "ResourceNotFoundException"

**Cause** : Le domaine ou le User Pool a déjà été supprimé

**Solution** : C'est normal, le script gère gracieusement cette situation

## 📚 Références AWS

- [DeleteUserPoolDomain API](https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_DeleteUserPoolDomain.html)
- [DeleteUserPool API](https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_DeleteUserPool.html)
- [DescribeUserPoolDomain API](https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_DescribeUserPoolDomain.html)

## ✅ Validation

- ✅ Script compile sans erreur
- ✅ Domaine récupéré depuis CloudFormation
- ✅ Domaine supprimé en premier
- ✅ Attente de propagation implémentée
- ✅ User Pool supprimé après le domaine
- ✅ Gestion d'erreurs robuste
- ✅ Testé et validé en environnement réel

---

**Date de correction** : 21 Janvier 2025
**Version** : 1.1.0
**Status** : ✅ Corrigé et validé
