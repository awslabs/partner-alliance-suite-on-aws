# Partner Alliance Suite on AWS

A comprehensive business planning and analysis platform built on AWS infrastructure. The application provides integrated tools for creating and managing business plans with advanced features including SWOT analysis, solution matrix, roadmap planning, and document generation.

## Features

- **Business Plan Management**: Create, edit, and organize business plans with structured workflows
- **SWOT Analysis**: Interactive SWOT matrix creation and visualization
- **Solution Matrix**: Strategic solution mapping and analysis tools  
- **Roadmap Planning**: Timeline-based project and business roadmaps
- **Document Generation**: Export capabilities for business documents and presentations (PPTX, DOCX)
- **Working Backwards Analysis**: Amazon's Working Backwards methodology with post-it sorting
- **Narrative Generation**: AI-powered narrative generation using AWS Bedrock
- **Real-time Collaboration**: Multi-user editing and collaboration capabilities
- **AWS Integration**: Full AWS ecosystem integration with Cognito authentication, DynamoDB storage, and Bedrock AI services

## Architecture

This is a monorepo containing:

- **Frontend**: SvelteKit 2.x application with Svelte 5.x, TypeScript, and Tailwind CSS 4.x
- **Backend**: AWS CDK 2.x infrastructure with Lambda functions (Node.js + TypeScript)
- **Documentation**: Comprehensive project documentation organized by domain

### Technology Stack

#### Frontend
- **Framework**: SvelteKit 2.x with Svelte 5.x
- **Language**: TypeScript 5.x
- **Build Tool**: Vite 6.x
- **Styling**: Tailwind CSS 4.x with DaisyUI components
- **Testing**: Vitest 2.x with Testing Library
- **i18n**: Custom ultra-simple system with TypeScript files (fr.ts, en.ts)

#### Backend
- **Infrastructure**: AWS CDK 2.x
- **Runtime**: Node.js with TypeScript 4.9.x
- **Testing**: Vitest 2.x with V8 coverage (migrated from Jest)
- **AWS Services**: Lambda, DynamoDB, Cognito, Bedrock, API Gateway
- **Document Generation**: JSZip (modern) and PptxGenJS (legacy for Solution Matrix)

## Getting Started

### Prerequisites

- Node.js 18+
- AWS CLI configured with appropriate credentials
- npm package manager

### Installation

```bash
# Clone the repository
git clone <repository-url>

# Install root dependencies
npm install

# Install frontend dependencies
cd frontend && npm install

# Install backend dependencies
cd ../cdk && npm install
```

### Development

#### Frontend Development
```bash
cd frontend
npm run dev                    # Start development server
npm run build                  # Production build
npm run test                   # Run tests
npm run check                  # TypeScript verification (full project)
npm run check:filter -- [path] # Filtered TypeScript verification
```

#### Backend Development
```bash
cd cdk
npm run build                  # Build CDK and Lambda
npm run test                   # Run tests with coverage + open reports
npm run watch                  # Watch mode compilation
npm run deploy                 # Deploy to AWS
npm run destroy                # Destroy infrastructure (with automatic cleanup)
```

#### Root Level Commands
```bash
# Console log management
npm run console:check          # Check all console logs
npm run console:clean          # Remove all console logs

# Translation management (frontend)
cd frontend
npm run i18n:add <key> <fr> <en>      # Add translation
npm run i18n:update <key> <fr> <en>   # Update translation
npm run i18n:remove <key>             # Remove translation
npm run i18n:coverage                 # Coverage report
```

## Documentation

Comprehensive documentation is available in the `docs/` directory, organized by domain:

### 📚 [Documentation Index](docs/README.md)
Complete documentation overview with navigation guide.

### 🔧 Backend (CDK)
- **[CDK Overview](docs/cdk/cdk-overview.md)** - Architecture and `.env` configuration
- **[CDK Testing Guide](docs/cdk/cdk-testing-guide.md)** - Complete testing workflow with Vitest

### 🎨 Frontend
- **[Type Checking Guide](docs/frontend/frontend-type-checking.md)** - Quick TypeScript verification
- **[i18n Summary](docs/frontend/frontend-i18n-summary.md)** - Internationalization overview
- **[i18n Developer Guide](docs/frontend/frontend-i18n-developer-guide.md)** - Complete i18n workflow

