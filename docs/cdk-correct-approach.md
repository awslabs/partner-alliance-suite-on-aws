# Solution Correcte : Une Seule API Gateway avec Stacks Séparées

## 🎯 Problème Identifié

L'approche précédente était **incorrecte** car :
- ❌ Toutes les ressources API Gateway (routes, méthodes, intégrations) sont créées dans la stack où l'API est définie
- ❌ Même en créant les routes depuis d'autres stacks, elles comptent dans CoreApiStack
- ❌ Résultat : CoreApiStack a 436 ressources (proche de la limite de 500)

## ✅ Solution Recommandée par AWS

Selon la documentation AWS CloudFormation, il existe **deux approches** pour gérer la limite de 500 ressources :

### Option 1 : Nested Stacks (Complexe)
- Utiliser `AWS::CloudFormation::Stack` pour créer des stacks imbriquées
- ❌ Plus complexe à gérer
- ❌ Déploiements plus lents
- ❌ Debugging difficile

### Option 2 : Stacks Indépendantes avec Ressources Partagées (RECOMMANDÉE)
- **Garder UNE SEULE API Gateway** dans une stack
- **Créer les Lambda Functions** dans des stacks séparées
- **Référencer l'API** depuis les stacks de Lambda
- ✅ Simple et efficace
- ✅ Déploiements rapides
- ✅ Facile à maintenir

## 🏗️ Architecture Correcte

```
┌─────────────────────────────────────────────────────────────┐
│                        AuthStack                             │
│  - Cognito User Pool                                         │
│  - Identity Pool                                             │
│  - IAM Roles                                                 │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      DatabaseStack                           │
│  - 11 Tables DynamoDB                                        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                        ApiStack                              │
│  - UNE SEULE API Gateway                                     │
│  - Cognito Authorizer                                        │
│  - TOUTES les routes API Gateway                            │
│  - TOUTES les intégrations Lambda                           │
│  - ~450 ressources (routes + méthodes + intégrations)       │
└─────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        ▼                     ▼                     ▼
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ CatalogLambdas   │  │ PlanningLambdas  │  │ AnalyticsLambdas │
│                  │  │                  │  │                  │
│ - 4 Lambdas      │  │ - 4 Lambdas      │  │ - 6 Lambdas      │
│ - IAM Roles      │  │ - IAM Roles      │  │ - IAM Roles      │
│ - Log Groups     │  │ - Log Groups     │  │ - Log Groups     │
│                  │  │                  │  │                  │
│ ~40 resources    │  │ ~50 resources    │  │ ~70 resources    │
└──────────────────┘  └──────────────────┘  └──────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    FrontendStack                             │
│  - S3 Bucket                                                 │
│  - CloudFront Distribution                                   │
│  - ~15 resources                                             │
└─────────────────────────────────────────────────────────────┘
```

## 📝 Implémentation Correcte

### 1. ApiStack (Garde TOUT l'API Gateway)

```typescript
export class ApiStack extends cdk.Stack {
  public readonly api: apigateway.RestApi;
  public readonly authorizer: apigateway.CognitoUserPoolsAuthorizer;
  
  // Références aux Lambda Functions (passées en props)
  private catalogLambdas: CatalogLambdasStackProps;
  private planningLambdas: PlanningLambdasStackProps;
  private analyticsLambdas: AnalyticsLambdasStackProps;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    // API Gateway
    this.api = new apigateway.RestApi(this, 'Api', {
      restApiName: 'Partner Alliance Suite API',
      // ... configuration CORS, etc.
    });

    // Authorizer
    this.authorizer = new apigateway.CognitoUserPoolsAuthorizer(/* ... */);

    // TOUTES les routes sont définies ICI
    this.createCustomerReferencesRoutes(props.catalogLambdas.customerReferencesFunction);
    this.createPackagedOfferingsRoutes(props.catalogLambdas.packagedOfferingsFunction);
    this.createBusinessPlansRoutes(props.planningLambdas.businessPlansFunction);
    // ... etc.
  }

  private createCustomerReferencesRoutes(lambdaFunction: lambda.IFunction) {
    const resource = this.api.root.addResource('customer-references');
    const integration = new apigateway.LambdaIntegration(lambdaFunction);
    
    resource.addMethod('GET', integration, {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
    // ... autres méthodes
  }
}
```

