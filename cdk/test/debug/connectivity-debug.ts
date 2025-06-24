#!/usr/bin/env node

/**
 * Script de debug pour tester la connectivité DynamoDB étape par étape
 * Usage: npx ts-node test/debug/connectivity-debug.ts
 */

import { DynamoDBClient, DescribeTableCommand } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { createRepository } from '../../src/shared/infrastructure/dynamodb-client';

// Configuration
const REGION = process.env.AWS_REGION || 'us-east-1';
const APN_DESIGNATIONS_TABLE = process.env.APN_DESIGNATIONS_TABLE_NAME || 'APNDesignations';
const CUSTOMER_REFERENCES_TABLE = process.env.CUSTOMER_REFERENCES_TABLE_NAME || 'CustomerReferences';
const PACKAGED_OFFERINGS_TABLE = process.env.PACKAGED_OFFERINGS_TABLE_NAME || 'PackagedOfferings';

console.log('🔧 Configuration DynamoDB Debug');
console.log('================================');
console.log(`Region: ${REGION}`);
console.log(`APN Designations Table: ${APN_DESIGNATIONS_TABLE}`);
console.log(`Customer References Table: ${CUSTOMER_REFERENCES_TABLE}`);
console.log(`Packaged Offerings Table: ${PACKAGED_OFFERINGS_TABLE}`);
console.log('');

// S'assurer que le profil AWS est configuré
if (!process.env.AWS_PROFILE) {
  process.env.AWS_PROFILE = 'dev';
}

// Initialisation du client DynamoDB
const client = new DynamoDBClient({
  region: REGION,
  // Pour les tests locaux avec DynamoDB Local
  ...(process.env.DYNAMODB_ENDPOINT && {
    endpoint: process.env.DYNAMODB_ENDPOINT
  })
});

const dynamoClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    convertEmptyValues: false,
    removeUndefinedValues: true,
    convertClassInstanceToMap: false,
  },
  unmarshallOptions: {
    wrapNumbers: false,
  },
});

async function testTableConnectivity(tableName: string): Promise<boolean> {
  try {
    console.log(`📋 Test de connectivité pour la table: ${tableName}`);
    
    // Test 1: Vérifier l'existence de la table
    console.log('  ├─ Verification de l\'existence de la table...');
    const describeCommand = new DescribeTableCommand({ TableName: tableName });
    const tableInfo = await client.send(describeCommand);
    console.log(`  ├─ ✅ Table trouvee: ${tableInfo.Table?.TableName}`);
    console.log(`  ├─ Status: ${tableInfo.Table?.TableStatus}`);
    console.log(`  ├─ Cle de partition: ${tableInfo.Table?.KeySchema?.find((k: any) => k.KeyType === 'HASH')?.AttributeName}`);
    console.log(`  ├─ Cle de tri: ${tableInfo.Table?.KeySchema?.find((k: any) => k.KeyType === 'RANGE')?.AttributeName || 'Aucune'}`);
    
    // Test 2: Scan basique pour tester la connectivite
    console.log('  ├─ Test de scan basique...');
    const scanCommand = new ScanCommand({
      TableName: tableName,
      Limit: 1
    });
    const scanResult = await dynamoClient.send(scanCommand);
    console.log(`  ├─ ✅ Scan reussi, ${scanResult.Items?.length || 0} item(s) trouve(s)`);
    
    // Test 3: Test du repository
    console.log('  ├─ Test du repository...');
    const repository = createRepository<any>(tableName);
    const repoResult = await repository.scan(1);
    console.log(`  └─ ✅ Repository fonctionnel, ${repoResult.items.length} item(s) recupere(s)`);
    
    return true;
  } catch (error) {
    console.log(`  └─ ❌ Erreur: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

async function testLambdaEnvironment(): Promise<void> {
  console.log('🔍 Test de l\'environnement Lambda');
  console.log('==================================');
  
  // Variables d'environnement importantes
  const envVars = [
    'AWS_REGION',
    'AWS_PROFILE',
    'APN_DESIGNATIONS_TABLE_NAME',
    'CUSTOMER_REFERENCES_TABLE_NAME',
    'PACKAGED_OFFERINGS_TABLE_NAME',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY'
  ];
  
  envVars.forEach(envVar => {
    const value = process.env[envVar];
    if (value) {
      // Masquer les clés sensibles
      if (envVar.includes('KEY') || envVar.includes('SECRET')) {
        console.log(`  ├─ ${envVar}: ${'*'.repeat(Math.min(value.length, 8))}`);
      } else {
        console.log(`  ├─ ${envVar}: ${value}`);
      }
    } else {
      console.log(`  ├─ ❌ ${envVar}: NON DEFINIE`);
    }
  });
  console.log('');
}

async function testDomainHandlers(): Promise<void> {
  console.log('🚀 Test des handlers de domaine');
  console.log('===============================');
  
  const domains = [
    { name: 'APN Designations', tableName: APN_DESIGNATIONS_TABLE },
    { name: 'Customer References', tableName: CUSTOMER_REFERENCES_TABLE },
    { name: 'Packaged Offerings', tableName: PACKAGED_OFFERINGS_TABLE }
  ];
  
  const results: { domain: string; success: boolean }[] = [];
  
  for (const domain of domains) {
    console.log(`\n📦 Domaine: ${domain.name}`);
    console.log('-'.repeat(40));
    const success = await testTableConnectivity(domain.tableName);
    results.push({ domain: domain.name, success });
  }
  
  // Resume
  console.log('\n📊 Resume des tests de connectivite');
  console.log('===================================');
  results.forEach(result => {
    const status = result.success ? '✅ SUCCES' : '❌ ECHEC';
    console.log(`  ${status} - ${result.domain}`);
  });
  
  const successCount = results.filter(r => r.success).length;
  const totalCount = results.length;
  
  if (successCount === totalCount) {
    console.log(`\n🎉 Tous les tests de connectivite ont reussi (${successCount}/${totalCount})`);
  } else {
    console.log(`\n⚠️  ${totalCount - successCount} test(s) ont echoue sur ${totalCount}`);
  }
}

async function main(): Promise<void> {
  try {
    console.log('🔍 DÉBUT DU DEBUG DE CONNECTIVITÉ DYNAMODB');
    console.log('==========================================\n');
    
    // Test 1: Environnement
    await testLambdaEnvironment();
    
    // Test 2: Connectivité des tables
    await testDomainHandlers();
    
    console.log('\n✅ Debug termine avec succes');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Erreur critique durant le debug:', error);
    process.exit(1);
  }
}

// Exécution si appelé directement
if (require.main === module) {
  main().catch(console.error);
}

export { testTableConnectivity, testLambdaEnvironment, testDomainHandlers };