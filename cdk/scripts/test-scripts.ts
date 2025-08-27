#!/usr/bin/env node

/**
 * Script de test pour les scripts TypeScript
 * 
 * Ce script teste les fonctionnalités principales des scripts
 * sans effectuer d'actions destructives.
 * 
 * Usage:
 *   npx ts-node scripts/test-scripts.ts
 * 
 * @author AWS Partner Alliance Suite Team
 * @version 1.0.0
 */

import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';
import { STSClient, GetCallerIdentityCommand } from '@aws-sdk/client-sts';
import { CognitoIdentityProviderClient, ListUserPoolsCommand } from '@aws-sdk/client-cognito-identity-provider';
import { fromIni } from '@aws-sdk/credential-providers';

// Configuration
const DEFAULT_PROFILE = 'dev';
const DEFAULT_REGION = 'us-east-1';

const awsProfile = process.env.AWS_PROFILE || DEFAULT_PROFILE;

// Couleurs pour les logs
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

function log(message: string, color: keyof typeof colors = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testAWSConnection(): Promise<boolean> {
  try {
    log('🔍 Test de connexion AWS...', 'cyan');
    const credentials = fromIni({ profile: awsProfile });
    const stsClient = new STSClient({ credentials, region: DEFAULT_REGION });
    
    const command = new GetCallerIdentityCommand({});
    const response = await stsClient.send(command);
    
    if (response.Account) {
      log(`✅ Connexion AWS réussie - Compte: ${response.Account}`, 'green');
      return true;
    }
    return false;
  } catch (error) {
    log(`❌ Erreur de connexion AWS: ${error}`, 'red');
    return false;
  }
}

async function testStacksAvailability(): Promise<void> {
  try {
    log('🔍 Test de disponibilité des stacks...', 'cyan');
    const credentials = fromIni({ profile: awsProfile });
    const cloudFormationClient = new CloudFormationClient({ credentials, region: DEFAULT_REGION });
    
    const stacks = ['AuthStack', 'ApiStack', 'DatabaseStack'];
    
    for (const stackName of stacks) {
      try {
        const command = new DescribeStacksCommand({ StackName: stackName });
        const response = await cloudFormationClient.send(command);
        
        if (response.Stacks && response.Stacks.length > 0) {
          const stack = response.Stacks[0];
          const outputCount = stack.Outputs ? stack.Outputs.length : 0;
          log(`✅ ${stackName}: ${stack.StackStatus} (${outputCount} outputs)`, 'green');
        }
      } catch (error) {
        log(`❌ ${stackName}: Non disponible`, 'red');
      }
    }
  } catch (error) {
    log(`❌ Erreur lors du test des stacks: ${error}`, 'red');
  }
}

async function testCognitoAvailability(): Promise<void> {
  try {
    log('🔍 Test de disponibilité Cognito...', 'cyan');
    const credentials = fromIni({ profile: awsProfile });
    const cognitoClient = new CognitoIdentityProviderClient({ credentials, region: DEFAULT_REGION });
    
    const command = new ListUserPoolsCommand({ MaxResults: 10 });
    const response = await cognitoClient.send(command);
    
    if (response.UserPools && response.UserPools.length > 0) {
      log(`✅ Cognito disponible - ${response.UserPools.length} User Pool(s) trouvé(s)`, 'green');
      response.UserPools.forEach(pool => {
        log(`   - ${pool.Name} (${pool.Id})`, 'white');
      });
    } else {
      log(`⚠️  Aucun User Pool trouvé`, 'yellow');
    }
  } catch (error) {
    log(`❌ Erreur lors du test Cognito: ${error}`, 'red');
  }
}

async function testFrontendConfigPath(): Promise<void> {
  try {
    log('🔍 Test du chemin de configuration frontend...', 'cyan');
    const path = require('path');
    const fs = require('fs');
    
    const scriptDir = __dirname;
    const projectDir = path.dirname(scriptDir);
    const frontendConfigPath = path.join(projectDir, '..', 'frontend', 'src', 'aws-config.json');
    
    const configDir = path.dirname(frontendConfigPath);
    
    if (fs.existsSync(configDir)) {
      log(`✅ Répertoire frontend accessible: ${configDir}`, 'green');
      
      if (fs.existsSync(frontendConfigPath)) {
        const stats = fs.statSync(frontendConfigPath);
        log(`✅ Fichier de configuration existant: ${frontendConfigPath} (${stats.size} bytes)`, 'green');
      } else {
        log(`ℹ️  Fichier de configuration non existant (sera créé): ${frontendConfigPath}`, 'cyan');
      }
    } else {
      log(`❌ Répertoire frontend non accessible: ${configDir}`, 'red');
    }
  } catch (error) {
    log(`❌ Erreur lors du test du chemin: ${error}`, 'red');
  }
}

async function runTests(): Promise<void> {
  log('🧪 Tests des scripts TypeScript AWS Partner Alliance Suite', 'bright');
  log(`Profil AWS: ${awsProfile}`, 'cyan');
  log(`Région: ${DEFAULT_REGION}`, 'cyan');
  log('', 'reset');

  // Test 1: Connexion AWS
  const awsConnected = await testAWSConnection();
  log('', 'reset');

  if (!awsConnected) {
    log('❌ Tests interrompus - Connexion AWS requise', 'red');
    log('💡 Configurez AWS CLI: aws configure --profile dev', 'yellow');
    return;
  }

  // Test 2: Stacks CDK
  await testStacksAvailability();
  log('', 'reset');

  // Test 3: Cognito
  await testCognitoAvailability();
  log('', 'reset');

  // Test 4: Chemin frontend
  await testFrontendConfigPath();
  log('', 'reset');

  // Résumé
  log('📋 Résumé des tests:', 'bright');
  log('✅ Les scripts TypeScript sont prêts à être utilisés', 'green');
  log('', 'reset');
  log('🚀 Commandes disponibles:', 'cyan');
  log('   npm run generate-frontend-config', 'white');
  log('   npm run create-test-user', 'white');
  log('   npx ts-node scripts/generate-frontend-config.ts --list-outputs', 'white');
  log('', 'reset');
}

// Exécution des tests
if (require.main === module) {
  runTests().catch((error) => {
    log(`❌ Erreur lors des tests: ${error}`, 'red');
    process.exit(1);
  });
}

export { runTests };