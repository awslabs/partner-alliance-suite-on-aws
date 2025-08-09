#!/usr/bin/env ts-node

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';

// Configuration du client DynamoDB
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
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
  CustomerReferences: {
    name: 'CustomerReferences',
    partitionKey: 'id',
    sortKey: 'createdAt'
  },
  PackagedOfferings: {
    name: 'PackagedOfferings',
    partitionKey: 'id',
    sortKey: null
  },
  APNDesignations: {
    name: 'APNDesignations',
    partitionKey: 'id',
    sortKey: null
  },
  SolutionMatrix: {
    name: 'SolutionMatrix',
    partitionKey: 'id',
    sortKey: null
  },
  CVP: {
    name: 'CVP',
    partitionKey: 'id',
    sortKey: null
  },
  WorkingBackwardsAnalysis: {
    name: 'WorkingBackwardsAnalysis',
    partitionKey: 'id',
    sortKey: null
  },
  WorkingBackwardsPostIt: {
    name: 'WorkingBackwardsPostIt',
    partitionKey: 'id',
    sortKey: null
  },
  BusinessPlans: {
    name: 'BusinessPlans',
    partitionKey: 'id',
    sortKey: null
  },
  Swot: {
    name: 'Swot',
    partitionKey: 'id',
    sortKey: null
  },
  Narratives: {
    name: 'Narratives',
    partitionKey: 'id',
    sortKey: 'version'
  }
};

interface TableItem {
  [key: string]: any;
}

/**
 * Vide le contenu d'une table DynamoDB
 */
async function cleanTable(tableName: string, partitionKey: string, sortKey: string | null): Promise<void> {
  console.log(`🧹 Nettoyage de la table ${tableName}...`);
  
  let itemsDeleted = 0;
  let lastEvaluatedKey: any = undefined;
  
  do {
    try {
      // Scanner la table pour récupérer tous les éléments
      const scanCommand = new ScanCommand({
        TableName: tableName,
        ExclusiveStartKey: lastEvaluatedKey,
        Limit: 25 // Traiter par batch pour éviter les timeouts
      });
      
      const scanResult = await dynamoDbClient.send(scanCommand);
      
      if (!scanResult.Items || scanResult.Items.length === 0) {
        break;
      }
      
      // Supprimer chaque élément
      const deletePromises = scanResult.Items.map(async (item: TableItem) => {
        const key: any = { [partitionKey]: item[partitionKey] };
        
        // Ajouter la clé de tri si elle existe
        if (sortKey && item[sortKey]) {
          key[sortKey] = item[sortKey];
        }
        
        const deleteCommand = new DeleteCommand({
          TableName: tableName,
          Key: key
        });
        
        await dynamoDbClient.send(deleteCommand);
        itemsDeleted++;
      });
      
      await Promise.all(deletePromises);
      
      lastEvaluatedKey = scanResult.LastEvaluatedKey;
      
      console.log(`  ✅ ${itemsDeleted} éléments supprimés jusqu'à présent...`);
      
    } catch (error: any) {
      if (error.name === 'ResourceNotFoundException') {
        console.log(`⚠️  Table ${tableName} n'existe pas - ignorée`);
        return;
      }
      console.error(`❌ Erreur lors du nettoyage de la table ${tableName}:`, error);
      throw error;
    }
    
  } while (lastEvaluatedKey);
  
  console.log(`✨ Table ${tableName} nettoyée avec succès ! ${itemsDeleted} éléments supprimés au total.`);
}

/**
 * Fonction principale
 */
async function main(): Promise<void> {
  const isBusinessPlanOnly = process.argv.includes('--business-plan-only') || process.argv.includes('--bp-only');
  
  if (isBusinessPlanOnly) {
    console.log('🚀 Démarrage du nettoyage des tables Business Plans et SWOT...\n');
  } else {
    console.log('🚀 Démarrage du nettoyage des tables DynamoDB...\n');
  }
  
  const startTime = Date.now();
  
  try {
    let tablesToClean: Record<string, any>;
    
    if (isBusinessPlanOnly) {
      // Nettoyer seulement les tables Business Plans et SWOT
      tablesToClean = {
        BusinessPlans: TABLES_CONFIG.BusinessPlans,
        Swot: TABLES_CONFIG.Swot,
        Narratives: TABLES_CONFIG.Narratives
      };
      console.log('🎯 Mode spécialisé: nettoyage des tables Business Plans, SWOT et Narratives uniquement\n');
    } else {
      // Nettoyer toutes les tables
      tablesToClean = TABLES_CONFIG;
    }
    
    // Nettoyer chaque table sélectionnée
    for (const [tableName, config] of Object.entries(tablesToClean)) {
      await cleanTable(config.name, config.partitionKey, config.sortKey);
      console.log(''); // Ligne vide pour la lisibilité
    }
    
    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);
    
    console.log('🎉 Nettoyage terminé avec succès !');
    console.log(`⏱️  Durée totale: ${duration} secondes`);
    console.log(`📊 Tables nettoyées: ${Object.keys(tablesToClean).length}/${Object.keys(TABLES_CONFIG).length}`);
    
  } catch (error) {
    console.error('💥 Erreur lors du nettoyage des tables:', error);
    process.exit(1);
  }
}

/**
 * Fonction de confirmation interactive
 */
async function confirmAction(): Promise<boolean> {
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  const isBusinessPlanOnly = process.argv.includes('--business-plan-only') || process.argv.includes('--bp-only');
  
  const message = isBusinessPlanOnly 
    ? '⚠️  ATTENTION: Cette action va supprimer TOUT le contenu des tables Business Plans, SWOT et Narratives.\nÊtes-vous sûr de vouloir continuer ? (oui/non): '
    : '⚠️  ATTENTION: Cette action va supprimer TOUT le contenu des tables DynamoDB.\nÊtes-vous sûr de vouloir continuer ? (oui/non): ';
  
  return new Promise((resolve) => {
    rl.question(message, (answer: string) => {
      rl.close();
      resolve(answer.toLowerCase() === 'oui' || answer.toLowerCase() === 'o' || answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y');
    });
  });
}

// Exécution du script
if (require.main === module) {
  (async () => {
    // Vérifier si on force l'exécution (pour les scripts automatisés)
    const forceExecution = process.argv.includes('--force') || process.argv.includes('-f');
    
    if (!forceExecution) {
      const confirmed = await confirmAction();
      if (!confirmed) {
        console.log('❌ Opération annulée par l\'utilisateur.');
        process.exit(0);
      }
    }
    
    await main();
  })();
}

export { cleanTable, TABLES_CONFIG };