import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import * as path from 'path';

interface PlanningLambdasStackProps extends cdk.StackProps {
  tables: {
    businessPlans: dynamodb.Table;
    swot: dynamodb.Table;
    narratives: dynamodb.Table;
    solutionMatrix: dynamodb.Table;
    cvp: dynamodb.Table;
  };
}

export class PlanningLambdasStack extends cdk.Stack {
  public readonly businessPlansFunction: lambda.Function;
  public readonly swotFunction: lambda.Function;
  public readonly swotExportFunction: lambda.Function;
  public readonly narrativesFunction: lambda.Function;

  constructor(scope: Construct, id: string, props: PlanningLambdasStackProps) {
    super(scope, id, props);

    // Politique IAM pour Amazon Bedrock
    const bedrockPolicy = new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: [
        'bedrock:InvokeModel',
        'bedrock:InvokeModelWithResponseStream',
        'bedrock:ListFoundationModels',
        'bedrock:GetFoundationModelAvailability',
        'bedrock:GetInferenceProfile',
        'bedrock:ListInferenceProfiles',
      ],
      resources: [
        `arn:aws:bedrock:${this.region}::foundation-model/*`,
        `arn:aws:bedrock:${this.region}:${this.account}:inference-profile/*`,
        '*',
      ],
    });

    // Politique AWS Marketplace pour l'auto-souscription aux modèles Bedrock tiers
    const marketplacePolicy = new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: [
        'aws-marketplace:Subscribe',
        'aws-marketplace:Unsubscribe',
        'aws-marketplace:ViewSubscriptions',
      ],
      resources: ['*'],
    });

    // Business Plans Lambda
    this.businessPlansFunction = new lambda.Function(this, 'BusinessPlansFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/business-plan/handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'business-plans',
      environment: {
        BUSINESS_PLANS_TABLE_NAME: props.tables.businessPlans.tableName,
        SWOT_TABLE_NAME: props.tables.swot.tableName,
        SOLUTION_MATRIX_TABLE_NAME: props.tables.solutionMatrix.tableName,
        NARRATIVES_TABLE_NAME: props.tables.narratives.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'Business Plans domain handler',
    });

    props.tables.businessPlans.grantReadWriteData(this.businessPlansFunction);
    props.tables.swot.grantReadWriteData(this.businessPlansFunction);
    props.tables.solutionMatrix.grantReadWriteData(this.businessPlansFunction);
    props.tables.narratives.grantReadWriteData(this.businessPlansFunction);

    // SWOT Lambda
    this.swotFunction = new lambda.Function(this, 'SwotFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/swot/handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'swot',
      environment: {
        SWOT_TABLE_NAME: props.tables.swot.tableName,
        BUSINESS_PLANS_TABLE_NAME: props.tables.businessPlans.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'SWOT domain handler',
    });

    props.tables.swot.grantReadWriteData(this.swotFunction);
    props.tables.businessPlans.grantReadWriteData(this.swotFunction);

    // SWOT Export Lambda
    this.swotExportFunction = new lambda.Function(this, 'SwotExportFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/business-plan/handlers/swot-export-handler.swotExportHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'swot-export-pptx',
      environment: {
        BUSINESS_PLANS_TABLE_NAME: props.tables.businessPlans.tableName,
        SWOT_TABLE_NAME: props.tables.swot.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(60),
      memorySize: 1024,
      description: 'SWOT export PPTX handler with OpenXML + JSZip',
    });

    props.tables.businessPlans.grantReadWriteData(this.swotExportFunction);
    props.tables.swot.grantReadWriteData(this.swotExportFunction);

    // Narratives Lambda
    this.narrativesFunction = new lambda.Function(this, 'NarrativesFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/narratives/handler-refactored.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'narratives',
      environment: {
        NARRATIVES_TABLE_NAME: props.tables.narratives.tableName,
        SOLUTION_MATRIX_TABLE_NAME: props.tables.solutionMatrix.tableName,
        CVP_TABLE_NAME: props.tables.cvp.tableName,
        BUSINESS_PLANS_TABLE_NAME: props.tables.businessPlans.tableName,
        SWOT_TABLE_NAME: props.tables.swot.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(120),
      memorySize: 1024,
      description: 'Narratives domain handler with Amazon Bedrock integration (Refactored)',
    });

    props.tables.narratives.grantReadWriteData(this.narrativesFunction);
    props.tables.solutionMatrix.grantReadWriteData(this.narrativesFunction);
    props.tables.cvp.grantReadWriteData(this.narrativesFunction);
    props.tables.businessPlans.grantReadWriteData(this.narrativesFunction);
    props.tables.swot.grantReadWriteData(this.narrativesFunction);
    this.narrativesFunction.addToRolePolicy(bedrockPolicy);
    this.narrativesFunction.addToRolePolicy(marketplacePolicy);
  }
}
