#!/usr/bin/env ts-node

/**
 * Script de test de l'API solution-matrix avec businessPlanId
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

async function testSolutionMatrixAPI() {
  console.log('🧪 Test de l\'API solution-matrix avec businessPlanId\n');

  try {
    // Récupérer un Business Plan avec une matrice associée
    const businessPlansResult = await dynamoDbClient.send(new ScanCommand({
      TableName: 'BusinessPlans',
      Limit: 5
    }));

    if (!businessPlansResult.Items || businessPlansResult.Items.length === 0) {
      console.log('❌ Aucun Business Plan trouvé');
      return;
    }

    // Chercher un Business Plan qui a une matrice associée
    let businessPlanWithMatrix = null;
    let associatedMatrix = null;

    for (const bp of businessPlansResult.Items) {
      const matrixResult = await dynamoDbClient.send(new ScanCommand({
        TableName: 'SolutionMatrix',
        FilterExpression: 'businessPlanId = :businessPlanId',
        ExpressionAttributeValues: {
          ':businessPlanId': bp.id
        }
      }));

      if (matrixResult.Items && matrixResult.Items.length > 0) {
        businessPlanWithMatrix = bp;
        associatedMatrix = matrixResult.Items[0];
        break;
      }
    }

    if (!businessPlanWithMatrix) {
      console.log('❌ Aucun Business Plan avec matrice associée trouvé');
      return;
    }

    console.log(`📋 Business Plan trouvé: ${businessPlanWithMatrix.title} (${businessPlanWithMatrix.id})`);
    console.log(`📊 Matrice associée: ${associatedMatrix!.name} (${associatedMatrix!.id})`);
    console.log(`🔗 URL à tester: https://vh65iv8f69.execute-api.us-east-1.amazonaws.com/prod/solution-matrix?businessPlanId=${businessPlanWithMatrix.id}\n`);

    // Test direct avec DynamoDB pour vérifier que les données sont bien liées
    console.log('🔍 Vérification des données dans DynamoDB...');
    
    const directQueryResult = await dynamoDbClient.send(new ScanCommand({
      TableName: 'SolutionMatrix',
      FilterExpression: 'businessPlanId = :businessPlanId',
      ExpressionAttributeValues: {
        ':businessPlanId': businessPlanWithMatrix.id
      }
    }));

    console.log(`   ✅ Matrices trouvées pour ce Business Plan: ${directQueryResult.Items?.length || 0}`);
    
    if (directQueryResult.Items && directQueryResult.Items.length > 0) {
      const matrix = directQueryResult.Items[0];
      console.log(`   📊 Matrice: ${matrix.name}`);
      console.log(`   📏 Dimensions: ${matrix.verticals?.length || 0}x${matrix.horizontals?.length || 0}`);
      console.log(`   🗓️ Roadmap: ${matrix.roadmap ? 'Oui' : 'Non'}`);
      console.log(`   📅 Créée le: ${new Date(matrix.createdAt).toLocaleDateString('fr-FR')}`);
    }

    console.log('\n✅ Test terminé avec succès !');
    console.log('\n💡 Pour tester dans le navigateur:');
    console.log(`   1. Ouvrez: http://localhost:5173/dashboard/business-plan/${businessPlanWithMatrix.id}?tab=matrix`);
    console.log('   2. Vérifiez que les données de la matrice s\'affichent correctement');

  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  }
}

// Exécution du script
if (require.main === module) {
  testSolutionMatrixAPI().catch(console.error);
}