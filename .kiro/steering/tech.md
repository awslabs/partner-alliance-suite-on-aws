# Technology Stack

## Architecture

**Monorepo Structure**: Full-stack application with separate frontend and backend (CDK) packages managed from a unified root.

### Narrative Generation Architecture (Modular)

**Pattern**: Factory + Strategy pattern pour la génération de narratives
**Structure**:
```
cdk/src/domains/narratives/services/
├── generators/                          # Générateurs spécialisés
│   ├── base-narrative-generator.ts      # Classe abstraite de base
│   ├── business-plan-generator.ts       # Générateur Business Plan
│   ├── cvp-generator.ts                 # Générateur CVP
│   ├── solution-matrix-generator.ts     # Générateur Solution Matrix
│   └── index.ts                         # Exports centralisés
├── narrative-generator-factory.ts       # Factory pour créer les générateurs
└── narrative-generation-refactored.service.ts  # Service principal refactorisé
```

**Avantages**:
- **Extensibilité**: Ajout facile de nouveaux types de narratives
- **Maintenabilité**: Code modulaire, chaque générateur est indépendant
- **Testabilité**: Tests isolés par type de narrative
- **Réutilisabilité**: Logique commune dans la classe de base

## Frontend Stack

- **Framework**: SvelteKit 2.x with Svelte 5.x
- **Language**: TypeScript 5.x
- **Build Tool**: Vite 6.x
- **Styling**: Tailwind CSS 4.x with DaisyUI components
- **Testing**: Vitest with Testing Library
- **Deployment**: Static adapter for client-side rendering (CSR)

### Frontend Dependencies
- **Icons**: Bootstrap Icons 1.x for consistent iconography
- **AWS SDK**: Cognito Identity, credential providers
- **HTTP Client**: Axios
- **Authentication**: OIDC Client TS
- **Document Processing**: Marked (Markdown), DOMPurify, DOCX
- **Date Handling**: date-fns
- **Validation**: Zod schemas

## Backend Stack

- **Infrastructure**: AWS CDK 2.x
- **Runtime**: Node.js with TypeScript 4.9.x
- **Language**: TypeScript (CommonJS modules)
- **Testing**: Jest with ts-jest
- **Build**: TypeScript compiler with separate lambda compilation

### AWS Services
- **Compute**: Lambda functions
- **Database**: DynamoDB
- **Authentication**: Cognito Identity Provider
- **AI/ML**: Bedrock Runtime for AI features
- **Infrastructure**: CloudFormation via CDK

### Backend Dependencies
- **AWS SDK**: Comprehensive AWS service clients
- **Document Generation**: PptxGenJS for presentations
- **HTTP Client**: Axios, node-fetch
- **Utilities**: UUID generation

## Common Commands

### Root Level
```bash
# Console log management
npm run console:check          # Check all console logs
npm run console:clean          # Remove all console logs
npm run console:check:frontend # Check frontend only
npm run console:check:backend  # Check backend only
```

### Frontend Development
```bash
cd frontend
npm run dev                    # Start development server
npm run build                  # Production build
npm run preview                # Preview production build
npm run test                   # Run tests
npm run test:watch             # Watch mode testing
npm run test:coverage          # Coverage report
npm run check                  # Type checking
```

### Backend/CDK Development
```bash
cd cdk
npm run build                  # Build both CDK and Lambda
npm run build:cdk              # Build CDK only
npm run build:lambda           # Build Lambda functions only
npm run test                   # Run Jest tests
npm run test:coverage          # Coverage report
npm run watch                  # Watch mode compilation

# Testing with filters (use npx jest directly, not npm test)
npx jest --testNamePattern="pattern"           # Filter by test name
npx jest --testPathPattern="path"              # Filter by file path
npx jest test/domains/shared                   # Run specific directory
npx jest --verbose                             # Verbose output
npx jest --silent=false                        # Show console logs

# AWS Deployment
npm run deploy                 # Deploy all stacks
npm run deploy:hot             # Deploy with hotswap
npm run destroy                # Destroy all stacks

# Data Management
npm run clean-tables-content   # Clean DynamoDB tables
npm run generate-demo-content  # Generate demo data
npm run check-tables-status    # Check table status
```

## Build Configuration

### TypeScript Configurations
- **CDK**: CommonJS modules, ES2020 target, strict mode
- **Lambda**: Separate compilation with `tsconfig.lambda.json`
- **Frontend**: ES modules, modern target, SvelteKit integration

### Key Build Features
- **Separate Lambda Compilation**: Optimized builds for AWS Lambda
- **Static Site Generation**: Frontend builds to static files
- **Hot Reloading**: Development servers with instant updates
- **Type Safety**: Strict TypeScript across all packages

## Development Workflow

1. **Local Development**: Use `npm run dev` in frontend, `npm run watch` in CDK
2. **Testing**: Run tests in both packages before commits
3. **Building**: Use `npm run build` to verify production builds
4. **Deployment**: Use CDK deploy commands with appropriate AWS profiles
5. **Console Management**: Regular cleanup of console logs using root scripts

