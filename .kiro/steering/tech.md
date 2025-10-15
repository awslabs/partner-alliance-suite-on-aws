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
│   ├── business-plan-generator.ts       # Générateur Business Plan (utilisé aussi pour Solution Matrix)
│   ├── cvp-generator.ts                 # Générateur CVP
│   └── index.ts                         # Exports centralisés
├── narrative-generator-factory.ts       # Factory pour créer les générateurs
└── narrative-generation-refactored.service.ts  # Service principal refactorisé
```

**Avantages**:
- **Extensibilité**: Ajout facile de nouveaux types de narratives
- **Maintenabilité**: Code modulaire, chaque générateur est indépendant
- **Testabilité**: Tests isolés par type de narrative
- **Réutilisabilité**: Logique commune dans la classe de base
- **Simplicité**: BusinessPlanGenerator utilisé pour Business Plans et Solution Matrix (même logique de génération)

### Document Generation Architecture (Hybrid)

**Approche Hybride**: L'application utilise deux technologies différentes pour la génération de documents PowerPoint selon les besoins spécifiques.

#### JSZip Implementation (Moderne - Recommandée)
```
cdk/src/domains/business-plan/services/
├── swot-pptx.service.ts                 # Service SWOT avec JSZip
└── swot-pptx.service.test.ts           # Tests unitaires
```

**Utilisé pour**:
- **SWOT Analysis Export**: Génération de présentations SWOT
- **Avantages**: Plus performant, meilleur contrôle, maintenance simplifiée
- **Format**: Génération directe de fichiers .pptx via manipulation ZIP

#### PptxGenJS Implementation (Legacy)
```
cdk/src/domains/solution-matrix/services/
├── pptx-generator.service.js           # Service Solution Matrix avec PptxGenJS
└── pptx-generator.service.test.ts      # Tests unitaires
```

**Utilisé pour**:
- **Solution Matrix Export**: Génération de présentations Solution Matrix
- **Status**: Maintenu pour compatibilité, migration vers JSZip prévue
- **Format**: Utilise la bibliothèque PptxGenJS v3.12.0

#### Migration Strategy
- **Phase 1**: ✅ SWOT migré vers JSZip (Terminé)
- **Phase 2**: 🔄 Solution Matrix reste sur PptxGenJS (Stable)
- **Phase 3**: 📋 Migration Solution Matrix vers JSZip (Planifiée)

**Avantages JSZip**:
- **Performance**: Génération plus rapide et moins de mémoire
- **Contrôle**: Manipulation directe du format OOXML
- **Maintenance**: Moins de dépendances externes
- **Flexibilité**: Personnalisation avancée des templates

## Frontend Stack

- **Framework**: SvelteKit 2.x with Svelte 5.x
- **Language**: TypeScript 5.x
- **Build Tool**: Vite 6.x
- **Styling**: Tailwind CSS 4.x with DaisyUI components
- **Testing**: Vitest 2.x with Testing Library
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
- **Testing**: Vitest 2.x with V8 coverage (migrated from Jest)
- **Build**: TypeScript compiler with separate lambda compilation

### AWS Services
- **Compute**: Lambda functions
- **Database**: DynamoDB
- **Authentication**: Cognito Identity Provider
- **AI/ML**: Bedrock Runtime for AI features
- **Infrastructure**: CloudFormation via CDK

### Backend Dependencies
- **AWS SDK**: Comprehensive AWS service clients
- **Document Generation**: 
  - **JSZip**: Modern PowerPoint generation (SWOT Analysis)
  - **PptxGenJS**: Legacy PowerPoint generation (Solution Matrix only)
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

# TypeScript Verification (Enhanced System)
npm run check                  # Full project type checking (182+ errors)
npm run check:filter -- [path] # Filtered type checking (recommended)
npm run check:types            # Check types only (0 errors ✅)
npm run check:services         # Check services only (32 errors)
npm run check:components       # Check components only
npm run check:stores           # Check stores only
npm run check:utils            # Check utils only
npm run check:cvp              # Check CVP routes only
```

