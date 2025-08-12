#!/usr/bin/env ts-node

/**
 * Script de test d'intégration frontend pour vérifier les données Business Plan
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

async function testFrontendIntegration() {
  console.log('🧪 Test d\'intégration frontend pour Business Plans\n');

  try {
    // Récupérer tous les Business Plans
    const businessPlansResult = await dynamoDbClient.send(new ScanCommand({
      TableName: 'BusinessPlans'
    }));

    if (!businessPlansResult.Items || businessPlansResult.Items.length === 0) {
      console.log('❌ Aucun Business Plan trouvé');
      return;
    }

    console.log(`📋 ${businessPlansResult.Items.length} Business Plan(s) trouvé(s)\n`);

    for (const businessPlan of businessPlansResult.Items) {
      console.log(`\n🔍 Analyse du Business Plan: ${businessPlan.title} (${businessPlan.id})`);
      
      // Test des données SWOT
      const swotResult = await dynamoDbClient.send(new ScanCommand({
        TableName: 'Swot',
        FilterExpression: 'businessPlanId = :businessPlanId',
        ExpressionAttributeValues: {
          ':businessPlanId': businessPlan.id
        }
      }));

      const swotCount = swotResult.Items?.length || 0;
      console.log(`   📊 SWOT: ${swotCount} éléments`);
      
      if (swotCount > 0) {
        const swotByCategory = swotResult.Items!.reduce((acc, item) => {
          acc[item.category] = (acc[item.category] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        console.log(`      Répartition: ${JSON.stringify(swotByCategory)}`);
      }

      // Test des données de matrice
      const matrixResult = await dynamoDbClient.send(new ScanCommand({
        TableName: 'SolutionMatrix',
        FilterExpression: 'businessPlanId = :businessPlanId',
        ExpressionAttributeValues: {
          ':businessPlanId': businessPlan.id
        }
      }));

      const matrixCount = matrixResult.Items?.length || 0;
      console.log(`   📊 Matrice: ${matrixCount} matrice(s)`);
      
      if (matrixCount > 0) {
        const matrix = matrixResult.Items![0];
        console.log(`      Nom: ${matrix.name}`);
        console.log(`      Dimensions: ${matrix.verticals?.length || 0}x${matrix.horizontals?.length || 0}`);
        console.log(`      Roadmap: ${matrix.roadmap ? 'Oui' : 'Non'}`);
        
        if (matrix.roadmap) {
          console.log(`      Période roadmap: ${matrix.roadmap.startQuarter} - ${matrix.roadmap.endQuarter}`);
          console.log(`      Chantiers: ${matrix.roadmap.workstreams?.length || 0}`);
        }
      }

      // Test des narratives
      const narrativesResult = await dynamoDbClient.send(new ScanCommand({
        TableName: 'Narratives',
        FilterExpression: 'businessPlanId = :businessPlanId',
        ExpressionAttributeValues: {
          ':businessPlanId': businessPlan.id
        }
      }));

      const narrativesCount = narrativesResult.Items?.length || 0;
      console.log(`   📊 Narratives: ${narrativesCount} narrative(s)`);
      
      if (narrativesCount > 0) {
        const narrative = narrativesResult.Items![0];
        console.log(`      Titre: ${narrative.title}`);
        console.log(`      Contenu: ${narrative.content?.length || 0} caractères`);
      }

      // Résumé pour ce Business Plan
      const hasSwot = swotCount > 0;
      const hasMatrix = matrixCount > 0;
      const hasRoadmap = matrixCount > 0 && matrixResult.Items![0].roadmap;
      const hasNarratives = narrativesCount > 0;

      console.log(`   ✅ Statut de complétude:`);
      console.log(`      SWOT: ${hasSwot ? '✓' : '○'}`);
      console.log(`      Matrice: ${hasMatrix ? '✓' : '○'}`);
      console.log(`      Roadmap: ${hasRoadmap ? '✓' : '○'}`);
      console.log(`      Narratives: ${hasNarratives ? '✓' : '○'}`);

      // URL de test pour le frontend
      console.log(`   🌐 URL de test: http://localhost:5173/dashboard/business-plan/${businessPlan.id}`);
    }

    console.log('\n✅ Test d\'intégration terminé !');
    console.log('\n💡 Instructions pour tester:');
    console.log('   1. Démarrez le frontend: cd frontend && npm run dev');
    console.log('   2. Ouvrez les URLs listées ci-dessus');
    console.log('   3. Vérifiez que les onglets affichent les bonnes données');
    console.log('   4. Testez la navigation entre les onglets');

  } catch (error) {
    console.error('❌ Erreur lors du test d\'intégration:', error);
  }
}

// Exécution du script
if (require.main === module) {
  testFrontendIntegration().catch(console.error);
}