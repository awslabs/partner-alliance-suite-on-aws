import { CloudFormationClient, DescribeStacksCommand, Output } from '@aws-sdk/client-cloudformation';
import { CognitoIdentityProviderClient, AdminCreateUserCommand, AdminSetUserPasswordCommand, AdminInitiateAuthCommand, AdminDeleteUserCommand } from '@aws-sdk/client-cognito-identity-provider';
import { STSClient, GetCallerIdentityCommand } from '@aws-sdk/client-sts';
import { DynamoDBClient, DescribeTableCommand, ScanCommand } from '@aws-sdk/client-dynamodb';
import axios, { AxiosResponse } from 'axios';

export interface AWSTestConfig {
  region: string;
  profile?: string;
}

export interface StackOutputs {
  userPoolId?: string;
  userPoolClientId?: string;
  apiUrl?: string;
  apiId?: string;
  customerReferencesFunctionName?: string;
}

export interface TestUser {
  username: string;
  password: string;
  email: string;
  accessToken?: string;
  idToken?: string;
}

export class AWSTestHelper {
  private cloudFormationClient: CloudFormationClient;
  private cognitoClient: CognitoIdentityProviderClient;
  private stsClient: STSClient;
  private dynamoDBClient: DynamoDBClient;
  private config: AWSTestConfig;

  constructor(config: AWSTestConfig) {
    this.config = config;
    
    const clientConfig = {
      region: config.region,
      ...(config.profile && { profile: config.profile })
    };

    this.cloudFormationClient = new CloudFormationClient(clientConfig);
    this.cognitoClient = new CognitoIdentityProviderClient(clientConfig);
    this.stsClient = new STSClient(clientConfig);
    this.dynamoDBClient = new DynamoDBClient(clientConfig);
  }

  /**
   * Vérifie l'identité AWS
   */
  async verifyAWSIdentity(): Promise<{ account: string; arn: string }> {
    try {
      const command = new GetCallerIdentityCommand({});
      const response = await this.stsClient.send(command);
      
      return {
        account: response.Account || '',
        arn: response.Arn || ''
      };
    } catch (error) {
      throw new Error(`Erreur lors de la vérification de l'identité AWS: ${error}`);
    }
  }

  /**
   * Récupère les outputs des stacks CloudFormation
   */
  async getStackOutputs(): Promise<StackOutputs> {
    try {
      const outputs: StackOutputs = {};

      // Récupération des outputs AuthStack
      try {
        const authCommand = new DescribeStacksCommand({ StackName: 'AuthStack' });
        const authResponse = await this.cloudFormationClient.send(authCommand);
        const authOutputs = authResponse.Stacks?.[0]?.Outputs || [];
        
        outputs.userPoolId = authOutputs.find((o: Output) => o.OutputKey === 'UserPoolId')?.OutputValue;
        outputs.userPoolClientId = authOutputs.find((o: Output) => o.OutputKey === 'UserPoolClientId')?.OutputValue;
      } catch (error) {
        console.warn('AuthStack non trouvé ou inaccessible');
      }

      // Récupération des outputs ApiStack
      try {
        const apiCommand = new DescribeStacksCommand({ StackName: 'ApiStack' });
        const apiResponse = await this.cloudFormationClient.send(apiCommand);
        const apiOutputs = apiResponse.Stacks?.[0]?.Outputs || [];
        
        outputs.apiUrl = apiOutputs.find((o: Output) => o.OutputKey === 'ApiUrl')?.OutputValue;
        outputs.apiId = apiOutputs.find((o: Output) => o.OutputKey === 'ApiId')?.OutputValue;
        outputs.customerReferencesFunctionName = apiOutputs.find((o: Output) => o.OutputKey === 'CustomerReferencesFunctionName')?.OutputValue;
      } catch (error) {
        console.warn('ApiStack non trouvé ou inaccessible');
      }

      return outputs;
    } catch (error) {
      console.warn(`Erreur lors de la récupération des outputs: ${error}`);
      return {}; // Retourner un objet vide au lieu de throw
    }
  }

  /**
   * Vérifie si l'infrastructure AWS est disponible
   */
  async isInfrastructureAvailable(): Promise<boolean> {
    try {
      const outputs = await this.getStackOutputs();
      return !!(outputs.apiUrl || outputs.userPoolId);
    } catch (error) {
      return false;
    }
  }

  /**
   * Crée un utilisateur de test dans Cognito
   */
  async createTestUser(userPoolId: string): Promise<TestUser> {
    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const testUser: TestUser = {
      username: `e2euser-${timestamp}`,
      password: 'TempPass123!',
      email: `test-e2euser-${timestamp}@example.com`
    };

    try {
      // Création de l'utilisateur
      const createCommand = new AdminCreateUserCommand({
        UserPoolId: userPoolId,
        Username: testUser.username,
        TemporaryPassword: testUser.password,
        MessageAction: 'SUPPRESS',
        UserAttributes: [
          {
            Name: 'email',
            Value: testUser.email
          }
        ]
      });

      await this.cognitoClient.send(createCommand);

      // Définition du mot de passe permanent
      const setPasswordCommand = new AdminSetUserPasswordCommand({
        UserPoolId: userPoolId,
        Username: testUser.username,
        Password: testUser.password,
        Permanent: true
      });

      await this.cognitoClient.send(setPasswordCommand);

      return testUser;
    } catch (error) {
      throw new Error(`Erreur lors de la création de l'utilisateur: ${error}`);
    }
  }

