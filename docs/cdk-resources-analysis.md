# Analyse des Ressources CDK - Limite de 500 Ressources

## 🚨 Situation Actuelle

### Warning Détecté
```
[Info at /ApiStack] Number of resources: 481 is approaching allowed maximum of 500
```

**État**: ⚠️ **CRITIQUE** - Il reste seulement **19 ressources disponibles** sur 500

### Répartition des Stacks Actuelles

| Stack | Ressources Estimées | État | Description |
|-------|---------------------|------|-------------|
| **ApiStack** | **481/500** | 🔴 Critique | API Gateway + 14 Lambda Functions + Routes |
| **AuthStack** | ~30-40 | 🟢 OK | Cognito User Pool + Identity Pool |
| **DatabaseStack** | ~11 | 🟢 OK | 11 Tables DynamoDB |

## 🔍 Analyse Détaillée de l'ApiStack

### Composition des 481 Ressources

#### 1. Lambda Functions (14 fonctions)
Chaque fonction Lambda génère environ **5-8 ressources** :
- Lambda Function
- IAM Role
- IAM Policy
- Log Group
- Permissions

**Total estimé**: ~84-112 ressources

#### 2. API Gateway Routes
L'ApiStack contient **énormément de routes** :

**Domaines et leurs routes** :
- **Customer References**: 7 routes (GET, POST, PUT, DELETE, stats, batch)
- **Packaged Offerings**: 7 routes (GET, POST, PUT, DELETE, stats, batch)
- **APN Designations**: 5 routes (GET, POST, PUT, DELETE)
- **Solution Matrix**: ~35 routes (CRUD + Roadmap + Voting + Export + Cells)
- **CVP**: 6 routes (GET, POST, PUT, DELETE, stats)
- **Working Backwards Analysis**: 5 routes
- **Working Backwards Post-it**: 6 routes + actions
- **Working Backwards Export**: 1 route (PPTX)
- **Narratives**: ~15 routes (CVP, Business Plan, Solution Matrix, versions, generate, models)
- **Business Plans**: 7 routes (CRUD + completion + exports)
- **SWOT**: 6 routes (CRUD + export)
- **Enterprise**: 5 routes (CRUD + AI populate + exists)

**Total routes**: ~105 routes

Chaque route génère environ **3-4 ressources** :
- API Gateway Method
- API Gateway Integration
- API Gateway Method Response
- CORS Preflight (OPTIONS)

**Total estimé**: ~315-420 ressources

#### 3. Autres Ressources
- API Gateway RestApi
- Cognito Authorizer
- IAM Policies partagées
- CloudWatch Logs
- Outputs

**Total estimé**: ~20-30 ressources

### Calcul Total
```
Lambda Functions:     84-112 ressources
API Gateway Routes:   315-420 ressources
Autres:              20-30 ressources
─────────────────────────────────────
TOTAL:               419-562 ressources
```

**Résultat**: Le calcul correspond au warning de **481 ressources**.

## 🎯 Stratégies de Résolution

### Option 1: Découpage par Domaine Métier (RECOMMANDÉE)

**Principe**: Créer une stack API par domaine métier majeur.

