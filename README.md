# Partner Alliance Suite on AWS

A comprehensive business planning and analysis platform built on AWS infrastructure. The application provides integrated tools for creating and managing business plans with advanced features including SWOT analysis, solution matrix, roadmap planning, and document generation.

## Features

- **Business Plan Management**: Create, edit, and organize business plans with structured workflows
- **SWOT Analysis**: Interactive SWOT matrix creation and visualization
- **Solution Matrix**: Strategic solution mapping and analysis tools  
- **Roadmap Planning**: Timeline-based project and business roadmaps
- **Document Generation**: Export capabilities for business documents and presentations
- **Real-time Collaboration**: Multi-user editing and collaboration capabilities
- **AWS Integration**: Full AWS ecosystem integration with Cognito authentication, DynamoDB storage, and Bedrock AI services

## Architecture

This is a monorepo containing:

- **Frontend**: SvelteKit application with TypeScript and Tailwind CSS
- **Backend**: AWS CDK infrastructure with Lambda functions
- **Documentation**: Comprehensive project documentation

## Getting Started

### Prerequisites

- Node.js 18+
- AWS CLI configured with appropriate credentials
- npm or yarn package manager

### Installation

1. Clone the repository
2. Install root dependencies: `npm install`
3. Install frontend dependencies: `cd frontend && npm install`
4. Install backend dependencies: `cd cdk && npm install`

### Development

- **Frontend**: `cd frontend && npm run dev`
- **Backend**: `cd cdk && npm run watch`
- **Deploy**: `cd cdk && npm run deploy`

For detailed setup and development instructions, see the documentation in the `docs/` directory.

## Documentation

Comprehensive documentation is available in the `docs/` directory:

- **[Documentation Index](docs/README.md)** - Complete documentation overview
- **[Backend/CDK Documentation](docs/cdk/)** - Infrastructure and backend services
- **[Frontend Documentation](docs/frontend/)** - UI components and frontend architecture
- **[Architecture Documentation](docs/architecture/)** - System architecture and design

Quick links:
- [CDK Testing Guide](docs/cdk/cdk-testing-guide.md)
- [Frontend Type Checking](docs/frontend/frontend-type-checking.md)
- [i18n Developer Guide](docs/frontend/frontend-i18n-developer-guide.md)

## Project Structure

```
aws-partner-alliance-suite/
├── frontend/           # SvelteKit frontend application
├── cdk/               # AWS CDK backend infrastructure
├── docs/              # Project documentation
├── scripts/           # Shared utility scripts
└── package.json       # Root package with unified scripts
```

## License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

## Contributing

Please read our contributing guidelines and code of conduct before submitting pull requests.

## Support

For support and questions, please refer to the project documentation or contact the development team.