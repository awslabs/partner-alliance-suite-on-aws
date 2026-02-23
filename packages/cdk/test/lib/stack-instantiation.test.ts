import { App, Stack } from 'aws-cdk-lib';
import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { ApiStack } from '../../lib/api-stack';
import { AuthStack } from '../../lib/auth-stack';
import { DatabaseStack } from '../../lib/database-stack';
import { afterEach, beforeEach, describe, expect, it, test } from 'vitest';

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

/**
 * Build the lambda props that ApiStack expects, using mock functions scoped to the given stack.
 */
function buildLambdaProps(scope: cdk.Stack, prefix = '') {
  const p = prefix ? `${prefix}-` : '';
  return {
    catalogLambdas: {
      customerReferencesFunction: mockFn(scope, `${p}customer-references`),
      packagedOfferingsFunction: mockFn(scope, `${p}packaged-offerings`),
      apnDesignationsFunction: mockFn(scope, `${p}apn-designations`),
      enterpriseFunction: mockFn(scope, `${p}enterprise`),
    },
    planningLambdas: {
      businessPlansFunction: mockFn(scope, `${p}business-plans`),
      swotFunction: mockFn(scope, `${p}swot`),
      swotExportFunction: mockFn(scope, `${p}swot-export`),
      narrativesFunction: mockFn(scope, `${p}narratives`),
    },
    analyticsLambdas: {
      solutionMatrixFunction: mockFn(scope, `${p}solution-matrix`),
      solutionMatrixVotingFunction: mockFn(scope, `${p}solution-matrix-voting`),
      cvpFunction: mockFn(scope, `${p}cvp`),
      workingBackwardsAnalysisFunction: mockFn(scope, `${p}wb-analysis`),
      workingBackwardsPostItFunction: mockFn(scope, `${p}wb-postit`),
      workingBackwardsPostItActionFunction: mockFn(scope, `${p}wb-postit-action`),
      workingBackwardsExportFunction: mockFn(scope, `${p}wb-export`),
    },
  };
}

