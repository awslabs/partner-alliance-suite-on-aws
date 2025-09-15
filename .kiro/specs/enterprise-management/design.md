# Document de Design - Entreprise

## Vue d'Ensemble

Le domaine Entreprise introduit une nouvelle entité centrale dans l'application Partner Alliance Suite on AWS. Cette fonctionnalité permet à l'utilisateur de configurer les informations de son entreprise qui seront utilisées comme contexte dans toutes les autres fonctionnalités (Business Plans, CVP, Solution Matrix, etc.). Le système inclut une intégration avec AWS Bedrock pour le pré-peuplement automatique des informations d'entreprise.

## Architecture

### Architecture Générale

```
Frontend (SvelteKit)
├── Pages
│   ├── /enterprise (Page principale)
│   └── /enterprise/edit (Mode édition)
├── Components
│   ├── EnterpriseForm.svelte
│   ├── EnterpriseDetails.svelte
│   └── AIPopulateButton.svelte
├── Services
│   ├── enterprise.service.ts
│   └── enterprise-ai.service.ts
└── Types
    └── enterprise.types.ts

Backend (AWS CDK)
├── Domain: enterprise
│   ├── handler.ts (handler principal)
│   ├── services/
│   │   ├── enterprise.service.ts
│   │   └── enterprise-ai.service.ts
│   └── types/
│       └── enterprise.types.ts
├── Infrastructure
│   ├── DynamoDB Table: Enterprise
│   └── Lambda Function (unique)
└── API Gateway Routes
    ├── GET /enterprise
    ├── PUT /enterprise
    └── POST /enterprise/ai-populate
```

### Flux de Données

1. **Configuration Initiale**
   - L'utilisateur accède à "Mon Entreprise"
   - Si aucune entreprise n'est configurée → Affichage du formulaire de création
   - Si une entreprise existe → Affichage des détails avec option de modification

2. **Pré-peuplement IA**
   - L'utilisateur saisit le nom de l'entreprise
   - Clic sur "Pré-peupler avec l'IA"
   - Appel à AWS Bedrock via Lambda
   - Retour des informations structurées
   - Pré-remplissage des champs avec indication visuelle

3. **Intégration avec Autres Fonctionnalités**
   - Vérification de l'existence de l'entreprise avant création d'analyses
   - Redirection forcée vers configuration si nécessaire
   - Utilisation automatique des informations d'entreprise dans les contextes

## Composants et Interfaces

### Backend Components

#### 1. Modèle de Données

```typescript
// Types partagés (shared-types.ts)
export interface Enterprise extends BaseEntity {
  name: string;                    // Nom de l'entreprise (obligatoire)
  sector?: string;                 // Secteur d'activité
  size?: EnterpriseSize;          // Taille de l'entreprise
  revenue?: number;               // Chiffre d'affaires
  revenueCurrency?: string;       // Devise du CA
  employeeCount?: number;         // Nombre d'employés
  headquarters?: string;          // Siège social
  website?: string;               // Site web
  description?: string;           // Description
  isAIGenerated?: boolean;        // Indique si créé avec l'IA
  aiGeneratedFields?: string[];   // Champs générés par l'IA
}

export type EnterpriseSize = 'TPE' | 'PME' | 'ETI' | 'Grande Entreprise';

export interface CreateEnterpriseRequest {
  name: string;
  sector?: string;
  size?: EnterpriseSize;
  revenue?: number;
  revenueCurrency?: string;
  employeeCount?: number;
  headquarters?: string;
  website?: string;
  description?: string;
}

export interface UpdateEnterpriseRequest extends Partial<CreateEnterpriseRequest> {
  // Tous les champs sont optionnels pour la mise à jour
}

export interface AIPopulateRequest {
  companyName: string;
}

export interface AIPopulateResponse {
  success: boolean;
  data?: {
    sector?: string;
    size?: EnterpriseSize;
    description?: string;
    website?: string;
    estimatedRevenue?: number;
    estimatedEmployees?: number;
  };
  error?: string;
  fieldsPopulated?: string[];
}
```

#### 2. Services Backend

