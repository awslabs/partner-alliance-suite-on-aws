#!/usr/bin/env ts-node

/**
 * Script de vérification du statut des tables DynamoDB
 * 
 * Ce script vérifie l'existence et le contenu des tables DynamoDB
 * pour diagnostiquer l'état de l'infrastructure et des données.
 * 
 * Usage: npm run check-tables-status
 */

import { DynamoDBClient, DescribeTableCommand } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { fromIni } from '@aws-sdk/credential-providers';

// Configuration AWS avec profil dev
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: fromIni({ profile: 'dev' })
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

// Configuration des tables
const TABLES_CONFIG = {
  // Tables existantes
  CustomerReferences: { name: 'CustomerReferences', category: 'Core' },
  PackagedOfferings: { name: 'PackagedOfferings', category: 'Core' },
  APNDesignations: { name: 'APNDesignations', category: 'Core' },
  SolutionMatrix: { name: 'SolutionMatrix', category: 'Core' },
  CVP: { name: 'CVP', category: 'Core' },
  WorkingBackwardsAnalysis: { name: 'WorkingBackwardsAnalysis', category: 'Core' },
  WorkingBackwardsPostIt: { name: 'WorkingBackwardsPostIt', category: 'Core' },
  
  // Nouvelles tables Business Plans & SWOT
  BusinessPlans: { name: 'BusinessPlans', category: 'Business Plans & SWOT' },
  Swot: { name: 'Swot', category: 'Business Plans & SWOT' },
  Narratives: { name: 'Narratives', category: 'Business Plans & SWOT' }
};

interface TableStatus {
  name: string;
  category: string;
  exists: boolean;
  itemCount: number;
  status: string;
  error?: string;
}

/**
 * Vérifie le statut d'une table
 */
async function checkTableStatus(tableName: string, category: string): Promise<TableStatus> {
  const tableStatus: TableStatus = {
    name: tableName,
    category,
    exists: false,
    itemCount: 0,
    status: 'Unknown'
  };

  try {
    // Vérifier l'existence de la table
    await client.send(new DescribeTableCommand({
      TableName: tableName
    }));
    
    tableStatus.exists = true;
    tableStatus.status = 'Active';

    // Compter les éléments
    const scanResult = await dynamoDbClient.send(new ScanCommand({
      TableName: tableName,
      Select: 'COUNT'
    }));

    tableStatus.itemCount = scanResult.Count || 0;

  } catch (error: any) {
    if (error.name === 'ResourceNotFoundException') {
      tableStatus.exists = false;
      tableStatus.status = 'Not Found';
      tableStatus.error = 'Table does not exist';
    } else {
      tableStatus.exists = false;
      tableStatus.status = 'Error';
      tableStatus.error = error.message;
    }
  }

  return tableStatus;
}

/**
 * Affiche le statut formaté d'une table
 */
function displayTableStatus(status: TableStatus): void {
  const statusIcon = status.exists ? '✅' : '❌';
  const itemsText = status.exists ? `${status.itemCount} éléments` : 'N/A';
  
  console.log(`${statusIcon} ${status.name.padEnd(25)} | ${status.status.padEnd(10)} | ${itemsText}`);
  
  if (status.error) {
    console.log(`   └─ ⚠️  ${status.error}`);
  }
}

/**
 * Fonction principale
 */
