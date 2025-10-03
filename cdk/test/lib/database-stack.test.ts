import { App, Stack } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { DatabaseStack } from '../../lib/database-stack';

describe('DatabaseStack', () => {
  let app: App;
  let stack: Stack;

  beforeEach(() => {
    app = new App();
    stack = new DatabaseStack(app, 'TestDatabaseStack', {
      env: { account: '123456789012', region: 'us-east-1' }
    });
  });

  it('should create DynamoDB tables', () => {
    const template = Template.fromStack(stack);
    
    // Vérifier qu'on a plusieurs tables DynamoDB
    template.resourceCountIs('AWS::DynamoDB::Table', 10);
  });

  it('should create CustomerReferences table', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::DynamoDB::Table', {
      TableName: 'CustomerReferences'
    });
  });

  it('should create PackagedOfferings table', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::DynamoDB::Table', {
      TableName: 'PackagedOfferings'
    });
  });

  it('should create SolutionMatrix table', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::DynamoDB::Table', {
      TableName: 'SolutionMatrix'
    });
  });

  it('should create BusinessPlans table', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::DynamoDB::Table', {
      TableName: 'BusinessPlans'
    });
  });

  it('should create CVP table', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::DynamoDB::Table', {
      TableName: 'CVP'
    });
  });

  it('should have deletion protection enabled', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::DynamoDB::Table', {
      DeletionProtectionEnabled: true
    });
  });

  it('should have billing mode PAY_PER_REQUEST', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::DynamoDB::Table', {
      BillingMode: 'PAY_PER_REQUEST'
    });
  });
});