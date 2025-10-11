import { App, Stack } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import { ApiStack } from '../../lib/api-stack';
import { beforeEach, describe, expect, it, test } from 'vitest';


describe('ApiStack', () => {
  let app: App;
  let stack: Stack;
  let template: Template;
  let mockProps: any;

  beforeEach(() => {
    app = new App();
    
    // Create a temporary stack for dependencies
    const tempStack = new Stack(app, 'TempStack');
    
    // Create mock dependencies
    const userPool = new cognito.UserPool(tempStack, 'TestUserPool');
    const userPoolClient = new cognito.UserPoolClient(tempStack, 'TestUserPoolClient', {
      userPool
    });
    const authenticatedRole = new iam.Role(tempStack, 'TestAuthRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com')
    });
    
    const tables = {
      customerReferences: new dynamodb.Table(tempStack, 'CustomerReferences', {
        partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING }
      }),
      packagedOfferings: new dynamodb.Table(tempStack, 'PackagedOfferings', {
        partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING }
      }),
      apnDesignations: new dynamodb.Table(tempStack, 'ApnDesignations', {
        partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING }
      }),
      solutionMatrix: new dynamodb.Table(tempStack, 'SolutionMatrix', {
        partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING }
      }),
      cvp: new dynamodb.Table(tempStack, 'CVP', {
        partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING }
      }),
      workingBackwardsAnalysis: new dynamodb.Table(tempStack, 'WorkingBackwardsAnalysis', {
        partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING }
      }),
      workingBackwardsPostIt: new dynamodb.Table(tempStack, 'WorkingBackwardsPostIt', {
        partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING }
      }),
      narratives: new dynamodb.Table(tempStack, 'Narratives', {
        partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING }
      }),
      businessPlans: new dynamodb.Table(tempStack, 'BusinessPlans', {
        partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING }
      }),
      swot: new dynamodb.Table(tempStack, 'Swot', {
        partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING }
      }),
      enterprise: new dynamodb.Table(tempStack, 'Enterprise', {
        partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING }
      })
    };
    
    mockProps = {
      env: { account: '123456789012', region: 'us-east-1' },
      userPool,
      userPoolClient,
      authenticatedRole,
      tables
    };
    
    stack = new ApiStack(app, 'TestApiStack', mockProps);
    template = Template.fromStack(stack);
  });

  describe('Basic Stack Properties', () => {
    it('should create stack without errors', () => {
      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestApiStack');
    });

    it('should have correct environment properties', () => {
      expect(stack.account).toBe('123456789012');
      expect(stack.region).toBe('us-east-1');
    });
  });

  describe('API Gateway Configuration', () => {
    it('should create API Gateway', () => {
      template.hasResourceProperties('AWS::ApiGateway::RestApi', {
        Name: 'PartnerAllianceSuiteApi'
      });
    });

    it('should create API Gateway deployment', () => {
      template.hasResourceProperties('AWS::ApiGateway::Deployment', {
        RestApiId: {
          Ref: expect.any(String)
        }
      });
    });

    it('should create API Gateway stage', () => {
      template.hasResourceProperties('AWS::ApiGateway::Stage', {
        StageName: 'prod',
        RestApiId: {
          Ref: expect.any(String)
        }
      });
    });

    it('should have CORS configuration', () => {
      template.hasResourceProperties('AWS::ApiGateway::Method', {
        HttpMethod: 'OPTIONS'
      });
    });

    it('should create API Gateway resources', () => {
      const resources = template.findResources('AWS::ApiGateway::Resource');
      expect(Object.keys(resources).length).toBeGreaterThan(5);
    });

    it('should create API Gateway methods for CRUD operations', () => {
      template.hasResourceProperties('AWS::ApiGateway::Method', {
        HttpMethod: 'GET'
      });
      
      template.hasResourceProperties('AWS::ApiGateway::Method', {
        HttpMethod: 'POST'
      });
      
      template.hasResourceProperties('AWS::ApiGateway::Method', {
        HttpMethod: 'PUT'
      });
      
      template.hasResourceProperties('AWS::ApiGateway::Method', {
        HttpMethod: 'DELETE'
      });
    });

    it('should configure Lambda integration for API methods', () => {
      template.hasResourceProperties('AWS::ApiGateway::Method', {
        Integration: {
          Type: 'AWS_PROXY',
          IntegrationHttpMethod: 'POST'
        }
      });
    });
  });

  describe('Lambda Functions', () => {
    it('should create Lambda functions', () => {
      template.resourceCountIs('AWS::Lambda::Function', 15);
    });

    it('should configure Lambda runtime and timeout', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        Runtime: 'nodejs18.x',
        Timeout: 30
      });
    });

    it('should set environment variables for Lambda functions', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        Environment: {
          Variables: expect.objectContaining({
            CUSTOMER_REFERENCES_TABLE_NAME: expect.any(String),
            PACKAGED_OFFERINGS_TABLE_NAME: expect.any(String),
            SOLUTION_MATRIX_TABLE_NAME: expect.any(String)
          })
        }
      });
    });

    it('should create CloudWatch log groups for Lambda functions', () => {
      template.resourceCountIs('AWS::Logs::LogGroup', 15);
    });

    it('should set log retention for Lambda functions', () => {
      template.hasResourceProperties('AWS::Logs::LogGroup', {
        RetentionInDays: 14
      });
    });
  });

  describe('IAM Configuration', () => {
    it('should create IAM roles for Lambda functions', () => {
      template.resourceCountIs('AWS::IAM::Role', 15);
    });

    it('should create IAM policies for DynamoDB access', () => {
      template.hasResourceProperties('AWS::IAM::Policy', {
        PolicyDocument: {
          Statement: expect.arrayContaining([
            expect.objectContaining({
              Effect: 'Allow',
              Action: expect.arrayContaining([
                'dynamodb:GetItem',
                'dynamodb:PutItem',
                'dynamodb:UpdateItem',
                'dynamodb:DeleteItem',
                'dynamodb:Query',
                'dynamodb:Scan'
              ])
            })
          ])
        }
      });
    });

    it('should create IAM policies for Bedrock access', () => {
      template.hasResourceProperties('AWS::IAM::Policy', {
        PolicyDocument: {
          Statement: expect.arrayContaining([
            expect.objectContaining({
              Effect: 'Allow',
              Action: expect.arrayContaining([
                'bedrock:InvokeModel',
                'bedrock:ListFoundationModels'
              ])
            })
          ])
        }
      });
    });

    it('should create IAM policies for CloudWatch Logs', () => {
      template.hasResourceProperties('AWS::IAM::Policy', {
        PolicyDocument: {
          Statement: expect.arrayContaining([
            expect.objectContaining({
              Effect: 'Allow',
              Action: expect.arrayContaining([
                'logs:CreateLogGroup',
                'logs:CreateLogStream',
                'logs:PutLogEvents'
              ])
            })
          ])
        }
      });
    });
  });

  describe('Stack Variations', () => {
    it('should create stack with different environment', () => {
      const customApp = new App();
      const customProps = {
        ...mockProps,
        env: {
          account: '987654321098',
          region: 'eu-west-1'
        }
      };
      const customStack = new ApiStack(customApp, 'CustomApiStack', customProps);

      expect(customStack.account).toBe('987654321098');
      expect(customStack.region).toBe('eu-west-1');
    });

    it('should handle missing environment gracefully', () => {
      const noEnvApp = new App();
      const noEnvProps = { ...mockProps };
      delete noEnvProps.env;
      const noEnvStack = new ApiStack(noEnvApp, 'NoEnvApiStack', noEnvProps);

      expect(noEnvStack).toBeDefined();
      expect(noEnvStack.stackName).toBe('NoEnvApiStack');
    });

    it('should create stack with custom stack name', () => {
      const customApp = new App();
      const customStack = new ApiStack(customApp, 'MyCustomApiStack', mockProps);

      expect(customStack.stackName).toBe('MyCustomApiStack');
    });
  });

  describe('Resource Dependencies', () => {
    it('should have proper dependencies between resources', () => {
      const resources = template.toJSON().Resources;
      
      // Check that Lambda functions depend on IAM roles
      const lambdaFunctions = Object.entries(resources).filter(([_, resource]: [string, any]) => 
        resource.Type === 'AWS::Lambda::Function'
      );
      
      lambdaFunctions.forEach(([_, lambdaFunction]: [string, any]) => {
        expect(lambdaFunction.Properties.Role).toBeDefined();
      });
    });

    it('should have API Gateway methods depend on Lambda functions', () => {
      const resources = template.toJSON().Resources;
      
      const apiMethods = Object.entries(resources).filter(([_, resource]: [string, any]) => 
        resource.Type === 'AWS::ApiGateway::Method' && 
        resource.Properties.HttpMethod !== 'OPTIONS'
      );
      
      apiMethods.forEach(([_, method]: [string, any]) => {
        expect(method.Properties.Integration).toBeDefined();
        expect(method.Properties.Integration.Uri).toBeDefined();
      });
    });
  });
});