### 🏗️ Architecture
- **[Matrix Export Guide](docs/architecture/matrix-export-user-guide.md)** - Solution Matrix export
- **[Working Backwards Guide](docs/architecture/working-backwards-postit-sorting.md)** - Post-it sorting
- **[API Documentation](docs/architecture/api/)** - API endpoints reference
- **[User Guides](docs/architecture/user/)** - Enterprise configuration guides

### 🤖 Kiro Steering Guides
Located in `.kiro/steering/`, these guides help Kiro (AI assistant) follow project conventions:
- **tech.md** - Technology stack and architecture
- **structure.md** - Project structure and organization
- **pptx-export-standards.md** - PowerPoint export standards
- **i18n-simple-guide.md** - i18n system guide
- **release-preparation.md** - Release checklist

## Project Structure

```
aws-partner-alliance-suite/
├── frontend/                  # SvelteKit frontend application
│   ├── src/
│   │   ├── lib/              # Reusable components and utilities
│   │   │   ├── components/   # UI components
│   │   │   ├── services/     # API and business services
│   │   │   ├── stores/       # Svelte stores
│   │   │   ├── types/        # TypeScript type definitions
│   │   │   └── i18n/         # Internationalization (fr.ts, en.ts)
│   │   └── routes/           # SvelteKit routes (pages)
│   ├── static/               # Static assets
│   └── package.json
│
├── cdk/                      # AWS CDK backend infrastructure
│   ├── bin/                  # CDK app entry points
│   ├── lib/                  # CDK stack definitions
│   ├── src/                  # Lambda function source code
│   │   ├── domains/          # Domain-driven design structure
│   │   │   ├── business-plan/
│   │   │   ├── cvp/
│   │   │   ├── narratives/
│   │   │   ├── solution-matrix/
│   │   │   └── shared/
│   │   └── handlers/         # Lambda handlers
│   ├── test/                 # Vitest test files
│   ├── coverage/             # Coverage reports
│   └── package.json
│
├── docs/                     # Project documentation
│   ├── cdk/                  # Backend documentation
│   ├── frontend/             # Frontend documentation
│   └── architecture/         # Architecture documentation
│
├── scripts/                  # Shared utility scripts
├── .kiro/                    # Kiro AI assistant configuration
│   └── steering/             # Steering guides for Kiro
└── package.json              # Root package with unified scripts
```

## Key Features & Implementation

### Document Generation (Hybrid Approach)
- **JSZip** (Modern): SWOT Analysis, Working Backwards exports
- **PptxGenJS** (Legacy): Solution Matrix export (stable, migration planned)

### Narrative Generation (Modular Architecture)
- **Factory Pattern**: `NarrativeGeneratorFactory` creates specialized generators
- **Strategy Pattern**: Each narrative type has its own generator (CVP, Business Plan, etc.)
- **Base Class**: `BaseNarrativeGenerator` provides common functionality
- **AWS Bedrock**: AI-powered narrative generation

### Internationalization (Ultra-Simple System)
- **Architecture**: One TypeScript file per locale (fr.ts, en.ts)
- **Management**: CLI scripts only (no manual editing)
- **Loading**: All translations loaded at startup
- **Language Switch**: Page reload required

### Testing Strategy
- **Backend**: Vitest 2.x with V8 coverage, 1335 tests, ~35 seconds
- **Frontend**: Vitest 2.x with Testing Library
- **Coverage**: Automated reports with HTML visualization
- **Workflow**: `npm test` generates reports and opens them automatically

## Common Commands Reference

### Frontend
```bash
# Development
npm run dev                    # Start dev server
npm run build                  # Production build
npm run preview                # Preview production build

# Testing
npm run test                   # Run tests
npm run test:watch             # Watch mode
npm run test:coverage          # Coverage report

# Type Checking
npm run check                  # Full project (182+ errors)
npm run check:filter -- [path] # Filtered (recommended)
npm run check:types            # Type definitions only (0 errors)
npm run check:services         # Services only (32 errors)

# i18n Management
npm run i18n:add <key> <fr> <en>      # Add translation
npm run i18n:update <key> <fr> <en>   # Update translation
npm run i18n:remove <key>             # Remove translation
npm run i18n:coverage                 # Coverage report
npm run i18n:find-missing             # Find missing keys
npm run i18n:find-hardcoded           # Find hardcoded text
```

