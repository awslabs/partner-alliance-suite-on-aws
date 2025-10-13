import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import * as path from 'path';

interface ApiStackProps extends cdk.StackProps {
  userPool: cognito.UserPool;
  userPoolClient: cognito.UserPoolClient;
  authenticatedRole: iam.Role;
  tables: {
    customerReferences: dynamodb.Table;
    packagedOfferings: dynamodb.Table;
    apnDesignations: dynamodb.Table;
    solutionMatrix: dynamodb.Table;
    cvp: dynamodb.Table;
    workingBackwardsAnalysis: dynamodb.Table;
    workingBackwardsPostIt: dynamodb.Table;
    narratives: dynamodb.Table;
    businessPlans: dynamodb.Table;
    swot: dynamodb.Table;
    enterprise: dynamodb.Table;
  };
}

export class ApiStack extends cdk.Stack {
  public readonly api: apigateway.RestApi;
  public readonly customerReferencesFunction: lambda.Function;
  public readonly packagedOfferingsFunction: lambda.Function;
  public readonly apnDesignationsFunction: lambda.Function;
  public readonly solutionMatrixFunction: lambda.Function;
  public readonly solutionMatrixVotingFunction: lambda.Function;
  public readonly cvpFunction: lambda.Function;
  public readonly workingBackwardsAnalysisFunction: lambda.Function;
  public readonly workingBackwardsPostItFunction: lambda.Function;
  public readonly workingBackwardsExportFunction: lambda.Function;
  public readonly narrativesFunction: lambda.Function;
  public readonly businessPlansFunction: lambda.Function;
  public readonly swotFunction: lambda.Function;
  public readonly swotExportFunction: lambda.Function;
  public readonly enterpriseFunction: lambda.Function;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    // Création de l'API Gateway
    this.api = new apigateway.RestApi(this, 'AWSPartnerAllianceSuiteApi', {
      restApiName: 'Partner Alliance Suite on AWS API',
      description: 'Partner Alliance Suite on AWS API with Cognito Authentication',
      defaultCorsPreflightOptions: {
        allowOrigins: ['http://localhost:5173', 'https://localhost:5173'],
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [
          'Content-Type',
          'X-Amz-Date',
          'Authorization',
          'X-Api-Key',
          'X-Amz-Security-Token',
          'Accept',
          'Origin',
          'Referer',
          'User-Agent',
          'Access-Control-Request-Method',
          'Access-Control-Request-Headers'
        ],
        allowCredentials: false,
        exposeHeaders: [
          'Content-Length',
          'Content-Type',
          'Date',
          'X-Amzn-RequestId',
          'Access-Control-Allow-Origin',
          'Access-Control-Allow-Methods',
          'Access-Control-Allow-Headers'
        ]
      },
      deployOptions: {
        stageName: 'prod',
        throttlingRateLimit: 100,
        throttlingBurstLimit: 200,
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        dataTraceEnabled: true,
        metricsEnabled: true,
      },
    });

    // Authorizer Cognito avec configuration explicite et debug
    const cognitoAuthorizer = new apigateway.CognitoUserPoolsAuthorizer(this, 'CognitoAuthorizer', {
      cognitoUserPools: [props.userPool],
      identitySource: 'method.request.header.Authorization',
      authorizerName: 'CognitoAuthorizer',
      resultsCacheTtl: cdk.Duration.minutes(5), // Réduire le cache pour debug
    });

    // Debug: Afficher les informations de l'authorizer
    new cdk.CfnOutput(this, 'AuthorizerUserPoolArn', {
      value: props.userPool.userPoolArn,
      description: 'User Pool ARN utilisé par l\'authorizer',
      exportName: 'AuthorizerUserPoolArn',
    });

