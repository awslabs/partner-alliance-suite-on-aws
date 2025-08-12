#!/usr/bin/env ts-node

/**
 * Script de test des endpoints API pour les Business Plans
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { fromIni } from '@aws-sdk/credential-providers';

// Configuration AWS avec profil dev
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: fromIni({ profile: 'dev' })
});

const dynamoDbClient = DynamoDBDocumentClient.from(client);

async function testEndpoints() {
  console.log('🧪 Test des endpoints API pour les Business Plans\n');

  try {
    // Récupérer un Business Plan
    const businessPlansResult = await dynamoDbClient.send(new ScanCommand({
      TableName: 'BusinessPlans',
      Limit: 1
    }));

    if (!businessPlansResult.Items || businessPlansResult.Items.length === 0) {
      console.log('❌ Aucun Business Plan trouvé');
      return;
    }

    const businessPlan = businessPlansResult.Items[0];
    const businessPlanId = businessPlan.id;

    console.log(`📋 Business Plan trouvé: ${businessPlan.title} (${businessPlanId})\n`);

    // Test 1: Récupérer les données SWOT
    console.log('🔍 Test 1: Récupération des données SWOT...');
    const swotResult = await dynamoDbClient.send(new ScanCommand({
      TableName: 'Swot',
      FilterExpression: 'businessPlanId = :businessPlanId',
      ExpressionAttributeValues: {
        ':businessPlanId': businessPlanId
      }
    }));

    console.log(`   ✅ ${swotResult.Items?.length || 0} éléments SWOT trouvés`);

    // Test 2: Récupérer les données de matrice
    console.log('🔍 Test 2: Récupération des données de matrice...');
    const matrixResult = await dynamoDbClient.send(new ScanCommand({
      TableName: 'SolutionMatrix',
      FilterExpression: 'businessPlanId = :businessPlanId',
      ExpressionAttributeValues: {
        ':businessPlanId': businessPlanId
      }
    }));

    console.log(`   ✅ ${matrixResult.Items?.length || 0} matrice(s) trouvée(s)`);

    // Test 3: Récupérer les données de narratives
    console.log('🔍 Test 3: Récupération des données de narratives...');
    const narrativesResult = await dynamoDbClient.send(new ScanCommand({
      TableName: 'Narratives',
      FilterExpression: 'businessPlanId = :businessPlanId',
      ExpressionAttributeValues: {
        ':businessPlanId': businessPlanId
      }
    }));

    console.log(`   ✅ ${narrativesResult.Items?.length || 0} narrative(s) trouvé(s)`);

    // Afficher les détails
    console.log('\n📊 Détails des données:');
    
    if (swotResult.Items && swotResult.Items.length > 0) {
      const swotByCategory = swotResult.Items.reduce((acc, item) => {
        acc[item.category] = (acc[item.category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      console.log('   SWOT par catégorie:', swotByCategory);
    }

    if (matrixResult.Items && matrixResult.Items.length > 0) {
      const matrix = matrixResult.Items[0];
      console.log(`   Matrice: ${matrix.name} (${matrix.verticals?.length || 0}x${matrix.horizontals?.length || 0})`);
      console.log(`   Roadmap: ${matrix.roadmap ? 'Oui' : 'Non'}`);
    }

    if (narrativesResult.Items && narrativesResult.Items.length > 0) {
      const narrative = narrativesResult.Items[0];
      console.log(`   Narrative: ${narrative.title} (${narrative.content?.length || 0} caractères)`);
    }

    console.log('\n✅ Tests terminés avec succès !');

  } catch (error) {
    console.error('❌ Erreur lors des tests:', error);
  }
}

// Exécution du script
if (require.main === module) {
  testEndpoints().catch(console.error);
}