## Development Server Restrictions

### ❌ NEVER Execute Development Server Commands
- **NEVER run** `npm run dev` or any development server commands automatically
- **NEVER execute** `cd frontend && npm run dev` or similar commands
- **User will start** development servers manually when needed
- **Focus on code changes** and file modifications only

### ✅ CORRECT Approach for Development
- **Make code changes** and file modifications as requested
- **Run tests** and build commands when appropriate
- **Let the user** start and manage development servers manually
- **Mention** when the user should start the dev server if relevant

## File Management Best Practices

### ❌ AVOID Creating Temporary/Simplified Versions
- **Never create** files like `simple-test.test.ts`, `test-simple.ts`, or `*-temp.ts`
- **Never create** simplified versions of existing files for debugging
- **Always work directly** on the original files to avoid confusion

### ✅ CORRECT Debugging Approach
- **Isolate the problem** by commenting out parts of the original file
- **Use focused test patterns** with Jest: `npx jest --testNamePattern="specific test"`
- **Fix issues in place** rather than creating new files
- **Clean up immediately** any temporary files if absolutely necessary

### File Cleanup Rules
- **Before finishing any task**: Remove ALL temporary files created during debugging
- **Use descriptive names**: If temporary files are absolutely necessary, use clear prefixes like `DEBUG_` and delete them immediately
- **One source of truth**: Each test suite should have exactly one file, no duplicates

## Testing Guidelines

### AWS SDK v3 Test Patterns
When writing tests for AWS SDK v3 services, use the correct assertion patterns:

```typescript
// ✅ CORRECT - AWS SDK v3 structure
expect(mockSend).toHaveBeenCalledWith(
  expect.objectContaining({
    input: {
      TableName: 'TestTable',
      Key: { id: 'test-id' }
    }
  })
);

// ❌ INCORRECT - Old AWS SDK v2 pattern
expect(mockSend).toHaveBeenCalledWith(
  expect.objectContaining({
    name: 'GetCommand',
    params: {
      TableName: 'TestTable',
      Key: { id: 'test-id' }
    }
  })
);
```

### Jest Configuration
- **Crypto Module**: Polyfills are configured for Node.js native modules
- **AWS SDK Mocking**: Use proper command structure in test assertions
- **PptxGenJS**: Requires `--experimental-vm-modules` for dynamic imports

### Test Filtering Best Practices
```bash
# ❌ INCORRECT - npm test doesn't pass Jest parameters properly
npm test -- --testNamePattern="pattern"

# ✅ CORRECT - Use npx jest directly for filtering
npx jest --testNamePattern="should put item successfully"
npx jest --testPathPattern="dynamodb-client"
npx jest test/domains/shared/infrastructure/
```

## Narrative Generators Development Guidelines

### Adding New Narrative Types

1. **Create Specialized Generator**:
```typescript
// cdk/src/domains/narratives/services/generators/new-type-generator.ts
import { SourceType } from '../../types/narrative.types';
import { BaseNarrativeGenerator, SourceData } from './base-narrative-generator';

export class NewTypeGenerator extends BaseNarrativeGenerator {
  constructor() {
    super(SourceType.NEW_TYPE);
  }

  protected buildPrompt(sourceData: SourceData, extractedData: string, swotData: string | null, userName: string): string {
    // Implement specialized prompt logic
  }

  protected extractSourceData(sourceData: SourceData): string {
    // Implement specialized data extraction
  }
}
```

2. **Update Factory**:
```typescript
// Add case in narrative-generator-factory.ts
case SourceType.NEW_TYPE:
  generator = new NewTypeGenerator();
  break;
```

3. **Update Exports**:
```typescript
// Add to generators/index.ts
export { NewTypeGenerator } from './new-type-generator';
```

### Generator Best Practices

#### ✅ DO
- **Extend BaseNarrativeGenerator** for all new generators
- **Use string concatenation** instead of template literals to avoid encoding issues
- **Implement both buildPrompt() and extractSourceData()** methods
- **Reuse extractSwotData() and extractRoadmapData()** from base class
- **Add comprehensive tests** for each new generator
- **Document prompt structure** and expected data format

#### ❌ DON'T
- **Use template literals with French characters** (causes compilation errors)
- **Duplicate SWOT or roadmap extraction logic** (use base class methods)
- **Hardcode prompts** without parameterization
- **Skip error handling** in data extraction
- **Forget to update the factory** when adding new generators

### Testing Strategy

```typescript
// Test structure for each generator
describe('NewTypeGenerator', () => {
  let generator: NewTypeGenerator;

  beforeEach(() => {
    generator = new NewTypeGenerator();
  });

  describe('extractSourceData', () => {
    it('should extract specific data correctly', () => {
      // Test data extraction logic
    });
  });

  describe('buildPrompt', () => {
    it('should build specialized prompt', () => {
      // Test prompt generation
    });
  });
});
```

