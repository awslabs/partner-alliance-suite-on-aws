import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import * as path from 'path';

interface CatalogLambdasStackProps extends cdk.StackProps {
  tables: {
    customerReferences: dynamodb.Table;
    packagedOfferings: dynamodb.Table;
    apnDesignations: dynamodb.Table;
    enterprise: dynamodb.Table;
  };
}

export class CatalogLambdasStack extends cdk.Stack {
  public readonly customerReferencesFunction: lambda.Function;
  public readonly packagedOfferingsFunction: lambda.Function;
  public readonly apnDesignationsFunction: lambda.Function;
  public readonly enterpriseFunction: lambda.Function;

  constructor(scope: Construct, id: string, props: CatalogLambdasStackProps) {
    super(scope, id, props);

    // Politique IAM pour Amazon Bedrock (pour Enterprise)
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

    // Customer References Lambda
    this.customerReferencesFunction = new lambda.Function(this, 'CustomerReferencesFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/customer-references/handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'customer-references',
      environment: {
        CUSTOMER_REFERENCES_TABLE_NAME: props.tables.customerReferences.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'Customer References domain handler',
    });

    props.tables.customerReferences.grantReadWriteData(this.customerReferencesFunction);

    // Packaged Offerings Lambda
    this.packagedOfferingsFunction = new lambda.Function(this, 'PackagedOfferingsFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/packaged-offerings/handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'packaged-offerings',
      environment: {
        PACKAGED_OFFERINGS_TABLE_NAME: props.tables.packagedOfferings.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'Packaged Offerings domain handler',
    });

    props.tables.packagedOfferings.grantReadWriteData(this.packagedOfferingsFunction);

    // APN Designations Lambda
    this.apnDesignationsFunction = new lambda.Function(this, 'APNDesignationsFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/apn-designations/handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'apn-designations',
      environment: {
        APN_DESIGNATIONS_TABLE_NAME: props.tables.apnDesignations.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'APN Designations domain handler',
    });

    props.tables.apnDesignations.grantReadWriteData(this.apnDesignationsFunction);

    // Enterprise Lambda
    this.enterpriseFunction = new lambda.Function(this, 'EnterpriseFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/enterprise/handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'enterprise',
      environment: {
        ENTERPRISE_TABLE_NAME: props.tables.enterprise.tableName,
        BEDROCK_MODEL_ID: 'anthropic.claude-3-haiku-20240307-v1:0',
        BEDROCK_REGION: this.region,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(60),
      memorySize: 512,
      description: 'Enterprise domain handler with Amazon Bedrock integration for AI population',
    });

    props.tables.enterprise.grantReadWriteData(this.enterpriseFunction);
    this.enterpriseFunction.addToRolePolicy(bedrockPolicy);
    this.enterpriseFunction.addToRolePolicy(marketplacePolicy);
  }
}
