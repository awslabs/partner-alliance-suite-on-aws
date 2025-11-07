import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from 'aws-cdk-lib/aws-sns';
import { Construct } from 'constructs';
import * as path from 'path';

interface CleanupStackProps extends cdk.StackProps {
  frontendBucketName: string;
}

export class CleanupStack extends cdk.Stack {
  public readonly cleanupFunction: lambda.Function;

  constructor(scope: Construct, id: string, props: CleanupStackProps) {
    super(scope, id, props);

    // Dead Letter Queue pour les échecs de Lambda
    const deadLetterQueue = new sqs.Queue(this, 'CleanupDLQ', {
      queueName: 'frontend-cleanup-dlq',
      retentionPeriod: cdk.Duration.days(14),
      encryption: sqs.QueueEncryption.SQS_MANAGED,
    });

    // Log Group pour la Lambda (remplace logRetention deprecated)
    const logGroup = new logs.LogGroup(this, 'CleanupLogGroup', {
      logGroupName: `/aws/lambda/frontend-cleanup`,
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Lambda pour nettoyer les anciennes versions du frontend
    this.cleanupFunction = new lambda.Function(this, 'CleanupFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'cleanup-handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src/shared/cleanup')),
      timeout: cdk.Duration.minutes(5),
      memorySize: 256,
      description: 'Weekly cleanup of old frontend versions from S3',
      environment: {
        BUCKET_NAME: props.frontendBucketName,
        KEEP_VERSIONS: '1', // Garder uniquement la dernière version
      },
      deadLetterQueue,
      deadLetterQueueEnabled: true,
      retryAttempts: 2,
      logGroup, // Utilise le LogGroup au lieu de logRetention
    });

    // Permissions S3 complètes pour le nettoyage
    this.cleanupFunction.addToRolePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: [
          's3:ListBucket',
          's3:GetObject',
          's3:GetObjectVersion',
          's3:DeleteObject',
          's3:DeleteObjectVersion',
        ],
        resources: [
          `arn:aws:s3:::${props.frontendBucketName}`,
          `arn:aws:s3:::${props.frontendBucketName}/*`,
        ],
      })
    );

    // EventBridge Rule - Exécution hebdomadaire
    // Dimanche à 2h du matin UTC (3h en heure française d'hiver, 4h en été)
    const cleanupRule = new events.Rule(this, 'WeeklyCleanupRule', {
      ruleName: 'frontend-cleanup-weekly',
      schedule: events.Schedule.cron({
        weekDay: 'SUN',
        hour: '2',
        minute: '0',
      }),
      description: 'Trigger weekly cleanup of old frontend versions (Sunday 2am UTC)',
      enabled: true,
    });

    // Ajouter la Lambda comme target
    cleanupRule.addTarget(
      new targets.LambdaFunction(this.cleanupFunction, {
        retryAttempts: 2,
        maxEventAge: cdk.Duration.hours(2),
      })
    );

    // CloudWatch Alarm pour les échecs de Lambda
    const errorAlarm = new cloudwatch.Alarm(this, 'CleanupErrorAlarm', {
      alarmName: 'frontend-cleanup-errors',
      alarmDescription: 'Alert when frontend cleanup Lambda fails',
      metric: this.cleanupFunction.metricErrors({
        period: cdk.Duration.minutes(5),
        statistic: 'Sum',
      }),
      threshold: 1,
      evaluationPeriods: 1,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });

    // CloudWatch Alarm pour les messages dans la DLQ
    const dlqAlarm = new cloudwatch.Alarm(this, 'CleanupDLQAlarm', {
      alarmName: 'frontend-cleanup-dlq-messages',
      alarmDescription: 'Alert when messages appear in cleanup DLQ',
      metric: deadLetterQueue.metricApproximateNumberOfMessagesVisible({
        period: cdk.Duration.minutes(5),
        statistic: 'Sum',
      }),
      threshold: 1,
      evaluationPeriods: 1,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });

    // Outputs
    new cdk.CfnOutput(this, 'CleanupFunctionArn', {
      value: this.cleanupFunction.functionArn,
      description: 'Cleanup Lambda Function ARN',
      exportName: 'CleanupFunctionArn',
    });

    new cdk.CfnOutput(this, 'CleanupFunctionName', {
      value: this.cleanupFunction.functionName,
      description: 'Cleanup Lambda Function Name',
      exportName: 'CleanupFunctionName',
    });

    new cdk.CfnOutput(this, 'CleanupSchedule', {
      value: 'Every Sunday at 2:00 AM UTC',
      description: 'Cleanup execution schedule',
      exportName: 'CleanupSchedule',
    });

    new cdk.CfnOutput(this, 'CleanupDLQUrl', {
      value: deadLetterQueue.queueUrl,
      description: 'Dead Letter Queue URL for failed cleanups',
      exportName: 'CleanupDLQUrl',
    });

    // Tags pour identification
    cdk.Tags.of(this).add('Component', 'Cleanup');
    cdk.Tags.of(this).add('Schedule', 'Weekly');
  }
}
