import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { AnalyticsLambdasStack } from '../../lib/analytics-lambdas-stack';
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

describe('AnalyticsLambdasStack', () => {
  let app: cdk.App;
  let stack: AnalyticsLambdasStack;
  let template: Template;

  beforeEach(() => {
    app = new cdk.App();

    const depStack = new cdk.Stack(app, 'DepStack', {
      env: { account: '123456789012', region: 'us-east-1' },
    });

    const tables = {
      solutionMatrix: mockTable(depStack, 'SolutionMatrixTable'),
      cvp: mockTable(depStack, 'CVPTable'),
      workingBackwardsAnalysis: mockTable(depStack, 'WBAnalysisTable'),
      workingBackwardsPostIt: mockTable(depStack, 'WBPostItTable'),
      customerReferences: mockTable(depStack, 'CustomerReferencesTable'),
      packagedOfferings: mockTable(depStack, 'PackagedOfferingsTable'),
    };

    stack = new AnalyticsLambdasStack(app, 'TestAnalyticsLambdasStack', {
      env: { account: '123456789012', region: 'us-east-1' },
      tables,
    });
    template = Template.fromStack(stack);
  });

  describe('Stack Creation', () => {
    it('should create stack successfully', () => {
      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestAnalyticsLambdasStack');
    });

    it('should have correct environment properties', () => {
      expect(stack.account).toBe('123456789012');
      expect(stack.region).toBe('us-east-1');
    });
  });

  describe('Lambda Functions', () => {
    it('should create 7 Lambda functions', () => {
      template.resourceCountIs('AWS::Lambda::Function', 7);
    });

    it('should create Solution Matrix function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'solution-matrix',
        Runtime: 'nodejs18.x',
        Timeout: 60,
        MemorySize: 512,
      });
    });

    it('should create Solution Matrix Voting function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'solution-matrix-voting',
        Runtime: 'nodejs18.x',
        Timeout: 30,
        MemorySize: 256,
      });
    });

    it('should create CVP function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'cvp',
        Runtime: 'nodejs18.x',
        Timeout: 30,
        MemorySize: 256,
      });
    });

    it('should create Working Backwards Analysis function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'working-backwards-analysis',
        Runtime: 'nodejs18.x',
        Timeout: 30,
        MemorySize: 256,
      });
    });

    it('should create Working Backwards Post-it function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'working-backwards-postit',
        Runtime: 'nodejs18.x',
        Timeout: 30,
        MemorySize: 256,
      });
    });

    it('should create Working Backwards Post-it Action function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'working-backwards-postit-action',
        Runtime: 'nodejs18.x',
        Timeout: 30,
        MemorySize: 256,
      });
    });

    it('should create Working Backwards Export function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'working-backwards-export',
        Runtime: 'nodejs18.x',
        Timeout: 60,
        MemorySize: 512,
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

    it('should set SOLUTION_MATRIX_TABLE_NAME on solution matrix function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'solution-matrix',
        Environment: {
          Variables: Match.objectLike({
            SOLUTION_MATRIX_TABLE_NAME: Match.anyValue(),
            CUSTOMER_REFERENCES_TABLE_NAME: Match.anyValue(),
            PACKAGED_OFFERINGS_TABLE_NAME: Match.anyValue(),
          }),
        },
      });
    });

    it('should set CVP_TABLE_NAME on CVP function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'cvp',
        Environment: {
          Variables: Match.objectLike({
            CVP_TABLE_NAME: Match.anyValue(),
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
  });

  describe('Public Properties', () => {
    it('should expose all Lambda functions as public properties', () => {
      expect(stack.solutionMatrixFunction).toBeDefined();
      expect(stack.solutionMatrixVotingFunction).toBeDefined();
      expect(stack.cvpFunction).toBeDefined();
      expect(stack.workingBackwardsAnalysisFunction).toBeDefined();
      expect(stack.workingBackwardsPostItFunction).toBeDefined();
      expect(stack.workingBackwardsPostItActionFunction).toBeDefined();
      expect(stack.workingBackwardsExportFunction).toBeDefined();
    });
  });

  describe('Stack Variations', () => {
    it('should create stack with different environment', () => {
      const customApp = new cdk.App();
      const customDepStack = new cdk.Stack(customApp, 'CustomDepStack', {
        env: { account: '987654321098', region: 'eu-west-1' },
      });
      const tables = {
        solutionMatrix: mockTable(customDepStack, 'SM'),
        cvp: mockTable(customDepStack, 'CVP'),
        workingBackwardsAnalysis: mockTable(customDepStack, 'WBA'),
        workingBackwardsPostIt: mockTable(customDepStack, 'WBPI'),
        customerReferences: mockTable(customDepStack, 'CR'),
        packagedOfferings: mockTable(customDepStack, 'PO'),
      };
      const customStack = new AnalyticsLambdasStack(customApp, 'CustomStack', {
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
        solutionMatrix: mockTable(noEnvDepStack, 'SM'),
        cvp: mockTable(noEnvDepStack, 'CVP'),
        workingBackwardsAnalysis: mockTable(noEnvDepStack, 'WBA'),
        workingBackwardsPostIt: mockTable(noEnvDepStack, 'WBPI'),
        customerReferences: mockTable(noEnvDepStack, 'CR'),
        packagedOfferings: mockTable(noEnvDepStack, 'PO'),
      };
      const noEnvStack = new AnalyticsLambdasStack(noEnvApp, 'NoEnvStack', { tables });

      expect(noEnvStack).toBeDefined();
      expect(noEnvStack.stackName).toBe('NoEnvStack');
    });
  });
});
