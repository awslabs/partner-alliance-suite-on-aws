import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

export class DatabaseStack extends cdk.Stack {
  public readonly customerReferencesTable: dynamodb.Table;
  public readonly packagedOfferingsTable: dynamodb.Table;
  public readonly apnDesignationsTable: dynamodb.Table;
  public readonly solutionMatrixTable: dynamodb.Table;
  public readonly cvpTable: dynamodb.Table;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Table Customer References
    this.customerReferencesTable = new dynamodb.Table(this, 'CustomerReferencesTable', {
      tableName: 'CustomerReferences',
      partitionKey: {
        name: 'id',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecovery: true,
      removalPolicy: cdk.RemovalPolicy.RETAIN, // Préserver les données
    });

    // Index secondaire global pour rechercher par client
    this.customerReferencesTable.addGlobalSecondaryIndex({
      indexName: 'ClientIndex',
      partitionKey: {
        name: 'clientName',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
    });

    // Table Packaged Offerings
    this.packagedOfferingsTable = new dynamodb.Table(this, 'PackagedOfferingsTable', {
      tableName: 'PackagedOfferings',
      partitionKey: {
        name: 'id',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecovery: true,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Index secondaire global pour rechercher par catégorie
    this.packagedOfferingsTable.addGlobalSecondaryIndex({
      indexName: 'CategoryIndex',
      partitionKey: {
        name: 'category',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
    });

    // Table APN Designations
    this.apnDesignationsTable = new dynamodb.Table(this, 'APNDesignationsTable', {
      tableName: 'APNDesignations',
      partitionKey: {
        name: 'id',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecovery: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // Permettre la suppression pour recréation
    });

    // Index secondaire global pour rechercher par statut
    this.apnDesignationsTable.addGlobalSecondaryIndex({
      indexName: 'StatusIndex',
      partitionKey: {
        name: 'status',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'expirationDate',
        type: dynamodb.AttributeType.STRING,
      },
    });

    // Table Solution Matrix
    this.solutionMatrixTable = new dynamodb.Table(this, 'SolutionMatrixTable', {
      tableName: 'SolutionMatrix',
      partitionKey: {
        name: 'id',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecovery: true,
      removalPolicy: cdk.RemovalPolicy.RETAIN, // Préserver les données
    });

    // Index secondaire global pour rechercher par statut
    this.solutionMatrixTable.addGlobalSecondaryIndex({
      indexName: 'StatusIndex',
      partitionKey: {
        name: 'status',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
    });

    // Table CVP (Customer Value Proposition)
    this.cvpTable = new dynamodb.Table(this, 'CVPTable', {
      tableName: 'CVP',
      partitionKey: {
        name: 'id',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecovery: true,
      removalPolicy: cdk.RemovalPolicy.RETAIN, // Préserver les données
    });

    // Index secondaire global pour rechercher par statut
    this.cvpTable.addGlobalSecondaryIndex({
      indexName: 'StatusIndex',
      partitionKey: {
        name: 'status',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
    });

    // Index secondaire global pour rechercher par créateur
    this.cvpTable.addGlobalSecondaryIndex({
      indexName: 'CreatedByIndex',
      partitionKey: {
        name: 'createdBy',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
    });

    // Outputs
    new cdk.CfnOutput(this, 'CustomerReferencesTableName', {
      value: this.customerReferencesTable.tableName,
      description: 'Customer References DynamoDB Table Name',
      exportName: 'CustomerReferencesTableName',
    });

    new cdk.CfnOutput(this, 'PackagedOfferingsTableName', {
      value: this.packagedOfferingsTable.tableName,
      description: 'Packaged Offerings DynamoDB Table Name',
      exportName: 'PackagedOfferingsTableName',
    });

    new cdk.CfnOutput(this, 'APNDesignationsTableName', {
      value: this.apnDesignationsTable.tableName,
      description: 'APN Designations DynamoDB Table Name',
      exportName: 'APNDesignationsTableName',
    });

    new cdk.CfnOutput(this, 'SolutionMatrixTableName', {
      value: this.solutionMatrixTable.tableName,
      description: 'Solution Matrix DynamoDB Table Name',
      exportName: 'SolutionMatrixTableName',
    });

    new cdk.CfnOutput(this, 'CVPTableName', {
      value: this.cvpTable.tableName,
      description: 'CVP DynamoDB Table Name',
      exportName: 'CVPTableName',
    });
  }
}