### Backend/CDK Development
```bash
cd cdk
npm run build                  # Build both CDK and Lambda
npm run build:cdk              # Build CDK only
npm run build:lambda           # Build Lambda functions only
npm run test                   # Run Vitest tests with coverage + open reports (⭐ RECOMMENDED)
npm run test:watch             # Watch mode for development
npm run test:ui                # Interactive UI for tests
npm run test:coverage          # Coverage only
npm run watch                  # Watch mode compilation

# Testing with filters (use npx vitest directly)
npx vitest run --testNamePattern="pattern"     # Filter by test name
npx vitest run test/domains/shared             # Run specific directory
npx vitest run path/to/file.test.ts            # Run specific file

# AWS Deployment
npm run deploy                 # Deploy all stacks (normal deployment)
npm run deploy:clean           # Deploy with pre-cleanup (use only when needed)
npm run deploy:hot             # Deploy with hotswap
npm run destroy                # Destroy all stacks (automatically removes DynamoDB protection first)
npm run remove-dynamodb-protection    # Manually remove DynamoDB deletion protection if needed

# Data Management
npm run clean-tables-content      # Clean DynamoDB table contents (all tables including BusinessPlans)
npm run generate-demo-content     # Generate demo data
npm run clean-retained-resources  # Clean all AWS retained resources (tables, cognito, etc.)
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
6. **Translation Management**: Use ONLY `npm run i18n:*` scripts for all translation operations (see i18n-translation-rules.md)

## Infrastructure Destruction

### Automatic Resource Cleanup

**Important**: The `npm run destroy` command automatically cleans up all retained AWS resources before destroying the infrastructure. This includes DynamoDB tables, Cognito User Pools, and other retained resources.

### Destruction Workflow

```bash
cd cdk
npm run destroy  # Automatically cleans retained resources, then destroys all stacks
```

This command performs:
1. **Clean Retained Resources**: Calls `clean-retained-resources` script to remove all AWS resources
2. **Destroy Infrastructure**: Executes `cdk destroy --all` to remove remaining CloudFormation resources

### Protected Resources

The following AWS resources are automatically cleaned up:
- **DynamoDB Tables**: `CustomerReferences`, `PackagedOfferings`, `SolutionMatrix`, `CVP`, `Narratives`, `BusinessPlans`, `Swot`, `APNDesignations`, `WorkingBackwardsAnalysis`, `WorkingBackwardsPostIt`
- **Cognito Resources**: User Pools and orphaned domain detection (reporting only)

### Manual Resource Cleanup

If you need to clean retained resources manually:
```bash
npm run clean-retained-resources
```

This unified script handles:
- DynamoDB protection removal
- Cognito domain cleanup (detection and reporting)
- User Pool deletion
- Table deletion

### Troubleshooting

**Credentials Error**: Ensure AWS profile is configured (`aws configure list`)
**Permission Denied**: Verify appropriate AWS permissions for all services
**Resource Not Found**: Normal if infrastructure partially destroyed (script handles gracefully)

### Deployment Issues Resolution

If deployment fails with AWS resource conflicts:

```bash
cd cdk
npm run clean-retained-resources  # Clean all problematic resources
npm run deploy                    # Retry deployment
```

**Common Deployment Errors**:
- `Invalid request provided: AWS::Cognito::UserPoolDomain` (Cognito)
- `UserPoolDomain CREATE_FAILED` (Cognito)
- DynamoDB deletion protection conflicts

**Unified Cleanup Approach**:
The `clean-retained-resources` script handles common deployment conflicts:
- Removes DynamoDB deletion protection
- Detects and reports orphaned Cognito domains (cannot be deleted via API)
- Deletes existing User Pools and tables
- Provides comprehensive logging and error handling

**Note**: Bedrock inference profiles are AWS-managed resources and cannot be deleted. Deployment errors related to Bedrock profiles typically resolve automatically on retry.

## Translation Management System

### ❌ FORBIDDEN - Direct JSON File Manipulation
- **NEVER edit** translation JSON files directly (`frontend/src/lib/i18n/locales/*.json`)
- **NEVER use** `strReplace`, `fsWrite`, or any file tools on translation files
- **NEVER use** PowerShell or shell commands on translation files
- **NEVER create** temporary scripts to "fix" translation files

### ✅ REQUIRED - Use Translation Scripts Only
- **Add translations**: `npm run i18n:add domains.section.key "French text" "English text"`
- **Update translations**: `npm run i18n:update domains.section.key "New French" "New English"`
- **Remove translations**: `npm run i18n:remove domains.section.key`
- **Check coverage**: `npm run i18n:coverage [--lang=fr] [--domain=customerReferences]`
- **List keys**: `npm run i18n:list [domain]`

### Advanced Commands
- **Find missing keys**: `npm run i18n:find-missing` - Detect keys used in code but missing in translations
- **Find hardcoded text**: `npm run i18n:find-hardcoded` - Detect hardcoded strings that should be translated
- **Migrate to modular**: `npm run i18n:migrate` - Convert to domain-based architecture
- **Convert keys to English**: `npm run i18n:migrate --keys-to-english` - Convert French keys to English

### Why This System Exists
- **Historical failures**: Every manual edit has caused JSON corruption
- **UTF-8 encoding**: Manual edits corrupt French characters
- **Data loss**: 1800+ line files reduced to 100 lines by manual errors
- **Consistency**: Scripts ensure all languages stay synchronized

### Architecture
The system uses a **modular architecture by domain**:
```
frontend/src/lib/i18n/locales/
├── fr/
│   ├── common.json              # Common actions, states, messages
│   ├── navigation.json          # Navigation and breadcrumbs
│   ├── customerReferences.json  # Customer references domain
│   ├── businessPlans.json       # Business plans domain
│   └── ...
├── en/ (same structure)
└── index.ts                     # Automatic assembly
```

### Key Naming Conventions
- **Structure**: `domains.[domain].[section].[element]`
- **Language**: Use English for key names (e.g., `customerReferences` not `referencesClients`)
- **Grouping**: Group by context (`form.labels.*`, `messages.*`, `actions.*`)

### Documentation Resources
- **[Complete Usage Guide](./i18n-translation-management-guide.md)** - Comprehensive documentation with examples
- **[Developer Checklist](./i18n-developer-checklist.md)** - Quick reference for daily use
- **[Basic Rules](./i18n-translation-rules.md)** - Core rules and restrictions
- **[Technical Specification](./../specs/i18n-translation-management/)** - Full architecture and implementation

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
- **Use focused test patterns** with Vitest: `npx vitest run --testNamePattern="specific test"`
- **Fix issues in place** rather than creating new files
- **Clean up immediately** any temporary files if absolutely necessary

### File Cleanup Rules
- **Before finishing any task**: Remove ALL temporary files created during debugging
- **Use descriptive names**: If temporary files are absolutely necessary, use clear prefixes like `DEBUG_` and delete them immediately
- **One source of truth**: Each test suite should have exactly one file, no duplicates

## Testing System (Vitest)

### Migration Jest → Vitest (2025-10-11)

**Status**: ✅ Migration complète et fonctionnelle

**Avantages obtenus**:
- **70% plus rapide**: 35s vs 2 min avec Jest
- **Coverage avec échecs**: Génère le coverage même si des tests échouent (besoin principal)
- **Commande simple**: `npm test` fait tout automatiquement
- **Rapports auto**: Ouvre les rapports HTML dans le navigateur
- **Interface UI**: Mode interactif avec `npm run test:ui`

**Documentation complète**: Voir `cdk/README-TESTS.md`

### Commande Principale

```bash
cd cdk
npm test  # Exécute tests + coverage + ouvre rapports automatiquement
```

Cette commande génère:
1. **Coverage HTML interactif**: `coverage/index.html` (s'ouvre auto)
2. **Rapport personnalisé**: `reports/latest-test-report.html` (s'ouvre auto)
3. **Rapport JSON**: `reports/test-results.json` (pour scripts/CI)

### Statistiques Actuelles

- **Tests**: 1335 tests / 84 fichiers
- **Durée**: ~35 secondes
- **Success Rate**: 83% (1108 passed / 227 failed)
- **Coverage Global**: 67.82% statements

## Testing Guidelines

### AWS SDK v3 Test Patterns
When writing tests for AWS SDK v3 services, use the correct assertion patterns:

```typescript
// ✅ CORRECT - AWS SDK v3 structure with Vitest
import { vi, expect } from 'vitest';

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

### Vitest Configuration
- **Crypto Module**: Polyfills configured in `test/aws-sdk-polyfill.ts`
- **AWS SDK Mocking**: Use `vi.mock()` instead of `jest.mock()`
- **Coverage Provider**: V8 (faster and more accurate than Istanbul)
- **Document Generation**: 
  - **JSZip**: No special configuration required
  - **PptxGenJS**: Legacy support for Solution Matrix tests only

### Test Filtering Best Practices
```bash
# ✅ CORRECT - Use npx vitest directly for filtering
npx vitest run --testNamePattern="should put item successfully"
npx vitest run test/domains/shared/infrastructure/
npx vitest run path/to/specific.test.ts

# Watch mode with filter
npx vitest watch test/domains/narratives/
```

### Vitest vs Jest Syntax

```typescript
// Imports
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mocking
vi.mock('./module');           // Instead of jest.mock()
vi.fn()                        // Instead of jest.fn()
vi.spyOn(obj, 'method')       // Instead of jest.spyOn()
vi.clearAllMocks()            // Instead of jest.clearAllMocks()

// Everything else is the same!
describe('Test Suite', () => {
  it('should work', () => {
    expect(true).toBe(true);
  });
});
```

## TypeScript Verification System (Enhanced)

### ❌ Problem with Standard Approach
The standard `npm run check` command verifies the entire project (182+ errors), making it difficult to:
- Focus on specific areas
- Fix errors incrementally
- Get quick feedback on changes
- Maintain development velocity

### ✅ Enhanced Filtering System

**Core Script**: `frontend/scripts/check-filtered.js`
- Creates temporary `tsconfig.json` with only target files
- Provides real filtering (not just workspace-based)
- Shows exact error count per scope
- Enables incremental error fixing

### Available Commands

#### Flexible Filtering
```bash
# Target specific files or directories
npm run check:filter -- src/shared-types.ts           # Single file
npm run check:filter -- src/lib/types                 # Directory
npm run check:filter -- src/routes/dashboard/cvp      # Specific route
npm run check:filter -- src/lib/components/swot       # Component subset
```

#### Predefined Scopes
```bash
npm run check:types        # Type definitions (0 errors ✅)
npm run check:services     # Service layer (32 errors)
npm run check:components   # UI components
npm run check:stores       # Svelte stores
npm run check:utils        # Utility functions
npm run check:cvp          # CVP-specific code
```

### Error Reduction Results

| Scope | Errors | Files | Status |
|-------|--------|-------|--------|
| **Full Project** | 182+ | 15+ | ❌ Unmanageable |
| **Types Directory** | 0 | 8 | ✅ Clean |
| **Services Directory** | 32 | 9 | ✅ Manageable |
| **Single Test File** | 91 | 7 | ✅ Focused |

### Recommended Workflow

#### 1. Identify Clean Areas First
```bash
npm run check:types        # Should show 0 errors
npm run check:utils        # Check utility functions
```

#### 2. Fix Manageable Scopes
```bash
npm run check:services     # 32 errors - tackle in batches of 5-10
npm run check:stores       # Check store implementations
```

#### 3. Address Complex Areas Last
```bash
npm run check:cvp          # Large test files with many errors
npm run check:components   # Complex component interactions
```

#### 4. Incremental Fixing Strategy
```bash
# Fix 5-10 errors at a time
npm run check:filter -- src/lib/services/narrative.service.ts
# Make fixes
npm run check:filter -- src/lib/services/narrative.service.ts
# Verify fixes, repeat
```

### Common Error Patterns & Solutions

#### Missing Properties in Types
```typescript
// ❌ Error: Property 'createdBy' missing in NarrativeMetadata
{ id: 'test', version: 1, createdAt: '2024-01-01', isGenerated: true }

// ✅ Solution: Add missing property
{ id: 'test', version: 1, createdAt: '2024-01-01', isGenerated: true, createdBy: 'user' }
```

#### Incomplete API Response Types
```typescript
// ❌ Error: Missing 'sourceType', 'sourceName' in NarrativeListResponse
{ narratives: [] }

// ✅ Solution: Complete the response structure
{ narratives: [], sourceType: 'cvp', sourceName: 'Test CVP' }
```

#### Missing Type Exports
```typescript
// ❌ Error: Module has no exported member 'CVP'
import type { CVP } from '$lib/types';

// ✅ Solution: Add export to types/index.ts or use correct import path
import type { CVP } from '$lib/types/cvp';
```

### Integration with Development Workflow

#### Before Making Changes
```bash
# Check current state of area you're working on
npm run check:filter -- src/lib/components/narrative
```

#### During Development
```bash
# Quick verification of changes
npm run check:filter -- src/lib/services/narrative.service.ts
```

#### Before Committing
```bash
# Verify no new errors introduced
npm run check:filter -- [modified-directory]
# Full check periodically
npm run check
```

### Performance Benefits

- **Faster feedback**: 2-5 seconds vs 10-15 seconds for full check
- **Focused errors**: Only relevant errors shown
- **Incremental progress**: Track improvements per area
- **Reduced cognitive load**: Manageable error counts

### Best Practices for Error Fixing

#### ✅ DO
- **Fix errors in batches of 5-10** to maintain focus
- **Start with 0-error directories** to build confidence
- **Use filtered checks** for rapid iteration
- **Verify fixes immediately** with targeted checks
- **Document complex fixes** for future reference

#### ❌ DON'T
- **Try to fix all errors at once** (overwhelming)
- **Ignore type errors** in favor of runtime testing only
- **Create temporary files** for debugging (use filtering instead)
- **Skip verification** after making changes
- **Mix error fixing with feature development**

### Monitoring Progress

#### Track Improvements
```bash
# Before fixing
npm run check:services 2>&1 | grep "found.*errors" 
# After fixing batch
npm run check:services 2>&1 | grep "found.*errors"
```

#### Set Goals
- **Short-term**: Reduce service errors from 32 to <20
- **Medium-term**: Achieve 0 errors in all type definitions
- **Long-term**: <50 total errors across entire project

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
- **Modify translation JSON files directly** (use `npm run i18n:*` scripts instead - see i18n-translation-rules.md)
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

## Document Generation Services

### SWOT PowerPoint Service (JSZip)

**Service**: `SwotPptxService`
**Location**: `cdk/src/domains/business-plan/services/swot-pptx.service.ts`
**Technology**: JSZip + OOXML manipulation

#### Usage Pattern
```typescript
import { SwotPptxService } from '../business-plan/services/swot-pptx.service';

const swotService = new SwotPptxService();
const pptxBuffer = await swotService.generatePptx(swotData, businessPlanName);
```

#### Features
- **Template-based**: Utilise des templates PPTX prédéfinis
- **Dynamic Content**: Injection de contenu SWOT dynamique
- **Styling**: Préservation du style et de la mise en forme
- **Performance**: Génération rapide avec faible empreinte mémoire

#### File Structure
```
cdk/src/domains/business-plan/services/
├── swot-pptx.service.ts                 # Service principal
├── swot-pptx.service.test.ts           # Tests unitaires complets
└── templates/                          # Templates PPTX (si applicable)
```

### Solution Matrix PowerPoint Service (PptxGenJS)

**Service**: `PptxGeneratorService`
**Location**: `cdk/src/domains/solution-matrix/services/pptx-generator.service.js`
**Technology**: PptxGenJS v3.12.0

#### Usage Pattern
```javascript
const { generateSolutionMatrixPowerPoint } = require('./pptx-generator.service');

const pptxBuffer = await generateSolutionMatrixPowerPoint(matrixData, fileName);
```

#### Features
- **Legacy Support**: Maintient la compatibilité existante
- **Rich Formatting**: Support avancé des styles PptxGenJS
- **Stable**: Code éprouvé en production

#### Migration Planning
- **Status**: Stable, pas de migration immédiate prévue
- **Future**: Migration vers JSZip planifiée pour uniformiser l'architecture
- **Timeline**: À déterminer selon les priorités produit

### Service Selection Guidelines

#### ✅ Utiliser JSZip (SwotPptxService) pour :
- **Nouveaux services** de génération PowerPoint
- **Services nécessitant des performances** optimales
- **Intégrations complexes** avec templates personnalisés
- **Maintenance simplifiée** et moins de dépendances

#### ✅ Conserver PptxGenJS pour :
- **Solution Matrix** (service existant stable)
- **Services legacy** fonctionnels sans problèmes
- **Cas où la migration** représente un risque élevé

#### 🔄 Migration Criteria
Migrer vers JSZip quand :
- **Performance issues** avec PptxGenJS
- **Maintenance burden** devient trop élevé
- **New features** nécessitent des capacités JSZip
- **Team capacity** permet une migration sûre

### Testing Strategies

#### JSZip Services Testing
```typescript
describe('SwotPptxService', () => {
  let service: SwotPptxService;

  beforeEach(() => {
    service = new SwotPptxService();
  });

  it('should generate valid PPTX buffer', async () => {
    const result = await service.generatePptx(mockSwotData, 'Test Plan');
    expect(result).toBeInstanceOf(Buffer);
    expect(result.length).toBeGreaterThan(0);
  });
});
```

#### PptxGenJS Services Testing
```typescript
// Mock PptxGenJS for testing
vi.mock('pptxgenjs', () => ({
  __esModule: true,
  default: vi.fn().mockImplementation(() => ({
    addSlide: vi.fn(),
    writeFile: vi.fn().mockResolvedValue(Buffer.from('mock-content'))
  }))
}));
```

### Performance Comparison

| Aspect | JSZip | PptxGenJS |
|--------|-------|-----------|
| **Memory Usage** | ✅ Faible | ❌ Élevé |
| **Generation Speed** | ✅ Rapide | ⚠️ Moyen |
| **File Size** | ✅ Optimisé | ⚠️ Standard |
| **Maintenance** | ✅ Simple | ❌ Complexe |
| **Learning Curve** | ⚠️ Moyen | ✅ Facile |
| **Template Support** | ✅ Excellent | ✅ Bon |

### Best Practices

#### ✅ DO
- **Use JSZip for new services** requiring PowerPoint generation
- **Test both buffer generation and file validity** in tests
- **Implement proper error handling** for file generation failures
- **Monitor memory usage** during large document generation
- **Use templates** for consistent styling and branding

#### ❌ DON'T
- **Mix JSZip and PptxGenJS** in the same service
- **Skip buffer validation** in tests
- **Ignore memory leaks** during document generation
- **Hardcode styles** - use templates or configuration
- **Create temporary files** unnecessarily during generation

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