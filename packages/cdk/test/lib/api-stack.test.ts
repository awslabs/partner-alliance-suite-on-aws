import { App, Stack } from 'aws-cdk-lib';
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
  let app: App;
  let stack: Stack;
  let template: Template;
  let mockProps: any;

  beforeEach(() => {
    app = new App();

    // Create a temporary stack for dependencies with explicit environment
    const tempStack = new Stack(app, 'TempStack', {
      env: { account: '123456789012', region: 'us-east-1' },
    });

    // Create mock dependencies
    const userPool = new cognito.UserPool(tempStack, 'TestUserPool', {
      userPoolName: 'test-user-pool',
    });

    mockProps = {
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
    };

    stack = new ApiStack(app, 'TestApiStack', mockProps);
    template = Template.fromStack(stack);
  });

  describe('Basic Stack Properties', () => {
    it('should create stack without errors', () => {
      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestApiStack');
    });

    it('should have correct environment properties', () => {
      expect(stack.account).toBe('123456789012');
      expect(stack.region).toBe('us-east-1');
    });
  });

  describe('API Gateway Configuration', () => {
    it('should create API Gateway', () => {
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
        StageName: 'prod',
        RestApiId: Match.anyValue(),
      });
    });

    it('should have CORS configuration', () => {
      template.hasResourceProperties('AWS::ApiGateway::Method', {
        HttpMethod: 'OPTIONS',
      });
    });

    it('should create API Gateway resources', () => {
      const resources = template.findResources('AWS::ApiGateway::Resource');
      expect(Object.keys(resources).length).toBeGreaterThan(5);
    });

    it('should create API Gateway methods for CRUD operations', () => {
      template.hasResourceProperties('AWS::ApiGateway::Method', { HttpMethod: 'GET' });
      template.hasResourceProperties('AWS::ApiGateway::Method', { HttpMethod: 'POST' });
      template.hasResourceProperties('AWS::ApiGateway::Method', { HttpMethod: 'PUT' });
      template.hasResourceProperties('AWS::ApiGateway::Method', { HttpMethod: 'DELETE' });
    });

    it('should configure Lambda integration for API methods', () => {
      template.hasResourceProperties('AWS::ApiGateway::Method', {
        Integration: {
          Type: 'AWS_PROXY',
          IntegrationHttpMethod: 'POST',
        },
      });
    });
  });

  describe('Cognito Authorizer', () => {
    it('should create Cognito authorizer', () => {
      template.hasResourceProperties('AWS::ApiGateway::Authorizer', {
        Type: 'COGNITO_USER_POOLS',
        Name: 'CognitoAuthorizer',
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

  describe('Stack Variations', () => {
    it('should create stack with different environment', () => {
      const customApp = new App();
      const customTempStack = new Stack(customApp, 'CustomTempStack', {
        env: { account: '987654321098', region: 'eu-west-1' },
      });
      const customUserPool = new cognito.UserPool(customTempStack, 'CustomUserPool');
      const customProps = {
        env: { account: '987654321098', region: 'eu-west-1' },
        userPool: customUserPool,
        catalogLambdas: {
          customerReferencesFunction: mockFn(customTempStack, 'customer-references'),
          packagedOfferingsFunction: mockFn(customTempStack, 'packaged-offerings'),
          apnDesignationsFunction: mockFn(customTempStack, 'apn-designations'),
          enterpriseFunction: mockFn(customTempStack, 'enterprise'),
        },
        planningLambdas: {
          businessPlansFunction: mockFn(customTempStack, 'business-plans'),
          swotFunction: mockFn(customTempStack, 'swot'),
          swotExportFunction: mockFn(customTempStack, 'swot-export'),
          narrativesFunction: mockFn(customTempStack, 'narratives'),
        },
        analyticsLambdas: {
          solutionMatrixFunction: mockFn(customTempStack, 'solution-matrix'),
          solutionMatrixVotingFunction: mockFn(customTempStack, 'solution-matrix-voting'),
          cvpFunction: mockFn(customTempStack, 'cvp'),
          workingBackwardsAnalysisFunction: mockFn(customTempStack, 'wb-analysis'),
          workingBackwardsPostItFunction: mockFn(customTempStack, 'wb-postit'),
          workingBackwardsPostItActionFunction: mockFn(customTempStack, 'wb-postit-action'),
          workingBackwardsExportFunction: mockFn(customTempStack, 'wb-export'),
        },
      };
      const customStack = new ApiStack(customApp, 'CustomApiStack', customProps);

      expect(customStack.account).toBe('987654321098');
      expect(customStack.region).toBe('eu-west-1');
    });

    it('should handle missing environment gracefully', () => {
      const noEnvApp = new App();
      const noEnvTempStack = new Stack(noEnvApp, 'NoEnvTempStack');
      const noEnvUserPool = new cognito.UserPool(noEnvTempStack, 'NoEnvUserPool');
      const noEnvProps = {
        userPool: noEnvUserPool,
        catalogLambdas: {
          customerReferencesFunction: mockFn(noEnvTempStack, 'customer-references'),
          packagedOfferingsFunction: mockFn(noEnvTempStack, 'packaged-offerings'),
          apnDesignationsFunction: mockFn(noEnvTempStack, 'apn-designations'),
          enterpriseFunction: mockFn(noEnvTempStack, 'enterprise'),
        },
        planningLambdas: {
          businessPlansFunction: mockFn(noEnvTempStack, 'business-plans'),
          swotFunction: mockFn(noEnvTempStack, 'swot'),
          swotExportFunction: mockFn(noEnvTempStack, 'swot-export'),
          narrativesFunction: mockFn(noEnvTempStack, 'narratives'),
        },
        analyticsLambdas: {
          solutionMatrixFunction: mockFn(noEnvTempStack, 'solution-matrix'),
          solutionMatrixVotingFunction: mockFn(noEnvTempStack, 'solution-matrix-voting'),
          cvpFunction: mockFn(noEnvTempStack, 'cvp'),
          workingBackwardsAnalysisFunction: mockFn(noEnvTempStack, 'wb-analysis'),
          workingBackwardsPostItFunction: mockFn(noEnvTempStack, 'wb-postit'),
          workingBackwardsPostItActionFunction: mockFn(noEnvTempStack, 'wb-postit-action'),
          workingBackwardsExportFunction: mockFn(noEnvTempStack, 'wb-export'),
        },
      };
      const noEnvStack = new ApiStack(noEnvApp, 'NoEnvApiStack', noEnvProps);

      expect(noEnvStack).toBeDefined();
      expect(noEnvStack.stackName).toBe('NoEnvApiStack');
    });

    it('should create stack with custom stack name', () => {
      const customApp = new App();
      const customTempStack = new Stack(customApp, 'CustomNameTempStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });
      const customUserPool = new cognito.UserPool(customTempStack, 'CustomNameUserPool');
      const customStack = new ApiStack(customApp, 'MyCustomApiStack', {
        env: { account: '123456789012', region: 'us-east-1' },
        userPool: customUserPool,
        catalogLambdas: {
          customerReferencesFunction: mockFn(customTempStack, 'customer-references'),
          packagedOfferingsFunction: mockFn(customTempStack, 'packaged-offerings'),
          apnDesignationsFunction: mockFn(customTempStack, 'apn-designations'),
          enterpriseFunction: mockFn(customTempStack, 'enterprise'),
        },
        planningLambdas: {
          businessPlansFunction: mockFn(customTempStack, 'business-plans'),
          swotFunction: mockFn(customTempStack, 'swot'),
          swotExportFunction: mockFn(customTempStack, 'swot-export'),
          narrativesFunction: mockFn(customTempStack, 'narratives'),
        },
        analyticsLambdas: {
          solutionMatrixFunction: mockFn(customTempStack, 'solution-matrix'),
          solutionMatrixVotingFunction: mockFn(customTempStack, 'solution-matrix-voting'),
          cvpFunction: mockFn(customTempStack, 'cvp'),
          workingBackwardsAnalysisFunction: mockFn(customTempStack, 'wb-analysis'),
          workingBackwardsPostItFunction: mockFn(customTempStack, 'wb-postit'),
          workingBackwardsPostItActionFunction: mockFn(customTempStack, 'wb-postit-action'),
          workingBackwardsExportFunction: mockFn(customTempStack, 'wb-export'),
        },
      });

      expect(customStack.stackName).toBe('MyCustomApiStack');
    });
  });

  describe('Resource Dependencies', () => {
    it('should have API Gateway methods with Lambda integrations', () => {
      const resources = template.toJSON().Resources;

      const apiMethods = Object.entries(resources).filter(
        ([_, resource]: [string, any]) =>
          resource.Type === 'AWS::ApiGateway::Method' &&
          resource.Properties.HttpMethod !== 'OPTIONS',
      );

      apiMethods.forEach(([_, method]: [string, any]) => {
        expect(method.Properties.Integration).toBeDefined();
        expect(method.Properties.Integration.Uri).toBeDefined();
      });
    });
  });
});
