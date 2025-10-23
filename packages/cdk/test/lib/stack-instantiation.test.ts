import { App } from 'aws-cdk-lib';
import { ApiStack } from '../../lib/api-stack';
import { AuthStack } from '../../lib/auth-stack';
import { DatabaseStack } from '../../lib/database-stack';
import { afterEach, beforeEach, describe, expect, it, test } from 'vitest';


describe('Stack Instantiation Tests', () => {
  let app: App;

  beforeEach(() => {
    app = new App();
    // Set environment variables that stacks might need
    process.env.NODE_ENV = 'test';
  });

  afterEach(() => {
    // Clean up environment variables
    delete process.env.NODE_ENV;
  });

  describe('DatabaseStack Instantiation', () => {
    it('should instantiate DatabaseStack successfully', () => {
      const stack = new DatabaseStack(app, 'TestDatabaseStack', {
        env: { account: '123456789012', region: 'us-east-1' }
      });

      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestDatabaseStack');
      expect(stack.region).toBe('us-east-1');
      expect(stack.account).toBe('123456789012');
    });

    it('should instantiate DatabaseStack with different regions', () => {
      const regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-southeast-1'];
      
      regions.forEach(region => {
        const stack = new DatabaseStack(app, `TestDatabaseStack-${region}`, {
          env: { account: '123456789012', region }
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
        env: { account: '123456789012', region: 'us-east-1' }
      });

      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestAuthStack');
      expect(stack.region).toBe('us-east-1');
      expect(stack.account).toBe('123456789012');
    });

    it('should instantiate AuthStack with different regions', () => {
      const regions = ['us-east-1', 'us-west-2', 'eu-west-1'];
      
      regions.forEach(region => {
        const stack = new AuthStack(app, `TestAuthStack-${region}`, {
          env: { account: '123456789012', region }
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
      // Create dependencies first
      const authStack = new AuthStack(app, 'TestAuthStackForApi', {
        env: { account: '123456789012', region: 'us-east-1' }
      });
      
      const databaseStack = new DatabaseStack(app, 'TestDatabaseStackForApi', {
        env: { account: '123456789012', region: 'us-east-1' }
      });

      const stack = new ApiStack(app, 'TestApiStack', {
        env: { account: '123456789012', region: 'us-east-1' },
        userPool: authStack.userPool,
        userPoolClient: authStack.userPoolClient,
        authenticatedRole: authStack.authenticatedRole,
        tables: {
          customerReferences: databaseStack.customerReferencesTable,
          packagedOfferings: databaseStack.packagedOfferingsTable,
          apnDesignations: databaseStack.apnDesignationsTable,
          solutionMatrix: databaseStack.solutionMatrixTable,
          cvp: databaseStack.cvpTable,
          workingBackwardsAnalysis: databaseStack.workingBackwardsAnalysisTable,
          workingBackwardsPostIt: databaseStack.workingBackwardsPostItTable,
          narratives: databaseStack.narrativesTable,
          businessPlans: databaseStack.businessPlansTable,
          swot: databaseStack.swotTable,
          enterprise: databaseStack.enterpriseTable
        }
      });

      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestApiStack');
      expect(stack.region).toBe('us-east-1');
      expect(stack.account).toBe('123456789012');
    });

    it('should instantiate ApiStack with different regions', () => {
      const regions = ['us-east-1', 'us-west-2', 'eu-west-1'];
      
      regions.forEach(region => {
        const authStack = new AuthStack(app, `TestAuthStack-${region}`, {
          env: { account: '123456789012', region }
        });
        
        const databaseStack = new DatabaseStack(app, `TestDatabaseStack-${region}`, {
          env: { account: '123456789012', region }
        });

        const stack = new ApiStack(app, `TestApiStack-${region}`, {
          env: { account: '123456789012', region },
          userPool: authStack.userPool,
          userPoolClient: authStack.userPoolClient,
          authenticatedRole: authStack.authenticatedRole,
          tables: {
            customerReferences: databaseStack.customerReferencesTable,
            packagedOfferings: databaseStack.packagedOfferingsTable,
            apnDesignations: databaseStack.apnDesignationsTable,
            solutionMatrix: databaseStack.solutionMatrixTable,
            cvp: databaseStack.cvpTable,
            workingBackwardsAnalysis: databaseStack.workingBackwardsAnalysisTable,
            workingBackwardsPostIt: databaseStack.workingBackwardsPostItTable,
            narratives: databaseStack.narrativesTable,
            businessPlans: databaseStack.businessPlansTable,
            swot: databaseStack.swotTable,
            enterprise: databaseStack.enterpriseTable
          }
        });

        expect(stack).toBeDefined();
        expect(stack.region).toBe(region);
      });
    });

    it('should instantiate ApiStack without explicit environment', () => {
      const authStack = new AuthStack(app, 'TestAuthStackNoEnv');
      const databaseStack = new DatabaseStack(app, 'TestDatabaseStackNoEnv');

      const stack = new ApiStack(app, 'TestApiStackNoEnv', {
        userPool: authStack.userPool,
        userPoolClient: authStack.userPoolClient,
        authenticatedRole: authStack.authenticatedRole,
        tables: {
          customerReferences: databaseStack.customerReferencesTable,
          packagedOfferings: databaseStack.packagedOfferingsTable,
          apnDesignations: databaseStack.apnDesignationsTable,
          solutionMatrix: databaseStack.solutionMatrixTable,
          cvp: databaseStack.cvpTable,
          workingBackwardsAnalysis: databaseStack.workingBackwardsAnalysisTable,
          workingBackwardsPostIt: databaseStack.workingBackwardsPostItTable,
          narratives: databaseStack.narrativesTable,
          businessPlans: databaseStack.businessPlansTable,
          swot: databaseStack.swotTable,
          enterprise: databaseStack.enterpriseTable
        }
      });

      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestApiStackNoEnv');
    });
  });

  describe('Stack Integration', () => {
    it('should instantiate all stacks together', () => {
      const databaseStack = new DatabaseStack(app, 'IntegrationDatabaseStack', {
        env: { account: '123456789012', region: 'us-east-1' }
      });

      const authStack = new AuthStack(app, 'IntegrationAuthStack', {
        env: { account: '123456789012', region: 'us-east-1' }
      });

      const apiStack = new ApiStack(app, 'IntegrationApiStack', {
        env: { account: '123456789012', region: 'us-east-1' },
        userPool: authStack.userPool,
        userPoolClient: authStack.userPoolClient,
        authenticatedRole: authStack.authenticatedRole,
        tables: {
          customerReferences: databaseStack.customerReferencesTable,
          packagedOfferings: databaseStack.packagedOfferingsTable,
          apnDesignations: databaseStack.apnDesignationsTable,
          solutionMatrix: databaseStack.solutionMatrixTable,
          cvp: databaseStack.cvpTable,
          workingBackwardsAnalysis: databaseStack.workingBackwardsAnalysisTable,
          workingBackwardsPostIt: databaseStack.workingBackwardsPostItTable,
          narratives: databaseStack.narrativesTable,
          businessPlans: databaseStack.businessPlansTable,
          swot: databaseStack.swotTable,
          enterprise: databaseStack.enterpriseTable
        }
      });

      expect(databaseStack).toBeDefined();
      expect(authStack).toBeDefined();
      expect(apiStack).toBeDefined();

      // Verify they all belong to the same app
      expect(databaseStack.node.scope).toBe(app);
      expect(authStack.node.scope).toBe(app);
      expect(apiStack.node.scope).toBe(app);
    });

    it('should handle stack dependencies correctly', () => {
      // Create stacks in dependency order
      const databaseStack = new DatabaseStack(app, 'DepDatabaseStack', {
        env: { account: '123456789012', region: 'us-east-1' }
      });

      const authStack = new AuthStack(app, 'DepAuthStack', {
        env: { account: '123456789012', region: 'us-east-1' }
      });

      // ApiStack depends on both database and auth stacks
      const apiStack = new ApiStack(app, 'DepApiStack', {
        env: { account: '123456789012', region: 'us-east-1' },
        userPool: authStack.userPool,
        userPoolClient: authStack.userPoolClient,
        authenticatedRole: authStack.authenticatedRole,
        tables: {
          customerReferences: databaseStack.customerReferencesTable,
          packagedOfferings: databaseStack.packagedOfferingsTable,
          apnDesignations: databaseStack.apnDesignationsTable,
          solutionMatrix: databaseStack.solutionMatrixTable,
          cvp: databaseStack.cvpTable,
          workingBackwardsAnalysis: databaseStack.workingBackwardsAnalysisTable,
          workingBackwardsPostIt: databaseStack.workingBackwardsPostItTable,
          narratives: databaseStack.narrativesTable,
          businessPlans: databaseStack.businessPlansTable,
          swot: databaseStack.swotTable,
          enterprise: databaseStack.enterpriseTable
        }
      });

      // Verify all stacks are created successfully
      expect(databaseStack).toBeDefined();
      expect(authStack).toBeDefined();
      expect(apiStack).toBeDefined();
    });
  });

  describe('Stack Error Handling', () => {
    it('should handle invalid account IDs gracefully', () => {
      expect(() => {
        new DatabaseStack(app, 'InvalidAccountStack', {
          env: { account: 'invalid-account', region: 'us-east-1' }
        });
      }).not.toThrow();
    });

    it('should handle invalid regions gracefully', () => {
      expect(() => {
        new DatabaseStack(app, 'InvalidRegionStack', {
          env: { account: '123456789012', region: 'invalid-region' }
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
        env: { account: '123456789012', region: 'us-east-1' }
      });

      expect(stack.stackName).toBe('PropsTestDatabaseStack');
      expect(stack.region).toBe('us-east-1');
      expect(stack.account).toBe('123456789012');
      expect(stack.node.id).toBe('PropsTestDatabaseStack');
    });

    it('should have correct stack properties for AuthStack', () => {
      const stack = new AuthStack(app, 'PropsTestAuthStack', {
        env: { account: '123456789012', region: 'us-east-1' }
      });

      expect(stack.stackName).toBe('PropsTestAuthStack');
      expect(stack.region).toBe('us-east-1');
      expect(stack.account).toBe('123456789012');
      expect(stack.node.id).toBe('PropsTestAuthStack');
    });

    it('should have correct stack properties for ApiStack', () => {
      const authStack = new AuthStack(app, 'PropsTestAuthStackForApi', {
        env: { account: '123456789012', region: 'us-east-1' }
      });
      const databaseStack = new DatabaseStack(app, 'PropsTestDatabaseStackForApi', {
        env: { account: '123456789012', region: 'us-east-1' }
      });

      const stack = new ApiStack(app, 'PropsTestApiStack', {
        env: { account: '123456789012', region: 'us-east-1' },
        userPool: authStack.userPool,
        userPoolClient: authStack.userPoolClient,
        authenticatedRole: authStack.authenticatedRole,
        tables: {
          customerReferences: databaseStack.customerReferencesTable,
          packagedOfferings: databaseStack.packagedOfferingsTable,
          apnDesignations: databaseStack.apnDesignationsTable,
          solutionMatrix: databaseStack.solutionMatrixTable,
          cvp: databaseStack.cvpTable,
          workingBackwardsAnalysis: databaseStack.workingBackwardsAnalysisTable,
          workingBackwardsPostIt: databaseStack.workingBackwardsPostItTable,
          narratives: databaseStack.narrativesTable,
          businessPlans: databaseStack.businessPlansTable,
          swot: databaseStack.swotTable,
          enterprise: databaseStack.enterpriseTable
        }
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
      
      // Creating another stack with the same name should throw or handle gracefully
      expect(() => {
        new DatabaseStack(app, 'ConflictStack');
      }).toThrow();
    });
  });
});