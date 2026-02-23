#!/usr/bin/env node

/**
 * Script unifié de nettoyage des ressources AWS retenues
 * 
 * Ce script combine toutes les opérations de nettoyage nécessaires :
 * 1. Suppression de la protection DynamoDB
 * 2. Suppression des User Pools Cognito (et leurs domaines associés)
 * 3. Suppression des tables DynamoDB
 * 
 * Usage:
 *   npm run clean-retained-resources
 *   ou
 *   npx ts-node scripts/clean-retained-resources.ts
 * 
 * ⚠️  ATTENTION: Ce script supprime définitivement les ressources AWS
 * 
 * @author Partner Alliance Suite on AWS Team
 * @version 2.2.0
 */

import { DynamoDBClient, DescribeTableCommand, UpdateTableCommand, DeleteTableCommand, ListTablesCommand } from '@aws-sdk/client-dynamodb';
import { CognitoIdentityProviderClient, ListUserPoolsCommand, DeleteUserPoolCommand, DescribeUserPoolCommand, DescribeUserPoolDomainCommand, DeleteUserPoolDomainCommand } from '@aws-sdk/client-cognito-identity-provider';
import { CognitoIdentityClient, ListIdentityPoolsCommand, DeleteIdentityPoolCommand } from '@aws-sdk/client-cognito-identity';
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';
import { fromIni } from '@aws-sdk/credential-providers';

// Configuration
const REGION = process.env.AWS_REGION || 'us-east-1';
const PROFILE = process.env.AWS_PROFILE || 'default';

// Tables DynamoDB de l'application
const APP_TABLES = [
  'CustomerReferences',
  'PackagedOfferings', 
  'APNDesignations',
  'SolutionMatrix',
  'CVP',
  'WorkingBackwardsAnalysis',
  'WorkingBackwardsPostIt',
  'BusinessPlans',
  'Swot',
  'Narratives',
  'Enterprise'  // Ajouté - table manquante
];

// Couleurs pour les logs
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message: string, color: keyof typeof colors = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSuccess(message: string) {
  log(`✅ ${message}`, 'green');
}

function logError(message: string) {
  log(`❌ ${message}`, 'red');
}

function logWarning(message: string) {
  log(`⚠️  ${message}`, 'yellow');
}

function logInfo(message: string) {
  log(`ℹ️  ${message}`, 'blue');
}

async function createClients() {
  const credentials = fromIni({ profile: PROFILE });
  
  return {
    dynamodb: new DynamoDBClient({ region: REGION, credentials }),
    cognito: new CognitoIdentityProviderClient({ region: REGION, credentials }),
    cognitoIdentity: new CognitoIdentityClient({ region: REGION, credentials }),
    cloudformation: new CloudFormationClient({ region: REGION, credentials })
  };
}

/**
 * Récupère le nom du domaine Cognito depuis les outputs CloudFormation
 */
async function getCognitoDomainFromStack(cloudformation: CloudFormationClient): Promise<string | null> {
  try {
    const response = await cloudformation.send(new DescribeStacksCommand({
      StackName: 'AuthStack'
    }));
    
    if (response.Stacks && response.Stacks.length > 0) {
      const stack = response.Stacks[0];
      if (stack.Outputs) {
        const domainOutput = stack.Outputs.find(o => o.OutputKey === 'CognitoDomainName');
        if (domainOutput && domainOutput.OutputValue) {
          return domainOutput.OutputValue;
        }
      }
    }
  } catch (error: any) {
    // Stack n'existe pas ou pas d'output, ce n'est pas grave
  }
  
  return null;
}

/**
 * 1. Suppression de la protection DynamoDB
 */
async function removeDynamoDBProtection(dynamodb: DynamoDBClient): Promise<void> {
  log('\n1️⃣  Suppression de la protection DynamoDB', 'bright');
  log('─'.repeat(60), 'cyan');
  
  try {
    const listResult = await dynamodb.send(new ListTablesCommand({}));
    const existingTables = listResult.TableNames || [];
    const protectedTables = existingTables.filter(table => APP_TABLES.includes(table));
    
    if (protectedTables.length === 0) {
      logInfo('Aucune table protégée trouvée');
      return;
    }
    
    logInfo(`${protectedTables.length} tables protégées trouvées`);
    
    for (const tableName of protectedTables) {
      try {
        logInfo(`Suppression de la protection pour ${tableName}...`);
        
        await dynamodb.send(new UpdateTableCommand({
          TableName: tableName,
          DeletionProtectionEnabled: false
        }));
        
        logSuccess(`Protection supprimée pour ${tableName}`);
        
      } catch (error: any) {
        if (error.name === 'ResourceNotFoundException') {
          logWarning(`Table ${tableName} n'existe pas`);
        } else {
          logError(`Erreur pour ${tableName}: ${error.message}`);
        }
      }
    }
    
  } catch (error: any) {
    logError(`Erreur lors de la suppression de la protection: ${error.message}`);
    throw error;
  }
}

/**
 * 2. Suppression des Identity Pools Cognito
 */