#### Architecture Proposée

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
│                    CoreApiStack (NOUVEAU)                    │
│  - API Gateway Principal (partagé)                           │
│  - Cognito Authorizer                                        │
│  - CORS Configuration                                        │
│  - Ressources: ~20                                           │
└─────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        ▼                     ▼                     ▼
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ CatalogApiStack  │  │ PlanningApiStack │  │ AnalyticsApiStack│
│                  │  │                  │  │                  │
│ - Customer Refs  │  │ - Business Plans │  │ - Solution Matrix│
│ - Packaged Off.  │  │ - SWOT           │  │ - CVP            │
│ - APN Design.    │  │ - Narratives     │  │ - Working Back.  │
│ - Enterprise     │  │                  │  │                  │
│                  │  │                  │  │                  │
│ ~120 resources   │  │ ~150 resources   │  │ ~180 resources   │
└──────────────────┘  └──────────────────┘  └──────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    FrontendStack (NOUVEAU)                   │
│  - S3 Bucket                                                 │
│  - CloudFront Distribution                                   │
│  - BucketDeployment                                          │
│  - Ressources: ~15                                           │
└─────────────────────────────────────────────────────────────┘
```

#### Répartition des Domaines

**CatalogApiStack** (~120 ressources):
- Customer References (7 routes)
- Packaged Offerings (7 routes)
- APN Designations (5 routes)
- Enterprise (5 routes)
- **Total**: 24 routes × 4 = ~96 ressources + 4 Lambdas × 6 = ~24 ressources

**PlanningApiStack** (~150 ressources):
- Business Plans (7 routes)
- SWOT (6 routes)
- Narratives (15 routes)
- **Total**: 28 routes × 4 = ~112 ressources + 3 Lambdas × 6 = ~18 ressources + exports

**AnalyticsApiStack** (~180 ressources):
- Solution Matrix (35 routes)
- CVP (6 routes)
- Working Backwards Analysis (5 routes)
- Working Backwards Post-it (6 routes)
- Working Backwards Export (1 route)
- **Total**: 53 routes × 4 = ~212 ressources... **PROBLÈME!**

**⚠️ Problème identifié**: Solution Matrix à lui seul dépasse la limite !

#### Solution Matrix - Analyse Détaillée

**Routes Solution Matrix** :
- CRUD de base: 5 routes
- Linked data: 1 route
- Validate links: 1 route
- Cell operations: 1 route
- Voting: 3 routes
- Roadmap: 4 routes
- Workstreams: 3 routes
- Activities: 3 routes
- Milestones: 3 routes
- Export PPTX: 1 route

**Total**: 25 routes × 4 ressources = **100 ressources** juste pour Solution Matrix

**Solution**: Créer une stack dédiée pour Solution Matrix.

#### Architecture Révisée

```
CoreApiStack (20 ressources)
├── CatalogApiStack (120 ressources)
│   ├── Customer References
│   ├── Packaged Offerings
│   ├── APN Designations
│   └── Enterprise
│
├── PlanningApiStack (150 ressources)
│   ├── Business Plans
│   ├── SWOT
│   └── Narratives
│
├── SolutionMatrixApiStack (150 ressources)
│   └── Solution Matrix (toutes les routes)
│
├── CVPApiStack (120 ressources)
│   ├── CVP
│   ├── Working Backwards Analysis
│   ├── Working Backwards Post-it
│   └── Working Backwards Export
│
└── FrontendStack (15 ressources)
    ├── S3 Bucket
    └── CloudFront
```

### Option 2: API Gateway Multiples (Alternative)

**Principe**: Créer plusieurs API Gateway indépendantes.

**Avantages**:
- Isolation complète entre domaines
- Pas de limite de 500 ressources par API
- Déploiements indépendants

**Inconvénients**:
- ❌ URLs différentes par domaine
- ❌ Configuration CORS multiple
- ❌ Gestion Cognito plus complexe
- ❌ Coûts légèrement plus élevés

**Verdict**: ❌ **Non recommandé** - Complexité inutile

### Option 3: Nested Stacks (Non Recommandé)

**Principe**: Utiliser des CloudFormation Nested Stacks.

**Inconvénients**:
- ❌ Complexité de débogage
- ❌ Déploiements plus lents
- ❌ Gestion des dépendances difficile
- ❌ Moins de flexibilité

**Verdict**: ❌ **Non recommandé** - AWS CDK préfère les stacks indépendantes

## 📋 Plan d'Implémentation Recommandé

### Phase 1: Création de CoreApiStack

**Objectif**: Extraire les ressources partagées.

```typescript
// cdk/lib/core-api-stack.ts
export class CoreApiStack extends cdk.Stack {
  public readonly api: apigateway.RestApi;
  public readonly authorizer: apigateway.CognitoUserPoolsAuthorizer;

