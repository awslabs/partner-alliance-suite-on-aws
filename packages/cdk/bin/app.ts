#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { AuthStack } from '../lib/auth-stack';
import { DatabaseStack } from '../lib/database-stack';
import { CatalogLambdasStack } from '../lib/catalog-lambdas-stack';
import { PlanningLambdasStack } from '../lib/planning-lambdas-stack';
import { AnalyticsLambdasStack } from '../lib/analytics-lambdas-stack';
import { ApiStack } from '../lib/api-stack';
import { FrontendStack } from '../lib/frontend-stack';
import { CleanupStack } from '../lib/cleanup-stack';

const app = new cdk.App();

// Configuration de l'environnement
const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
};

// Stack d'authentification (persistant)
const authStack = new AuthStack(app, 'AuthStack', {
  env,
  description: 'AWS Cognito User Pool for authentication (persistent)',
});

// Stack de base de données
const databaseStack = new DatabaseStack(app, 'DatabaseStack', {
  env,
  description: 'Partner Alliance Suite on AWS - DynamoDB tables for all domains',
});

// Stacks Lambda Functions (créées AVANT ApiStack)
const catalogLambdasStack = new CatalogLambdasStack(app, 'CatalogLambdasStack', {
  env,
  description: 'Catalog Lambda Functions - Customer References, Packaged Offerings, APN Designations, Enterprise',
  tables: {
    customerReferences: databaseStack.customerReferencesTable,
    packagedOfferings: databaseStack.packagedOfferingsTable,
    apnDesignations: databaseStack.apnDesignationsTable,
    enterprise: databaseStack.enterpriseTable,
  },
});

const planningLambdasStack = new PlanningLambdasStack(app, 'PlanningLambdasStack', {
  env,
  description: 'Planning Lambda Functions - Business Plans, SWOT, Narratives',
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
  description: 'Analytics Lambda Functions - Solution Matrix, CVP, Working Backwards',
  tables: {
    solutionMatrix: databaseStack.solutionMatrixTable,
    cvp: databaseStack.cvpTable,
    workingBackwardsAnalysis: databaseStack.workingBackwardsAnalysisTable,
    workingBackwardsPostIt: databaseStack.workingBackwardsPostItTable,
    customerReferences: databaseStack.customerReferencesTable,
    packagedOfferings: databaseStack.packagedOfferingsTable,
  },
});

// Stack API (créée APRÈS les Lambdas, contient toutes les routes)
const apiStack = new ApiStack(app, 'ApiStack', {
  env,
  description: 'API Gateway with all routes and Lambda integrations',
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
    workingBackwardsPostItActionFunction: analyticsLambdasStack.workingBackwardsPostItActionFunction,
    workingBackwardsExportFunction: analyticsLambdasStack.workingBackwardsExportFunction,
  },
});

// Stack Frontend (S3 + CloudFront)
const frontendStack = new FrontendStack(app, 'FrontendStack', {
  env,
  description: 'Frontend static website with CloudFront and S3',
  apiUrl: apiStack.api.url,
  userPoolId: authStack.userPool.userPoolId,
  userPoolClientId: authStack.userPoolClient.userPoolClientId,
  cognitoDomain: authStack.userPoolDomain.domainName,
  identityPoolId: authStack.identityPool.ref,
});

// Stack Cleanup (Nettoyage hebdomadaire des anciennes versions)
const cleanupStack = new CleanupStack(app, 'CleanupStack', {
  env,
  description: 'Weekly cleanup of old frontend versions',
  frontendBucketName: frontendStack.websiteBucket.bucketName,
});
cleanupStack.addDependency(frontendStack);

// Dépendances entre stacks (gérées automatiquement par CDK via les références)

// Tags globaux
cdk.Tags.of(app).add('Project', 'AWS-Partner-Alliance-Suite');
cdk.Tags.of(app).add('Environment', process.env.NODE_ENV || 'development');