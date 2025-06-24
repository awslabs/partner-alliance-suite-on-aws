import { DynamoDBClient, DescribeTableCommand } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand, GetCommand } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(client);

async function debugAPNTable() {
  const tableName = 'APNDesignations';
  
  console.log('🔍 Debug de la table APN Designations...\n');
  
  try {
    // 1. Vérifier la structure de la table
    console.log('📋 Structure de la table:');
    const describeCommand = new DescribeTableCommand({ TableName: tableName });
    const tableInfo = await client.send(describeCommand);
    
    console.log('- Nom:', tableInfo.Table?.TableName);
    console.log('- Clé primaire:');
    tableInfo.Table?.KeySchema?.forEach((key: any) => {
      console.log(`  - ${key.AttributeName} (${key.KeyType})`);
    });
    
    console.log('- Attributs:');
    tableInfo.Table?.AttributeDefinitions?.forEach((attr: any) => {
      console.log(`  - ${attr.AttributeName}: ${attr.AttributeType}`);
    });
    
    // 2. Scanner les éléments existants
    console.log('\n📊 Éléments dans la table:');
    const scanCommand = new ScanCommand({
      TableName: tableName,
      Limit: 10
    });
    
    const scanResult = await docClient.send(scanCommand);
    console.log(`- Nombre d'éléments trouvés: ${scanResult.Items?.length || 0}`);
    
    if (scanResult.Items && scanResult.Items.length > 0) {
      console.log('\n📝 Premiers éléments:');
      scanResult.Items.forEach((item, index) => {
        console.log(`\n${index + 1}. ID: ${item.id}`);
        console.log(`   Nom: ${item.name}`);
        console.log(`   Level: ${item.level}`);
        console.log(`   Status: ${item.status}`);
        console.log(`   Créé le: ${item.createdAt}`);
      });
    }
    
    // 3. Tester l'accès à un ID spécifique
    const testId = '1750681491387-kwum8y079';
    console.log(`\n🎯 Test d'accès à l'ID: ${testId}`);
    
    const getCommand = new GetCommand({
      TableName: tableName,
      Key: { id: testId }
    });
    
    try {
      const getResult = await docClient.send(getCommand);
      if (getResult.Item) {
        console.log('✅ Élément trouvé:', getResult.Item);
      } else {
        console.log('❌ Élément non trouvé');
      }
    } catch (error) {
      console.log('❌ Erreur lors de l\'accès:', (error as Error).message);
    }
    
  } catch (error) {
    console.error('❌ Erreur:', (error as Error).message);
  }
}

// Exécuter le debug
debugAPNTable().catch(console.error);