**EnterpriseService**
```typescript
export class EnterpriseService {
  private repository: Repository<Enterprise>;

  async getEnterprise(userId: string): Promise<Enterprise | null>
  async createOrUpdateEnterprise(data: CreateEnterpriseRequest | UpdateEnterpriseRequest, userId: string): Promise<Enterprise>
  async resetEnterprise(userId: string): Promise<void>
  async checkEnterpriseExists(userId: string): Promise<boolean>
}
```

**EnterpriseAIService**
```typescript
export class EnterpriseAIService {
  async populateEnterpriseData(companyName: string): Promise<AIPopulateResponse>
  private buildPrompt(companyName: string): string
  private parseAIResponse(response: string): AIPopulateResponse['data']
  private validateAIData(data: any): boolean
}
```

#### 3. Handler Principal

**handler.ts** - Handler unique qui gère toutes les routes du domaine Enterprise :

Routes supportées :
- `GET /enterprise` - Récupère l'entreprise configurée pour l'utilisateur
- `PUT /enterprise` - Crée ou met à jour l'entreprise de l'utilisateur  
- `POST /enterprise/ai-populate` - Appelle AWS Bedrock pour pré-peupler les données

Pattern de routage :
```typescript
export const handler = withErrorHandling(async (event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> => {
  const method = getHttpMethod(event);
  const path = event.path;
  
  // Gestion CORS
  if (method === 'OPTIONS') {
    return corsResponse();
  }
  
  // Routes principales
  if (path === '/enterprise') {
    switch (method) {
      case 'GET': return await getEnterprise(event, context);
      case 'PUT': return await updateEnterprise(event, context);
      default: return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  if (path === '/enterprise/ai-populate') {
    switch (method) {
      case 'POST': return await aiPopulateEnterprise(event, context);
      default: return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  return methodNotAllowedResponse(method!, context.awsRequestId);
});
```

### Frontend Components

#### 1. Pages

**EnterpriseMainPage.svelte** (`/enterprise`)
```svelte
<script>
  // Logique de détection : formulaire ou détails
  // Gestion des états de chargement
  // Navigation entre modes
</script>

<!-- Affichage conditionnel -->
{#if !enterprise}
  <EnterpriseForm bind:enterprise />
{:else}
  <EnterpriseDetails {enterprise} on:edit={handleEdit} />
{/if}
```

**EnterpriseEditPage.svelte** (`/enterprise/edit`)
```svelte
<script>
  // Mode édition dédié
  // Pré-remplissage des champs existants
  // Sauvegarde et retour
</script>

<EnterpriseForm {enterprise} mode="edit" />
```

#### 2. Composants

**EnterpriseForm.svelte**
```svelte
<script>
  export let enterprise = null;
  export let mode = 'create'; // 'create' | 'edit'
  
  // Gestion du formulaire
  // Intégration du pré-peuplement IA
  // Validation côté client
</script>

<form on:submit={handleSubmit}>
  <!-- Champs du formulaire -->
  <AIPopulateButton {companyName} on:populate={handleAIPopulate} />
</form>
```

**EnterpriseDetails.svelte**
```svelte
<script>
  export let enterprise;
  
  // Affichage des informations
  // Actions (modifier, réinitialiser)
</script>

<div class="enterprise-details">
  <!-- Affichage structuré des informations -->
</div>
```

**AIPopulateButton.svelte**
```svelte
<script>
  export let companyName;
  let loading = false;
  
  async function handlePopulate() {
    // Appel au service IA
    // Dispatch des résultats
  }
</script>

<button on:click={handlePopulate} disabled={!companyName || loading}>
  {#if loading}
    <LoadingSpinner />
  {/if}
  Pré-peupler avec l'IA
</button>
```

#### 3. Services Frontend

**EnterpriseService**
```typescript
export class EnterpriseService {
  async getEnterprise(): Promise<Enterprise | null>
  async saveEnterprise(data: CreateEnterpriseRequest | UpdateEnterpriseRequest): Promise<Enterprise>
  async resetEnterprise(): Promise<void>
  async checkEnterpriseExists(): Promise<boolean>
}
```

**EnterpriseAIService**
```typescript
export class EnterpriseAIService {
  async populateEnterpriseData(companyName: string): Promise<AIPopulateResponse>
}
```

## Modèles de Données

### Table DynamoDB: Enterprise

