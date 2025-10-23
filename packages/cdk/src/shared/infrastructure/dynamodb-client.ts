import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand, DeleteCommand, ScanCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

// Configuration du client DynamoDB
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
});

export const dynamoDbClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    convertEmptyValues: true,  // Convertir les valeurs vides en NULL DynamoDB
    removeUndefinedValues: true,
    convertClassInstanceToMap: true,  // Permettre la conversion des objets complexes
  },
  unmarshallOptions: {
    wrapNumbers: false,
  },
});

// Utilitaires DynamoDB réutilisables
export class DynamoDBRepository<T extends Record<string, any>> {
  constructor(private tableName: string) {}

  async get(partitionKey: string, sortKey?: string): Promise<T | null> {
    const key: any = { id: partitionKey };
    if (sortKey) {
      // Le nom de la clé de tri dépend de la table
      if (this.tableName.includes('CustomerReferences')) {
        key.createdAt = sortKey;
      } else if (this.tableName.includes('PackagedOfferings')) {
        key.version = sortKey;
      }
      // APNDesignations n'a plus de clé de tri
    }

    const command = new GetCommand({
      TableName: this.tableName,
      Key: key,
    });

    const result = await dynamoDbClient.send(command);
    return result.Item as T || null;
  }

  async put(item: T): Promise<void> {
    const command = new PutCommand({
      TableName: this.tableName,
      Item: item,
    });

    await dynamoDbClient.send(command);
  }

  async update(key: any, updateExpression: string, expressionAttributeValues: any, expressionAttributeNames?: any): Promise<T> {
    const command = new UpdateCommand({
      TableName: this.tableName,
      Key: key,
      UpdateExpression: updateExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      ExpressionAttributeNames: expressionAttributeNames,
      ReturnValues: 'ALL_NEW',
    });

    const result = await dynamoDbClient.send(command);
    return result.Attributes as T;
  }

  async delete(partitionKey: string, sortKey?: string): Promise<void> {
    const key: any = { id: partitionKey };
    if (sortKey) {
      if (this.tableName.includes('CustomerReferences')) {
        key.createdAt = sortKey;
      } else if (this.tableName.includes('PackagedOfferings')) {
        key.version = sortKey;
      }
      // APNDesignations n'a plus de clé de tri
    }

    const command = new DeleteCommand({
      TableName: this.tableName,
      Key: key,
    });

    await dynamoDbClient.send(command);
  }

  async scan(limit?: number, lastEvaluatedKey?: any): Promise<{ items: T[]; lastEvaluatedKey?: any }> {
    const command = new ScanCommand({
      TableName: this.tableName,
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
    });

    const result = await dynamoDbClient.send(command);
    return {
      items: result.Items as T[] || [],
      lastEvaluatedKey: result.LastEvaluatedKey,
    };
  }

  async query(
    keyConditionExpression: string,
    expressionAttributeValues: any,
    indexName?: string,
    limit?: number,
    lastEvaluatedKey?: any
  ): Promise<{ items: T[]; lastEvaluatedKey?: any }> {
    const command = new QueryCommand({
      TableName: this.tableName,
      KeyConditionExpression: keyConditionExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      IndexName: indexName,
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
    });

    const result = await dynamoDbClient.send(command);
    return {
      items: result.Items as T[] || [],
      lastEvaluatedKey: result.LastEvaluatedKey,
    };
  }

  async queryByIndex(
    indexName: string,
    keyConditionExpression: string,
    expressionAttributeValues: any,
    limit?: number,
    expressionAttributeNames?: any
  ): Promise<T[]> {
    const command = new QueryCommand({
      TableName: this.tableName,
      KeyConditionExpression: keyConditionExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      ExpressionAttributeNames: expressionAttributeNames,
      IndexName: indexName,
      Limit: limit,
    });

    const result = await dynamoDbClient.send(command);
    return result.Items as T[] || [];
  }
}

// Factory pour créer des repositories typés
export function createRepository<T extends Record<string, any>>(tableName: string): DynamoDBRepository<T> {
  return new DynamoDBRepository<T>(tableName);
}