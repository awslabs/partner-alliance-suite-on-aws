#!/usr/bin/env ts-node

/**
 * Script de débogage pour analyser les données Business Plan et identifier les problèmes
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { fromIni } from '@aws-sdk/credential-providers';

// Configuration AWS avec profil dev
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: fromIni({ profile: 'dev' })
});

const dynamoDbClient = DynamoDBDocumentClient.from(client);

async function debugBusinessPlanData() {
  console.log('🔍 Débogage des données Business Plan\n');

  const businessPlanId = '6bb9303e-e5b8-422f-8ffc-d7e741b92de0'; // Premier BP avec données complètes

  try {
    console.log(`📋 Analyse détaillée du Business Plan: ${businessPlanId}\n`);

    // 1. Vérifier le Business Plan lui-même
    console.log('1️⃣ Vérification du Business Plan...');
    const bpResult = await dynamoDbClient.send(new ScanCommand({
      TableName: 'BusinessPlans',
      FilterExpression: 'id = :id',
      ExpressionAttributeValues: { ':id': businessPlanId }
    }));

    if (!bpResult.Items || bpResult.Items.length === 0) {
      console.log('❌ Business Plan non trouvé');
      return;
    }

    const businessPlan = bpResult.Items[0];
    console.log(`   ✅ Business Plan trouvé: ${businessPlan.title}`);
    console.log(`   📅 Créé le: ${new Date(businessPlan.createdAt).toLocaleString('fr-FR')}`);
    console.log(`   👤 Créé par: ${businessPlan.createdBy}`);

    // 2. Vérifier les données SWOT
    console.log('\n2️⃣ Vérification des données SWOT...');
    const swotResult = await dynamoDbClient.send(new ScanCommand({
      TableName: 'Swot',
      FilterExpression: 'businessPlanId = :businessPlanId',
      ExpressionAttributeValues: { ':businessPlanId': businessPlanId }
    }));

    console.log(`   📊 ${swotResult.Items?.length || 0} éléments SWOT trouvés`);
    if (swotResult.Items && swotResult.Items.length > 0) {
      const categories = swotResult.Items.reduce((acc, item) => {
        acc[item.category] = (acc[item.category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      console.log(`   📈 Répartition: ${JSON.stringify(categories, null, 2)}`);
      
      // Afficher quelques exemples
      console.log('   📝 Exemples:');
      swotResult.Items.slice(0, 3).forEach((item, index) => {
        console.log(`      ${index + 1}. [${item.category}] ${item.title}`);
      });
    }

    // 3. Vérifier les données de matrice
    console.log('\n3️⃣ Vérification des données de matrice...');
    
    // Test avec l'index BusinessPlanIndex
    console.log('   🔍 Test avec BusinessPlanIndex...');
    try {
      const matrixQueryResult = await dynamoDbClient.send(new QueryCommand({
        TableName: 'SolutionMatrix',
        IndexName: 'BusinessPlanIndex',
        KeyConditionExpression: 'businessPlanId = :businessPlanId',
        ExpressionAttributeValues: { ':businessPlanId': businessPlanId }
      }));
      
      console.log(`   ✅ Query avec index: ${matrixQueryResult.Items?.length || 0} matrice(s) trouvée(s)`);
      
      if (matrixQueryResult.Items && matrixQueryResult.Items.length > 0) {
        const matrix = matrixQueryResult.Items[0];
        console.log(`   📊 Matrice: ${matrix.name}`);
        console.log(`   📏 Dimensions: ${matrix.verticals?.length || 0}x${matrix.horizontals?.length || 0}`);
        console.log(`   🗓️ Roadmap présente: ${matrix.roadmap ? 'Oui' : 'Non'}`);
        console.log(`   📅 Créée le: ${new Date(matrix.createdAt).toLocaleString('fr-FR')}`);
        
        if (matrix.roadmap) {
          console.log(`   🛣️ Roadmap: ${matrix.roadmap.startQuarter} - ${matrix.roadmap.endQuarter}`);
          console.log(`   🏗️ Chantiers: ${matrix.roadmap.workstreams?.length || 0}`);
          
          if (matrix.roadmap.workstreams && matrix.roadmap.workstreams.length > 0) {
            console.log('   📋 Chantiers détaillés:');
            matrix.roadmap.workstreams.forEach((ws: any, index: number) => {
              console.log(`      ${index + 1}. ${ws.name} (${ws.activities?.length || 0} activités, ${ws.milestones?.length || 0} jalons)`);
            });
          }
        }
        
        // Vérifier les cellules de la matrice
        if (matrix.cells && matrix.cells.length > 0) {
          let filledCells = 0;
          let totalCells = 0;
          
          matrix.cells.forEach((row: any[]) => {
            row.forEach((cell: any) => {
              totalCells++;
              if (cell.content && (
                (cell.content.linkedReferences && cell.content.linkedReferences.length > 0) ||
                (cell.content.linkedOfferings && cell.content.linkedOfferings.length > 0) ||
                (cell.content.customText && cell.content.customText.trim() !== '')
              )) {
                filledCells++;
              }
            });
          });
          
          console.log(`   🔢 Cellules: ${filledCells}/${totalCells} remplies (${Math.round(filledCells/totalCells*100)}%)`);
        }
      }
    } catch (error) {
      console.log(`   ❌ Erreur avec l'index: ${error}`);
      
      // Fallback avec scan
      console.log('   🔄 Fallback avec scan...');
      const matrixScanResult = await dynamoDbClient.send(new ScanCommand({
        TableName: 'SolutionMatrix',
        FilterExpression: 'businessPlanId = :businessPlanId',
        ExpressionAttributeValues: { ':businessPlanId': businessPlanId }
      }));
      
      console.log(`   ✅ Scan: ${matrixScanResult.Items?.length || 0} matrice(s) trouvée(s)`);
    }

    // 4. Vérifier les narratives
    console.log('\n4️⃣ Vérification des narratives...');
    const narrativesResult = await dynamoDbClient.send(new ScanCommand({
      TableName: 'Narratives',
      FilterExpression: 'businessPlanId = :businessPlanId',
      ExpressionAttributeValues: { ':businessPlanId': businessPlanId }
    }));

    console.log(`   📖 ${narrativesResult.Items?.length || 0} narrative(s) trouvée(s)`);
    if (narrativesResult.Items && narrativesResult.Items.length > 0) {
      const narrative = narrativesResult.Items[0];
      console.log(`   📝 Titre: ${narrative.title}`);
      console.log(`   📄 Contenu: ${narrative.content?.length || 0} caractères`);
      console.log(`   📅 Créée le: ${new Date(narrative.createdAt).toLocaleString('fr-FR')}`);
    }

    // 5. Résumé des problèmes potentiels
    console.log('\n5️⃣ Analyse des problèmes potentiels...');
    
    const issues = [];
    
    if (!swotResult.Items || swotResult.Items.length === 0) {
      issues.push('❌ Aucune donnée SWOT');
    }
    
    // Vérifier si l'API peut récupérer les matrices
    console.log('   🔍 Test de récupération via API pattern...');
    const matrixApiTest = await dynamoDbClient.send(new ScanCommand({
      TableName: 'SolutionMatrix',
      FilterExpression: 'businessPlanId = :businessPlanId',
      ExpressionAttributeValues: { ':businessPlanId': businessPlanId }
    }));
    
    if (!matrixApiTest.Items || matrixApiTest.Items.length === 0) {
      issues.push('❌ Aucune matrice accessible via le pattern API');
    } else {
      console.log('   ✅ Matrice accessible via le pattern API');
    }
    
    if (issues.length === 0) {
      console.log('   ✅ Aucun problème détecté dans les données');
    } else {
      console.log('   ⚠️ Problèmes détectés:');
      issues.forEach(issue => console.log(`      ${issue}`));
    }

    console.log('\n🎯 Recommandations pour le test frontend:');
    console.log('   1. Vérifiez que l\'authentification fonctionne');
    console.log('   2. Vérifiez les appels API dans les outils de développement');
    console.log('   3. Vérifiez les logs de la console JavaScript');
    console.log('   4. Testez avec l\'URL: http://localhost:5173/dashboard/business-plan/' + businessPlanId);

  } catch (error) {
    console.error('❌ Erreur lors du débogage:', error);
  }
}

// Exécution du script
if (require.main === module) {
  debugBusinessPlanData().catch(console.error);
}