### 2. CatalogLambdasStack (Seulement les Lambdas)

```typescript
export class CatalogLambdasStack extends cdk.Stack {
  public readonly customerReferencesFunction: lambda.Function;
  public readonly packagedOfferingsFunction: lambda.Function;
  public readonly apnDesignationsFunction: lambda.Function;
  public readonly enterpriseFunction: lambda.Function;

  constructor(scope: Construct, id: string, props: CatalogLambdasStackProps) {
    super(scope, id, props);

    // Seulement les Lambda Functions
    this.customerReferencesFunction = new lambda.Function(this, 'CustomerReferencesFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/customer-references/handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'customer-references',
      environment: {
        CUSTOMER_REFERENCES_TABLE_NAME: props.tables.customerReferences.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
    });

    // Permissions DynamoDB
    props.tables.customerReferences.grantReadWriteData(this.customerReferencesFunction);

    // ... autres Lambda Functions
  }
}
```

### 3. bin/app.ts (Ordre de Création)

```typescript
const app = new cdk.App();

const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
};

// 1. Auth Stack
const authStack = new AuthStack(app, 'AuthStack', { env });

// 2. Database Stack
const databaseStack = new DatabaseStack(app, 'DatabaseStack', { env });

// 3. Lambda Stacks (créées AVANT ApiStack)
const catalogLambdasStack = new CatalogLambdasStack(app, 'CatalogLambdasStack', {
  env,
  tables: {
    customerReferences: databaseStack.customerReferencesTable,
    packagedOfferings: databaseStack.packagedOfferingsTable,
    apnDesignations: databaseStack.apnDesignationsTable,
    enterprise: databaseStack.enterpriseTable,
  },
});

const planningLambdasStack = new PlanningLambdasStack(app, 'PlanningLambdasStack', {
  env,
  tables: {
    businessPlans: databaseStack.businessPlansTable,
    swot: databaseStack.swotTable,
    narratives: databaseStack.narrativesTable,
    solutionMatrix: databaseStack.solutionMatrixTable,
    cvp: databaseStack.cvpTable,
  },
});

const analyticsLambdasStack = new AnalyticsLambdasStack(app, 'AnalyticsLambdasStack', {
  env,
  tables: {
    solutionMatrix: databaseStack.solutionMatrixTable,
    cvp: databaseStack.cvpTable,
    workingBackwardsAnalysis: databaseStack.workingBackwardsAnalysisTable,
    workingBackwardsPostIt: databaseStack.workingBackwardsPostItTable,
    customerReferences: databaseStack.customerReferencesTable,
    packagedOfferings: databaseStack.packagedOfferingsTable,
  },
});

// 4. API Stack (créée APRÈS les Lambdas)
const apiStack = new ApiStack(app, 'ApiStack', {
  env,
  userPool: authStack.userPool,
  catalogLambdas: {
    customerReferencesFunction: catalogLambdasStack.customerReferencesFunction,
    packagedOfferingsFunction: catalogLambdasStack.packagedOfferingsFunction,
    apnDesignationsFunction: catalogLambdasStack.apnDesignationsFunction,
    enterpriseFunction: catalogLambdasStack.enterpriseFunction,
  },
  planningLambdas: {
    businessPlansFunction: planningLambdasStack.businessPlansFunction,
    swotFunction: planningLambdasStack.swotFunction,
    swotExportFunction: planningLambdasStack.swotExportFunction,
    narrativesFunction: planningLambdasStack.narrativesFunction,
  },
  analyticsLambdas: {
    solutionMatrixFunction: analyticsLambdasStack.solutionMatrixFunction,
    solutionMatrixVotingFunction: analyticsLambdasStack.solutionMatrixVotingFunction,
    cvpFunction: analyticsLambdasStack.cvpFunction,
    workingBackwardsAnalysisFunction: analyticsLambdasStack.workingBackwardsAnalysisFunction,
    workingBackwardsPostItFunction: analyticsLambdasStack.workingBackwardsPostItFunction,
    workingBackwardsExportFunction: analyticsLambdasStack.workingBackwardsExportFunction,
  },
});

// 5. Frontend Stack
const frontendStack = new FrontendStack(app, 'FrontendStack', {
  env,
  apiUrl: apiStack.api.url,
  userPoolId: authStack.userPool.userPoolId,
  userPoolClientId: authStack.userPoolClient.userPoolClientId,
  cognitoDomain: `https://${authStack.userPool.userPoolProviderName}`,
  identityPoolId: authStack.identityPool.ref,
});