async function deleteIdentityPools(cognitoIdentity: CognitoIdentityClient): Promise<void> {
  log('\n2️⃣  Suppression des Identity Pools Cognito', 'bright');
  log('─'.repeat(60), 'cyan');
  
  try {
    const response = await cognitoIdentity.send(new ListIdentityPoolsCommand({ MaxResults: 60 }));
    const identityPools = response.IdentityPools || [];
    
    if (identityPools.length === 0) {
      logInfo('Aucun Identity Pool trouvé');
      return;
    }
    
    logInfo(`${identityPools.length} Identity Pools trouvés`);
    
    for (const pool of identityPools) {
      try {
        logInfo(`Suppression de l'Identity Pool ${pool.IdentityPoolName} (${pool.IdentityPoolId})...`);
        
        await cognitoIdentity.send(new DeleteIdentityPoolCommand({
          IdentityPoolId: pool.IdentityPoolId!
        }));
        
        logSuccess(`Identity Pool ${pool.IdentityPoolName} supprimé avec succès`);
        
      } catch (error: any) {
        if (error.name === 'ResourceNotFoundException') {
          logInfo(`Identity Pool ${pool.IdentityPoolName} déjà supprimé`);
        } else {
          logError(`Erreur pour ${pool.IdentityPoolName}: ${error.message}`);
        }
      }
      
      // Pause entre les suppressions
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
  } catch (error: any) {
    logError(`Erreur lors de la suppression des Identity Pools: ${error.message}`);
  }
}

/**
 * 3. Suppression des User Pools Cognito (avec leurs domaines)
 */
async function deleteUserPoolsAndDomains(cognito: CognitoIdentityProviderClient, cloudformation: CloudFormationClient): Promise<void> {
  log('\n3️⃣  Suppression des User Pools Cognito et leurs domaines', 'bright');
  log('─'.repeat(60), 'cyan');
  
  // Essayer de récupérer le nom du domaine depuis CloudFormation
  const cognitoDomainFromStack = await getCognitoDomainFromStack(cloudformation);
  if (cognitoDomainFromStack) {
    logInfo(`Domaine Cognito trouvé dans CloudFormation: ${cognitoDomainFromStack}`);
  }
  
  try {
    const response = await cognito.send(new ListUserPoolsCommand({ MaxResults: 60 }));
    const userPools = response.UserPools || [];
    
    if (userPools.length === 0) {
      logInfo('Aucun User Pool trouvé');
      return;
    }
    
    logInfo(`${userPools.length} User Pools trouvés`);
    
    for (const pool of userPools) {
      try {
        logInfo(`Traitement du User Pool ${pool.Name} (${pool.Id})...`);
        
        // Étape 1: Essayer de supprimer le domaine
        let domainDeleted = false;
        
        // Si on a le domaine depuis CloudFormation, l'utiliser en priorité
        if (cognitoDomainFromStack) {
          try {
            // Vérifier que ce domaine appartient bien à ce User Pool
            const domainInfo = await cognito.send(new DescribeUserPoolDomainCommand({
              Domain: cognitoDomainFromStack
            }));
            
            if (domainInfo.DomainDescription?.UserPoolId === pool.Id) {
              logInfo(`  Suppression du domaine ${cognitoDomainFromStack}...`);
              
              await cognito.send(new DeleteUserPoolDomainCommand({
                Domain: cognitoDomainFromStack,
                UserPoolId: pool.Id!
              }));
              
              logSuccess(`  Domaine ${cognitoDomainFromStack} supprimé`);
              domainDeleted = true;
              
              // Attendre que la suppression se propage (CRITIQUE !)
              logInfo(`  Attente de la propagation (10 secondes)...`);
              await new Promise(resolve => setTimeout(resolve, 10000));
            }
          } catch (error: any) {
            if (error.name !== 'ResourceNotFoundException') {
              logWarning(`  Erreur lors de la suppression du domaine: ${error.message}`);
            }
          }
        }
        
        if (!domainDeleted) {
          logWarning(`  Aucun domaine trouvé pour ce User Pool (ou déjà supprimé)`);
        }
        
        // Étape 2: Supprimer le User Pool
        logInfo(`  Suppression du User Pool ${pool.Name}...`);
        
        await cognito.send(new DeleteUserPoolCommand({
          UserPoolId: pool.Id!
        }));
        
        logSuccess(`User Pool ${pool.Name} supprimé avec succès`);
        
      } catch (error: any) {
        if (error.name === 'ResourceNotFoundException') {
          logInfo(`User Pool ${pool.Name} déjà supprimé`);
        } else if (error.message?.includes('has domain associated')) {
          logError(`Erreur: Le User Pool ${pool.Name} a encore un domaine associé`);
          logWarning(`  Essayez de supprimer manuellement le domaine via la console AWS`);
        } else {
          logError(`Erreur pour ${pool.Name}: ${error.message}`);
        }
      }
      
      // Pause entre les suppressions
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
  } catch (error: any) {
    logError(`Erreur lors de la suppression des User Pools: ${error.message}`);
  }
}

/**
 * 4. Suppression des tables DynamoDB
 */
async function deleteDynamoDBTables(dynamodb: DynamoDBClient): Promise<void> {
  log('\n4️⃣  Suppression des tables DynamoDB', 'bright');
  log('─'.repeat(60), 'cyan');
  
  try {
    const listResult = await dynamodb.send(new ListTablesCommand({}));
    const existingTables = listResult.TableNames || [];
    const tablesToDelete = existingTables.filter(table => APP_TABLES.includes(table));
    
    if (tablesToDelete.length === 0) {
      logInfo('Aucune table d\'application trouvée');
      return;
    }
    
    logInfo(`${tablesToDelete.length} tables d'application trouvées`);
    
    for (const tableName of tablesToDelete) {
      try {
        logInfo(`Suppression de la table ${tableName}...`);
        
        await dynamodb.send(new DeleteTableCommand({
          TableName: tableName
        }));
        
        logSuccess(`Table ${tableName} supprimée`);
        
      } catch (error: any) {
        if (error.name === 'ResourceNotFoundException') {
          logInfo(`Table ${tableName} déjà supprimée`);
        } else {
          logError(`Erreur pour ${tableName}: ${error.message}`);
        }
      }
    }
    
  } catch (error: any) {
    logError(`Erreur lors de la suppression des tables: ${error.message}`);
  }
}

/**
 * Fonction de confirmation
 */
async function confirmAction(): Promise<boolean> {
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  return new Promise((resolve) => {
    rl.question('⚠️  ATTENTION: Cette action va supprimer DÉFINITIVEMENT toutes les ressources AWS de l\'application.\nÊtes-vous sûr de vouloir continuer ? (tapez "OUI" pour confirmer): ', (answer: string) => {
      rl.close();
      resolve(answer === 'OUI');
    });
  });
}

/**
 * Fonction principale
 */
async function main() {
  log('🧹 Script de nettoyage des ressources AWS retenues', 'bright');
  log('═'.repeat(60), 'cyan');
  logWarning('Ce script va supprimer DÉFINITIVEMENT les ressources suivantes:');
  log('  • Protection DynamoDB', 'yellow');
  log('  • Identity Pools Cognito', 'yellow');
  log('  • User Pools Cognito (et leurs domaines associés)', 'yellow');
  log('  • Tables DynamoDB', 'yellow');
  log('');
  
  // Vérifier si on force l'exécution
  const forceExecution = process.argv.includes('--force') || process.argv.includes('-f');
  
  if (!forceExecution) {
    const confirmed = await confirmAction();
    if (!confirmed) {
      log('❌ Opération annulée par l\'utilisateur.', 'yellow');
      process.exit(0);
    }
  } else {
    logWarning('Mode forcé activé - pas de confirmation demandée');
  }
  
  try {
    logInfo(`Initialisation des clients AWS (Région: ${REGION}, Profil: ${PROFILE})...`);
    const clients = await createClients();
    logSuccess('Clients AWS initialisés');
    
    const startTime = Date.now();
    
    // Exécuter toutes les étapes de nettoyage
    await removeDynamoDBProtection(clients.dynamodb);
    await deleteIdentityPools(clients.cognitoIdentity);
    await deleteUserPoolsAndDomains(clients.cognito, clients.cloudformation);
    await deleteDynamoDBTables(clients.dynamodb);
    
    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);
    
    // Résumé final
    log('\n📊 Résumé du nettoyage', 'bright');
    log('═'.repeat(60), 'cyan');
    logSuccess('Nettoyage des ressources AWS terminé');
    log(`⏱️  Durée totale: ${duration} secondes`, 'cyan');
    
    log('\n🎉 Nettoyage terminé avec succès !', 'green');
    log('L\'environnement AWS est maintenant propre.', 'bright');
    log('\nVous pouvez maintenant redéployer:', 'cyan');
    log('  npm run deploy', 'yellow');
    
  } catch (error: any) {
    logError(`Erreur fatale: ${error.message}`);
    
    if (error.message.includes('credentials')) {
      log('\n💡 Suggestions pour résoudre les problèmes de credentials:', 'yellow');
      log('  1. Vérifiez votre profil AWS: aws configure list', 'cyan');
      log('  2. Définissez le profil: export AWS_PROFILE=your-profile', 'cyan');
      log('  3. Vérifiez les permissions AWS', 'cyan');
    }
    
    process.exit(1);
  }
}

// Gestion des signaux pour un arrêt propre
process.on('SIGINT', () => {
  log('\n\n⚠️  Interruption détectée. Arrêt du script...', 'yellow');
  process.exit(0);
});

process.on('SIGTERM', () => {
  log('\n\n⚠️  Terminaison détectée. Arrêt du script...', 'yellow');
  process.exit(0);
});

// Exécution du script principal
if (require.main === module) {
  main().catch((error) => {
    logError(`Erreur non gérée: ${error}`);
    process.exit(1);
  });
}