# Project Structure

## Root Directory Organization

```
aws-partner-alliance-suite/
├── frontend/           # SvelteKit frontend application
├── cdk/               # AWS CDK backend infrastructure
├── docs/              # Project documentation
├── scripts/           # Shared utility scripts
├── node_modules/      # Root-level dependencies
└── package.json       # Root package with unified scripts
```

## Frontend Structure (`frontend/`)

```
frontend/
├── src/               # Source code
│   ├── lib/           # Reusable components and utilities
│   ├── routes/        # SvelteKit routes (pages)
│   └── app.html       # HTML template
├── static/            # Static assets
├── build/             # Production build output
├── .generated/        # Generated files (gitignored)
├── .svelte-kit/       # SvelteKit internal files
├── docs/              # Frontend-specific documentation
├── scripts/           # Frontend build scripts
└── package.json       # Frontend dependencies and scripts
```

### Frontend Key Files
- `svelte.config.js` - SvelteKit configuration with static adapter
- `vite.config.ts` - Vite build configuration with Tailwind
- `tailwind.config.js` - Tailwind CSS configuration
- `tsconfig.json` - TypeScript configuration for development
- `tsconfig.prod.json` - Production TypeScript configuration
- `vitest.config.ts` - Test configuration

## Backend Structure (`cdk/`)

```
cdk/
├── bin/               # CDK app entry points
├── lib/               # CDK stack definitions
├── src/               # Lambda function source code
├── dist/              # Compiled output
├── test/              # Vitest test files
├── scripts/           # Backend utility scripts
├── payloads/          # Test payloads and data
├── docs/              # Backend-specific documentation
├── cdk.out/           # CDK synthesis output
└── package.json       # Backend dependencies and scripts
```

### Backend Key Files
- `cdk.json` - CDK configuration and context
- `tsconfig.json` - Main TypeScript configuration
- `tsconfig.lambda.json` - Lambda-specific TypeScript configuration
- `tsconfig.test.json` - Test TypeScript configuration
- `vitest.config.ts` - Vitest testing configuration
- `*.json` - AWS configuration files (trust policies, identity pool config)

## Documentation Structure (`docs/`)

```
docs/
├── api/               # API documentation
├── components/        # Component documentation
├── compatibility/     # Compatibility reports
├── testing/           # Test documentation
├── user/              # User guides
└── README.md          # Main documentation index
```

## Shared Resources

### Scripts Directory (`scripts/`)
- `console-logs.js` - Console log management utility
- `README.md` - Scripts documentation

### Configuration Files
- `.gitignore` - Git ignore patterns
- `LICENSE` - Project license
- Various markdown files for project documentation and fixes

## Key Conventions

### File Naming
- **Components**: PascalCase (e.g., `BusinessPlanTabs.svelte`)
- **Routes**: kebab-case (e.g., `business-plan/[id]`)
- **Utilities**: camelCase (e.g., `tabDataManager.ts`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `API_ENDPOINTS`)

### Directory Organization
- **Frontend**: Feature-based organization within `src/lib/`
- **Backend**: Layer-based organization (stacks, lambdas, utilities)
- **Tests**: Co-located with source files or in dedicated `test/` directories
- **Documentation**: Topic-based organization in `docs/`

### Import Patterns
- **Relative imports**: For local modules within the same package
- **Absolute imports**: For cross-package dependencies
- **Barrel exports**: Use `index.ts` files for clean imports

### Environment-Specific Files
- `.env.example` files for environment variable templates
- Separate TypeScript configs for different build targets
- Environment-specific CDK context and configurations

## Build Artifacts

### Frontend Build Output
- `frontend/build/` - Static site files for deployment
- `frontend/.svelte-kit/` - SvelteKit generated files

### Backend Build Output
- `cdk/dist/` - Compiled TypeScript for CDK stacks
- `cdk/cdk.out/` - CDK CloudFormation templates
- Lambda deployment packages created during CDK synthesis

## Development Guidelines

### New Feature Development
1. Create feature branch from main
2. Add components in appropriate `frontend/src/lib/` subdirectory
3. Add corresponding backend resources in `cdk/lib/`
4. Update documentation in `docs/`
5. Add tests in respective test directories

### File Organization Best Practices
- Keep related files together (component + styles + tests)
- Use barrel exports for clean import statements
- Maintain consistent directory depth (avoid deep nesting)
- Group by feature rather than file type when possible