// Dépendances gérées automatiquement par CDK
```

## 📊 Répartition des Ressources

| Stack | Ressources | Description |
|-------|------------|-------------|
| **AuthStack** | ~30 | Cognito User Pool + Identity Pool |
| **DatabaseStack** | ~11 | 11 Tables DynamoDB |
| **CatalogLambdasStack** | ~40 | 4 Lambdas + IAM + Logs |
| **PlanningLambdasStack** | ~50 | 4 Lambdas + IAM + Logs |
| **AnalyticsLambdasStack** | ~70 | 6 Lambdas + IAM + Logs |
| **ApiStack** | ~450 | API Gateway + Routes + Intégrations |
| **FrontendStack** | ~15 | S3 + CloudFront |
| **TOTAL** | ~666 | Réparti sur 7 stacks |

**Résultat** : Aucune stack ne dépasse 450 ressources (marge de 50 ressources)

## ✅ Avantages de cette Approche

1. **Une seule API Gateway** : Pas de complexité avec plusieurs APIs
2. **URL unique** : Tous les endpoints sur la même URL
3. **CORS simplifié** : Configuration CORS centralisée
4. **Déploiement granulaire** : Modifier une Lambda sans redéployer l'API
5. **Pas de dépendances cycliques** : Les Lambdas sont créées avant l'API
6. **Déploiement parallèle** : Les 3 stacks de Lambdas peuvent se déployer en parallèle

## 🚀 Déploiement

### Déploiement Initial (Séquentiel)
```bash
cd cdk
npm run build

# Niveau 1
npx cdk deploy AuthStack DatabaseStack --concurrency 2 --profile dev

# Niveau 2 (Lambdas en parallèle)
npx cdk deploy \
  CatalogLambdasStack \
  PlanningLambdasStack \
  AnalyticsLambdasStack \
  --concurrency 3 \
  --profile dev

# Niveau 3
npx cdk deploy ApiStack --profile dev

# Niveau 4
npx cdk deploy FrontendStack --profile dev
```

### Déploiement Incrémental

**Modifier une Lambda** :
```bash
npx cdk deploy CatalogLambdasStack --profile dev
# L'API n'est pas redéployée !
```

**Modifier une route API** :
```bash
npx cdk deploy ApiStack --profile dev
# Les Lambdas ne sont pas redéployées !
```

## 🎯 Prochaines Étapes

1. **Supprimer les stacks incorrectes** créées précédemment
2. **Créer les 3 stacks de Lambdas** (Catalog, Planning, Analytics)
3. **Modifier ApiStack** pour référencer les Lambdas
4. **Tester le déploiement**
5. **Ajouter FrontendStack**

---

**Conclusion** : Cette approche est la solution standard AWS pour gérer la limite de 500 ressources tout en gardant une architecture simple avec une seule API Gateway.
