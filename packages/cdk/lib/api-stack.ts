import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import { Construct } from 'constructs';

interface ApiStackProps extends cdk.StackProps {
  userPool: cognito.UserPool;
  // Références aux Lambda Functions créées dans d'autres stacks
  catalogLambdas: {
    customerReferencesFunction: lambda.IFunction;
    packagedOfferingsFunction: lambda.IFunction;
    apnDesignationsFunction: lambda.IFunction;
    enterpriseFunction: lambda.IFunction;
  };
  planningLambdas: {
    businessPlansFunction: lambda.IFunction;
    swotFunction: lambda.IFunction;
    swotExportFunction: lambda.IFunction;
    narrativesFunction: lambda.IFunction;
  };
  analyticsLambdas: {
    solutionMatrixFunction: lambda.IFunction;
    solutionMatrixVotingFunction: lambda.IFunction;
    cvpFunction: lambda.IFunction;
    workingBackwardsAnalysisFunction: lambda.IFunction;
    workingBackwardsPostItFunction: lambda.IFunction;
    workingBackwardsPostItActionFunction: lambda.IFunction;
    workingBackwardsExportFunction: lambda.IFunction;
  };
}

export class ApiStack extends cdk.Stack {
  public readonly api: apigateway.RestApi;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    // Création de l'API Gateway
    this.api = new apigateway.RestApi(this, 'AWSPartnerAllianceSuiteApi', {
      restApiName: 'Partner Alliance Suite on AWS API',
      description: 'Partner Alliance Suite on AWS API with Cognito Authentication',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS, // Permet toutes les origines (CloudFront + localhost)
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

    // Authorizer Cognito
    const cognitoAuthorizer = new apigateway.CognitoUserPoolsAuthorizer(this, 'CognitoAuthorizer', {
      cognitoUserPools: [props.userPool],
      identitySource: 'method.request.header.Authorization',
      authorizerName: 'CognitoAuthorizer',
      resultsCacheTtl: cdk.Duration.minutes(5),
    });

    // Configuration CORS commune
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

    // Configuration CORS pour les exports de fichiers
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

    // Créer toutes les routes
    this.createCustomerReferencesRoutes(props.catalogLambdas.customerReferencesFunction, cognitoAuthorizer, corsMethodOptions);
    this.createPackagedOfferingsRoutes(props.catalogLambdas.packagedOfferingsFunction, cognitoAuthorizer, corsMethodOptions);
    this.createAPNDesignationsRoutes(props.catalogLambdas.apnDesignationsFunction, cognitoAuthorizer, corsMethodOptions);
    this.createEnterpriseRoutes(props.catalogLambdas.enterpriseFunction, cognitoAuthorizer, corsMethodOptions);
    
    this.createBusinessPlansRoutes(props.planningLambdas.businessPlansFunction, cognitoAuthorizer, corsMethodOptions, corsFileExportOptions);
    this.createSwotRoutes(props.planningLambdas.swotFunction, props.planningLambdas.swotExportFunction, cognitoAuthorizer, corsMethodOptions, corsFileExportOptions);
    this.createNarrativesRoutes(props.planningLambdas.narrativesFunction, cognitoAuthorizer, corsMethodOptions);
    
    this.createSolutionMatrixRoutes(props.analyticsLambdas.solutionMatrixFunction, props.analyticsLambdas.solutionMatrixVotingFunction, cognitoAuthorizer, corsMethodOptions, corsFileExportOptions);
    this.createCVPRoutes(props.analyticsLambdas.cvpFunction, cognitoAuthorizer, corsMethodOptions);
    this.createWorkingBackwardsRoutes(
      props.analyticsLambdas.workingBackwardsAnalysisFunction,
      props.analyticsLambdas.workingBackwardsPostItFunction,
      props.analyticsLambdas.workingBackwardsPostItActionFunction,
      props.analyticsLambdas.workingBackwardsExportFunction,
      cognitoAuthorizer,
      corsMethodOptions,
      corsFileExportOptions
    );

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: this.api.url,
      description: 'API Gateway URL',
    });

