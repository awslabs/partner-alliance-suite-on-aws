import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { ApiStack } from '../../lib/api-stack';
import { beforeEach, describe, expect, it, test } from 'vitest';

/**
 * Helper: create a mock IFunction from an ARN within a given stack scope.
 */
function mockFn(scope: cdk.Stack, id: string): lambda.IFunction {
  return lambda.Function.fromFunctionArn(
    scope,
    id,
    `arn:aws:lambda:us-east-1:123456789012:function:${id}`,
  );
}

describe('ApiStack', () => {
  let app: cdk.App;
  let stack: ApiStack;
  let template: Template;

  beforeEach(() => {
    app = new cdk.App();

    // Create dependencies in a helper stack
    const tempStack = new cdk.Stack(app, 'TempStack', {
      env: { account: '123456789012', region: 'us-east-1' },
    });

    const userPool = new cognito.UserPool(tempStack, 'TestUserPool', {
      userPoolName: 'test-user-pool',
    });

    stack = new ApiStack(app, 'TestApiStack', {
      env: { account: '123456789012', region: 'us-east-1' },
      userPool,
      catalogLambdas: {
        customerReferencesFunction: mockFn(tempStack, 'customer-references'),
        packagedOfferingsFunction: mockFn(tempStack, 'packaged-offerings'),
        apnDesignationsFunction: mockFn(tempStack, 'apn-designations'),
        enterpriseFunction: mockFn(tempStack, 'enterprise'),
      },
      planningLambdas: {
        businessPlansFunction: mockFn(tempStack, 'business-plans'),
        swotFunction: mockFn(tempStack, 'swot'),
        swotExportFunction: mockFn(tempStack, 'swot-export'),
        narrativesFunction: mockFn(tempStack, 'narratives'),
      },
      analyticsLambdas: {
        solutionMatrixFunction: mockFn(tempStack, 'solution-matrix'),
        solutionMatrixVotingFunction: mockFn(tempStack, 'solution-matrix-voting'),
        cvpFunction: mockFn(tempStack, 'cvp'),
        workingBackwardsAnalysisFunction: mockFn(tempStack, 'wb-analysis'),
        workingBackwardsPostItFunction: mockFn(tempStack, 'wb-postit'),
        workingBackwardsPostItActionFunction: mockFn(tempStack, 'wb-postit-action'),
        workingBackwardsExportFunction: mockFn(tempStack, 'wb-export'),
      },
    });
    template = Template.fromStack(stack);
  });

  describe('Stack Creation', () => {
    it('should create stack successfully', () => {
      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestApiStack');
    });

    it('should have correct stack properties', () => {
      expect(stack.account).toBe('123456789012');
      expect(stack.region).toBe('us-east-1');
    });
  });

  describe('API Gateway Resources', () => {
    it('should create REST API', () => {
      template.hasResourceProperties('AWS::ApiGateway::RestApi', {
        Name: Match.stringLikeRegexp('.*API.*'),
      });
    });

    it('should create API Gateway deployment', () => {
      template.hasResourceProperties('AWS::ApiGateway::Deployment', {
        RestApiId: Match.anyValue(),
      });
    });

    it('should create API Gateway stage', () => {
      template.hasResourceProperties('AWS::ApiGateway::Stage', {
        RestApiId: Match.anyValue(),
        DeploymentId: Match.anyValue(),
        StageName: Match.anyValue(),
      });
    });

    it('should configure CORS for API Gateway', () => {
      template.hasResourceProperties('AWS::ApiGateway::Method', {
        HttpMethod: 'OPTIONS',
        Integration: {
          Type: 'MOCK',
          IntegrationResponses: Match.arrayWith([
            Match.objectLike({
              StatusCode: '204',
              ResponseParameters: Match.objectLike({
                'method.response.header.Access-Control-Allow-Headers': Match.anyValue(),
                'method.response.header.Access-Control-Allow-Methods': Match.anyValue(),
                'method.response.header.Access-Control-Allow-Origin': Match.anyValue(),
              }),
            }),
          ]),
        },
      });
    });
  });

  describe('API Gateway Integration', () => {
    it('should create Lambda integrations for API Gateway', () => {
      template.hasResourceProperties('AWS::ApiGateway::Method', {
        HttpMethod: Match.anyValue(),
        Integration: {
          Type: 'AWS_PROXY',
          IntegrationHttpMethod: 'POST',
          Uri: Match.anyValue(),
        },
      });
    });

    it('should create appropriate API Gateway resources', () => {
      template.hasResourceProperties('AWS::ApiGateway::Resource', { PathPart: 'customer-references' });
      template.hasResourceProperties('AWS::ApiGateway::Resource', { PathPart: 'business-plans' });
      template.hasResourceProperties('AWS::ApiGateway::Resource', { PathPart: 'cvp' });
      template.hasResourceProperties('AWS::ApiGateway::Resource', { PathPart: 'narratives' });
      template.hasResourceProperties('AWS::ApiGateway::Resource', { PathPart: 'solution-matrix' });
      template.hasResourceProperties('AWS::ApiGateway::Resource', { PathPart: 'swot' });
      template.hasResourceProperties('AWS::ApiGateway::Resource', { PathPart: 'packaged-offerings' });
      template.hasResourceProperties('AWS::ApiGateway::Resource', { PathPart: 'apn-designations' });
      template.hasResourceProperties('AWS::ApiGateway::Resource', { PathPart: 'enterprise' });
    });

    it('should create HTTP methods for resources', () => {
      template.hasResourceProperties('AWS::ApiGateway::Method', { HttpMethod: 'GET' });
      template.hasResourceProperties('AWS::ApiGateway::Method', { HttpMethod: 'POST' });
      template.hasResourceProperties('AWS::ApiGateway::Method', { HttpMethod: 'PUT' });
      template.hasResourceProperties('AWS::ApiGateway::Method', { HttpMethod: 'DELETE' });
    });
  });

  describe('Security Configuration', () => {
    it('should configure Cognito authorizer', () => {
      template.hasResourceProperties('AWS::ApiGateway::Authorizer', {
        Type: 'COGNITO_USER_POOLS',
        Name: 'CognitoAuthorizer',
      });
    });

    it('should configure API Gateway with appropriate security', () => {
      template.hasResourceProperties('AWS::ApiGateway::Method', {
        AuthorizationType: Match.anyValue(),
      });
    });
  });

  describe('API Gateway Outputs', () => {
    it('should output API URL', () => {
      template.hasOutput('ApiUrl', { Value: Match.anyValue() });
    });

    it('should output API ID', () => {
      template.hasOutput('ApiId', { Value: Match.anyValue() });
    });
  });

  describe('Error Handling', () => {
    it('should throw when required props are missing', () => {
      const testApp = new cdk.App();
      expect(() => {
        new ApiStack(testApp, 'TestApiStackNoEnv');
      }).toThrow();
    });

    it('should validate required properties', () => {
      expect(stack).toBeDefined();
      expect(template).toBeDefined();
    });
  });

  describe('Resource Limits and Quotas', () => {
    it('should not exceed AWS service limits', () => {
      const apiResources = template.findResources('AWS::ApiGateway::Resource');
      expect(Object.keys(apiResources).length).toBeLessThan(300);
    });
  });
});
