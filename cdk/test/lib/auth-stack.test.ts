import { App, Stack } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { AuthStack } from '../../lib/auth-stack';

describe('AuthStack', () => {
  let app: App;
  let stack: Stack;

  beforeEach(() => {
    app = new App();
    stack = new AuthStack(app, 'TestAuthStack', {
      env: { account: '123456789012', region: 'us-east-1' }
    });
  });

  it('should create Cognito User Pool', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      UserPoolName: 'PartnerAllianceSuiteUserPool'
    });
  });

  it('should create Cognito User Pool Client', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
      ClientName: 'PartnerAllianceSuiteClient'
    });
  });

  it('should create Cognito Identity Pool', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::Cognito::IdentityPool', {
      IdentityPoolName: 'PartnerAllianceSuiteIdentityPool'
    });
  });

  it('should create IAM roles for authenticated users', () => {
    const template = Template.fromStack(stack);
    
    template.hasResourceProperties('AWS::IAM::Role', {
      AssumeRolePolicyDocument: {
        Statement: [{
          Effect: 'Allow',
          Principal: {
            Federated: 'cognito-identity.amazonaws.com'
          },
          Action: 'sts:AssumeRoleWithWebIdentity'
        }]
      }
    });
  });

  it('should have proper resource count', () => {
    const template = Template.fromStack(stack);
    
    // Vérifier qu'on a les ressources principales
    template.resourceCountIs('AWS::Cognito::UserPool', 1);
    template.resourceCountIs('AWS::Cognito::UserPoolClient', 1);
    template.resourceCountIs('AWS::Cognito::IdentityPool', 1);
  });
});