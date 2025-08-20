# Technology Stack

## Architecture

**Monorepo Structure**: Full-stack application with separate frontend and backend (CDK) packages managed from a unified root.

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