describe('Stack Instantiation Tests', () => {
  let app: App;

  beforeEach(() => {
    app = new App();
    process.env.NODE_ENV = 'test';
  });

  afterEach(() => {
    delete process.env.NODE_ENV;
  });

  describe('DatabaseStack Instantiation', () => {
    it('should instantiate DatabaseStack successfully', () => {
      const stack = new DatabaseStack(app, 'TestDatabaseStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });

      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestDatabaseStack');
      expect(stack.region).toBe('us-east-1');
      expect(stack.account).toBe('123456789012');
    });

    it('should instantiate DatabaseStack with different regions', () => {
      const regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-southeast-1'];

      regions.forEach((region) => {
        const stack = new DatabaseStack(app, `TestDatabaseStack-${region}`, {
          env: { account: '123456789012', region },
        });

        expect(stack).toBeDefined();
        expect(stack.region).toBe(region);
      });
    });

    it('should instantiate DatabaseStack without explicit environment', () => {
      const stack = new DatabaseStack(app, 'TestDatabaseStackNoEnv');

      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestDatabaseStackNoEnv');
    });
  });

  describe('AuthStack Instantiation', () => {
    it('should instantiate AuthStack successfully', () => {
      const stack = new AuthStack(app, 'TestAuthStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });

      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestAuthStack');
      expect(stack.region).toBe('us-east-1');
      expect(stack.account).toBe('123456789012');
    });

    it('should instantiate AuthStack with different regions', () => {
      const regions = ['us-east-1', 'us-west-2', 'eu-west-1'];

      regions.forEach((region) => {
        const stack = new AuthStack(app, `TestAuthStack-${region}`, {
          env: { account: '123456789012', region },
        });

        expect(stack).toBeDefined();
        expect(stack.region).toBe(region);
      });
    });

    it('should instantiate AuthStack without explicit environment', () => {
      const stack = new AuthStack(app, 'TestAuthStackNoEnv');

      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestAuthStackNoEnv');
    });
  });

  describe('ApiStack Instantiation', () => {
    it('should instantiate ApiStack successfully', () => {
      const authStack = new AuthStack(app, 'TestAuthStackForApi', {
        env: { account: '123456789012', region: 'us-east-1' },
      });
      const helperStack = new Stack(app, 'HelperStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });

      const stack = new ApiStack(app, 'TestApiStack', {
        env: { account: '123456789012', region: 'us-east-1' },
        userPool: authStack.userPool,
        ...buildLambdaProps(helperStack),
      });

      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestApiStack');
      expect(stack.region).toBe('us-east-1');
      expect(stack.account).toBe('123456789012');
    });

    it('should instantiate ApiStack with different regions', () => {
      const regions = ['us-east-1', 'us-west-2', 'eu-west-1'];

      regions.forEach((region) => {
        const authStack = new AuthStack(app, `TestAuthStack-${region}`, {
          env: { account: '123456789012', region },
        });
        const helperStack = new Stack(app, `HelperStack-${region}`, {
          env: { account: '123456789012', region },
        });

        const stack = new ApiStack(app, `TestApiStack-${region}`, {
          env: { account: '123456789012', region },
          userPool: authStack.userPool,
          ...buildLambdaProps(helperStack, region),
        });

        expect(stack).toBeDefined();
        expect(stack.region).toBe(region);
      });
    });

    it('should instantiate ApiStack without explicit environment', () => {
      const authStack = new AuthStack(app, 'TestAuthStackNoEnv');
      const helperStack = new Stack(app, 'HelperStackNoEnv');

      const stack = new ApiStack(app, 'TestApiStackNoEnv', {
        userPool: authStack.userPool,
        ...buildLambdaProps(helperStack, 'noenv'),
      });

      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestApiStackNoEnv');
    });
  });

  describe('Stack Integration', () => {
    it('should instantiate all stacks together', () => {
      const databaseStack = new DatabaseStack(app, 'IntegrationDatabaseStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });
      const authStack = new AuthStack(app, 'IntegrationAuthStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });
      const helperStack = new Stack(app, 'IntegrationHelperStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });

      const apiStack = new ApiStack(app, 'IntegrationApiStack', {
        env: { account: '123456789012', region: 'us-east-1' },
        userPool: authStack.userPool,
        ...buildLambdaProps(helperStack, 'int'),
      });

      expect(databaseStack).toBeDefined();
      expect(authStack).toBeDefined();
      expect(apiStack).toBeDefined();

      expect(databaseStack.node.scope).toBe(app);
      expect(authStack.node.scope).toBe(app);
      expect(apiStack.node.scope).toBe(app);
    });

    it('should handle stack dependencies correctly', () => {
      const databaseStack = new DatabaseStack(app, 'DepDatabaseStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });
      const authStack = new AuthStack(app, 'DepAuthStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });
      const helperStack = new Stack(app, 'DepHelperStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });

      const apiStack = new ApiStack(app, 'DepApiStack', {
        env: { account: '123456789012', region: 'us-east-1' },
        userPool: authStack.userPool,
        ...buildLambdaProps(helperStack, 'dep'),
      });

      expect(databaseStack).toBeDefined();
      expect(authStack).toBeDefined();
      expect(apiStack).toBeDefined();
    });
  });

  describe('Stack Error Handling', () => {
    it('should handle invalid account IDs gracefully', () => {
      expect(() => {
        new DatabaseStack(app, 'InvalidAccountStack', {
          env: { account: 'invalid-account', region: 'us-east-1' },
        });
      }).not.toThrow();
    });

    it('should handle invalid regions gracefully', () => {
      expect(() => {
        new DatabaseStack(app, 'InvalidRegionStack', {
          env: { account: '123456789012', region: 'invalid-region' },
        });
      }).not.toThrow();
    });

    it('should handle missing environment gracefully', () => {
      expect(() => {
        new DatabaseStack(app, 'NoEnvStack');
      }).not.toThrow();
    });
  });

  describe('Stack Properties', () => {
    it('should have correct stack properties for DatabaseStack', () => {
      const stack = new DatabaseStack(app, 'PropsTestDatabaseStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });

      expect(stack.stackName).toBe('PropsTestDatabaseStack');
      expect(stack.region).toBe('us-east-1');
      expect(stack.account).toBe('123456789012');
      expect(stack.node.id).toBe('PropsTestDatabaseStack');
    });

    it('should have correct stack properties for AuthStack', () => {
      const stack = new AuthStack(app, 'PropsTestAuthStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });

      expect(stack.stackName).toBe('PropsTestAuthStack');
      expect(stack.region).toBe('us-east-1');
      expect(stack.account).toBe('123456789012');
      expect(stack.node.id).toBe('PropsTestAuthStack');
    });

    it('should have correct stack properties for ApiStack', () => {
      const authStack = new AuthStack(app, 'PropsTestAuthStackForApi', {
        env: { account: '123456789012', region: 'us-east-1' },
      });
      const helperStack = new Stack(app, 'PropsTestHelperStack', {
        env: { account: '123456789012', region: 'us-east-1' },
      });

      const stack = new ApiStack(app, 'PropsTestApiStack', {
        env: { account: '123456789012', region: 'us-east-1' },
        userPool: authStack.userPool,
        ...buildLambdaProps(helperStack, 'props'),
      });

      expect(stack.stackName).toBe('PropsTestApiStack');
      expect(stack.region).toBe('us-east-1');
      expect(stack.account).toBe('123456789012');
      expect(stack.node.id).toBe('PropsTestApiStack');
    });
  });

  describe('Multiple Stack Instances', () => {
    it('should create multiple instances of the same stack type', () => {
      const stack1 = new DatabaseStack(app, 'MultiStack1');
      const stack2 = new DatabaseStack(app, 'MultiStack2');
      const stack3 = new DatabaseStack(app, 'MultiStack3');

      expect(stack1).toBeDefined();
      expect(stack2).toBeDefined();
      expect(stack3).toBeDefined();

      expect(stack1.stackName).toBe('MultiStack1');
      expect(stack2.stackName).toBe('MultiStack2');
      expect(stack3.stackName).toBe('MultiStack3');
    });

    it('should handle stack name conflicts gracefully', () => {
      const stack1 = new DatabaseStack(app, 'ConflictStack');

      expect(() => {
        new DatabaseStack(app, 'ConflictStack');
      }).toThrow();
    });
  });
});