async function main(): Promise<void> {
  console.log('🔍 Vérification du statut des tables DynamoDB...\n');
  
  const startTime = Date.now();
  const allStatuses: TableStatus[] = [];

  // Vérifier chaque table
  for (const [tableName, config] of Object.entries(TABLES_CONFIG)) {
    const status = await checkTableStatus(config.name, config.category);
    allStatuses.push(status);
  }

  // Organiser par catégorie
  const statusByCategory = allStatuses.reduce((acc, status) => {
    if (!acc[status.category]) {
      acc[status.category] = [];
    }
    acc[status.category].push(status);
    return acc;
  }, {} as Record<string, TableStatus[]>);

  // Afficher les résultats par catégorie
  console.log('📊 STATUT DES TABLES');
  console.log('=' .repeat(70));
  console.log('Table                     | Statut     | Contenu');
  console.log('-' .repeat(70));

  for (const [category, statuses] of Object.entries(statusByCategory)) {
    console.log(`\n🏷️  ${category}`);
    statuses.forEach(displayTableStatus);
  }

  // Statistiques globales
  const existingTables = allStatuses.filter(s => s.exists);
  const missingTables = allStatuses.filter(s => !s.exists);
  const totalItems = existingTables.reduce((sum, s) => sum + s.itemCount, 0);

  console.log('\n📈 RÉSUMÉ GLOBAL');
  console.log('=' .repeat(70));
  console.log(`✅ Tables existantes: ${existingTables.length}/${allStatuses.length}`);
  console.log(`❌ Tables manquantes: ${missingTables.length}/${allStatuses.length}`);
  console.log(`📦 Total d'éléments: ${totalItems}`);

  if (missingTables.length > 0) {
    console.log('\n⚠️  TABLES MANQUANTES:');
    missingTables.forEach(table => {
      console.log(`   • ${table.name} (${table.category})`);
    });
    console.log('\n💡 Pour créer les tables manquantes, exécutez: npm run deploy');
  }

  // Statistiques spécifiques Business Plans & SWOT
  const businessPlanTables = allStatuses.filter(s => s.category === 'Business Plans & SWOT');
  const businessPlanItems = businessPlanTables.reduce((sum, s) => sum + s.itemCount, 0);
  const businessPlanExists = businessPlanTables.filter(s => s.exists).length;

  if (businessPlanExists > 0) {
    console.log('\n🎯 STATUT BUSINESS PLANS & SWOT');
    console.log('=' .repeat(70));
    console.log(`📋 Tables Business Plans & SWOT: ${businessPlanExists}/3`);
    console.log(`📊 Éléments Business Plans & SWOT: ${businessPlanItems}`);
    
    const businessPlansTable = allStatuses.find(s => s.name === 'BusinessPlans');
    const swotTable = allStatuses.find(s => s.name === 'Swot');
    const narrativesTable = allStatuses.find(s => s.name === 'Narratives');
    
    if (businessPlansTable?.exists && swotTable?.exists) {
      const avgSwotPerPlan = businessPlansTable.itemCount > 0 
        ? (swotTable.itemCount / businessPlansTable.itemCount).toFixed(1)
        : '0';
      console.log(`📈 Moyenne éléments SWOT par Business Plan: ${avgSwotPerPlan}`);
    }
    
    if (businessPlansTable?.exists && narrativesTable?.exists) {
      const narrativeCoverage = businessPlansTable.itemCount > 0
        ? Math.round((narrativesTable.itemCount / businessPlansTable.itemCount) * 100)
        : 0;
      console.log(`📝 Couverture narratives: ${narrativeCoverage}%`);
    }
  }

  const endTime = Date.now();
  const duration = ((endTime - startTime) / 1000).toFixed(2);
  
  console.log(`\n⏱️  Vérification terminée en ${duration} secondes`);

  // Recommandations
  console.log('\n💡 RECOMMANDATIONS');
  console.log('=' .repeat(70));
  
  if (missingTables.length > 0) {
    console.log('🔧 Infrastructure incomplète:');
    console.log('   npm run deploy');
  }
  
  if (totalItems === 0 && existingTables.length > 0) {
    console.log('📦 Aucune donnée de démonstration:');
    console.log('   npm run generate-demo-content');
  }
  
  if (businessPlanItems === 0 && businessPlanExists === 3) {
    console.log('🎯 Données Business Plans & SWOT manquantes:');
    console.log('   npm run generate-business-plan-swot');
  }
  
  if (businessPlanItems > 0) {
    console.log('🔄 Réinitialiser les données Business Plans & SWOT:');
    console.log('   npm run reset-business-plan-swot');
  }
}

// Exécution du script
if (require.main === module) {
  main().catch((error) => {
    console.error('💥 Erreur lors de la vérification:', error);
    process.exit(1);
  });
}