  /**
   * Authentifie un utilisateur et récupère les tokens
   */
  async authenticateUser(userPoolId: string, clientId: string, testUser: TestUser): Promise<TestUser> {
    try {
      const authCommand = new AdminInitiateAuthCommand({
        UserPoolId: userPoolId,
        ClientId: clientId,
        AuthFlow: 'ADMIN_NO_SRP_AUTH',
        AuthParameters: {
          USERNAME: testUser.username,
          PASSWORD: testUser.password
        }
      });

      const response = await this.cognitoClient.send(authCommand);
      
      if (!response.AuthenticationResult) {
        throw new Error('Pas de résultat d\'authentification');
      }

      testUser.accessToken = response.AuthenticationResult.AccessToken;
      testUser.idToken = response.AuthenticationResult.IdToken;

      return testUser;
    } catch (error) {
      throw new Error(`Erreur lors de l'authentification: ${error}`);
    }
  }

  /**
   * Supprime un utilisateur de test
   */
  async deleteTestUser(userPoolId: string, username: string): Promise<void> {
    try {
      const deleteCommand = new AdminDeleteUserCommand({
        UserPoolId: userPoolId,
        Username: username
      });

      await this.cognitoClient.send(deleteCommand);
    } catch (error) {
      console.warn(`Erreur lors de la suppression de l'utilisateur: ${error}`);
    }
  }

  /**
   * Teste la connectivité DynamoDB
   */
  async testDynamoDBConnectivity(tableName: string): Promise<{ status: string; itemCount: number; scanCount: number }> {
    try {
      // Description de la table
      const describeCommand = new DescribeTableCommand({ TableName: tableName });
      const describeResponse = await this.dynamoDBClient.send(describeCommand);
      
      // Scan limité
      const scanCommand = new ScanCommand({ 
        TableName: tableName,
        Limit: 1
      });
      const scanResponse = await this.dynamoDBClient.send(scanCommand);

      return {
        status: describeResponse.Table?.TableStatus || 'UNKNOWN',
        itemCount: describeResponse.Table?.ItemCount || 0,
        scanCount: scanResponse.Count || 0
      };
    } catch (error) {
      throw new Error(`Erreur lors du test DynamoDB: ${error}`);
    }
  }

  /**
   * Effectue une requête HTTP vers l'API
   */
  async makeAPIRequest(
    url: string, 
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'OPTIONS',
    token?: string,
    data?: any
  ): Promise<AxiosResponse> {
    const headers: any = {
      'Content-Type': 'application/json'
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await axios({
        method,
        url,
        headers,
        data,
        validateStatus: () => true // Ne pas lever d'erreur pour les codes de statut HTTP
      });

      return response;
    } catch (error) {
      throw new Error(`Erreur lors de la requête API: ${error}`);
    }
  }

  /**
   * Génère des données de test pour customer-references
   */
  generateCustomerReferenceTestData() {
    return {
      clientName: "Client Test E2E",
      projectName: "Projet Test E2E",
      description: "Référence créée lors du test end-to-end complet",
      industry: "Technology",
      region: "Europe",
      services: ["Lambda", "DynamoDB", "API Gateway", "Cognito"],
      outcomes: ["Test E2E réussi", "Chaîne complète fonctionnelle"],
      isPublic: true,
      tags: ["test", "e2e", "integration"]
    };
  }

  /**
   * Génère des données de test pour packaged-offerings
   */
  generatePackagedOfferingTestData() {
    return {
      name: "Offre Test E2E",
      description: "Offre packagée créée lors du test end-to-end",
      category: "Cloud Migration",
      services: ["AWS Lambda", "Amazon DynamoDB", "Amazon API Gateway"],
      pricing: {
        model: "fixed",
        amount: 10000,
        currency: "EUR"
      },
      duration: "3 months",
      isActive: true,
      tags: ["test", "e2e", "cloud"]
    };
  }

  /**
   * Génère des données de test pour apn-designations
   */
  generateAPNDesignationTestData() {
    return {
      name: "Test APN Designation",
      category: "Software",
      level: "Select",
      description: "Désignation APN créée lors du test end-to-end",
      requirements: ["Technical validation", "Customer references"],
      benefits: ["AWS Partner Portal access", "Co-marketing opportunities"],
      isActive: true,
      tags: ["test", "e2e", "apn"]
    };
  }

  /**
   * Nettoie les ressources et ferme les connexions
   */
  async cleanup(): Promise<void> {
    try {
      // Fermer les connexions AWS clients
      if (this.cloudFormationClient) {
        this.cloudFormationClient.destroy();
      }
      if (this.cognitoClient) {
        this.cognitoClient.destroy();
      }
      if (this.stsClient) {
        this.stsClient.destroy();
      }
      if (this.dynamoDBClient) {
        this.dynamoDBClient.destroy();
      }
    } catch (error) {
      console.warn('Erreur lors du nettoyage des clients AWS:', error);
    }
  }
}