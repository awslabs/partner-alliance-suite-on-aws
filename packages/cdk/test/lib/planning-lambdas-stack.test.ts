import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { PlanningLambdasStack } from '../../lib/planning-lambdas-stack';
import { beforeEach, describe, expect, it } from 'vitest';

/**
 * Helper: create a mock DynamoDB Table within a given stack scope.
 */
function mockTable(scope: cdk.Stack, id: string): dynamodb.Table {
  return new dynamodb.Table(scope, id, {
    partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
    billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
    removalPolicy: cdk.RemovalPolicy.DESTROY,
  });
}

describe('PlanningLambdasStack', () => {
  let app: cdk.App;
  let stack: PlanningLambdasStack;
  let template: Template;

  beforeEach(() => {
    app = new cdk.App();

    const depStack = new cdk.Stack(app, 'DepStack', {
      env: { account: '123456789012', region: 'us-east-1' },
    });

    const tables = {
      businessPlans: mockTable(depStack, 'BusinessPlansTable'),
      swot: mockTable(depStack, 'SwotTable'),
      narratives: mockTable(depStack, 'NarrativesTable'),
      solutionMatrix: mockTable(depStack, 'SolutionMatrixTable'),
      cvp: mockTable(depStack, 'CVPTable'),
    };

    stack = new PlanningLambdasStack(app, 'TestPlanningLambdasStack', {
      env: { account: '123456789012', region: 'us-east-1' },
      tables,
    });
    template = Template.fromStack(stack);
  });

  describe('Stack Creation', () => {
    it('should create stack successfully', () => {
      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestPlanningLambdasStack');
    });

    it('should have correct environment properties', () => {
      expect(stack.account).toBe('123456789012');
      expect(stack.region).toBe('us-east-1');
    });
  });

  describe('Lambda Functions', () => {
    it('should create 4 Lambda functions', () => {
      template.resourceCountIs('AWS::Lambda::Function', 4);
    });

    it('should create Business Plans function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'business-plans',
        Runtime: 'nodejs18.x',
        Timeout: 30,
        MemorySize: 256,
      });
    });

    it('should create SWOT function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'swot',
        Runtime: 'nodejs18.x',
        Timeout: 30,
        MemorySize: 256,
      });
    });

    it('should create SWOT Export function with higher memory', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'swot-export-pptx',
        Runtime: 'nodejs18.x',
        Timeout: 60,
        MemorySize: 1024,
      });
    });

    it('should create Narratives function with higher memory and timeout', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'narratives',
        Runtime: 'nodejs18.x',
        Timeout: 120,
        MemorySize: 1024,
      });
    });
  });

  describe('Environment Variables', () => {
    it('should set NODE_ENV to production on all functions', () => {
      const resources = template.findResources('AWS::Lambda::Function');
      Object.values(resources).forEach((resource: any) => {
        expect(resource.Properties.Environment.Variables.NODE_ENV).toBe('production');
      });
    });

    it('should set table names on Business Plans function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'business-plans',
        Environment: {
          Variables: Match.objectLike({
            BUSINESS_PLANS_TABLE_NAME: Match.anyValue(),
            SWOT_TABLE_NAME: Match.anyValue(),
            SOLUTION_MATRIX_TABLE_NAME: Match.anyValue(),
            NARRATIVES_TABLE_NAME: Match.anyValue(),
          }),
        },
      });
    });

    it('should set table names on SWOT function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'swot',
        Environment: {
          Variables: Match.objectLike({
            SWOT_TABLE_NAME: Match.anyValue(),
            BUSINESS_PLANS_TABLE_NAME: Match.anyValue(),
          }),
        },
      });
    });

    it('should set multiple table names on Narratives function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'narratives',
        Environment: {
          Variables: Match.objectLike({
            NARRATIVES_TABLE_NAME: Match.anyValue(),
            SOLUTION_MATRIX_TABLE_NAME: Match.anyValue(),
            CVP_TABLE_NAME: Match.anyValue(),
            BUSINESS_PLANS_TABLE_NAME: Match.anyValue(),
            SWOT_TABLE_NAME: Match.anyValue(),
          }),
        },
      });
    });
  });

  describe('IAM Permissions', () => {
    it('should create IAM policies for DynamoDB access', () => {
      template.hasResourceProperties('AWS::IAM::Policy', {
        PolicyDocument: {
          Statement: Match.arrayWith([
            Match.objectLike({
              Action: Match.arrayWith([
                'dynamodb:BatchGetItem',
                'dynamodb:Query',
              ]),
              Effect: 'Allow',
            }),
          ]),
        },
      });
    });

    it('should grant Bedrock permissions to Narratives function', () => {
      template.hasResourceProperties('AWS::IAM::Policy', {
        PolicyDocument: {
          Statement: Match.arrayWith([
            Match.objectLike({
              Action: Match.arrayWith([
                'bedrock:InvokeModel',
                'bedrock:InvokeModelWithResponseStream',
              ]),
              Effect: 'Allow',
            }),
          ]),
        },
      });
    });
  });

  describe('Public Properties', () => {
    it('should expose all Lambda functions as public properties', () => {
      expect(stack.businessPlansFunction).toBeDefined();
      expect(stack.swotFunction).toBeDefined();
      expect(stack.swotExportFunction).toBeDefined();
      expect(stack.narrativesFunction).toBeDefined();
    });
  });

  describe('Stack Variations', () => {
    it('should create stack with different environment', () => {
      const customApp = new cdk.App();
      const customDepStack = new cdk.Stack(customApp, 'CustomDepStack', {
        env: { account: '987654321098', region: 'eu-west-1' },
      });
      const tables = {
        businessPlans: mockTable(customDepStack, 'BP'),
        swot: mockTable(customDepStack, 'SWOT'),
        narratives: mockTable(customDepStack, 'NAR'),
        solutionMatrix: mockTable(customDepStack, 'SM'),
        cvp: mockTable(customDepStack, 'CVP'),
      };
      const customStack = new PlanningLambdasStack(customApp, 'CustomStack', {
        env: { account: '987654321098', region: 'eu-west-1' },
        tables,
      });

      expect(customStack.account).toBe('987654321098');
      expect(customStack.region).toBe('eu-west-1');
    });

    it('should create stack without explicit environment', () => {
      const noEnvApp = new cdk.App();
      const noEnvDepStack = new cdk.Stack(noEnvApp, 'NoEnvDepStack');
      const tables = {
        businessPlans: mockTable(noEnvDepStack, 'BP'),
        swot: mockTable(noEnvDepStack, 'SWOT'),
        narratives: mockTable(noEnvDepStack, 'NAR'),
        solutionMatrix: mockTable(noEnvDepStack, 'SM'),
        cvp: mockTable(noEnvDepStack, 'CVP'),
      };
      const noEnvStack = new PlanningLambdasStack(noEnvApp, 'NoEnvStack', { tables });

      expect(noEnvStack).toBeDefined();
      expect(noEnvStack.stackName).toBe('NoEnvStack');
    });
  });
});