```typescript
// Structure de la table
{
  PK: "USER#{userId}",           // Partition Key
  SK: "ENTERPRISE",              // Sort Key (fixe)
  GSI1PK: "ENTERPRISE",          // Pour requêtes globales si nécessaire
  GSI1SK: "USER#{userId}",       // Pour requêtes globales si nécessaire
  
  // Données de l'entreprise
  id: string,                    // UUID de l'entreprise
  name: string,
  sector?: string,
  size?: EnterpriseSize,
  revenue?: number,
  revenueCurrency?: string,
  employeeCount?: number,
  headquarters?: string,
  website?: string,
  description?: string,
  
  // Métadonnées
  createdAt: string,
  updatedAt: string,
  createdBy: string,
  updatedBy: string,
  isAIGenerated?: boolean,
  aiGeneratedFields?: string[],
  
  // Type pour les requêtes
  entityType: "ENTERPRISE"
}
```

### Indexes

- **Primary Key**: `PK` (USER#{userId}) + `SK` (ENTERPRISE)
- **GSI1**: `GSI1PK` (ENTERPRISE) + `GSI1SK` (USER#{userId}) - Pour requêtes administratives si nécessaire

### Contraintes

- Une seule entreprise par utilisateur
- Le nom est obligatoire
- Les autres champs sont optionnels
- Validation des formats (URL, email si ajouté plus tard)

## Gestion des Erreurs

### Backend

```typescript
// Erreurs spécifiques au domaine
export class EnterpriseNotFoundError extends Error {
  constructor(userId: string) {
    super(`No enterprise configured for user ${userId}`);
    this.name = 'EnterpriseNotFoundError';
  }
}

export class AIServiceError extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(`AI service error: ${message}`);
    this.name = 'AIServiceError';
  }
}

export class EnterpriseValidationError extends Error {
  constructor(field: string, message: string) {
    super(`Validation error for field '${field}': ${message}`);
    this.name = 'EnterpriseValidationError';
  }
}
```

### Frontend

```typescript
// Gestion des erreurs côté client
export class EnterpriseError extends Error {
  constructor(message: string, public readonly code?: string) {
    super(message);
    this.name = 'EnterpriseError';
  }
}

// Types d'erreurs
export const ERROR_CODES = {
  ENTERPRISE_NOT_FOUND: 'ENTERPRISE_NOT_FOUND',
  AI_SERVICE_UNAVAILABLE: 'AI_SERVICE_UNAVAILABLE',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR'
} as const;
```

## Stratégie de Test

### Tests Backend

```typescript
// Tests unitaires pour EnterpriseService
describe('EnterpriseService', () => {
  describe('getEnterprise', () => {
    it('should return null when no enterprise exists')
    it('should return enterprise when it exists')
  })
  
  describe('createOrUpdateEnterprise', () => {
    it('should create new enterprise')
    it('should update existing enterprise')
    it('should validate required fields')
  })
})

// Tests unitaires pour EnterpriseAIService
describe('EnterpriseAIService', () => {
  describe('populateEnterpriseData', () => {
    it('should return structured data for valid company')
    it('should handle AI service errors gracefully')
    it('should validate AI response format')
  })
})

// Tests d'intégration
describe('Enterprise Handlers', () => {
  it('should handle complete enterprise lifecycle')
  it('should integrate with AI service correctly')
})
```

### Tests Frontend

```typescript
// Tests des composants
describe('EnterpriseForm', () => {
  it('should render create form when no enterprise')
  it('should render edit form with existing data')
  it('should handle AI populate functionality')
  it('should validate form data')
})

describe('EnterpriseService', () => {
  it('should fetch enterprise data')
  it('should save enterprise data')
  it('should handle API errors')
})
```

## Intégration avec AWS Bedrock

### Prompt Engineering

```typescript
const ENTERPRISE_PROMPT = `
Tu es un assistant spécialisé dans la recherche d'informations d'entreprises.
Recherche des informations factuelles et récentes sur l'entreprise suivante : "{companyName}"

Retourne UNIQUEMENT un objet JSON avec les champs suivants (tous optionnels) :
{
  "sector": "secteur d'activité principal",
  "size": "TPE|PME|ETI|Grande Entreprise",
  "description": "description factuelle de l'entreprise (max 500 caractères)",
  "website": "site web officiel si trouvé",
  "estimatedRevenue": nombre_en_euros_si_disponible,
  "estimatedEmployees": nombre_employes_si_disponible
}

Règles importantes :
- Si tu ne trouves pas d'information fiable, omets le champ
- La description doit être factuelle et professionnelle
- Le secteur doit être en français
- Les montants en euros si possible
- Retourne UNIQUEMENT le JSON, aucun autre texte
`;
```

### Configuration Bedrock

```typescript
const BEDROCK_CONFIG = {
  modelId: 'anthropic.claude-3-haiku-20240307-v1:0', // Modèle rapide pour cette tâche
  maxTokens: 1000,
  temperature: 0.1, // Faible pour des réponses factuelles
  topP: 0.9
};
```

## Sécurité

### Validation des Données

```typescript
// Validation côté backend
export const EnterpriseValidation = {
  name: { min: 2, max: 200, required: true },
  sector: { max: 100 },
  website: { pattern: /^https?:\/\/.+/ },
  description: { max: 1000 },
  revenue: { min: 0, max: 999999999999 }, // 999 milliards max
  employeeCount: { min: 1, max: 10000000 } // 10 millions max
} as const;
```

### Sécurisation des Appels IA

```typescript
// Nettoyage des entrées pour l'IA
function sanitizeCompanyName(name: string): string {
  return name
    .trim()
    .replace(/[<>\"']/g, '') // Supprimer caractères dangereux
    .substring(0, 200); // Limiter la longueur
}

// Validation des réponses IA
function validateAIResponse(data: any): boolean {
  // Vérifier que la réponse est un objet JSON valide
  // Valider les types de champs
  // Nettoyer les données potentiellement dangereuses
  return true;
}
```

## Performance

### Optimisations Backend

- **Cache**: Mise en cache des réponses IA pour éviter les appels répétés
- **Validation**: Validation côté client ET serveur
- **Compression**: Compression des réponses API

### Optimisations Frontend

- **Lazy Loading**: Chargement différé des composants non critiques
- **Debouncing**: Limitation des appels IA pendant la saisie
- **State Management**: Gestion efficace de l'état de l'entreprise

## Déploiement et Configuration

### Variables d'Environnement

```typescript
// Backend
ENTERPRISE_TABLE_NAME=aws-partner-alliance-suite-enterprise
BEDROCK_MODEL_ID=anthropic.claude-3-haiku-20240307-v1:0
BEDROCK_REGION=us-east-1

// Frontend
VITE_API_BASE_URL=https://api.example.com
```

### Infrastructure CDK

```typescript
// Table DynamoDB - Réutilise la table existante ou crée une nouvelle table
const enterpriseTable = new Table(this, 'EnterpriseTable', {
  partitionKey: { name: 'PK', type: AttributeType.STRING },
  sortKey: { name: 'SK', type: AttributeType.STRING },
  billingMode: BillingMode.PAY_PER_REQUEST,
  pointInTimeRecovery: true,
  removalPolicy: RemovalPolicy.RETAIN
});

// Lambda Function unique pour le domaine Enterprise
const enterpriseHandler = new Function(this, 'EnterpriseHandler', {
  runtime: Runtime.NODEJS_18_X,
  handler: 'handler.handler',
  code: Code.fromAsset('dist/domains/enterprise'),
  environment: {
    ENTERPRISE_TABLE_NAME: enterpriseTable.tableName,
    BEDROCK_MODEL_ID: 'anthropic.claude-3-haiku-20240307-v1:0'
  }
});

// Permissions DynamoDB
enterpriseTable.grantReadWriteData(enterpriseHandler);

// Permissions Bedrock pour l'IA
enterpriseHandler.addToRolePolicy(new PolicyStatement({
  effect: Effect.ALLOW,
  actions: ['bedrock:InvokeModel'],
  resources: ['*']
}));

// Routes API Gateway
const enterpriseResource = api.root.addResource('enterprise');
enterpriseResource.addMethod('GET', new LambdaIntegration(enterpriseHandler));
enterpriseResource.addMethod('PUT', new LambdaIntegration(enterpriseHandler));

const aiPopulateResource = enterpriseResource.addResource('ai-populate');
aiPopulateResource.addMethod('POST', new LambdaIntegration(enterpriseHandler));
```

Cette architecture garantit une solution robuste, sécurisée et performante pour la gestion de l'entreprise unique dans l'application.