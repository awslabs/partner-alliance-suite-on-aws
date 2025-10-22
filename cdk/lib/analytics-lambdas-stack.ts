import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';
import * as path from 'path';

interface AnalyticsLambdasStackProps extends cdk.StackProps {
  tables: {
    solutionMatrix: dynamodb.Table;
    cvp: dynamodb.Table;
    workingBackwardsAnalysis: dynamodb.Table;
    workingBackwardsPostIt: dynamodb.Table;
    customerReferences: dynamodb.Table;
    packagedOfferings: dynamodb.Table;
  };
}

export class AnalyticsLambdasStack extends cdk.Stack {
  public readonly solutionMatrixFunction: lambda.Function;
  public readonly solutionMatrixVotingFunction: lambda.Function;
  public readonly cvpFunction: lambda.Function;
  public readonly workingBackwardsAnalysisFunction: lambda.Function;
  public readonly workingBackwardsPostItFunction: lambda.Function;
  public readonly workingBackwardsPostItActionFunction: lambda.Function;
  public readonly workingBackwardsExportFunction: lambda.Function;

  constructor(scope: Construct, id: string, props: AnalyticsLambdasStackProps) {
    super(scope, id, props);

    // Solution Matrix Lambda
    this.solutionMatrixFunction = new lambda.Function(this, 'SolutionMatrixFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/solution-matrix/handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'solution-matrix',
      environment: {
        SOLUTION_MATRIX_TABLE_NAME: props.tables.solutionMatrix.tableName,
        CUSTOMER_REFERENCES_TABLE_NAME: props.tables.customerReferences.tableName,
        PACKAGED_OFFERINGS_TABLE_NAME: props.tables.packagedOfferings.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(60),
      memorySize: 512,
      description: 'Solution Matrix domain handler with PPTX export - v2',
    });

    props.tables.solutionMatrix.grantReadWriteData(this.solutionMatrixFunction);
    props.tables.customerReferences.grantReadWriteData(this.solutionMatrixFunction);
    props.tables.packagedOfferings.grantReadWriteData(this.solutionMatrixFunction);

    // Solution Matrix Voting Lambda
    this.solutionMatrixVotingFunction = new lambda.Function(this, 'SolutionMatrixVotingFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/solution-matrix/handlers/voting-handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'solution-matrix-voting',
      environment: {
        SOLUTION_MATRIX_TABLE_NAME: props.tables.solutionMatrix.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'Solution Matrix voting handler',
    });

    props.tables.solutionMatrix.grantReadWriteData(this.solutionMatrixVotingFunction);

    // CVP Lambda
    this.cvpFunction = new lambda.Function(this, 'CVPFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/cvp/handlers/cvp-handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'cvp',
      environment: {
        CVP_TABLE_NAME: props.tables.cvp.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'CVP domain handler',
    });

    props.tables.cvp.grantReadWriteData(this.cvpFunction);

    // Working Backwards Analysis Lambda
    this.workingBackwardsAnalysisFunction = new lambda.Function(this, 'WorkingBackwardsAnalysisFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/cvp/handlers/working-backwards-handler.workingBackwardsAnalysisHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'working-backwards-analysis',
      environment: {
        WORKING_BACKWARDS_ANALYSIS_TABLE_NAME: props.tables.workingBackwardsAnalysis.tableName,
        WORKING_BACKWARDS_POSTIT_TABLE_NAME: props.tables.workingBackwardsPostIt.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'Working Backwards Analysis handler',
    });

    props.tables.workingBackwardsAnalysis.grantReadWriteData(this.workingBackwardsAnalysisFunction);
    props.tables.workingBackwardsPostIt.grantReadWriteData(this.workingBackwardsAnalysisFunction);

    // Working Backwards Post-it Lambda
    this.workingBackwardsPostItFunction = new lambda.Function(this, 'WorkingBackwardsPostItFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/cvp/handlers/working-backwards-handler.workingBackwardsPostItHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'working-backwards-postit',
      environment: {
        WORKING_BACKWARDS_ANALYSIS_TABLE_NAME: props.tables.workingBackwardsAnalysis.tableName,
        WORKING_BACKWARDS_POSTIT_TABLE_NAME: props.tables.workingBackwardsPostIt.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'Working Backwards Post-it handler',
    });

    props.tables.workingBackwardsAnalysis.grantReadWriteData(this.workingBackwardsPostItFunction);
    props.tables.workingBackwardsPostIt.grantReadWriteData(this.workingBackwardsPostItFunction);

    // Working Backwards Post-it Action Lambda
    this.workingBackwardsPostItActionFunction = new lambda.Function(this, 'WorkingBackwardsPostItActionFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/cvp/handlers/working-backwards-handler.workingBackwardsPostItActionHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'working-backwards-postit-action',
      environment: {
        WORKING_BACKWARDS_ANALYSIS_TABLE_NAME: props.tables.workingBackwardsAnalysis.tableName,
        WORKING_BACKWARDS_POSTIT_TABLE_NAME: props.tables.workingBackwardsPostIt.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      description: 'Working Backwards Post-it Action handler',
    });

    props.tables.workingBackwardsAnalysis.grantReadWriteData(this.workingBackwardsPostItActionFunction);
    props.tables.workingBackwardsPostIt.grantReadWriteData(this.workingBackwardsPostItActionFunction);

    // Working Backwards Export Lambda
    this.workingBackwardsExportFunction = new lambda.Function(this, 'WorkingBackwardsExportFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'domains/cvp/handlers/working-backwards-export-handler.workingBackwardsExportHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../dist/src')),
      functionName: 'working-backwards-export',
      environment: {
        WORKING_BACKWARDS_ANALYSIS_TABLE_NAME: props.tables.workingBackwardsAnalysis.tableName,
        WORKING_BACKWARDS_POSTIT_TABLE_NAME: props.tables.workingBackwardsPostIt.tableName,
        NODE_ENV: 'production',
      },
      timeout: cdk.Duration.seconds(60),
      memorySize: 512,
      description: 'Working Backwards Export handler with PPTX generation',
    });

    props.tables.workingBackwardsAnalysis.grantReadWriteData(this.workingBackwardsExportFunction);
    props.tables.workingBackwardsPostIt.grantReadWriteData(this.workingBackwardsExportFunction);
  }
}