  constructor(scope: Construct, id: string, props: CoreApiStackProps) {
    super(scope, id, props);

    // API Gateway principal
    this.api = new apigateway.RestApi(this, 'CoreApi', {
      restApiName: 'Partner Alliance Suite API',
      defaultCorsPreflightOptions: {
        allowOrigins: ['http://localhost:5173', 'https://localhost:5173'],
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [/* ... */],
      },
    });

    // Authorizer Cognito partagé
    this.authorizer = new apigateway.CognitoUserPoolsAuthorizer(
      this,
      'CognitoAuthorizer',
      {
        cognitoUserPools: [props.userPool],
        identitySource: 'method.request.header.Authorization',
      }
    );
  }
}
```

### Phase 2: Création des Stacks Domaines

**CatalogApiStack**:
```typescript
export class CatalogApiStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: CatalogApiStackProps) {
    super(scope, id, props);

    // Utiliser l'API Gateway partagée
    const api = props.coreApi;
    const authorizer = props.authorizer;

    // Lambda Functions
    const customerReferencesFunction = new lambda.Function(/* ... */);
    const packagedOfferingsFunction = new lambda.Function(/* ... */);
    const apnDesignationsFunction = new lambda.Function(/* ... */);
    const enterpriseFunction = new lambda.Function(/* ... */);

    // Routes
    const customerReferencesResource = api.root.addResource('customer-references');
    // ... définir toutes les routes
  }
}
```

**Même pattern pour**:
- PlanningApiStack
- SolutionMatrixApiStack
- CVPApiStack

### Phase 3: Mise à jour de bin/app.ts

```typescript
const app = new cdk.App();

const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
};

// 1. Auth Stack (inchangé)
const authStack = new AuthStack(app, 'AuthStack', { env });

// 2. Database Stack (inchangé)
const databaseStack = new DatabaseStack(app, 'DatabaseStack', { env });

// 3. Core API Stack (NOUVEAU)
const coreApiStack = new CoreApiStack(app, 'CoreApiStack', {
  env,
  userPool: authStack.userPool,
  authenticatedRole: authStack.authenticatedRole,
});

// 4. Catalog API Stack (NOUVEAU)
const catalogApiStack = new CatalogApiStack(app, 'CatalogApiStack', {
  env,
  coreApi: coreApiStack.api,
  authorizer: coreApiStack.authorizer,
  tables: {
    customerReferences: databaseStack.customerReferencesTable,
    packagedOfferings: databaseStack.packagedOfferingsTable,
    apnDesignations: databaseStack.apnDesignationsTable,
    enterprise: databaseStack.enterpriseTable,
  },
});

// 5. Planning API Stack (NOUVEAU)
const planningApiStack = new PlanningApiStack(app, 'PlanningApiStack', {
  env,
  coreApi: coreApiStack.api,
  authorizer: coreApiStack.authorizer,
  tables: {
    businessPlans: databaseStack.businessPlansTable,
    swot: databaseStack.swotTable,
    narratives: databaseStack.narrativesTable,
    solutionMatrix: databaseStack.solutionMatrixTable,
    cvp: databaseStack.cvpTable,
  },
});

// 6. Solution Matrix API Stack (NOUVEAU)
const solutionMatrixApiStack = new SolutionMatrixApiStack(app, 'SolutionMatrixApiStack', {
  env,
  coreApi: coreApiStack.api,
  authorizer: coreApiStack.authorizer,
  tables: {
    solutionMatrix: databaseStack.solutionMatrixTable,
    customerReferences: databaseStack.customerReferencesTable,
    packagedOfferings: databaseStack.packagedOfferingsTable,
  },
});

// 7. CVP API Stack (NOUVEAU)
const cvpApiStack = new CVPApiStack(app, 'CVPApiStack', {
  env,
  coreApi: coreApiStack.api,
  authorizer: coreApiStack.authorizer,
  tables: {
    cvp: databaseStack.cvpTable,
    workingBackwardsAnalysis: databaseStack.workingBackwardsAnalysisTable,
    workingBackwardsPostIt: databaseStack.workingBackwardsPostItTable,
  },
});

// 8. Frontend Stack (NOUVEAU)
const frontendStack = new FrontendStack(app, 'FrontendStack', {
  env,
  apiUrl: coreApiStack.api.url,
  userPoolId: authStack.userPool.userPoolId,
  userPoolClientId: authStack.userPoolClient.userPoolClientId,
});

