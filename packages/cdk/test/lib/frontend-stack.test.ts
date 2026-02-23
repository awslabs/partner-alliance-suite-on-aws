import * as cdk from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { FrontendStack } from '../../lib/frontend-stack';
import { beforeEach, describe, expect, it } from 'vitest';

function buildFrontendProps(env?: { account: string; region: string }) {
  return {
    ...(env ? { env } : {}),
    apiUrl: 'https://test-api.execute-api.us-east-1.amazonaws.com/prod',
    userPoolId: 'us-east-1_TestPool123',
    userPoolClientId: 'test-client-id-abc123',
    cognitoDomain: 'test-domain',
    identityPoolId: 'us-east-1:test-identity-pool-id',
  };
}

describe('FrontendStack', () => {
  let app: cdk.App;
  let stack: FrontendStack;
  let template: Template;

  beforeEach(() => {
    app = new cdk.App();

    stack = new FrontendStack(app, 'TestFrontendStack', buildFrontendProps({
      account: '123456789012',
      region: 'us-east-1',
    }));
    template = Template.fromStack(stack);
  });

  describe('Stack Creation', () => {
    it('should create stack successfully', () => {
      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestFrontendStack');
    });

    it('should have correct environment properties', () => {
      expect(stack.account).toBe('123456789012');
      expect(stack.region).toBe('us-east-1');
    });
  });

  describe('S3 Bucket', () => {
    it('should create an S3 bucket', () => {
      template.resourceCountIs('AWS::S3::Bucket', 1);
    });

    it('should block public access on the bucket', () => {
      template.hasResourceProperties('AWS::S3::Bucket', {
        PublicAccessBlockConfiguration: {
          BlockPublicAcls: true,
          BlockPublicPolicy: true,
          IgnorePublicAcls: true,
          RestrictPublicBuckets: true,
        },
      });
    });

    it('should enable S3-managed encryption', () => {
      template.hasResourceProperties('AWS::S3::Bucket', {
        BucketEncryption: {
          ServerSideEncryptionConfiguration: Match.arrayWith([
            Match.objectLike({
              ServerSideEncryptionByDefault: {
                SSEAlgorithm: 'AES256',
              },
            }),
          ]),
        },
      });
    });

    it('should configure CORS on the bucket', () => {
      template.hasResourceProperties('AWS::S3::Bucket', {
        CorsConfiguration: {
          CorsRules: Match.arrayWith([
            Match.objectLike({
              AllowedMethods: ['GET', 'HEAD'],
              AllowedOrigins: ['*'],
              AllowedHeaders: ['*'],
            }),
          ]),
        },
      });
    });
  });

  describe('CloudFront Distribution', () => {
    it('should create a CloudFront distribution', () => {
      template.resourceCountIs('AWS::CloudFront::Distribution', 1);
    });

    it('should configure HTTPS redirect', () => {
      template.hasResourceProperties('AWS::CloudFront::Distribution', {
        DistributionConfig: Match.objectLike({
          DefaultCacheBehavior: Match.objectLike({
            ViewerProtocolPolicy: 'redirect-to-https',
            Compress: true,
          }),
        }),
      });
    });

    it('should set default root object to index.html', () => {
      template.hasResourceProperties('AWS::CloudFront::Distribution', {
        DistributionConfig: Match.objectLike({
          DefaultRootObject: 'index.html',
        }),
      });
    });

    it('should configure SPA error responses for 403 and 404', () => {
      template.hasResourceProperties('AWS::CloudFront::Distribution', {
        DistributionConfig: Match.objectLike({
          CustomErrorResponses: Match.arrayWith([
            Match.objectLike({
              ErrorCode: 403,
              ResponseCode: 200,
              ResponsePagePath: '/index.html',
            }),
            Match.objectLike({
              ErrorCode: 404,
              ResponseCode: 200,
              ResponsePagePath: '/index.html',
            }),
          ]),
        }),
      });
    });

    it('should use PriceClass_100', () => {
      template.hasResourceProperties('AWS::CloudFront::Distribution', {
        DistributionConfig: Match.objectLike({
          PriceClass: 'PriceClass_100',
        }),
      });
    });

    it('should enable IPv6', () => {
      template.hasResourceProperties('AWS::CloudFront::Distribution', {
        DistributionConfig: Match.objectLike({
          IPV6Enabled: true,
        }),
      });
    });
  });

  describe('Cache Policies', () => {
    it('should create 2 cache policies', () => {
      template.resourceCountIs('AWS::CloudFront::CachePolicy', 2);
    });

    it('should create a no-cache policy for index.html', () => {
      template.hasResourceProperties('AWS::CloudFront::CachePolicy', {
        CachePolicyConfig: Match.objectLike({
          DefaultTTL: 0,
          MinTTL: 0,
          MaxTTL: 0,
        }),
      });
    });

    it('should create a long-term cache policy for assets with compression', () => {
      template.hasResourceProperties('AWS::CloudFront::CachePolicy', {
        CachePolicyConfig: Match.objectLike({
          DefaultTTL: 31536000, // 365 days in seconds
          ParametersInCacheKeyAndForwardedToOrigin: Match.objectLike({
            EnableAcceptEncodingGzip: true,
            EnableAcceptEncodingBrotli: true,
          }),
        }),
      });
    });
  });

  describe('Origin Access Control', () => {
    it('should create Origin Access Controls', () => {
      template.resourceCountIs('AWS::CloudFront::OriginAccessControl', 2);
    });
  });

  describe('S3 Deployment', () => {
    it('should create a BucketDeployment custom resource', () => {
      // CDK BucketDeployment uses a Custom::CDKBucketDeployment resource
      template.hasResourceProperties('Custom::CDKBucketDeployment', {
        DistributionPaths: ['/*'],
        Prune: true,
      });
    });
  });

  describe('Outputs', () => {
    it('should output WebsiteURL', () => {
      template.hasOutput('WebsiteURL', { Value: Match.anyValue() });
    });

    it('should output DistributionId', () => {
      template.hasOutput('DistributionId', { Value: Match.anyValue() });
    });

    it('should output BucketName', () => {
      template.hasOutput('BucketName', { Value: Match.anyValue() });
    });

    it('should output ApiUrl', () => {
      template.hasOutput('ApiUrl', {
        Value: 'https://test-api.execute-api.us-east-1.amazonaws.com/prod',
      });
    });

    it('should output UserPoolId', () => {
      template.hasOutput('UserPoolId', {
        Value: 'us-east-1_TestPool123',
      });
    });

    it('should output UserPoolClientId', () => {
      template.hasOutput('UserPoolClientId', {
        Value: 'test-client-id-abc123',
      });
    });

    it('should output CognitoDomain', () => {
      template.hasOutput('CognitoDomain', {
        Value: 'test-domain',
      });
    });

    it('should output IdentityPoolId', () => {
      template.hasOutput('IdentityPoolId', {
        Value: 'us-east-1:test-identity-pool-id',
      });
    });
  });

  describe('Public Properties', () => {
    it('should expose websiteBucket as public property', () => {
      expect(stack.websiteBucket).toBeDefined();
    });

    it('should expose distribution as public property', () => {
      expect(stack.distribution).toBeDefined();
    });
  });

  describe('Stack Variations', () => {
    it('should create stack with different environment', () => {
      const customApp = new cdk.App();
      const customStack = new FrontendStack(customApp, 'CustomFrontendStack', buildFrontendProps({
        account: '987654321098',
        region: 'eu-west-1',
      }));

      expect(customStack.account).toBe('987654321098');
      expect(customStack.region).toBe('eu-west-1');
    });

    it('should create stack without explicit environment', () => {
      const noEnvApp = new cdk.App();
      const noEnvStack = new FrontendStack(noEnvApp, 'NoEnvFrontendStack', buildFrontendProps());

      expect(noEnvStack).toBeDefined();
      expect(noEnvStack.stackName).toBe('NoEnvFrontendStack');
    });
  });
});
