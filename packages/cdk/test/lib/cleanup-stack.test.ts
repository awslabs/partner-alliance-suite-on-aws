import * as cdk from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { CleanupStack } from '../../lib/cleanup-stack';
import { beforeEach, describe, expect, it } from 'vitest';

describe('CleanupStack', () => {
  let app: cdk.App;
  let stack: CleanupStack;
  let template: Template;

  beforeEach(() => {
    app = new cdk.App();

    stack = new CleanupStack(app, 'TestCleanupStack', {
      env: { account: '123456789012', region: 'us-east-1' },
      frontendBucketName: 'test-frontend-bucket',
    });
    template = Template.fromStack(stack);
  });

  describe('Stack Creation', () => {
    it('should create stack successfully', () => {
      expect(stack).toBeDefined();
      expect(stack.stackName).toBe('TestCleanupStack');
    });

    it('should have correct environment properties', () => {
      expect(stack.account).toBe('123456789012');
      expect(stack.region).toBe('us-east-1');
    });
  });

  describe('Lambda Function', () => {
    it('should create 1 Lambda function', () => {
      template.resourceCountIs('AWS::Lambda::Function', 1);
    });

    it('should create cleanup function with correct configuration', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        Runtime: 'nodejs18.x',
        Handler: 'cleanup-handler.handler',
        Timeout: 300,
        MemorySize: 256,
        Description: 'Weekly cleanup of old frontend versions from S3',
      });
    });

    it('should set environment variables on cleanup function', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        Environment: {
          Variables: Match.objectLike({
            BUCKET_NAME: 'test-frontend-bucket',
            KEEP_VERSIONS: '1',
          }),
        },
      });
    });

    it('should configure retry attempts', () => {
      template.hasResourceProperties('AWS::Lambda::Function', {
        DeadLetterConfig: {
          TargetArn: Match.anyValue(),
        },
      });
    });
  });

  describe('Dead Letter Queue', () => {
    it('should create an SQS Dead Letter Queue', () => {
      template.resourceCountIs('AWS::SQS::Queue', 1);
    });

    it('should configure DLQ with correct properties', () => {
      template.hasResourceProperties('AWS::SQS::Queue', {
        QueueName: 'frontend-cleanup-dlq',
        MessageRetentionPeriod: 1209600, // 14 days in seconds
        SqsManagedSseEnabled: true,
      });
    });
  });

  describe('Log Group', () => {
    it('should create a CloudWatch Log Group', () => {
      template.hasResourceProperties('AWS::Logs::LogGroup', {
        LogGroupName: '/aws/lambda/frontend-cleanup',
        RetentionInDays: 30,
      });
    });
  });

  describe('EventBridge Rule', () => {
    it('should create a scheduled EventBridge rule', () => {
      template.hasResourceProperties('AWS::Events::Rule', {
        Name: 'frontend-cleanup-weekly',
        ScheduleExpression: 'cron(0 2 ? * SUN *)',
        State: 'ENABLED',
      });
    });

    it('should target the cleanup Lambda function', () => {
      template.hasResourceProperties('AWS::Events::Rule', {
        Targets: Match.arrayWith([
          Match.objectLike({
            Arn: Match.anyValue(),
            RetryPolicy: Match.objectLike({
              MaximumRetryAttempts: 2,
            }),
          }),
        ]),
      });
    });
  });

  describe('CloudWatch Alarms', () => {
    it('should create 2 CloudWatch alarms', () => {
      template.resourceCountIs('AWS::CloudWatch::Alarm', 2);
    });

    it('should create error alarm for Lambda failures', () => {
      template.hasResourceProperties('AWS::CloudWatch::Alarm', {
        AlarmName: 'frontend-cleanup-errors',
        Threshold: 1,
        EvaluationPeriods: 1,
        TreatMissingData: 'notBreaching',
      });
    });

    it('should create DLQ alarm for failed messages', () => {
      template.hasResourceProperties('AWS::CloudWatch::Alarm', {
        AlarmName: 'frontend-cleanup-dlq-messages',
        Threshold: 1,
        EvaluationPeriods: 1,
        TreatMissingData: 'notBreaching',
      });
    });
  });

  describe('IAM Permissions', () => {
    it('should grant S3 permissions to cleanup function', () => {
      template.hasResourceProperties('AWS::IAM::Policy', {
        PolicyDocument: {
          Statement: Match.arrayWith([
            Match.objectLike({
              Action: Match.arrayWith([
                's3:ListBucket',
                's3:GetObject',
              ]),
              Effect: 'Allow',
              Resource: Match.arrayWith([
                'arn:aws:s3:::test-frontend-bucket',
                'arn:aws:s3:::test-frontend-bucket/*',
              ]),
            }),
          ]),
        },
      });
    });
  });

  describe('Outputs', () => {
    it('should output CleanupFunctionArn', () => {
      template.hasOutput('CleanupFunctionArn', { Value: Match.anyValue() });
    });

    it('should output CleanupFunctionName', () => {
      template.hasOutput('CleanupFunctionName', { Value: Match.anyValue() });
    });

    it('should output CleanupSchedule', () => {
      template.hasOutput('CleanupSchedule', {
        Value: 'Every Sunday at 2:00 AM UTC',
      });
    });

    it('should output CleanupDLQUrl', () => {
      template.hasOutput('CleanupDLQUrl', { Value: Match.anyValue() });
    });
  });

  describe('Tags', () => {
    it('should apply Component tag', () => {
      const resources = template.toJSON().Resources;
      // Tags are applied at stack level, verify they propagate
      expect(stack.tags.tagValues()).toEqual(
        expect.objectContaining({
          Component: 'Cleanup',
          Schedule: 'Weekly',
        }),
      );
    });
  });

  describe('Public Properties', () => {
    it('should expose cleanup function as public property', () => {
      expect(stack.cleanupFunction).toBeDefined();
    });
  });

  describe('Stack Variations', () => {
    it('should create stack with different bucket name', () => {
      const customApp = new cdk.App();
      const customStack = new CleanupStack(customApp, 'CustomCleanupStack', {
        env: { account: '987654321098', region: 'eu-west-1' },
        frontendBucketName: 'custom-bucket-name',
      });
      const customTemplate = Template.fromStack(customStack);

      customTemplate.hasResourceProperties('AWS::Lambda::Function', {
        Environment: {
          Variables: Match.objectLike({
            BUCKET_NAME: 'custom-bucket-name',
          }),
        },
      });
    });

    it('should create stack without explicit environment', () => {
      const noEnvApp = new cdk.App();
      const noEnvStack = new CleanupStack(noEnvApp, 'NoEnvCleanupStack', {
        frontendBucketName: 'no-env-bucket',
      });

      expect(noEnvStack).toBeDefined();
      expect(noEnvStack.stackName).toBe('NoEnvCleanupStack');
    });
  });
});
