import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

export class DatabaseStack extends cdk.Stack {
  public readonly customerReferencesTable: dynamodb.Table;
  public readonly packagedOfferingsTable: dynamodb.Table;
  public readonly apnDesignationsTable: dynamodb.Table;
  public readonly solutionMatrixTable: dynamodb.Table;
  public readonly cvpTable: dynamodb.Table;
  public readonly workingBackwardsAnalysisTable: dynamodb.Table;
  public readonly workingBackwardsPostItTable: dynamodb.Table;
  public readonly narrativesTable: dynamodb.Table;
  public readonly businessPlansTable: dynamodb.Table;
  public readonly swotTable: dynamodb.Table;
  public readonly enterpriseTable: dynamodb.Table;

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
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
      deletionProtection: true, // Protection contre la suppression accidentelle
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
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
      deletionProtection: true, // Protection contre la suppression accidentelle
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
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
      deletionProtection: true, // Protection contre la suppression accidentelle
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
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
      deletionProtection: true, // Protection contre la suppression accidentelle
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

    // Index secondaire global pour rechercher par Business Plan
    this.solutionMatrixTable.addGlobalSecondaryIndex({
      indexName: 'BusinessPlanIndex',
      partitionKey: {
        name: 'businessPlanId',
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
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
      deletionProtection: true, // Protection contre la suppression accidentelle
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

    // Table Working Backwards Analysis
    this.workingBackwardsAnalysisTable = new dynamodb.Table(this, 'WorkingBackwardsAnalysisTable', {
      tableName: 'WorkingBackwardsAnalysis',
      partitionKey: {
        name: 'id',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
      deletionProtection: true, // Protection contre la suppression accidentelle
      removalPolicy: cdk.RemovalPolicy.DESTROY, // Permettre la suppression pour recréation
    });

    // Index secondaire global pour rechercher par CVP ID
    this.workingBackwardsAnalysisTable.addGlobalSecondaryIndex({
      indexName: 'CVPIndex',
      partitionKey: {
        name: 'cvpId',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
    });

    // Table Working Backwards Post-it
    this.workingBackwardsPostItTable = new dynamodb.Table(this, 'WorkingBackwardsPostItTable', {
      tableName: 'WorkingBackwardsPostIt',
      partitionKey: {
        name: 'id',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
      deletionProtection: true, // Protection contre la suppression accidentelle
      removalPolicy: cdk.RemovalPolicy.DESTROY, // Permettre la suppression pour recréation
    });

    // Index secondaire global pour rechercher par Analysis ID
    this.workingBackwardsPostItTable.addGlobalSecondaryIndex({
      indexName: 'AnalysisIndex',
      partitionKey: {
        name: 'analysisId',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
    });

    // Index secondaire global pour rechercher par question
    this.workingBackwardsPostItTable.addGlobalSecondaryIndex({
      indexName: 'QuestionIndex',
      partitionKey: {
        name: 'question',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'votes',
        type: dynamodb.AttributeType.NUMBER,
      },
    });

    // Table Narratives
    this.narrativesTable = new dynamodb.Table(this, 'NarrativesTable', {
      tableName: 'Narratives',
      partitionKey: {
        name: 'id',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'version',
        type: dynamodb.AttributeType.NUMBER,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
      deletionProtection: true, // Protection contre la suppression accidentelle
      removalPolicy: cdk.RemovalPolicy.RETAIN, // Préserver les données
    });

    // Index secondaire global pour rechercher par matrice de solutions
    this.narrativesTable.addGlobalSecondaryIndex({
      indexName: 'SolutionMatrixIndex',
      partitionKey: {
        name: 'solutionMatrixId',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'version',
        type: dynamodb.AttributeType.NUMBER,
      },
    });

    // Index secondaire global pour rechercher par CVP
    this.narrativesTable.addGlobalSecondaryIndex({
      indexName: 'CVPIndex',
      partitionKey: {
        name: 'cvpId',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'version',
        type: dynamodb.AttributeType.NUMBER,
      },
    });

    // Index secondaire global pour rechercher par créateur
    this.narrativesTable.addGlobalSecondaryIndex({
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

    // Index secondaire global pour rechercher par Business Plan
    this.narrativesTable.addGlobalSecondaryIndex({
      indexName: 'BusinessPlanIndex',
      partitionKey: {
        name: 'businessPlanId',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'version',
        type: dynamodb.AttributeType.NUMBER,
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

    new cdk.CfnOutput(this, 'WorkingBackwardsAnalysisTableName', {
      value: this.workingBackwardsAnalysisTable.tableName,
      description: 'Working Backwards Analysis DynamoDB Table Name',
      exportName: 'WorkingBackwardsAnalysisTableName',
    });

    new cdk.CfnOutput(this, 'WorkingBackwardsPostItTableName', {
      value: this.workingBackwardsPostItTable.tableName,
      description: 'Working Backwards Post-it DynamoDB Table Name',
      exportName: 'WorkingBackwardsPostItTableName',
    });

    new cdk.CfnOutput(this, 'NarrativesTableName', {
      value: this.narrativesTable.tableName,
      description: 'Narratives DynamoDB Table Name',
      exportName: 'NarrativesTableName',
    });

    // Table Business Plans
    this.businessPlansTable = new dynamodb.Table(this, 'BusinessPlansTable', {
      tableName: 'BusinessPlans',
      partitionKey: {
        name: 'id',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
      deletionProtection: true, // Protection contre la suppression accidentelle
      removalPolicy: cdk.RemovalPolicy.RETAIN, // Préserver les données
    });

    // Index secondaire global pour rechercher par créateur
    this.businessPlansTable.addGlobalSecondaryIndex({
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

    // Table SWOT
    this.swotTable = new dynamodb.Table(this, 'SwotTable', {
      tableName: 'Swot',
      partitionKey: {
        name: 'id',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
      deletionProtection: true, // Protection contre la suppression accidentelle
      removalPolicy: cdk.RemovalPolicy.RETAIN, // Préserver les données
    });

    // Index secondaire global pour rechercher par Business Plan
    this.swotTable.addGlobalSecondaryIndex({
      indexName: 'BusinessPlanIndex',
      partitionKey: {
        name: 'businessPlanId',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
    });

    // Index secondaire global pour rechercher par catégorie
    this.swotTable.addGlobalSecondaryIndex({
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

    // Outputs pour les nouvelles tables
    new cdk.CfnOutput(this, 'BusinessPlansTableName', {
      value: this.businessPlansTable.tableName,
      description: 'Business Plans DynamoDB Table Name',
      exportName: 'BusinessPlansTableName',
    });

    new cdk.CfnOutput(this, 'SwotTableName', {
      value: this.swotTable.tableName,
      description: 'SWOT DynamoDB Table Name',
      exportName: 'SwotTableName',
    });

    // Table Enterprise
    this.enterpriseTable = new dynamodb.Table(this, 'EnterpriseTable', {
      tableName: 'Enterprise',
      partitionKey: {
        name: 'PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'SK',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
      deletionProtection: true, // Protection contre la suppression accidentelle
      removalPolicy: cdk.RemovalPolicy.RETAIN, // Préserver les données
    });

    // Index secondaire global pour requêtes globales si nécessaire
    this.enterpriseTable.addGlobalSecondaryIndex({
      indexName: 'GSI1',
      partitionKey: {
        name: 'GSI1PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'GSI1SK',
        type: dynamodb.AttributeType.STRING,
      },
    });

    // Output pour la table Enterprise
    new cdk.CfnOutput(this, 'EnterpriseTableName', {
      value: this.enterpriseTable.tableName,
      description: 'Enterprise DynamoDB Table Name',
      exportName: 'EnterpriseTableName',
    });
  }
}