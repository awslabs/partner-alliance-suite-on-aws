import { App, Stack } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { ApiStack } from '../../lib/api-stack';

describe('ApiStack', () => {
  let app: App;
  let stack: Stack;

  beforeEach(() => {
    app = new App();
    stack = new ApiStack(app, 'TestApiStack', {
      env: { account: '123456789012', region: 'us-east-1' }
    });
  });

  it('should create API Gateway', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::ApiGateway::RestApi', {
      Name: 'PartnerAllianceSuiteApi'
    });
  });

  it('should create Lambda functions', () => {
    const template = Template.fromStack(stack);
    
    // Vérifier qu'au moins une fonction Lambda est créée
    template.resourceCountIs('AWS::Lambda::Function', 15);
  });

  it('should have CORS configuration', () => {
    const template = Template.fromStack(stack);
    
    // Vérifier la configuration CORS
    template.hasResourceProperties('AWS::ApiGateway::Method', {
      HttpMethod: 'OPTIONS'
    });
  });

  it('should create API Gateway deployment', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::ApiGateway::Deployment', {});
  });

  it('should create API Gateway stage', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::ApiGateway::Stage', {
      StageName: 'prod'
    });
  });
});