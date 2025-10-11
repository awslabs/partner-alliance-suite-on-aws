import { App, Stack } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { AuthStack } from '../../lib/auth-stack';
import { beforeEach, describe, expect, it, test } from 'vitest';


describe('AuthStack', () => {
  let app: App;
  let stack: Stack;
  let template: Template;

  beforeEach(() => {
    app = new App();
    stack = new AuthStack(app, 'TestAuthStack', {
      env: { account: '123456789012', region: 'us-east-1' }
    });
    template = Template.fromStack(stack);
  });

  describe('Basic Stack Properties', () => {
    it('should create stack without errors', () => {
      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestAuthStack');
    });

    it('should have correct environment properties', () => {
      expect(stack.account).toBe('123456789012');
      expect(stack.region).toBe('us-east-1');
    });
  });

  describe('Cognito User Pool Configuration', () => {
    it('should create Cognito User Pool', () => {
      template.hasResourceProperties('AWS::Cognito::UserPool', {
        UserPoolName: 'PartnerAllianceSuiteUserPool'
      });
    });

    it('should configure User Pool with proper settings', () => {
      template.hasResourceProperties('AWS::Cognito::UserPool', {
        AutoVerifiedAttributes: ['email'],
        UsernameAttributes: ['email'],
        Policies: {
          PasswordPolicy: {
            MinimumLength: 8,
            RequireUppercase: true,
            RequireLowercase: true,
            RequireNumbers: true,
            RequireSymbols: false
          }
        }
      });
    });

    it('should configure User Pool with proper schema', () => {
      template.hasResourceProperties('AWS::Cognito::UserPool', {
        Schema: expect.arrayContaining([
          expect.objectContaining({
            Name: 'email',
            AttributeDataType: 'String',
            Required: true,
            Mutable: true
          })
        ])
      });
    });

    it('should configure User Pool with MFA settings', () => {
      template.hasResourceProperties('AWS::Cognito::UserPool', {
        MfaConfiguration: 'OPTIONAL',
        EnabledMfas: ['SOFTWARE_TOKEN_MFA']
      });
    });
  });

  describe('Cognito User Pool Client Configuration', () => {
    it('should create Cognito User Pool Client', () => {
      template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
        ClientName: 'PartnerAllianceSuiteClient'
      });
    });

    it('should configure User Pool Client with proper settings', () => {
      template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
        GenerateSecret: false,
        ExplicitAuthFlows: expect.arrayContaining([
          'ALLOW_USER_SRP_AUTH',
          'ALLOW_REFRESH_TOKEN_AUTH'
        ])
      });
    });

    it('should configure User Pool Client token validity', () => {
      template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
        AccessTokenValidity: 60,
        IdTokenValidity: 60,
        RefreshTokenValidity: 30,
        TokenValidityUnits: {
          AccessToken: 'minutes',
          IdToken: 'minutes',
          RefreshToken: 'days'
        }
      });
    });

    it('should configure User Pool Client OAuth settings', () => {
      template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
        SupportedIdentityProviders: ['COGNITO'],
        AllowedOAuthFlows: ['code'],
        AllowedOAuthScopes: ['openid', 'email', 'profile'],
        AllowedOAuthFlowsUserPoolClient: true
      });
    });
  });

  describe('Cognito Identity Pool Configuration', () => {
    it('should create Cognito Identity Pool', () => {
      template.hasResourceProperties('AWS::Cognito::IdentityPool', {
        IdentityPoolName: 'PartnerAllianceSuiteIdentityPool'
      });
    });

    it('should configure Identity Pool with proper settings', () => {
      template.hasResourceProperties('AWS::Cognito::IdentityPool', {
        AllowUnauthenticatedIdentities: false,
        CognitoIdentityProviders: expect.arrayContaining([
          expect.objectContaining({
            ClientId: expect.any(Object),
            ProviderName: expect.any(Object)
          })
        ])
      });
    });

    it('should create Identity Pool Role Attachment', () => {
      template.hasResourceProperties('AWS::Cognito::IdentityPoolRoleAttachment', {
        IdentityPoolId: expect.any(Object),
        Roles: {
          authenticated: expect.any(Object),
          unauthenticated: expect.any(Object)
        }
      });
    });
  });

  describe('IAM Roles and Policies', () => {
    it('should create IAM roles for authenticated users', () => {
      template.hasResourceProperties('AWS::IAM::Role', {
        AssumeRolePolicyDocument: {
          Statement: expect.arrayContaining([{
            Effect: 'Allow',
            Principal: {
              Federated: 'cognito-identity.amazonaws.com'
            },
            Action: 'sts:AssumeRoleWithWebIdentity',
            Condition: {
              StringEquals: {
                'cognito-identity.amazonaws.com:aud': expect.any(Object)
              },
              'ForAnyValue:StringLike': {
                'cognito-identity.amazonaws.com:amr': 'authenticated'
              }
            }
          }])
        }
      });
    });

    it('should create IAM roles for unauthenticated users', () => {
      template.hasResourceProperties('AWS::IAM::Role', {
        AssumeRolePolicyDocument: {
          Statement: expect.arrayContaining([{
            Effect: 'Allow',
            Principal: {
              Federated: 'cognito-identity.amazonaws.com'
            },
            Action: 'sts:AssumeRoleWithWebIdentity',
            Condition: {
              StringEquals: {
                'cognito-identity.amazonaws.com:aud': expect.any(Object)
              },
              'ForAnyValue:StringLike': {
                'cognito-identity.amazonaws.com:amr': 'unauthenticated'
              }
            }
          }])
        }
      });
    });

    it('should create IAM policies for authenticated users', () => {
      template.hasResourceProperties('AWS::IAM::Policy', {
        PolicyDocument: {
          Statement: expect.arrayContaining([
            expect.objectContaining({
              Effect: 'Allow',
              Action: expect.arrayContaining([
                'cognito-sync:*',
                'cognito-identity:*'
              ])
            })
          ])
        }
      });
    });

    it('should create IAM policies for API Gateway access', () => {
      template.hasResourceProperties('AWS::IAM::Policy', {
        PolicyDocument: {
          Statement: expect.arrayContaining([
            expect.objectContaining({
              Effect: 'Allow',
              Action: 'execute-api:Invoke',
              Resource: expect.any(String)
            })
          ])
        }
      });
    });
  });

  describe('Resource Counts and Dependencies', () => {
    it('should have proper resource count', () => {
      template.resourceCountIs('AWS::Cognito::UserPool', 1);
      template.resourceCountIs('AWS::Cognito::UserPoolClient', 1);
      template.resourceCountIs('AWS::Cognito::IdentityPool', 1);
      template.resourceCountIs('AWS::Cognito::IdentityPoolRoleAttachment', 1);
      template.resourceCountIs('AWS::IAM::Role', 2); // authenticated and unauthenticated
    });

    it('should have proper dependencies between resources', () => {
      const resources = template.toJSON().Resources;
      
      // Check that User Pool Client depends on User Pool
      const userPoolClients = Object.entries(resources).filter(([_, resource]: [string, any]) => 
        resource.Type === 'AWS::Cognito::UserPoolClient'
      );
      
      userPoolClients.forEach(([_, client]: [string, any]) => {
        expect(client.Properties.UserPoolId).toBeDefined();
      });
    });

    it('should have Identity Pool depend on User Pool and Client', () => {
      const resources = template.toJSON().Resources;
      
      const identityPools = Object.entries(resources).filter(([_, resource]: [string, any]) => 
        resource.Type === 'AWS::Cognito::IdentityPool'
      );
      
      identityPools.forEach(([_, pool]: [string, any]) => {
        expect(pool.Properties.CognitoIdentityProviders).toBeDefined();
        expect(pool.Properties.CognitoIdentityProviders.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Stack Variations', () => {
    it('should create stack with different environment', () => {
      const customApp = new App();
      const customStack = new AuthStack(customApp, 'CustomAuthStack', {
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
      const noEnvStack = new AuthStack(noEnvApp, 'NoEnvAuthStack');

      expect(noEnvStack).toBeDefined();
      expect(noEnvStack.stackName).toBe('NoEnvAuthStack');
    });

    it('should create stack with custom stack name', () => {
      const customApp = new App();
      const customStack = new AuthStack(customApp, 'MyCustomAuthStack');

      expect(customStack.stackName).toBe('MyCustomAuthStack');
    });
  });

  describe('Security Configuration', () => {
    it('should configure proper password policy', () => {
      template.hasResourceProperties('AWS::Cognito::UserPool', {
        Policies: {
          PasswordPolicy: {
            MinimumLength: expect.any(Number),
            RequireUppercase: expect.any(Boolean),
            RequireLowercase: expect.any(Boolean),
            RequireNumbers: expect.any(Boolean)
          }
        }
      });
    });

    it('should configure proper account recovery settings', () => {
      template.hasResourceProperties('AWS::Cognito::UserPool', {
        AccountRecoverySetting: {
          RecoveryMechanisms: expect.arrayContaining([
            expect.objectContaining({
              Name: 'verified_email',
              Priority: expect.any(Number)
            })
          ])
        }
      });
    });

    it('should configure proper user verification settings', () => {
      template.hasResourceProperties('AWS::Cognito::UserPool', {
        AutoVerifiedAttributes: expect.arrayContaining(['email']),
        VerificationMessageTemplate: {
          DefaultEmailOption: 'CONFIRM_WITH_CODE'
        }
      });
    });
  });
});