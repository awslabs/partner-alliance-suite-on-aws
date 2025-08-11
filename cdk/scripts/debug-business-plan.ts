#!/usr/bin/env ts-node

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { fromIni } from '@aws-sdk/credential-providers';

// Configuration AWS avec profil dev
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: fromIni({ profile: 'dev' })
});

const dynamoDbClient = DynamoDBDocumentClient.from(client);

async function debugBusinessPlan(businessPlanId: string) {
  console.log(`🔍 Debug Business Plan: ${businessPlanId}\n`);

  try {
    // 1. Vérifier que le Business Plan existe
    console.log('1. Vérification du Business Plan...');
    const businessPlanResult = await dynamoDbClient.send(new GetCommand({
      TableName: 'BusinessPlans',
      Key: { id: businessPlanId }
    }));

    if (!businessPlanResult.Item) {
      console.log('❌ Business Plan non trouvé !');
      return;
    }

    console.log('✅ Business Plan trouvé:', businessPlanResult.Item.title);

    // 2. Chercher les éléments SWOT
    console.log('\n2. Recherche des éléments SWOT...');
    const swotResult = await dynamoDbClient.send(new QueryCommand({
      TableName: 'Swot',
      IndexName: 'BusinessPlanIndex',
      KeyConditionExpression: 'businessPlanId = :businessPlanId',
      ExpressionAttributeValues: {
        ':businessPlanId': businessPlanId
      }
    }));

    console.log(`📊 ${swotResult.Items?.length || 0} éléments SWOT trouvés`);
    if (swotResult.Items && swotResult.Items.length > 0) {
      const categories = swotResult.Items.reduce((acc, item) => {
        acc[item.category] = (acc[item.category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      console.log('   Répartition:', categories);
      
      // Afficher quelques exemples
      console.log('\n   Exemples:');
      swotResult.Items.slice(0, 3).forEach(item => {
        console.log(`   - ${item.category}: ${item.title}`);
      });
    }

    // 3. Chercher les matrices
    console.log('\n3. Recherche des matrices...');
    const matrixResult = await dynamoDbClient.send(new QueryCommand({
      TableName: 'SolutionMatrix',
      IndexName: 'BusinessPlanIndex',
      KeyConditionExpression: 'businessPlanId = :businessPlanId',
      ExpressionAttributeValues: {
        ':businessPlanId': businessPlanId
      }
    }));

    console.log(`📊 ${matrixResult.Items?.length || 0} matrice(s) trouvée(s)`);
    if (matrixResult.Items && matrixResult.Items.length > 0) {
      matrixResult.Items.forEach(matrix => {
        console.log(`   - ${matrix.name} (roadmap: ${matrix.roadmap ? 'oui' : 'non'})`);
      });
    }

    // 4. Chercher les narratives
    console.log('\n4. Recherche des narratives...');
    const narrativeResult = await dynamoDbClient.send(new QueryCommand({
      TableName: 'Narratives',
      IndexName: 'BusinessPlanIndex',
      KeyConditionExpression: 'businessPlanId = :businessPlanId',
      ExpressionAttributeValues: {
        ':businessPlanId': businessPlanId
      }
    }));

    console.log(`📝 ${narrativeResult.Items?.length || 0} narrative(s) trouvé(s)`);
    if (narrativeResult.Items && narrativeResult.Items.length > 0) {
      narrativeResult.Items.forEach(narrative => {
        console.log(`   - Version ${narrative.version} (${narrative.content.length} caractères)`);
      });
    }

  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

// Exécution
const businessPlanId = process.argv[2] || 'c121896e-d34d-4541-944a-f56094b4dc42';
debugBusinessPlan(businessPlanId);