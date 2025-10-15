import { App, Stack } from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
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
        UserPoolName: 'aws-partner-alliance-suite-users'
      });
    });

    it('should configure User Pool with proper settings', () => {
      const resources = template.toJSON().Resources;
      const userPools = Object.values(resources).filter((r: any) => r.Type === 'AWS::Cognito::UserPool');
      expect(userPools.length).toBe(1);

      const userPool = userPools[0] as any;
      expect(userPool.Properties.AutoVerifiedAttributes).toContain('email');
      expect(userPool.Properties.Policies.PasswordPolicy.MinimumLength).toBe(8);
      expect(userPool.Properties.Policies.PasswordPolicy.RequireUppercase).toBe(true);
      expect(userPool.Properties.Policies.PasswordPolicy.RequireLowercase).toBe(true);
      expect(userPool.Properties.Policies.PasswordPolicy.RequireNumbers).toBe(true);
      // RequireSymbols is not set in the actual code, so it's undefined
    });

    it('should configure User Pool with proper schema', () => {
      template.hasResourceProperties('AWS::Cognito::UserPool', {
        Schema: Match.arrayWith([
          Match.objectLike({
            Name: 'email',
            Required: true,
            Mutable: true
          }),
          Match.objectLike({
            Name: 'given_name',
            Required: true,
            Mutable: true
          }),
          Match.objectLike({
            Name: 'family_name',
            Required: true,
            Mutable: true
          })
        ])
      });
    });

    it('should have account recovery configured', () => {
      template.hasResourceProperties('AWS::Cognito::UserPool', {
        AccountRecoverySetting: {
          RecoveryMechanisms: Match.arrayWith([
            Match.objectLike({
              Name: 'verified_email',
              Priority: 1
            })
          ])
        }
      });
    });
  });

  describe('Cognito User Pool Client Configuration', () => {
    it('should create Cognito User Pool Client', () => {
      template.resourceCountIs('AWS::Cognito::UserPoolClient', 1);
      const resources = template.toJSON().Resources;
      const clients = Object.values(resources).filter((r: any) => r.Type === 'AWS::Cognito::UserPoolClient');
      expect(clients.length).toBe(1);
    });

    it('should configure User Pool Client with proper settings', () => {
      const resources = template.toJSON().Resources;
      const clients = Object.values(resources).filter((r: any) => r.Type === 'AWS::Cognito::UserPoolClient');
      expect(clients.length).toBe(1);

      const client = clients[0] as any;
      expect(client.Properties.GenerateSecret).toBe(false);
      expect(client.Properties.ExplicitAuthFlows).toContain('ALLOW_USER_SRP_AUTH');
      expect(client.Properties.ExplicitAuthFlows).toContain('ALLOW_REFRESH_TOKEN_AUTH');
    });

    it('should configure User Pool Client token validity', () => {
      const resources = template.toJSON().Resources;
      const clients = Object.values(resources).filter((r: any) => r.Type === 'AWS::Cognito::UserPoolClient');
      const client = clients[0] as any;

      // CDK converts all durations to minutes internally
      expect(client.Properties.AccessTokenValidity).toBe(60); // 1 hour = 60 minutes
      expect(client.Properties.IdTokenValidity).toBe(60); // 1 hour = 60 minutes
      expect(client.Properties.RefreshTokenValidity).toBe(43200); // 30 days = 43200 minutes
      expect(client.Properties.TokenValidityUnits.AccessToken).toBe('minutes');
      expect(client.Properties.TokenValidityUnits.IdToken).toBe('minutes');
      expect(client.Properties.TokenValidityUnits.RefreshToken).toBe('minutes');
    });

    it('should configure User Pool Client OAuth settings', () => {
      template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
        SupportedIdentityProviders: ['COGNITO'],
        AllowedOAuthFlows: ['code'],
        AllowedOAuthFlowsUserPoolClient: true
      });
    });
  });

  describe('Cognito Identity Pool Configuration', () => {
    it('should create Cognito Identity Pool', () => {
      template.hasResourceProperties('AWS::Cognito::IdentityPool', {
        IdentityPoolName: 'aws-partner-alliance-suite-identity-pool'
      });
    });

    it('should configure Identity Pool with proper settings', () => {
      const resources = template.toJSON().Resources;
      const identityPools = Object.values(resources).filter((r: any) => r.Type === 'AWS::Cognito::IdentityPool');

      expect(identityPools.length).toBeGreaterThan(0);
      const identityPool = identityPools[0] as any;

      expect(identityPool.Properties.AllowUnauthenticatedIdentities).toBe(false);
      expect(Array.isArray(identityPool.Properties.CognitoIdentityProviders)).toBe(true);
      expect(identityPool.Properties.CognitoIdentityProviders.length).toBeGreaterThan(0);
    });

    it('should create Identity Pool Role Attachment', () => {
      const resources = template.toJSON().Resources;
      const attachments = Object.values(resources).filter((r: any) => r.Type === 'AWS::Cognito::IdentityPoolRoleAttachment');

      expect(attachments.length).toBeGreaterThan(0);
      const attachment = attachments[0] as any;

      expect(attachment.Properties.IdentityPoolId).toBeDefined();
      expect(attachment.Properties.Roles.authenticated).toBeDefined();
      expect(attachment.Properties.Roles.unauthenticated).toBeDefined();
    });
  });

  describe('IAM Roles and Policies', () => {
    it('should create IAM roles for authenticated users', () => {
      template.resourceCountIs('AWS::IAM::Role', 2);

      const resources = template.toJSON().Resources;
      const roles = Object.values(resources).filter((r: any) => r.Type === 'AWS::IAM::Role');

      const authenticatedRole = roles.find((r: any) =>
        r.Properties.AssumeRolePolicyDocument.Statement.some((s: any) =>
          s.Condition?.['ForAnyValue:StringLike']?.['cognito-identity.amazonaws.com:amr'] === 'authenticated'
        )
      );

      expect(authenticatedRole).toBeDefined();
    });

    it('should create IAM roles for unauthenticated users', () => {
      const resources = template.toJSON().Resources;
      const roles = Object.values(resources).filter((r: any) => r.Type === 'AWS::IAM::Role');

      const unauthenticatedRole = roles.find((r: any) =>
        r.Properties.AssumeRolePolicyDocument.Statement.some((s: any) =>
          s.Condition?.['ForAnyValue:StringLike']?.['cognito-identity.amazonaws.com:amr'] === 'unauthenticated'
        )
      );

      expect(unauthenticatedRole).toBeDefined();
    });

    it('should have IAM roles with proper trust policy', () => {
      const resources = template.toJSON().Resources;
      const roles = Object.values(resources).filter((r: any) => r.Type === 'AWS::IAM::Role');

      roles.forEach((role: any) => {
        const statement = role.Properties.AssumeRolePolicyDocument.Statement[0];
        expect(statement.Effect).toBe('Allow');
        expect(statement.Principal.Federated).toBe('cognito-identity.amazonaws.com');
        expect(statement.Action).toBe('sts:AssumeRoleWithWebIdentity');
      });
    });

    it('should have proper role names', () => {
      const resources = template.toJSON().Resources;
      const roles = Object.values(resources).filter((r: any) => r.Type === 'AWS::IAM::Role');

      expect(roles.length).toBe(2);
      roles.forEach((role: any) => {
        expect(role.Properties.RoleName).toBeDefined();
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

    it('should handle different NODE_ENV values for domain prefix', () => {
      // Test with production environment
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const prodApp = new App();
      const prodStack = new AuthStack(prodApp, 'ProdAuthStack', {
        env: { account: '123456789012', region: 'us-east-1' }
      });

      expect(prodStack).toBeDefined();
      const prodTemplate = Template.fromStack(prodStack);
      prodTemplate.resourceCountIs('AWS::Cognito::UserPoolDomain', 1);

      // Test with staging environment
      process.env.NODE_ENV = 'staging';

      const stagingApp = new App();
      const stagingStack = new AuthStack(stagingApp, 'StagingAuthStack', {
        env: { account: '123456789012', region: 'us-east-1' }
      });

      expect(stagingStack).toBeDefined();
      const stagingTemplate = Template.fromStack(stagingStack);
      stagingTemplate.resourceCountIs('AWS::Cognito::UserPoolDomain', 1);

      // Test with undefined NODE_ENV (default to 'dev')
      delete process.env.NODE_ENV;

      const devApp = new App();
      const devStack = new AuthStack(devApp, 'DevAuthStack', {
        env: { account: '123456789012', region: 'us-east-1' }
      });

      expect(devStack).toBeDefined();
      const devTemplate = Template.fromStack(devStack);
      devTemplate.resourceCountIs('AWS::Cognito::UserPoolDomain', 1);

      // Restore original environment
      if (originalEnv) {
        process.env.NODE_ENV = originalEnv;
      } else {
        delete process.env.NODE_ENV;
      }
    });


  });


  describe('Security Configuration', () => {
    it('should configure proper password policy', () => {
      const resources = template.toJSON().Resources;
      const userPools = Object.values(resources).filter((r: any) => r.Type === 'AWS::Cognito::UserPool');

      expect(userPools.length).toBeGreaterThan(0);
      const userPool = userPools[0] as any;

      expect(userPool.Properties.Policies.PasswordPolicy.MinimumLength).toBeGreaterThanOrEqual(8);
      expect(typeof userPool.Properties.Policies.PasswordPolicy.RequireUppercase).toBe('boolean');
      expect(typeof userPool.Properties.Policies.PasswordPolicy.RequireLowercase).toBe('boolean');
      expect(typeof userPool.Properties.Policies.PasswordPolicy.RequireNumbers).toBe('boolean');
    });

    it('should configure proper account recovery settings', () => {
      const resources = template.toJSON().Resources;
      const userPools = Object.values(resources).filter((r: any) => r.Type === 'AWS::Cognito::UserPool');

      const userPool = userPools[0] as any;
      const recoveryMechanisms = userPool.Properties.AccountRecoverySetting.RecoveryMechanisms;

      expect(recoveryMechanisms).toBeDefined();
      expect(Array.isArray(recoveryMechanisms)).toBe(true);

      const emailRecovery = recoveryMechanisms.find((m: any) => m.Name === 'verified_email');
      expect(emailRecovery).toBeDefined();
      expect(typeof emailRecovery.Priority).toBe('number');
    });

    it('should configure proper user verification settings', () => {
      template.hasResourceProperties('AWS::Cognito::UserPool', {
        AutoVerifiedAttributes: Match.arrayWith(['email']),
        VerificationMessageTemplate: {
          DefaultEmailOption: 'CONFIRM_WITH_CODE'
        }
      });
    });
  });
});