### Migration Strategy

When migrating from monolithic to modular architecture:

1. **Create new generators** following the pattern
2. **Update service to use factory** pattern
3. **Run comprehensive tests** to ensure no regression
4. **Update documentation** and steering guides
5. **Remove old monolithic code** after validation

## Title Management and Fallback Rules

### ❌ FORBIDDEN: Hardcoded Title Fallbacks

**NEVER use hardcoded title fallbacks** in API responses. All titles must be dynamically generated using the centralized title service.

#### ❌ INCORRECT Examples
```typescript
// ❌ NEVER DO THIS - Hardcoded fallbacks
let sourceName = `CVP ${cvpId}`;
let sourceName = `Business Plan ${businessPlanId}`;
let sourceName = `Solution Matrix ${solutionMatrixId}`;
let sourceName = `Generated for ${sourceId}`;
let sourceName = `Updated ${id}`;

// ❌ NEVER DO THIS - Conditional hardcoded fallbacks
if (narratives.length > 0) {
  sourceName = await getSourceNameForDisplay(narratives[0]);
} else {
  sourceName = `CVP ${cvpId}`; // FORBIDDEN
}
```

#### ✅ CORRECT Approach
```typescript
// ✅ ALWAYS DO THIS - Use centralized title service
let sourceName = 'Source inconnue'; // Generic fallback only
try {
  sourceName = await NarrativeTitleService.generateDisplayTitle(SourceType.CVP, cvpId);
} catch (error) {
  console.error('Impossible de récupérer le titre:', error);
  // Keep generic fallback, never hardcode specific format
}

// ✅ DOUBLE FALLBACK STRATEGY
try {
  // Try with existing narrative first
  sourceName = await getSourceNameForDisplay(narrative);
} catch (error) {
  try {
    // Try with direct service call
    sourceName = await NarrativeTitleService.generateDisplayTitle(sourceType, sourceId);
  } catch (titleError) {
    console.error('Tous les services de titre ont échoué:', titleError);
    // Only generic fallback allowed
    sourceName = 'Source inconnue';
  }
}
```

### Title Service Architecture

#### ✅ Centralized Title Generation
- **Service**: `NarrativeTitleService.generateDisplayTitle()`
- **Formats**: 
  - CVP: `"Plan de mise sur marché - ${sourceData.name}"`
  - Business Plan: `"Business Plan - ${sourceData.name}"`
  - Solution Matrix: `"Matrice de solutions - ${sourceData.name}"`

#### ✅ Acceptable Fallbacks
1. **Service-generated titles**: Always preferred
2. **Generic fallbacks**: `"Source inconnue"`, `"Titre indisponible"`
3. **Test contexts**: Hardcoded titles allowed only in test files

#### ❌ Forbidden Fallbacks
1. **Hardcoded formats**: `"CVP ${id}"`, `"Business Plan ${id}"`
2. **Generated patterns**: `"Generated for ${id}"`, `"Updated ${id}"`
3. **Type-specific hardcoded**: Any hardcoded title that includes the source type

### Implementation Rules

#### ✅ Required Pattern for All Endpoints
```typescript
// 1. Initialize with generic fallback
let sourceName = 'Source inconnue';

// 2. Try primary service
try {
  sourceName = await NarrativeTitleService.generateDisplayTitle(sourceType, sourceId);
} catch (error) {
  console.error('Service de titre principal échoué:', error);
  
  // 3. Try secondary approach if applicable
  try {
    if (narrative) {
      sourceName = await getSourceNameForDisplay(narrative);
    }
  } catch (secondaryError) {
    console.error('Service de titre secondaire échoué:', secondaryError);
    // Keep generic fallback
  }
}
```

#### ✅ Error Handling
- **Log all title service failures** with appropriate error levels
- **Never fail silently** - always log when falling back to generic titles
- **Monitor title service health** - frequent fallbacks indicate service issues

#### ✅ Testing Requirements
- **Test title service integration** in all endpoints
- **Test fallback scenarios** with mocked service failures
- **Verify no hardcoded titles** in production code (except tests)
- **Validate title formats** match service specifications

### Code Review Checklist

Before merging any code that handles titles:

- [ ] No hardcoded title patterns (CVP ${id}, Business Plan ${id}, etc.)
- [ ] Uses NarrativeTitleService.generateDisplayTitle() as primary method
- [ ] Has proper error handling with generic fallbacks only
- [ ] Logs title service failures appropriately
- [ ] Includes tests for both success and failure scenarios
- [ ] No conditional hardcoded fallbacks based on data availability

### Monitoring and Maintenance

- **Track title service success rates** in production logs
- **Alert on high fallback rates** - indicates service degradation
- **Regular audits** of codebase for hardcoded title patterns
- **Update service when new source types** are added to the system