    // Politique IAM commune pour DynamoDB
    const dynamoDbPolicy = new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: [
        'dynamodb:GetItem',
        'dynamodb:PutItem',
        'dynamodb:UpdateItem',
        'dynamodb:DeleteItem',
        'dynamodb:Query',
        'dynamodb:Scan',
      ],
      resources: [
        props.tables.customerReferences.tableArn,
        props.tables.packagedOfferings.tableArn,
        props.tables.apnDesignations.tableArn,
        props.tables.solutionMatrix.tableArn,
        props.tables.cvp.tableArn,
        props.tables.workingBackwardsAnalysis.tableArn,
        props.tables.workingBackwardsPostIt.tableArn,
        props.tables.narratives.tableArn,
        props.tables.businessPlans.tableArn,
        props.tables.swot.tableArn,
        props.tables.enterprise.tableArn,
        `${props.tables.customerReferences.tableArn}/index/*`,
        `${props.tables.packagedOfferings.tableArn}/index/*`,
        `${props.tables.apnDesignations.tableArn}/index/*`,
        `${props.tables.solutionMatrix.tableArn}/index/*`,
        `${props.tables.cvp.tableArn}/index/*`,
        `${props.tables.workingBackwardsAnalysis.tableArn}/index/*`,
        `${props.tables.workingBackwardsPostIt.tableArn}/index/*`,
        `${props.tables.narratives.tableArn}/index/*`,
        `${props.tables.businessPlans.tableArn}/index/*`,
        `${props.tables.swot.tableArn}/index/*`,
        `${props.tables.enterprise.tableArn}/index/*`,
      ],
    });

    // Politique IAM pour Amazon Bedrock
    const bedrockPolicy = new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: [
        'bedrock:InvokeModel',
        'bedrock:InvokeModelWithResponseStream',
        'bedrock:ListFoundationModels', // Permission pour lister les modèles disponibles
        'bedrock:GetInferenceProfile',
        'bedrock:ListInferenceProfiles',
      ],
      resources: [
        `arn:aws:bedrock:${this.region}::foundation-model/*`,
        `arn:aws:bedrock:${this.region}:${this.account}:inference-profile/*`,
        '*', // ListFoundationModels et ListInferenceProfiles nécessitent une permission sur toutes les ressources
      ],
    });

    // Lambda Function pour Customer References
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

    // Lambda Function pour Packaged Offerings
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

    // Lambda Function pour APN Designations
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

    // Lambda Function pour Solution Matrix (avec plus de ressources pour l'export PPTX)
    this.solutionMatrixFunction = new lambda.Function(this, 'SolutionMatrixFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/solution-matrix/handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'solution-matrix',
      environment: {
        SOLUTION_MATRIX_TABLE_NAME: props.tables.solutionMatrix.tableName,
        CUSTOMER_REFERENCES_TABLE_NAME: props.tables.customerReferences.tableName,
        PACKAGED_OFFERINGS_TABLE_NAME: props.tables.packagedOfferings.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(60), // Augmenté pour l'export PPTX
      memorySize: 512, // Augmenté pour l'export PPTX
      description: 'Solution Matrix domain handler with PPTX export - v2',
    });

    // Lambda Function pour Solution Matrix Voting
    this.solutionMatrixVotingFunction = new lambda.Function(this, 'SolutionMatrixVotingFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/solution-matrix/handlers/voting-handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'solution-matrix-voting',
      environment: {
        SOLUTION_MATRIX_TABLE_NAME: props.tables.solutionMatrix.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'Solution Matrix voting handler',
    });

    // Lambda Function pour CVP
    this.cvpFunction = new lambda.Function(this, 'CVPFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/cvp/handlers/cvp-handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'cvp',
      environment: {
        CVP_TABLE_NAME: props.tables.cvp.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'CVP domain handler',
    });

    // Lambda Function pour Working Backwards Analysis
    this.workingBackwardsAnalysisFunction = new lambda.Function(this, 'WorkingBackwardsAnalysisFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/cvp/handlers/working-backwards-handler.workingBackwardsAnalysisHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'working-backwards-analysis',
      environment: {
        WORKING_BACKWARDS_ANALYSIS_TABLE_NAME: props.tables.workingBackwardsAnalysis.tableName,
        WORKING_BACKWARDS_POSTIT_TABLE_NAME: props.tables.workingBackwardsPostIt.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'Working Backwards Analysis handler',
    });

    // Lambda Function pour Working Backwards Post-it
    this.workingBackwardsPostItFunction = new lambda.Function(this, 'WorkingBackwardsPostItFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/cvp/handlers/working-backwards-handler.workingBackwardsPostItHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'working-backwards-postit',
      environment: {
        WORKING_BACKWARDS_ANALYSIS_TABLE_NAME: props.tables.workingBackwardsAnalysis.tableName,
        WORKING_BACKWARDS_POSTIT_TABLE_NAME: props.tables.workingBackwardsPostIt.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'Working Backwards Post-it handler',
    });

    // Lambda Function pour Working Backwards Export (avec plus de ressources pour l'export PPTX)
    this.workingBackwardsExportFunction = new lambda.Function(this, 'WorkingBackwardsExportFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/cvp/handlers/working-backwards-export-handler.workingBackwardsExportHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'working-backwards-export',
      environment: {
        WORKING_BACKWARDS_ANALYSIS_TABLE_NAME: props.tables.workingBackwardsAnalysis.tableName,
        WORKING_BACKWARDS_POSTIT_TABLE_NAME: props.tables.workingBackwardsPostIt.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(60), // Augmenté pour l'export PPTX
      memorySize: 512, // Augmenté pour l'export PPTX
      description: 'Working Backwards Export handler with PPTX generation',
    });

    // Lambda Function pour Narratives (avec plus de ressources pour Bedrock et génération de contenu)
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
      timeout: cdk.Duration.seconds(120), // Augmenté pour les appels Bedrock
      memorySize: 1024, // Augmenté pour le traitement de contenu
      description: 'Narratives domain handler with Amazon Bedrock integration (Refactored)',
    });

    // Lambda Function pour Business Plans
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

    // Lambda Function pour SWOT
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

    // Lambda Function pour SWOT Export (avec plus de ressources pour l'export PPTX)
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
      timeout: cdk.Duration.seconds(60), // Plus de temps pour la génération PPTX
      memorySize: 1024, // Plus de mémoire pour JSZip
      description: 'SWOT export PPTX handler with OpenXML + JSZip',
    });

    // Lambda Function pour Enterprise (avec plus de ressources pour Bedrock et IA)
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
      timeout: cdk.Duration.seconds(60), // Plus de temps pour les appels Bedrock
      memorySize: 512, // Mémoire suffisante pour les opérations IA
      description: 'Enterprise domain handler with Amazon Bedrock integration for AI population',
    });

    // Attribution des permissions DynamoDB aux fonctions Lambda
    this.customerReferencesFunction.addToRolePolicy(dynamoDbPolicy);
    this.packagedOfferingsFunction.addToRolePolicy(dynamoDbPolicy);
    this.apnDesignationsFunction.addToRolePolicy(dynamoDbPolicy);
    this.solutionMatrixFunction.addToRolePolicy(dynamoDbPolicy);
    this.solutionMatrixVotingFunction.addToRolePolicy(dynamoDbPolicy);
    this.cvpFunction.addToRolePolicy(dynamoDbPolicy);
    this.workingBackwardsAnalysisFunction.addToRolePolicy(dynamoDbPolicy);
    this.workingBackwardsPostItFunction.addToRolePolicy(dynamoDbPolicy);
    this.workingBackwardsExportFunction.addToRolePolicy(dynamoDbPolicy);
    this.narrativesFunction.addToRolePolicy(dynamoDbPolicy);
    this.businessPlansFunction.addToRolePolicy(dynamoDbPolicy);
    this.swotFunction.addToRolePolicy(dynamoDbPolicy);
    this.swotExportFunction.addToRolePolicy(dynamoDbPolicy);
    this.enterpriseFunction.addToRolePolicy(dynamoDbPolicy);

    // Attribution des permissions Bedrock aux fonctions qui en ont besoin
    this.narrativesFunction.addToRolePolicy(bedrockPolicy);
    this.enterpriseFunction.addToRolePolicy(bedrockPolicy);

    // Ajout des permissions API Gateway au rôle authentifié de l'Identity Pool
    // Utilisation d'un ARN générique pour éviter la dépendance circulaire
    const apiGatewayPolicy = new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: [
        'execute-api:Invoke'
      ],
      resources: [
        `arn:aws:execute-api:${this.region}:${this.account}:*/*/*`
      ]
    });

    // Ajouter la politique au rôle authentifié
    props.authenticatedRole.addToPolicy(apiGatewayPolicy);

    // Log pour debug
    new cdk.CfnOutput(this, 'ApiGatewayExecuteApiArn', {
      value: `arn:aws:execute-api:${this.region}:${this.account}:${this.api.restApiId}/*/*`,
      description: 'API Gateway Execute API ARN for permissions',
      exportName: 'ApiGatewayExecuteApiArn',
    });

    // Routes directes par domaine (sans préfixe /api)

    // Routes Customer References
    const customerReferencesResource = this.api.root.addResource('customer-references');
    const customerReferenceResource = customerReferencesResource.addResource('{id}');
    const customerReferencesStatsResource = customerReferencesResource.addResource('stats');
    const customerReferencesBatchResource = customerReferencesResource.addResource('batch');

    // Intégrations Lambda pour Customer References
    const customerReferencesIntegration = new apigateway.LambdaIntegration(this.customerReferencesFunction, {
      proxy: true,
    });

    // Configuration CORS commune pour les méthodes
    const corsMethodOptions = {
      methodResponses: [{
        statusCode: '200',
        responseHeaders: {
          'Access-Control-Allow-Origin': true,
          'Access-Control-Allow-Headers': true,
          'Access-Control-Allow-Methods': true,
        },
      }],
    };

    // Configuration CORS spéciale pour les exports de fichiers binaires (PPTX, etc.)
    const corsFileExportOptions = {
      methodResponses: [{
        statusCode: '200',
        responseHeaders: {
          'Access-Control-Allow-Origin': true,
          'Access-Control-Allow-Headers': true,
          'Access-Control-Allow-Methods': true,
          'Content-Type': true,
          'Content-Disposition': true,
          'Content-Length': true,
        },
      }],
    };

    // Méthodes Customer References avec configuration d'authorizer corrigée
    customerReferencesResource.addMethod('GET', customerReferencesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    customerReferencesResource.addMethod('POST', customerReferencesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    // La méthode OPTIONS est automatiquement créée par la configuration CORS

    customerReferenceResource.addMethod('GET', customerReferencesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    customerReferenceResource.addMethod('PUT', customerReferencesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    customerReferenceResource.addMethod('DELETE', customerReferencesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    // Stats endpoint for Customer References
    customerReferencesStatsResource.addMethod('GET', customerReferencesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    // Batch endpoint for Customer References
    customerReferencesBatchResource.addMethod('POST', customerReferencesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    // Routes Packaged Offerings
    const packagedOfferingsResource = this.api.root.addResource('packaged-offerings');
    const packagedOfferingResource = packagedOfferingsResource.addResource('{id}');
    const packagedOfferingsStatsResource = packagedOfferingsResource.addResource('stats');
    const packagedOfferingsBatchResource = packagedOfferingsResource.addResource('batch');

    // Intégrations Lambda pour Packaged Offerings
    const packagedOfferingsIntegration = new apigateway.LambdaIntegration(this.packagedOfferingsFunction, {
      proxy: true,
    });

    // Méthodes Packaged Offerings
    packagedOfferingsResource.addMethod('GET', packagedOfferingsIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    packagedOfferingsResource.addMethod('POST', packagedOfferingsIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    packagedOfferingResource.addMethod('GET', packagedOfferingsIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    packagedOfferingResource.addMethod('PUT', packagedOfferingsIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    packagedOfferingResource.addMethod('DELETE', packagedOfferingsIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Stats endpoint for Packaged Offerings
    packagedOfferingsStatsResource.addMethod('GET', packagedOfferingsIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Batch endpoint for Packaged Offerings
    packagedOfferingsBatchResource.addMethod('POST', packagedOfferingsIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    // Routes APN Designations
    const apnDesignationsResource = this.api.root.addResource('apn-designations');
    const apnDesignationResource = apnDesignationsResource.addResource('{id}');

    // Intégrations Lambda pour APN Designations
    const apnDesignationsIntegration = new apigateway.LambdaIntegration(this.apnDesignationsFunction, {
      proxy: true,
    });

    // Méthodes APN Designations
    apnDesignationsResource.addMethod('GET', apnDesignationsIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    apnDesignationsResource.addMethod('POST', apnDesignationsIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    apnDesignationResource.addMethod('GET', apnDesignationsIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    apnDesignationResource.addMethod('PUT', apnDesignationsIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    apnDesignationResource.addMethod('DELETE', apnDesignationsIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Routes Solution Matrix
    const solutionMatrixResource = this.api.root.addResource('solution-matrix');
    const solutionMatrixItemResource = solutionMatrixResource.addResource('{id}');
    const solutionMatrixLinkedDataResource = solutionMatrixItemResource.addResource('linked-data');
    const solutionMatrixValidateLinksResource = solutionMatrixItemResource.addResource('validate-links');
    const solutionMatrixCellResource = solutionMatrixItemResource.addResource('cell').addResource('{vertical}').addResource('{horizontal}');

    // Routes pour les votes
    const solutionMatrixVoteResource = solutionMatrixItemResource.addResource('vote');
    const solutionMatrixVoteVerticalResource = solutionMatrixVoteResource.addResource('vertical').addResource('{index}');
    const solutionMatrixVoteHorizontalResource = solutionMatrixVoteResource.addResource('horizontal').addResource('{index}');
    const solutionMatrixVotesResource = solutionMatrixItemResource.addResource('votes');

    // Intégrations Lambda pour Solution Matrix
    const solutionMatrixIntegration = new apigateway.LambdaIntegration(this.solutionMatrixFunction, {
      proxy: true,
    });

    // Intégration Lambda pour Solution Matrix Voting
    const solutionMatrixVotingIntegration = new apigateway.LambdaIntegration(this.solutionMatrixVotingFunction, {
      proxy: true,
    });

    // Méthodes Solution Matrix
    solutionMatrixResource.addMethod('GET', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixResource.addMethod('POST', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixItemResource.addMethod('GET', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixItemResource.addMethod('PUT', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixItemResource.addMethod('PATCH', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixItemResource.addMethod('DELETE', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Endpoint pour récupérer les données liées
    solutionMatrixLinkedDataResource.addMethod('GET', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Endpoint pour valider les liens
    solutionMatrixValidateLinksResource.addMethod('POST', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Endpoint pour mettre à jour une cellule spécifique
    solutionMatrixCellResource.addMethod('PUT', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Méthodes pour les votes (avec fonction dédiée)
    solutionMatrixVoteVerticalResource.addMethod('POST', solutionMatrixVotingIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    solutionMatrixVoteHorizontalResource.addMethod('POST', solutionMatrixVotingIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    solutionMatrixVotesResource.addMethod('DELETE', solutionMatrixVotingIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Routes Roadmap pour Solution Matrix
    const solutionMatrixRoadmapResource = solutionMatrixItemResource.addResource('roadmap');
    const solutionMatrixWorkstreamsResource = solutionMatrixRoadmapResource.addResource('workstreams');
    const solutionMatrixWorkstreamResource = solutionMatrixWorkstreamsResource.addResource('{workstreamId}');
    const solutionMatrixActivitiesResource = solutionMatrixWorkstreamResource.addResource('activities');
    const solutionMatrixActivityResource = solutionMatrixActivitiesResource.addResource('{activityId}');
    const solutionMatrixMilestonesResource = solutionMatrixWorkstreamResource.addResource('milestones');
    const solutionMatrixMilestoneResource = solutionMatrixMilestonesResource.addResource('{milestoneId}');

    // Méthodes Roadmap
    solutionMatrixRoadmapResource.addMethod('GET', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixRoadmapResource.addMethod('POST', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixRoadmapResource.addMethod('PUT', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixRoadmapResource.addMethod('DELETE', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Méthodes Workstreams
    solutionMatrixWorkstreamsResource.addMethod('POST', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixWorkstreamResource.addMethod('PUT', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixWorkstreamResource.addMethod('DELETE', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Méthodes Activities
    solutionMatrixActivitiesResource.addMethod('POST', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixActivityResource.addMethod('PUT', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixActivityResource.addMethod('DELETE', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Méthodes Milestones
    solutionMatrixMilestonesResource.addMethod('POST', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixMilestoneResource.addMethod('PUT', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    solutionMatrixMilestoneResource.addMethod('DELETE', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Routes Export pour Solution Matrix
    const solutionMatrixExportResource = solutionMatrixItemResource.addResource('export');
    const solutionMatrixExportPptxResource = solutionMatrixExportResource.addResource('pptx');

    // Méthodes Export PPTX - Configuration spéciale pour les fichiers binaires
    solutionMatrixExportPptxResource.addMethod('POST', solutionMatrixIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsFileExportOptions,
      requestParameters: {
        'method.request.header.Authorization': true
      },
    });

    // Routes CVP
    const cvpResource = this.api.root.addResource('cvp');
    const cvpItemResource = cvpResource.addResource('{id}');
    const cvpStatsResource = cvpResource.addResource('stats');

    // Intégrations Lambda pour CVP
    const cvpIntegration = new apigateway.LambdaIntegration(this.cvpFunction, {
      proxy: true,
    });

    // Méthodes CVP
    cvpResource.addMethod('GET', cvpIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    cvpResource.addMethod('POST', cvpIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    cvpItemResource.addMethod('GET', cvpIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    cvpItemResource.addMethod('PUT', cvpIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    cvpItemResource.addMethod('DELETE', cvpIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Stats endpoint for CVP
    cvpStatsResource.addMethod('GET', cvpIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Routes Export pour CVP Working Backwards
    const cvpWorkingBackwardsExportResource = cvpItemResource.addResource('working-backwards-export');
    const cvpWorkingBackwardsExportPptxResource = cvpWorkingBackwardsExportResource.addResource('pptx');

    // Intégrations Lambda pour Working Backwards Export
    const workingBackwardsExportIntegration = new apigateway.LambdaIntegration(this.workingBackwardsExportFunction, {
      proxy: true,
    });

    // Méthodes Export PPTX Working Backwards - Configuration spéciale pour les fichiers binaires
    cvpWorkingBackwardsExportPptxResource.addMethod('POST', workingBackwardsExportIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsFileExportOptions,
      requestParameters: {
        'method.request.header.Authorization': true
      },
    });

    // Routes Working Backwards Analysis
    const workingBackwardsAnalysisResource = this.api.root.addResource('working-backwards-analysis');
    const workingBackwardsAnalysisItemResource = workingBackwardsAnalysisResource.addResource('{id}');

    // Intégrations Lambda pour Working Backwards Analysis
    const workingBackwardsAnalysisIntegration = new apigateway.LambdaIntegration(this.workingBackwardsAnalysisFunction, {
      proxy: true,
    });

    // Méthodes Working Backwards Analysis
    workingBackwardsAnalysisResource.addMethod('GET', workingBackwardsAnalysisIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    workingBackwardsAnalysisResource.addMethod('POST', workingBackwardsAnalysisIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    workingBackwardsAnalysisItemResource.addMethod('GET', workingBackwardsAnalysisIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    workingBackwardsAnalysisItemResource.addMethod('PUT', workingBackwardsAnalysisIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    workingBackwardsAnalysisItemResource.addMethod('DELETE', workingBackwardsAnalysisIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Routes Working Backwards Post-it
    const workingBackwardsPostItResource = this.api.root.addResource('working-backwards-postit');
    const workingBackwardsPostItItemResource = workingBackwardsPostItResource.addResource('{id}');
    const workingBackwardsPostItActionResource = workingBackwardsPostItItemResource.addResource('{action}');

    // Intégrations Lambda pour Working Backwards Post-it
    const workingBackwardsPostItIntegration = new apigateway.LambdaIntegration(this.workingBackwardsPostItFunction, {
      proxy: true,
    });

    // Méthodes Working Backwards Post-it
    workingBackwardsPostItResource.addMethod('GET', workingBackwardsPostItIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    workingBackwardsPostItResource.addMethod('POST', workingBackwardsPostItIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    workingBackwardsPostItItemResource.addMethod('GET', workingBackwardsPostItIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    workingBackwardsPostItItemResource.addMethod('PUT', workingBackwardsPostItIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    workingBackwardsPostItItemResource.addMethod('DELETE', workingBackwardsPostItIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Actions spéciales pour les post-its (vote/unvote)
    const workingBackwardsPostItActionIntegration = new apigateway.LambdaIntegration(
      new lambda.Function(this, 'WorkingBackwardsPostItActionFunction', {
        runtime: lambda.Runtime.NODEJS_18_X,
        handler: 'domains/cvp/handlers/working-backwards-handler.workingBackwardsPostItActionHandler',
        code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
        functionName: 'working-backwards-postit-action',
        environment: {
          WORKING_BACKWARDS_ANALYSIS_TABLE_NAME: props.tables.workingBackwardsAnalysis.tableName,
          WORKING_BACKWARDS_POSTIT_TABLE_NAME: props.tables.workingBackwardsPostIt.tableName,
          NODE_ENV: 'production',
        },
        timeout: cdk.Duration.seconds(30),
        memorySize: 256,
        description: 'Working Backwards Post-it Action handler',
      }),
      { proxy: true }
    );

    // Ajouter les permissions DynamoDB à la fonction d'action
    const workingBackwardsPostItActionFunction = this.node.findChild('WorkingBackwardsPostItActionFunction') as lambda.Function;
    workingBackwardsPostItActionFunction.addToRolePolicy(dynamoDbPolicy);

    workingBackwardsPostItActionResource.addMethod('POST', workingBackwardsPostItActionIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Routes Narratives
    const narrativesResource = this.api.root.addResource('narratives');
    // Route CVP pour les narratives
    const narrativesCvpResource = narrativesResource.addResource('cvp');
    const narrativesCvpIdResource = narrativesCvpResource.addResource('{cvpId}');

    // Route Business Plan pour les narratives
    const narrativesBusinessPlanResource = narrativesResource.addResource('business-plan');
    const narrativesBusinessPlanIdResource = narrativesBusinessPlanResource.addResource('{businessPlanId}');

    // Route Solution Matrix pour les narratives
    const narrativesSolutionMatrixResource = narrativesResource.addResource('solution-matrix');
    const narrativesSolutionMatrixIdResource = narrativesSolutionMatrixResource.addResource('{solutionMatrixId}');

    const narrativesItemResource = narrativesResource.addResource('{id}');
    const narrativesItemPromptResource = narrativesItemResource.addResource('prompt');
    const narrativesVersionResource = narrativesItemResource.addResource('{version}');
    const narrativesGenerateResource = narrativesResource.addResource('generate');
    const narrativesTestResource = narrativesResource.addResource('test');

    // Intégrations Lambda pour Narratives
    const narrativesIntegration = new apigateway.LambdaIntegration(this.narrativesFunction, {
      proxy: true,
    });

    // Méthodes Narratives
    // GET /narratives/cvp/{cvpId} - Récupère toutes les versions pour un CVP
    narrativesCvpIdResource.addMethod('GET', narrativesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // GET /narratives/business-plan/{businessPlanId} - Récupère toutes les versions pour un Business Plan
    narrativesBusinessPlanIdResource.addMethod('GET', narrativesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // GET /narratives/solution-matrix/{solutionMatrixId} - Récupère toutes les versions pour une Solution Matrix
    narrativesSolutionMatrixIdResource.addMethod('GET', narrativesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // GET /narratives/{id}/{version} - Récupère une version spécifique
    narrativesVersionResource.addMethod('GET', narrativesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // POST /narratives/generate - Génère un nouveau narrative
    narrativesGenerateResource.addMethod('POST', narrativesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // GET /narratives/test - Route de test publique (sans authentification)
    narrativesTestResource.addMethod('GET', narrativesIntegration, {
      authorizationType: apigateway.AuthorizationType.NONE,
      ...corsMethodOptions,
    });

    // Route pour les modèles Bedrock
    const narrativesModelsResource = narrativesResource.addResource('models');

    // GET /narratives/models - Récupère la liste des modèles Bedrock disponibles
    narrativesModelsResource.addMethod('GET', narrativesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Route pour récupérer le prompt utilisé pour la génération
    const narrativesPromptResource = narrativesResource.addResource('prompt');

    // GET /narratives/prompt - Récupère le prompt utilisé pour générer un narrative
    narrativesPromptResource.addMethod('GET', narrativesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // PUT /narratives/{id} - Met à jour un narrative existant
    narrativesItemResource.addMethod('PUT', narrativesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // DELETE /narratives/{id} - Supprime toutes les versions d'un narrative
    narrativesItemResource.addMethod('DELETE', narrativesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // GET /narratives/{id}/prompt - Récupère le prompt utilisé pour générer un narrative spécifique
    narrativesItemPromptResource.addMethod('GET', narrativesIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Routes Business Plans
    const businessPlansResource = this.api.root.addResource('business-plans');
    const businessPlanResource = businessPlansResource.addResource('{id}');

    // Intégrations Lambda pour Business Plans
    const businessPlansIntegration = new apigateway.LambdaIntegration(this.businessPlansFunction, {
      proxy: true,
    });

    // Méthodes Business Plans
    businessPlansResource.addMethod('GET', businessPlansIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    businessPlansResource.addMethod('POST', businessPlansIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    businessPlanResource.addMethod('GET', businessPlansIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    businessPlanResource.addMethod('PUT', businessPlansIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });
    businessPlanResource.addMethod('DELETE', businessPlansIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Route completion pour Business Plans
    const businessPlanCompletionResource = businessPlanResource.addResource('completion');
    businessPlanCompletionResource.addMethod('GET', businessPlansIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // Route export SWOT pour Business Plans
    const businessPlanSwotExportResource = businessPlanResource.addResource('swot-export');
    const businessPlanSwotExportPptxResource = businessPlanSwotExportResource.addResource('pptx');

    // Intégration Lambda pour l'export SWOT
    const swotExportIntegration = new apigateway.LambdaIntegration(this.swotExportFunction, {
      proxy: true,
    });

    // POST /business-plan/{id}/swot-export/pptx - Export SWOT PPTX
    businessPlanSwotExportPptxResource.addMethod('POST', swotExportIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsFileExportOptions,
      requestParameters: {
        'method.request.header.Authorization': true
      },
    });

    // Route export Roadmap pour Business Plans
    const businessPlanRoadmapResource = businessPlanResource.addResource('roadmap');
    const businessPlanRoadmapExportResource = businessPlanRoadmapResource.addResource('export');
    const businessPlanRoadmapExportPptxResource = businessPlanRoadmapExportResource.addResource('pptx');

    // POST /business-plan/{id}/roadmap/export/pptx - Export Roadmap PPTX
    businessPlanRoadmapExportPptxResource.addMethod('POST', businessPlansIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsFileExportOptions,
      requestParameters: {
        'method.request.header.Authorization': true
      },
    });

    // Routes SWOT
    const swotResource = this.api.root.addResource('swot');
    const swotBusinessPlanResource = swotResource.addResource('business-plan').addResource('{businessPlanId}');
    const swotBusinessPlanItemsResource = swotResource.addResource('{businessPlanId}').addResource('items');
    const swotItemsResource = swotResource.addResource('items');
    const swotItemResource = swotItemsResource.addResource('{id}');
    const swotExportResource = swotBusinessPlanResource.addResource('export');
    const swotExportPptxResource = swotExportResource.addResource('powerpoint');

    // Intégrations Lambda pour SWOT
    const swotIntegration = new apigateway.LambdaIntegration(this.swotFunction, {
      proxy: true,
    });

    // Méthodes SWOT
    // GET /swot/business-plan/{businessPlanId} - Récupérer tous les éléments SWOT d'un Business Plan
    swotBusinessPlanResource.addMethod('GET', swotIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // POST /swot/{businessPlanId}/items - Créer un nouvel élément SWOT
    swotBusinessPlanItemsResource.addMethod('POST', swotIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // PUT /swot/items/{id} - Mettre à jour un élément SWOT
    swotItemResource.addMethod('PUT', swotIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // DELETE /swot/items/{id} - Supprimer un élément SWOT
    swotItemResource.addMethod('DELETE', swotIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsMethodOptions,
    });

    // GET /swot/business-plan/{businessPlanId}/export/powerpoint - Export PowerPoint
    swotExportPptxResource.addMethod('GET', swotIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      ...corsFileExportOptions,
      requestParameters: {
        'method.request.header.Authorization': true
      },
    });

    // ============================================================================
    // ROUTES ENTERPRISE
    // ============================================================================

    // Routes Enterprise
    const enterpriseResource = this.api.root.addResource('enterprise');
    const enterpriseAIPopulateResource = enterpriseResource.addResource('ai-populate');
    const enterpriseExistsResource = enterpriseResource.addResource('exists');

    // Intégration Lambda pour Enterprise
    const enterpriseIntegration = new apigateway.LambdaIntegration(this.enterpriseFunction, {
      proxy: true,
    });

    // GET /enterprise - Récupérer l'entreprise configurée
    enterpriseResource.addMethod('GET', enterpriseIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    // PUT /enterprise - Créer ou mettre à jour l'entreprise
    enterpriseResource.addMethod('PUT', enterpriseIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    // DELETE /enterprise - Réinitialiser l'entreprise
    enterpriseResource.addMethod('DELETE', enterpriseIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    // POST /enterprise/ai-populate - Pré-peupler avec l'IA
    enterpriseAIPopulateResource.addMethod('POST', enterpriseIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    // GET /enterprise/exists - Vérifier l'existence de l'entreprise
    enterpriseExistsResource.addMethod('GET', enterpriseIntegration, {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
      requestParameters: {
        'method.request.header.Authorization': true
      },
      ...corsMethodOptions,
    });

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: this.api.url,
      description: 'API Gateway URL',
      exportName: 'ApiUrl',
    });

    new cdk.CfnOutput(this, 'ApiId', {
      value: this.api.restApiId,
      description: 'API Gateway ID',
      exportName: 'ApiId',
    });

    new cdk.CfnOutput(this, 'CustomerReferencesFunctionName', {
      value: this.customerReferencesFunction.functionName,
      description: 'Customer References Lambda Function Name',
      exportName: 'CustomerReferencesFunctionName',
    });

    new cdk.CfnOutput(this, 'PackagedOfferingsFunctionName', {
      value: this.packagedOfferingsFunction.functionName,
      description: 'Packaged Offerings Lambda Function Name',
      exportName: 'PackagedOfferingsFunctionName',
    });

    new cdk.CfnOutput(this, 'APNDesignationsFunctionName', {
      value: this.apnDesignationsFunction.functionName,
      description: 'APN Designations Lambda Function Name',
      exportName: 'APNDesignationsFunctionName',
    });

    new cdk.CfnOutput(this, 'SolutionMatrixFunctionName', {
      value: this.solutionMatrixFunction.functionName,
      description: 'Solution Matrix Lambda Function Name',
      exportName: 'SolutionMatrixFunctionName',
    });

    new cdk.CfnOutput(this, 'CVPFunctionName', {
      value: this.cvpFunction.functionName,
      description: 'CVP Lambda Function Name',
      exportName: 'CVPFunctionName',
    });

    new cdk.CfnOutput(this, 'WorkingBackwardsAnalysisFunctionName', {
      value: this.workingBackwardsAnalysisFunction.functionName,
      description: 'Working Backwards Analysis Lambda Function Name',
      exportName: 'WorkingBackwardsAnalysisFunctionName',
    });

    new cdk.CfnOutput(this, 'WorkingBackwardsPostItFunctionName', {
      value: this.workingBackwardsPostItFunction.functionName,
      description: 'Working Backwards Post-it Lambda Function Name',
      exportName: 'WorkingBackwardsPostItFunctionName',
    });

    new cdk.CfnOutput(this, 'WorkingBackwardsExportFunctionName', {
      value: this.workingBackwardsExportFunction.functionName,
      description: 'Working Backwards Export Lambda Function Name',
      exportName: 'WorkingBackwardsExportFunctionName',
    });

    new cdk.CfnOutput(this, 'SwotExportFunctionName', {
      value: this.swotExportFunction.functionName,
      description: 'SWOT Export Lambda Function Name',
      exportName: 'SwotExportFunctionName',
    });

    new cdk.CfnOutput(this, 'EnterpriseFunctionName', {
      value: this.enterpriseFunction.functionName,
      description: 'Enterprise Lambda Function Name',
      exportName: 'EnterpriseFunctionName',
    });
  }
}