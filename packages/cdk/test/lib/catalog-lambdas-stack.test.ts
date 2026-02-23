import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { CatalogLambdasStack } from '../../lib/catalog-lambdas-stack';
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

describe('CatalogLambdasStack', () => {
  let app: cdk.App;
  let stack: CatalogLambdasStack;
  let template: Template;

  beforeEach(() => {
    app = new cdk.App();

    const depStack = new cdk.Stack(app, 'DepStack', {
      env: { account: '123456789012', region: 'us-east-1' },
    });

    const tables = {
      customerReferences: mockTable(depStack, 'CustomerReferencesTable'),
      packagedOfferings: mockTable(depStack, 'PackagedOfferingsTable'),
      apnDesignations: mockTable(depStack, 'APNDesignationsTable'),
      enterprise: mockTable(depStack, 'EnterpriseTable'),
    };

    stack = new CatalogLambdasStack(app, 'TestCatalogLambdasStack', {
      env: { account: '123456789012', region: 'us-east-1' },
      tables,
    });
    template = Template.fromStack(stack);
  });

  describe('Stack Creation', () => {
    it('should create stack successfully', () => {
      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestCatalogLambdasStack');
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

    it('should create Customer References function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'customer-references',
        Runtime: 'nodejs18.x',
        Timeout: 30,
        MemorySize: 256,
      });
    });

    it('should create Packaged Offerings function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'packaged-offerings',
        Runtime: 'nodejs18.x',
        Timeout: 30,
        MemorySize: 256,
      });
    });

    it('should create APN Designations function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'apn-designations',
        Runtime: 'nodejs18.x',
        Timeout: 30,
        MemorySize: 256,
      });
    });

    it('should create Enterprise function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'enterprise',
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

    it('should set table name on Customer References function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'customer-references',
        Environment: {
          Variables: Match.objectLike({
            CUSTOMER_REFERENCES_TABLE_NAME: Match.anyValue(),
          }),
        },
      });
    });

    it('should set Bedrock environment variables on Enterprise function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        FunctionName: 'enterprise',
        Environment: {
          Variables: Match.objectLike({
            ENTERPRISE_TABLE_NAME: Match.anyValue(),
            BEDROCK_MODEL_ID: 'anthropic.claude-3-haiku-20240307-v1:0',
            BEDROCK_REGION: 'us-east-1',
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

    it('should grant Bedrock permissions to Enterprise function', () => {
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
      expect(stack.customerReferencesFunction).toBeDefined();
      expect(stack.packagedOfferingsFunction).toBeDefined();
      expect(stack.apnDesignationsFunction).toBeDefined();
      expect(stack.enterpriseFunction).toBeDefined();
    });
  });

  describe('Stack Variations', () => {
    it('should create stack with different environment', () => {
      const customApp = new cdk.App();
      const customDepStack = new cdk.Stack(customApp, 'CustomDepStack', {
        env: { account: '987654321098', region: 'eu-west-1' },
      });
      const tables = {
        customerReferences: mockTable(customDepStack, 'CR'),
        packagedOfferings: mockTable(customDepStack, 'PO'),
        apnDesignations: mockTable(customDepStack, 'APN'),
        enterprise: mockTable(customDepStack, 'ENT'),
      };
      const customStack = new CatalogLambdasStack(customApp, 'CustomStack', {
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
        customerReferences: mockTable(noEnvDepStack, 'CR'),
        packagedOfferings: mockTable(noEnvDepStack, 'PO'),
        apnDesignations: mockTable(noEnvDepStack, 'APN'),
        enterprise: mockTable(noEnvDepStack, 'ENT'),
      };
      const noEnvStack = new CatalogLambdasStack(noEnvApp, 'NoEnvStack', { tables });

      expect(noEnvStack).toBeDefined();
      expect(noEnvStack.stackName).toBe('NoEnvStack');
    });
  });
});
