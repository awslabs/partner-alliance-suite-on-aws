#!/usr/bin/env ts-node

/**
 * Script de test pour vérifier l'API SWOT
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { fromIni } from '@aws-sdk/credential-providers';

// Configuration AWS
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: fromIni({ profile: 'dev' })
});

const dynamoDbClient = DynamoDBDocumentClient.from(client);

async function testSwotApi(): Promise<void> {
  console.log('🧪 Test de l\'API SWOT...\n');

  try {
    // 1. Vérifier si la table SWOT existe et contient des données
    console.log('📊 Vérification de la table SWOT...');
    
    const scanCommand = new ScanCommand({
      TableName: 'Swot',
      Limit: 10
    });

    const scanResult = await dynamoDbClient.send(scanCommand);
    console.log(`   ✅ Table SWOT trouvée avec ${scanResult.Count} éléments (sur ${scanResult.ScannedCount} scannés)`);
    
    if (scanResult.Items && scanResult.Items.length > 0) {
      const firstItem = scanResult.Items[0];
      console.log(`   📝 Premier élément SWOT:`);
      console.log(`      - ID: ${firstItem.id}`);
      console.log(`      - Business Plan ID: ${firstItem.businessPlanId}`);
      console.log(`      - Catégorie: ${firstItem.category}`);
      console.log(`      - Titre: ${firstItem.title}`);

      // 2. Tester l'index BusinessPlanIndex
      console.log('\n🔍 Test de l\'index BusinessPlanIndex...');
      
      const queryCommand = new QueryCommand({
        TableName: 'Swot',
        IndexName: 'BusinessPlanIndex',
        KeyConditionExpression: 'businessPlanId = :businessPlanId',
        ExpressionAttributeValues: {
          ':businessPlanId': firstItem.businessPlanId
        }
      });

      const queryResult = await dynamoDbClient.send(queryCommand);
      console.log(`   ✅ Index BusinessPlanIndex fonctionne: ${queryResult.Count} éléments trouvés pour BP ${firstItem.businessPlanId}`);

      // 3. Vérifier la répartition par catégorie
      const categories = queryResult.Items?.reduce((acc, item) => {
        acc[item.category] = (acc[item.category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      console.log(`   📊 Répartition par catégorie pour ce BP:`);
      console.log(`      - Forces: ${categories.strengths || 0}`);
      console.log(`      - Faiblesses: ${categories.weaknesses || 0}`);
      console.log(`      - Opportunités: ${categories.opportunities || 0}`);
      console.log(`      - Menaces: ${categories.threats || 0}`);

      // 4. Tester avec tous les Business Plans
      console.log('\n📋 Test avec tous les Business Plans...');
      
      const scanBpCommand = new ScanCommand({
        TableName: 'BusinessPlans',
        ProjectionExpression: 'id, title'
      });

      const bpResult = await dynamoDbClient.send(scanBpCommand);
      console.log(`   ✅ ${bpResult.Count} Business Plans trouvés`);

      if (bpResult.Items && bpResult.Items.length > 0) {
        for (const bp of bpResult.Items.slice(0, 3)) { // Tester les 3 premiers
          const bpQueryCommand = new QueryCommand({
            TableName: 'Swot',
            IndexName: 'BusinessPlanIndex',
            KeyConditionExpression: 'businessPlanId = :businessPlanId',
            ExpressionAttributeValues: {
              ':businessPlanId': bp.id
            }
          });

          const bpSwotResult = await dynamoDbClient.send(bpQueryCommand);
          console.log(`   📊 BP "${bp.title}": ${bpSwotResult.Count} éléments SWOT`);
        }
      }

    } else {
      console.log('   ⚠️  Aucun élément SWOT trouvé dans la table');
      console.log('   💡 Exécutez le script de génération de données démo pour créer des données de test');
    }

    console.log('\n✅ Test de l\'API SWOT terminé avec succès !');

  } catch (error: any) {
    if (error.name === 'ResourceNotFoundException') {
      console.log('   ❌ Table SWOT non trouvée');
      console.log('   💡 Déployez l\'infrastructure avec: npm run deploy');
    } else if (error.message?.includes('credentials') || error.message?.includes('mwinit')) {
      console.log('   ⚠️  Problème d\'authentification AWS');
      console.log('   💡 Authentifiez-vous avec: mwinit -o');
    } else {
      console.error('❌ Erreur lors du test:', error);
    }
    process.exit(1);
  }
}

// Exécution du script
if (require.main === module) {
  testSwotApi().catch(console.error);
}