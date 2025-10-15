import { App, Stack } from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { DatabaseStack } from '../../lib/database-stack';
import { beforeEach, describe, expect, it, test } from 'vitest';


describe('DatabaseStack', () => {
  let app: App;
  let stack: Stack;
  let template: Template;

  beforeEach(() => {
    app = new App();
    stack = new DatabaseStack(app, 'TestDatabaseStack', {
      env: { account: '123456789012', region: 'us-east-1' }
    });
    template = Template.fromStack(stack);
  });

  describe('Basic Stack Properties', () => {
    it('should create stack without errors', () => {
      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestDatabaseStack');
    });

    it('should have correct environment properties', () => {
      expect(stack.account).toBe('123456789012');
      expect(stack.region).toBe('us-east-1');
    });
  });

  describe('DynamoDB Tables Creation', () => {
    it('should create all required DynamoDB tables', () => {
      template.resourceCountIs('AWS::DynamoDB::Table', 11); // Updated to include Enterprise table
    });

    it('should create CustomerReferences table', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        TableName: 'CustomerReferences',
        AttributeDefinitions: Match.arrayWith([
          { AttributeName: 'id', AttributeType: 'S' }
        ]),
        KeySchema: Match.arrayWith([
          { AttributeName: 'id', KeyType: 'HASH' }
        ])
      });
    });

    it('should create PackagedOfferings table', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        TableName: 'PackagedOfferings',
        AttributeDefinitions: Match.arrayWith([
          { AttributeName: 'id', AttributeType: 'S' }
        ]),
        KeySchema: Match.arrayWith([
          { AttributeName: 'id', KeyType: 'HASH' }
        ])
      });
    });

    it('should create SolutionMatrix table', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        TableName: 'SolutionMatrix',
        AttributeDefinitions: Match.arrayWith([
          { AttributeName: 'id', AttributeType: 'S' }
        ]),
        KeySchema: Match.arrayWith([
          { AttributeName: 'id', KeyType: 'HASH' }
        ])
      });
    });

    it('should create BusinessPlans table', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        TableName: 'BusinessPlans',
        AttributeDefinitions: Match.arrayWith([
          { AttributeName: 'id', AttributeType: 'S' }
        ]),
        KeySchema: Match.arrayWith([
          { AttributeName: 'id', KeyType: 'HASH' }
        ])
      });
    });

    it('should create CVP table', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        TableName: 'CVP',
        AttributeDefinitions: Match.arrayWith([
          { AttributeName: 'id', AttributeType: 'S' }
        ]),
        KeySchema: Match.arrayWith([
          { AttributeName: 'id', KeyType: 'HASH' }
        ])
      });
    });

    it('should create Narratives table', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        TableName: 'Narratives',
        AttributeDefinitions: Match.arrayWith([
          { AttributeName: 'id', AttributeType: 'S' },
          { AttributeName: 'version', AttributeType: 'N' }
        ]),
        KeySchema: Match.arrayWith([
          { AttributeName: 'id', KeyType: 'HASH' },
          { AttributeName: 'version', KeyType: 'RANGE' }
        ])
      });
    });

    it('should create Swot table', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        TableName: 'Swot',
        AttributeDefinitions: Match.arrayWith([
          { AttributeName: 'id', AttributeType: 'S' }
        ]),
        KeySchema: Match.arrayWith([
          { AttributeName: 'id', KeyType: 'HASH' }
        ])
      });
    });

    it('should create APNDesignations table', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        TableName: 'APNDesignations',
        AttributeDefinitions: Match.arrayWith([
          { AttributeName: 'id', AttributeType: 'S' }
        ]),
        KeySchema: Match.arrayWith([
          { AttributeName: 'id', KeyType: 'HASH' }
        ])
      });
    });

    it('should create WorkingBackwardsAnalysis table', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        TableName: 'WorkingBackwardsAnalysis',
        AttributeDefinitions: Match.arrayWith([
          { AttributeName: 'id', AttributeType: 'S' }
        ]),
        KeySchema: Match.arrayWith([
          { AttributeName: 'id', KeyType: 'HASH' }
        ])
      });
    });

    it('should create WorkingBackwardsPostIt table', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        TableName: 'WorkingBackwardsPostIt',
        AttributeDefinitions: Match.arrayWith([
          { AttributeName: 'id', AttributeType: 'S' }
        ]),
        KeySchema: Match.arrayWith([
          { AttributeName: 'id', KeyType: 'HASH' }
        ])
      });
    });
  });

  describe('DynamoDB Table Configuration', () => {
    it('should have deletion protection enabled', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        DeletionProtectionEnabled: true
      });
    });

    it('should have billing mode PAY_PER_REQUEST', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        BillingMode: 'PAY_PER_REQUEST'
      });
    });

    it('should have point-in-time recovery enabled', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        PointInTimeRecoverySpecification: {
          PointInTimeRecoveryEnabled: true
        }
      });
    });

    it('should have server-side encryption enabled', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        SSESpecification: {
          SSEEnabled: true
        }
      });
    });

    it('should have proper billing mode', () => {
      // Verify tables use PAY_PER_REQUEST billing mode
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        BillingMode: 'PAY_PER_REQUEST'
      });
    });
  });

  describe('Global Secondary Indexes', () => {
    it('should create GSI for Narratives table by source', () => {
      const resources = template.toJSON().Resources;
      const narrativesTable = Object.values(resources).find((r: any) => 
        r.Type === 'AWS::DynamoDB::Table' && r.Properties.TableName === 'Narratives'
      ) as any;
      
      expect(narrativesTable).toBeDefined();
      expect(narrativesTable.Properties.GlobalSecondaryIndexes).toBeDefined();
      
      const cvpIndex = narrativesTable.Properties.GlobalSecondaryIndexes.find((idx: any) => 
        idx.IndexName === 'CVPIndex'
      );
      expect(cvpIndex).toBeDefined();
    });

    it('should create GSI for BusinessPlans table by createdBy', () => {
      const resources = template.toJSON().Resources;
      const businessPlansTable = Object.values(resources).find((r: any) => 
        r.Type === 'AWS::DynamoDB::Table' && r.Properties.TableName === 'BusinessPlans'
      ) as any;
      
      expect(businessPlansTable).toBeDefined();
      expect(businessPlansTable.Properties.GlobalSecondaryIndexes).toBeDefined();
      
      const createdByIndex = businessPlansTable.Properties.GlobalSecondaryIndexes.find((idx: any) => 
        idx.IndexName === 'CreatedByIndex'
      );
      expect(createdByIndex).toBeDefined();
    });

    it('should create GSI for SolutionMatrix table by status', () => {
      const resources = template.toJSON().Resources;
      const solutionMatrixTable = Object.values(resources).find((r: any) => 
        r.Type === 'AWS::DynamoDB::Table' && r.Properties.TableName === 'SolutionMatrix'
      ) as any;
      
      expect(solutionMatrixTable).toBeDefined();
      expect(solutionMatrixTable.Properties.GlobalSecondaryIndexes).toBeDefined();
      
      const statusIndex = solutionMatrixTable.Properties.GlobalSecondaryIndexes.find((idx: any) => 
        idx.IndexName === 'StatusIndex'
      );
      expect(statusIndex).toBeDefined();
    });
  });

  describe('Table Backup Configuration', () => {
    it('should have continuous backups enabled', () => {
      template.hasResourceProperties('AWS::DynamoDB::Table', {
        PointInTimeRecoverySpecification: {
          PointInTimeRecoveryEnabled: true
        }
      });
    });

    it('should have proper backup retention', () => {
      // Check that backup configuration is properly set
      const resources = template.toJSON().Resources;
      const tables = Object.entries(resources).filter(([_, resource]: [string, any]) => 
        resource.Type === 'AWS::DynamoDB::Table'
      );
      
      tables.forEach(([_, table]: [string, any]) => {
        expect(table.Properties.PointInTimeRecoverySpecification).toBeDefined();
        expect(table.Properties.PointInTimeRecoverySpecification.PointInTimeRecoveryEnabled).toBe(true);
      });
    });
  });

  describe('Stack Variations', () => {
    it('should create stack with different environment', () => {
      const customApp = new App();
      const customStack = new DatabaseStack(customApp, 'CustomDatabaseStack', {
        env: {
          account: '987654321098',
          region: 'eu-west-1'
        }
      });

      expect(customStack.account).toBe('987654321098');
      expect(customStack.region).toBe('eu-west-1');
    });

    it('should handle missing environment gracefully', () => {
      const noEnvApp = new App();
      const noEnvStack = new DatabaseStack(noEnvApp, 'NoEnvDatabaseStack');

      expect(noEnvStack).toBeDefined();
      expect(noEnvStack.stackName).toBe('NoEnvDatabaseStack');
    });

    it('should create stack with custom stack name', () => {
      const customApp = new App();
      const customStack = new DatabaseStack(customApp, 'MyCustomDatabaseStack');

      expect(customStack.stackName).toBe('MyCustomDatabaseStack');
    });
  });

  describe('Resource Dependencies and Outputs', () => {
    it('should export table names as outputs', () => {
      const outputs = template.toJSON().Outputs;
      
      expect(outputs).toHaveProperty('CustomerReferencesTableName');
      expect(outputs).toHaveProperty('PackagedOfferingsTableName');
      expect(outputs).toHaveProperty('SolutionMatrixTableName');
      expect(outputs).toHaveProperty('BusinessPlansTableName');
      expect(outputs).toHaveProperty('CVPTableName');
      expect(outputs).toHaveProperty('NarrativesTableName');
      expect(outputs).toHaveProperty('SwotTableName');
      expect(outputs).toHaveProperty('APNDesignationsTableName');
      expect(outputs).toHaveProperty('WorkingBackwardsAnalysisTableName');
      expect(outputs).toHaveProperty('WorkingBackwardsPostItTableName');
    });

    it('should create tables with proper resource names', () => {
      const resources = template.toJSON().Resources;
      const tableResources = Object.keys(resources).filter(key => 
        resources[key].Type === 'AWS::DynamoDB::Table'
      );
      
      // Verify we have the expected number of tables
      expect(tableResources.length).toBe(11);
    });

    it('should have proper table naming convention', () => {
      const resources = template.toJSON().Resources;
      const tables = Object.entries(resources).filter(([_, resource]: [string, any]) => 
        resource.Type === 'AWS::DynamoDB::Table'
      );
      
      tables.forEach(([_, table]: [string, any]) => {
        expect(table.Properties.TableName).toMatch(/^[A-Z][a-zA-Z]*$/);
      });
    });
  });

  describe('Performance and Scaling', () => {
    it('should use on-demand billing for cost optimization', () => {
      const resources = template.toJSON().Resources;
      const tables = Object.entries(resources).filter(([_, resource]: [string, any]) => 
        resource.Type === 'AWS::DynamoDB::Table'
      );
      
      tables.forEach(([_, table]: [string, any]) => {
        expect(table.Properties.BillingMode).toBe('PAY_PER_REQUEST');
      });
    });

    it('should have proper attribute definitions for all tables', () => {
      const resources = template.toJSON().Resources;
      const tables = Object.entries(resources).filter(([_, resource]: [string, any]) => 
        resource.Type === 'AWS::DynamoDB::Table'
      );
      
      tables.forEach(([_, table]: [string, any]) => {
        expect(table.Properties.AttributeDefinitions).toBeDefined();
        expect(table.Properties.AttributeDefinitions.length).toBeGreaterThan(0);
        expect(table.Properties.KeySchema).toBeDefined();
        expect(table.Properties.KeySchema.length).toBeGreaterThan(0);
      });
    });
  });
});

