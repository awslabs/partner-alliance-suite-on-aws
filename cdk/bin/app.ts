#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { AuthStack } from '../lib/auth-stack';
import { DatabaseStack } from '../lib/database-stack';
import { ApiStack } from '../lib/api-stack';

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

// Stack API principal
const apiStack = new ApiStack(app, 'ApiStack', {
  env,
  description: 'API Gateway and Lambda functions for all domains',
  userPool: authStack.userPool,
  userPoolClient: authStack.userPoolClient,
  authenticatedRole: authStack.authenticatedRole,
  tables: {
    customerReferences: databaseStack.customerReferencesTable,
    packagedOfferings: databaseStack.packagedOfferingsTable,
    apnDesignations: databaseStack.apnDesignationsTable,
    solutionMatrix: databaseStack.solutionMatrixTable,
    cvp: databaseStack.cvpTable,
    workingBackwardsAnalysis: databaseStack.workingBackwardsAnalysisTable,
    workingBackwardsPostIt: databaseStack.workingBackwardsPostItTable,
    narratives: databaseStack.narrativesTable,
    businessPlans: databaseStack.businessPlansTable,
    swot: databaseStack.swotTable,
    enterprise: databaseStack.enterpriseTable,
  },
});

// Dépendances entre stacks
apiStack.addDependency(authStack);
apiStack.addDependency(databaseStack);

// Tags globaux
cdk.Tags.of(app).add('Project', 'AWS-Partner-Alliance-Suite');
cdk.Tags.of(app).add('Environment', process.env.NODE_ENV || 'development');