#!/usr/bin/env ts-node

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';

// Configuration du client DynamoDB
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
});

const dynamoDbClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    convertEmptyValues: true,
    removeUndefinedValues: true,
    convertClassInstanceToMap: true,
  },
  unmarshallOptions: {
    wrapNumbers: false,
  },
});

async function cleanTable(tableName: string, partitionKey: string) {
  console.log(`🧹 Nettoyage de la table ${tableName}...`);
  
  let deletedCount = 0;
  let lastEvaluatedKey: any = undefined;
  
  do {
    const scanCommand = new ScanCommand({
      TableName: tableName,
      ExclusiveStartKey: lastEvaluatedKey,
      Limit: 25
    });
    
    const scanResult = await dynamoDbClient.send(scanCommand);
    
    if (scanResult.Items && scanResult.Items.length > 0) {
      for (const item of scanResult.Items) {
        const deleteCommand = new DeleteCommand({
          TableName: tableName,
          Key: { [partitionKey]: item[partitionKey] }
        });
        
        await dynamoDbClient.send(deleteCommand);
        deletedCount++;
      }
      
      console.log(`  ✅ ${deletedCount} éléments supprimés jusqu'à présent...`);
    }
    
    lastEvaluatedKey = scanResult.LastEvaluatedKey;
  } while (lastEvaluatedKey);
  
  console.log(`✨ Table ${tableName} nettoyée avec succès ! ${deletedCount} éléments supprimés au total.`);
}

async function main() {
  console.log('🚀 Nettoyage des tables Working Backwards...\n');
  
  try {
    await cleanTable('WorkingBackwardsAnalysis', 'id');
    await cleanTable('WorkingBackwardsPostIt', 'id');
    
    console.log('\n🎉 Nettoyage terminé avec succès !');
  } catch (error) {
    console.error('❌ Erreur lors du nettoyage:', error);
    process.exit(1);
  }
}

main();