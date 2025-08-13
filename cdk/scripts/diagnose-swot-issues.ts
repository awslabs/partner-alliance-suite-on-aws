#!/usr/bin/env ts-node

/**
 * Script de diagnostic pour les problèmes SWOT et matrices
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

interface DiagnosticResult {
  businessPlans: any[];
  swotItems: any[];
  matrices: any[];
  narratives: any[];
  issues: string[];
  recommendations: string[];
}

async function diagnoseSwotIssues(): Promise<void> {
  console.log('🔍 Diagnostic des problèmes SWOT et matrices...\n');

  const result: DiagnosticResult = {
    businessPlans: [],
    swotItems: [],
    matrices: [],
    narratives: [],
    issues: [],
    recommendations: []
  };

  try {
    // 1. Vérifier les Business Plans
    console.log('📋 Vérification des Business Plans...');
    const bpScan = await dynamoDbClient.send(new ScanCommand({
      TableName: 'BusinessPlans',
      ProjectionExpression: 'id, title, #date',
      ExpressionAttributeNames: { '#date': 'date' }
    }));
    
    result.businessPlans = bpScan.Items || [];
    console.log(`   ✅ ${result.businessPlans.length} Business Plans trouvés`);

    if (result.businessPlans.length === 0) {
      result.issues.push('Aucun Business Plan trouvé');
      result.recommendations.push('Exécuter le script de génération de données démo');
    }

    // 2. Vérifier les éléments SWOT
    console.log('\n🎯 Vérification des éléments SWOT...');
    const swotScan = await dynamoDbClient.send(new ScanCommand({
      TableName: 'Swot'
    }));
    
    result.swotItems = swotScan.Items || [];
    console.log(`   ✅ ${result.swotItems.length} éléments SWOT trouvés`);

    if (result.swotItems.length === 0) {
      result.issues.push('Aucun élément SWOT trouvé');
      result.recommendations.push('Exécuter le script de génération de données démo');
    }

    // 3. Vérifier la cohérence SWOT <-> Business Plans
    console.log('\n🔗 Vérification de la cohérence SWOT <-> Business Plans...');
    const bpIds = new Set(result.businessPlans.map(bp => bp.id));
    const swotByBp = result.swotItems.reduce((acc, item) => {
      if (!acc[item.businessPlanId]) acc[item.businessPlanId] = [];
      acc[item.businessPlanId].push(item);
      return acc;
    }, {} as Record<string, any[]>);

    let bpsWithSwot = 0;
    let bpsWithoutSwot = 0;
    let orphanSwots = 0;

    result.businessPlans.forEach(bp => {
      const bpSwots = swotByBp[bp.id] || [];
      if (bpSwots.length > 0) {
        bpsWithSwot++;
        console.log(`   📊 BP "${bp.title}": ${bpSwots.length} éléments SWOT`);
      } else {
        bpsWithoutSwot++;
        console.log(`   ⚠️  BP "${bp.title}": AUCUN élément SWOT`);
      }
    });

    result.swotItems.forEach(item => {
      if (!bpIds.has(item.businessPlanId)) {
        orphanSwots++;
        console.log(`   ❌ SWOT orphelin: ${item.id} (BP: ${item.businessPlanId})`);
      }
    });

    console.log(`\n   📈 Résumé SWOT:`);
    console.log(`      - BPs avec SWOT: ${bpsWithSwot}/${result.businessPlans.length}`);
    console.log(`      - BPs sans SWOT: ${bpsWithoutSwot}/${result.businessPlans.length}`);
    console.log(`      - SWOTs orphelins: ${orphanSwots}`);

    if (bpsWithoutSwot > 0) {
      result.issues.push(`${bpsWithoutSwot} Business Plans sans éléments SWOT`);
    }
    if (orphanSwots > 0) {
      result.issues.push(`${orphanSwots} éléments SWOT orphelins`);
    }

    // 4. Tester l'index BusinessPlanIndex
    console.log('\n🔍 Test de l\'index BusinessPlanIndex...');
    if (result.businessPlans.length > 0) {
      const testBp = result.businessPlans[0];
      try {
        const indexQuery = await dynamoDbClient.send(new QueryCommand({
          TableName: 'Swot',
          IndexName: 'BusinessPlanIndex',
          KeyConditionExpression: 'businessPlanId = :businessPlanId',
          ExpressionAttributeValues: {
            ':businessPlanId': testBp.id
          }
        }));
        console.log(`   ✅ Index BusinessPlanIndex fonctionne: ${indexQuery.Count} éléments pour BP test`);
      } catch (error) {
        console.log(`   ❌ Erreur avec l'index BusinessPlanIndex: ${error}`);
        result.issues.push('Index BusinessPlanIndex non fonctionnel');
        result.recommendations.push('Vérifier la définition de l\'index dans l\'infrastructure CDK');
      }
    }

    // 5. Vérifier les matrices de solution
    console.log('\n📊 Vérification des matrices de solution...');
    try {
      const matrixScan = await dynamoDbClient.send(new ScanCommand({
        TableName: 'SolutionMatrix',
        ProjectionExpression: 'id, #name, businessPlanId, roadmap',
        ExpressionAttributeNames: { '#name': 'name' }
      }));
      
      result.matrices = matrixScan.Items || [];
      console.log(`   ✅ ${result.matrices.length} matrices trouvées`);

      const matricesWithBp = result.matrices.filter(m => m.businessPlanId).length;
      const matricesWithRoadmap = result.matrices.filter(m => m.roadmap).length;
      
      console.log(`   📊 Matrices liées à un BP: ${matricesWithBp}/${result.matrices.length}`);
      console.log(`   🗓️ Matrices avec roadmap: ${matricesWithRoadmap}/${result.matrices.length}`);

      if (result.matrices.length === 0) {
        result.issues.push('Aucune matrice de solution trouvée');
      }
    } catch (error) {
      console.log(`   ❌ Erreur lors de la vérification des matrices: ${error}`);
      result.issues.push('Table SolutionMatrix inaccessible');
    }

    // 6. Vérifier les narratives
    console.log('\n📝 Vérification des narratives...');
    try {
      const narrativeScan = await dynamoDbClient.send(new ScanCommand({
        TableName: 'Narratives',
        ProjectionExpression: 'id, title, businessPlanId'
      }));
      
      result.narratives = narrativeScan.Items || [];
      console.log(`   ✅ ${result.narratives.length} narratives trouvées`);

      const narrativesByBp = result.narratives.reduce((acc, item) => {
        if (!acc[item.businessPlanId]) acc[item.businessPlanId] = [];
        acc[item.businessPlanId].push(item);
        return acc;
      }, {} as Record<string, any[]>);

      let bpsWithNarratives = 0;
      result.businessPlans.forEach(bp => {
        const bpNarratives = narrativesByBp[bp.id] || [];
        if (bpNarratives.length > 0) {
          bpsWithNarratives++;
        }
      });

      console.log(`   📊 BPs avec narratives: ${bpsWithNarratives}/${result.businessPlans.length}`);

      if (result.narratives.length === 0) {
        result.issues.push('Aucune narrative trouvée');
      }
    } catch (error) {
      console.log(`   ❌ Erreur lors de la vérification des narratives: ${error}`);
      result.issues.push('Table Narratives inaccessible');
    }

    // 7. Résumé et recommandations
    console.log('\n📋 RÉSUMÉ DU DIAGNOSTIC');
    console.log('========================');
    
    if (result.issues.length === 0) {
      console.log('✅ Aucun problème détecté !');
    } else {
      console.log(`❌ ${result.issues.length} problème(s) détecté(s):`);
      result.issues.forEach((issue, index) => {
        console.log(`   ${index + 1}. ${issue}`);
      });
    }

    if (result.recommendations.length > 0) {
      console.log('\n💡 RECOMMANDATIONS:');
      result.recommendations.forEach((rec, index) => {
        console.log(`   ${index + 1}. ${rec}`);
      });
    }

    console.log('\n🔧 ACTIONS SUGGÉRÉES:');
    console.log('   1. Si les données sont manquantes: npm run generate-demo-content');
    console.log('   2. Si les tables n\'existent pas: npm run deploy');
    console.log('   3. Si l\'authentification échoue: mwinit -o');
    console.log('   4. Vérifier les routes frontend supprimées dans /dashboard/matrix');
    console.log('   5. Tester les APIs avec: npm run test-api-endpoints');

    console.log('\n📊 STATISTIQUES FINALES:');
    console.log(`   • Business Plans: ${result.businessPlans.length}`);
    console.log(`   • Éléments SWOT: ${result.swotItems.length}`);
    console.log(`   • Matrices: ${result.matrices.length}`);
    console.log(`   • Narratives: ${result.narratives.length}`);
    console.log(`   • Problèmes: ${result.issues.length}`);

  } catch (error: any) {
    if (error.message?.includes('credentials') || error.message?.includes('mwinit')) {
      console.log('\n⚠️  PROBLÈME D\'AUTHENTIFICATION AWS');
      console.log('   Authentifiez-vous avec: mwinit -o');
      console.log('   Puis relancez ce diagnostic');
    } else {
      console.error('\n❌ ERREUR LORS DU DIAGNOSTIC:', error);
      console.log('\n💡 Vérifiez que:');
      console.log('   1. L\'infrastructure est déployée: npm run deploy');
      console.log('   2. Vous êtes authentifié: mwinit -o');
      console.log('   3. Les tables existent dans DynamoDB');
    }
    process.exit(1);
  }
}

// Exécution du script
if (require.main === module) {
  diagnoseSwotIssues().catch(console.error);
}