    new cdk.CfnOutput(this, 'ApiId', {
      value: this.api.restApiId,
      description: 'API Gateway ID',
    });
  }

  // Méthodes privées pour créer les routes (à implémenter)
  private createCustomerReferencesRoutes(
    lambdaFunction: lambda.IFunction,
    authorizer: apigateway.CognitoUserPoolsAuthorizer,
    corsOptions: any
  ) {
    const resource = this.api.root.addResource('customer-references');
    const itemResource = resource.addResource('{id}');
    const statsResource = resource.addResource('stats');
    const batchResource = resource.addResource('batch');

    const integration = new apigateway.LambdaIntegration(lambdaFunction, { proxy: true });

    resource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    resource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    statsResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    batchResource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
  }

  private createPackagedOfferingsRoutes(
    lambdaFunction: lambda.IFunction,
    authorizer: apigateway.CognitoUserPoolsAuthorizer,
    corsOptions: any
  ) {
    const resource = this.api.root.addResource('packaged-offerings');
    const itemResource = resource.addResource('{id}');
    const statsResource = resource.addResource('stats');
    const batchResource = resource.addResource('batch');

    const integration = new apigateway.LambdaIntegration(lambdaFunction, { proxy: true });

    resource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    resource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    statsResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    batchResource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
  }

  private createAPNDesignationsRoutes(
    lambdaFunction: lambda.IFunction,
    authorizer: apigateway.CognitoUserPoolsAuthorizer,
    corsOptions: any
  ) {
    const resource = this.api.root.addResource('apn-designations');
    const itemResource = resource.addResource('{id}');

    const integration = new apigateway.LambdaIntegration(lambdaFunction, { proxy: true });

    resource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    resource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
  }

  private createEnterpriseRoutes(
    lambdaFunction: lambda.IFunction,
    authorizer: apigateway.CognitoUserPoolsAuthorizer,
    corsOptions: any
  ) {
    const resource = this.api.root.addResource('enterprise');
    const aiPopulateResource = resource.addResource('ai-populate');
    const existsResource = resource.addResource('exists');

    const integration = new apigateway.LambdaIntegration(lambdaFunction, { proxy: true });

    resource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    resource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    resource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    aiPopulateResource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    existsResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
  }

  private createBusinessPlansRoutes(
    lambdaFunction: lambda.IFunction,
    authorizer: apigateway.CognitoUserPoolsAuthorizer,
    corsOptions: any,
    corsFileOptions: any
  ) {
    const resource = this.api.root.addResource('business-plans');
    const itemResource = resource.addResource('{id}');
    const completionResource = itemResource.addResource('completion');
    const roadmapResource = itemResource.addResource('roadmap');
    const roadmapExportResource = roadmapResource.addResource('export');
    const roadmapExportPptxResource = roadmapExportResource.addResource('pptx');

    const integration = new apigateway.LambdaIntegration(lambdaFunction, { proxy: true });

    resource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    resource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    completionResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    roadmapExportPptxResource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsFileOptions });
  }

  private createSwotRoutes(
    swotFunction: lambda.IFunction,
    swotExportFunction: lambda.IFunction,
    authorizer: apigateway.CognitoUserPoolsAuthorizer,
    corsOptions: any,
    corsFileOptions: any
  ) {
    const resource = this.api.root.addResource('swot');
    const businessPlanResource = resource.addResource('business-plan').addResource('{businessPlanId}');
    const businessPlanItemsResource = resource.addResource('{businessPlanId}').addResource('items');
    const itemsResource = resource.addResource('items');
    const itemResource = itemsResource.addResource('{id}');
    const exportResource = businessPlanResource.addResource('export');
    const exportPptxResource = exportResource.addResource('powerpoint');

    // Routes SWOT export via business-plans
    const businessPlansResource = this.api.root.getResource('business-plans');
    if (businessPlansResource) {
      const bpItemResource = businessPlansResource.getResource('{id}');
      if (bpItemResource) {
        const swotExportResource = bpItemResource.addResource('swot-export');
        const swotExportPptxResource = swotExportResource.addResource('pptx');
        const swotExportIntegration = new apigateway.LambdaIntegration(swotExportFunction, { proxy: true });
        swotExportPptxResource.addMethod('POST', swotExportIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsFileOptions });
      }
    }

    const integration = new apigateway.LambdaIntegration(swotFunction, { proxy: true });

    businessPlanResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    businessPlanItemsResource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    exportPptxResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsFileOptions });
  }

  private createNarrativesRoutes(
    lambdaFunction: lambda.IFunction,
    authorizer: apigateway.CognitoUserPoolsAuthorizer,
    corsOptions: any
  ) {
    const resource = this.api.root.addResource('narratives');
    const cvpResource = resource.addResource('cvp').addResource('{cvpId}');
    const businessPlanResource = resource.addResource('business-plan').addResource('{businessPlanId}');
    const solutionMatrixResource = resource.addResource('solution-matrix').addResource('{solutionMatrixId}');
    const itemResource = resource.addResource('{id}');
    const itemPromptResource = itemResource.addResource('prompt');
    const versionResource = itemResource.addResource('{version}');
    const generateResource = resource.addResource('generate');
    const testResource = resource.addResource('test');
    const modelsResource = resource.addResource('models');
    const promptResource = resource.addResource('prompt');

    const integration = new apigateway.LambdaIntegration(lambdaFunction, { proxy: true });

    cvpResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    businessPlanResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    solutionMatrixResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    versionResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    generateResource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    testResource.addMethod('GET', integration, { authorizationType: apigateway.AuthorizationType.NONE, ...corsOptions });
    modelsResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    promptResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemPromptResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
  }

  private createSolutionMatrixRoutes(
    solutionMatrixFunction: lambda.IFunction,
    votingFunction: lambda.IFunction,
    authorizer: apigateway.CognitoUserPoolsAuthorizer,
    corsOptions: any,
    corsFileOptions: any
  ) {
    const resource = this.api.root.addResource('solution-matrix');
    const itemResource = resource.addResource('{id}');
    const linkedDataResource = itemResource.addResource('linked-data');
    const validateLinksResource = itemResource.addResource('validate-links');
    const cellResource = itemResource.addResource('cell').addResource('{vertical}').addResource('{horizontal}');
    
    // Voting routes
    const voteResource = itemResource.addResource('vote');
    const voteVerticalResource = voteResource.addResource('vertical').addResource('{index}');
    const voteHorizontalResource = voteResource.addResource('horizontal').addResource('{index}');
    const votesResource = itemResource.addResource('votes');
    
    // Roadmap routes
    const roadmapResource = itemResource.addResource('roadmap');
    const workstreamsResource = roadmapResource.addResource('workstreams');
    const workstreamResource = workstreamsResource.addResource('{workstreamId}');
    const activitiesResource = workstreamResource.addResource('activities');
    const activityResource = activitiesResource.addResource('{activityId}');
    const milestonesResource = workstreamResource.addResource('milestones');
    const milestoneResource = milestonesResource.addResource('{milestoneId}');
    
    // Export routes
    const exportResource = itemResource.addResource('export');
    const exportPptxResource = exportResource.addResource('pptx');

    const integration = new apigateway.LambdaIntegration(solutionMatrixFunction, { proxy: true });
    const votingIntegration = new apigateway.LambdaIntegration(votingFunction, { proxy: true });

    // CRUD routes
    resource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    resource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('PATCH', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    
    // Linked data and validation
    linkedDataResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    validateLinksResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    cellResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    
    // Voting routes
    voteVerticalResource.addMethod('POST', votingIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    voteHorizontalResource.addMethod('POST', votingIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    votesResource.addMethod('DELETE', votingIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    
    // Roadmap routes
    roadmapResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    roadmapResource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    roadmapResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    roadmapResource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    
    workstreamsResource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    workstreamResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    workstreamResource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    
    activitiesResource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    activityResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    activityResource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    
    milestonesResource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    milestoneResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    milestoneResource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    
    // Export route
    exportPptxResource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsFileOptions });
  }

  private createCVPRoutes(
    lambdaFunction: lambda.IFunction,
    authorizer: apigateway.CognitoUserPoolsAuthorizer,
    corsOptions: any
  ) {
    const resource = this.api.root.addResource('cvp');
    const itemResource = resource.addResource('{id}');
    const statsResource = resource.addResource('stats');

    const integration = new apigateway.LambdaIntegration(lambdaFunction, { proxy: true });

    resource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    resource.addMethod('POST', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('PUT', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    itemResource.addMethod('DELETE', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    statsResource.addMethod('GET', integration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
  }

  private createWorkingBackwardsRoutes(
    analysisFunction: lambda.IFunction,
    postItFunction: lambda.IFunction,
    postItActionFunction: lambda.IFunction,
    exportFunction: lambda.IFunction,
    authorizer: apigateway.CognitoUserPoolsAuthorizer,
    corsOptions: any,
    corsFileOptions: any
  ) {
    // Working Backwards Analysis routes
    const analysisResource = this.api.root.addResource('working-backwards-analysis');
    const analysisItemResource = analysisResource.addResource('{id}');

    const analysisIntegration = new apigateway.LambdaIntegration(analysisFunction, { proxy: true });

    analysisResource.addMethod('GET', analysisIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    analysisResource.addMethod('POST', analysisIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    analysisItemResource.addMethod('GET', analysisIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    analysisItemResource.addMethod('PUT', analysisIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    analysisItemResource.addMethod('DELETE', analysisIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });

    // Working Backwards Post-it routes
    const postItResource = this.api.root.addResource('working-backwards-postit');
    const postItItemResource = postItResource.addResource('{id}');
    const postItActionResource = postItItemResource.addResource('{action}');

    const postItIntegration = new apigateway.LambdaIntegration(postItFunction, { proxy: true });
    const postItActionIntegration = new apigateway.LambdaIntegration(postItActionFunction, { proxy: true });

    postItResource.addMethod('GET', postItIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    postItResource.addMethod('POST', postItIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    postItItemResource.addMethod('GET', postItIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    postItItemResource.addMethod('PUT', postItIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    postItItemResource.addMethod('DELETE', postItIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });
    postItActionResource.addMethod('POST', postItActionIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsOptions });

    // Working Backwards Export routes
    const cvpResource = this.api.root.getResource('cvp');
    if (cvpResource) {
      const cvpItemResource = cvpResource.getResource('{id}');
      if (cvpItemResource) {
        const exportResource = cvpItemResource.addResource('working-backwards-export');
        const exportPptxResource = exportResource.addResource('pptx');
        const exportIntegration = new apigateway.LambdaIntegration(exportFunction, { proxy: true });
        exportPptxResource.addMethod('POST', exportIntegration, { authorizer, authorizationType: apigateway.AuthorizationType.COGNITO, ...corsFileOptions });
      }
    }
  }
}