### Backend (CDK)
```bash
# Build
npm run build                  # Build CDK and Lambda
npm run build:cdk              # Build CDK only
npm run build:lambda           # Build Lambda only
npm run watch                  # Watch mode

# Testing
npm test                       # Tests + coverage + open reports (⭐ RECOMMENDED)
npm run test:watch             # Watch mode
npm run test:ui                # Interactive UI
npx vitest run [file]          # Run specific test

# Deployment
npm run deploy                 # Normal deployment
npm run deploy:clean           # Deploy with pre-cleanup
npm run deploy:hot             # Deploy with hotswap
npm run destroy                # Destroy all (with automatic cleanup)

# Data Management
npm run clean-tables-content   # Clean DynamoDB tables
npm run generate-demo-content  # Generate demo data
npm run clean-retained-resources # Clean AWS retained resources
```

## Development Workflow

### Adding New Features
1. **Backend**: Create service in `cdk/src/domains/[domain]/services/`
2. **Frontend**: Create component in `frontend/src/lib/components/`
3. **Tests**: Add tests alongside implementation
4. **i18n**: Add translations using CLI scripts
5. **Documentation**: Update relevant docs in `docs/`

### Before Committing
```bash
# Frontend checks
cd frontend
npm run check:filter -- [modified-path]
npm run i18n:find-missing
npm run i18n:find-hardcoded

# Backend checks
cd cdk
npm test
npm run console:check

# Root level
npm run console:check
```

### Release Preparation
See [Release Preparation Guide](docs/release-preparation.md) for complete checklist.

## Testing Philosophy

### Backend Testing
- **Coverage Target**: ≥90% global, 100% for critical services
- **Test Types**: Unit, integration, handler tests
- **Mocking**: AWS SDK v3 with `aws-sdk-client-mock`
- **Reports**: Automated HTML reports with detailed analysis

### Frontend Testing
- **Framework**: Vitest with Testing Library
- **Focus**: Component behavior, user interactions
- **Type Safety**: TypeScript verification with filtered checks

## Performance Metrics

### Backend
- **Test Execution**: ~35 seconds for 1335 tests
- **Success Rate**: 83% (1108 passed / 227 failed - work in progress)
- **Coverage**: 67.82% statements (target: 90%)

### Frontend
- **Build Time**: Optimized with Vite 6.x
- **Type Checking**: 2-5 seconds with filtered checks
- **Bundle Size**: Optimized with static adapter

## Troubleshooting

### Common Issues

#### CORS Errors
See [CORS Debugging Guide](.kiro/steering/cors-debugging-guide.md)

#### TypeScript Errors
Use filtered checks: `npm run check:filter -- [path]`
See [Frontend Type Checking](docs/frontend/frontend-type-checking.md)

#### Test Failures
Read `cdk/reports/test-failures.html` before re-running tests
See [Test Debugging Workflow](.kiro/steering/cdk-test-debugging-workflow.md)

#### i18n Issues
Use CLI scripts only, never edit translation files manually
See [i18n Developer Guide](docs/frontend/frontend-i18n-developer-guide.md)

## Contributing

### Code Style
- **TypeScript**: Strict mode enabled
- **Formatting**: Follow existing patterns
- **Testing**: Add tests for new features
- **Documentation**: Update relevant docs

### Pull Request Process
1. Create feature branch from main
2. Implement changes with tests
3. Run all checks (type checking, tests, console logs)
4. Update documentation
5. Submit PR with clear description

## License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

## Support

For support and questions:
1. Check the [Documentation Index](docs/README.md)
2. Review domain-specific guides in `docs/`
3. Consult Kiro steering guides in `.kiro/steering/`
4. Contact the development team

## Resources

- [AWS CDK Documentation](https://docs.aws.amazon.com/cdk/)
- [SvelteKit Documentation](https://kit.svelte.dev/)
- [Vitest Documentation](https://vitest.dev/)
- [DaisyUI Components](https://daisyui.com/)
- [Tailwind CSS](https://tailwindcss.com/)