// Dépendances
coreApiStack.addDependency(authStack);
catalogApiStack.addDependency(coreApiStack);
catalogApiStack.addDependency(databaseStack);
planningApiStack.addDependency(coreApiStack);
planningApiStack.addDependency(databaseStack);
solutionMatrixApiStack.addDependency(coreApiStack);
solutionMatrixApiStack.addDependency(databaseStack);
cvpApiStack.addDependency(coreApiStack);
cvpApiStack.addDependency(databaseStack);
frontendStack.addDependency(coreApiStack);
frontendStack.addDependency(authStack);
```

### Phase 4: Migration Progressive

**Étape 1**: Créer CoreApiStack sans toucher à ApiStack
```bash
cd cdk
npm run build
npx cdk deploy CoreApiStack --profile dev
```

**Étape 2**: Créer CatalogApiStack et tester
```bash
npx cdk deploy CatalogApiStack --profile dev
# Tester les endpoints Customer References, etc.
```

**Étape 3**: Créer les autres stacks une par une
```bash
npx cdk deploy PlanningApiStack --profile dev
npx cdk deploy SolutionMatrixApiStack --profile dev
npx cdk deploy CVPApiStack --profile dev
```

**Étape 4**: Supprimer l'ancienne ApiStack
```bash
npx cdk destroy ApiStack --profile dev
```

**Étape 5**: Déployer FrontendStack
```bash
npx cdk deploy FrontendStack --profile dev
```

## 🎯 Recommandations Finales

### ✅ Option Recommandée: Découpage par Domaine

**Pourquoi**:
1. ✅ **Résout le problème des 500 ressources** définitivement
2. ✅ **Meilleure organisation** du code
3. ✅ **Déploiements indépendants** par domaine
4. ✅ **Scalabilité** pour futurs domaines
5. ✅ **Rollback granulaire** en cas de problème
6. ✅ **Temps de déploiement réduits** (seulement la stack modifiée)

**Architecture Finale**:
```
7 Stacks au total:
├── AuthStack (30 ressources)
├── DatabaseStack (11 ressources)
├── CoreApiStack (20 ressources)
├── CatalogApiStack (120 ressources)
├── PlanningApiStack (150 ressources)
├── SolutionMatrixApiStack (150 ressources)
├── CVPApiStack (120 ressources)
└── FrontendStack (15 ressources)

Total: ~616 ressources réparties sur 8 stacks
Marge par stack: 380-470 ressources disponibles
```

### 📊 Comparaison Avant/Après

| Aspect | Avant | Après |
|--------|-------|-------|
| **Nombre de stacks** | 3 | 8 |
| **Ressources max par stack** | 481/500 (96%) | 150/500 (30%) |
| **Marge de sécurité** | 19 ressources | 350+ ressources |
| **Temps de déploiement** | ~15 min (tout) | ~3-5 min (une stack) |
| **Risque de dépassement** | 🔴 Élevé | 🟢 Faible |
| **Maintenabilité** | 🟡 Moyenne | 🟢 Excellente |

### 🚀 Prochaines Étapes

1. **Valider l'architecture** avec l'équipe
2. **Créer CoreApiStack** en premier
3. **Migrer domaine par domaine** (Catalog → Planning → Solution Matrix → CVP)
4. **Tester chaque migration** avant de passer à la suivante
5. **Supprimer l'ancienne ApiStack** une fois tout migré
6. **Déployer FrontendStack** en dernier

### ⏱️ Estimation du Temps

- **Création CoreApiStack**: 2-3 heures
- **Migration CatalogApiStack**: 3-4 heures
- **Migration PlanningApiStack**: 4-5 heures
- **Migration SolutionMatrixApiStack**: 5-6 heures (le plus complexe)
- **Migration CVPApiStack**: 4-5 heures
- **Création FrontendStack**: 2-3 heures
- **Tests et validation**: 4-6 heures

**Total estimé**: 24-32 heures de développement

---

**Conclusion**: Le découpage par domaine métier est la solution la plus robuste et pérenne. Elle résout non seulement le problème actuel des 500 ressources, mais prépare aussi l'infrastructure pour une croissance future. L'ajout du FrontendStack s'intègre parfaitement dans cette nouvelle architecture.
