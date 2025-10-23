#!/usr/bin/env node
/**
 * Script de déploiement complet en 2 étapes
 * 
 * Étape 1 : Deploy Backend + Générer Config
 * Étape 2 : Build Frontend + Deploy Frontend
 */

import { execSync } from 'child_process';
import * as path from 'path';
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';

const CDK_DIR = path.join(__dirname, '..');
const FRONTEND_DIR = path.join(__dirname, '../../frontend'); // packages/frontend

// Vérifier si mode verbose
const isVerbose = process.argv.includes('--verbose') || process.argv.includes('-v');

function log(message: string, alwaysShow = false): void {
  if (isVerbose || alwaysShow) {
    console.log(message);
  }
}

function runCommand(command: string, description: string, step: string): void {
  if (isVerbose) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`${step} : ${description}`);
    console.log(`${'='.repeat(60)}\n`);
  } else {
    process.stdout.write(`${step} ${description}...`);
  }
  
  try {
    execSync(command, {
      cwd: command.includes('frontend') ? FRONTEND_DIR : CDK_DIR,
      stdio: isVerbose ? 'inherit' : 'pipe',
      env: { ...process.env }
    });
    
    if (isVerbose) {
      console.log(`\n✅ ${description} - Terminé\n`);
    } else {
      console.log(' ✅');
    }
  } catch (error: any) {
    if (!isVerbose) {
      console.log(' ❌');
    }
    console.error(`\n❌ ${description} - Échec\n`);
    if (error.stdout) console.error(error.stdout.toString());
    if (error.stderr) console.error(error.stderr.toString());
    throw error;
  }
}

async function getStackOutput(stackName: string, outputKey: string): Promise<string> {
  const cfnClient = new CloudFormationClient({});
  
  try {
    const response = await cfnClient.send(
      new DescribeStacksCommand({ StackName: stackName })
    );
    
    const stack = response.Stacks?.[0];
    if (!stack) {
      throw new Error(`Stack ${stackName} non trouvée`);
    }
    
    const output = stack.Outputs?.find(o => o.OutputKey === outputKey);
    if (!output?.OutputValue) {
      throw new Error(`Output ${outputKey} non trouvé`);
    }
    
    return output.OutputValue;
  } catch (error: any) {
    throw new Error(`Erreur récupération output ${outputKey}: ${error.message}`);
  }
}

async function generateFrontendConfig(): Promise<void> {
  log('\n📝 Génération de la configuration frontend...', true);
  
  try {
    const userPoolId = await getStackOutput('AuthStack', 'UserPoolId');
    const clientId = await getStackOutput('AuthStack', 'UserPoolClientId');
    const identityPoolId = await getStackOutput('AuthStack', 'IdentityPoolId');
    const cognitoDomain = await getStackOutput('AuthStack', 'CognitoDomainName');
    const apiUrl = await getStackOutput('ApiStack', 'ApiUrl');
    
    const config = {
      metadata: {
        generatedAt: new Date().toISOString(),
        environment: 'production',
        awsProfile: 'dev',
        awsAccountId: process.env.CDK_DEFAULT_ACCOUNT || '',
        awsRegion: process.env.CDK_DEFAULT_REGION || 'us-east-1'
      },
      aws: {
        region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
        userPoolId,
        userPoolWebClientId: clientId,
        identityPoolId,
        apiUrl
      },
      cognito: {
        authority: `https://cognito-idp.${process.env.CDK_DEFAULT_REGION || 'us-east-1'}.amazonaws.com/${userPoolId}`,
        domainName: cognitoDomain,
        domainURL: `https://${cognitoDomain}.auth.${process.env.CDK_DEFAULT_REGION || 'us-east-1'}.amazoncognito.com`
      },
      api: {
        baseUrl: apiUrl,
        endpoints: {
          customerReferences: '/customer-references',
          packagedOfferings: '/packaged-offerings',
          apnDesignations: '/apn-designations'
        }
      },
      database: {
        tableName: 'CustomerReferences'
      },
      app: {
        name: 'Partner Alliance Suite on AWS Frontend',
        version: '1.0.0',
        environment: 'production'
      }
    };
    
    const fs = require('fs');
    const configPath = path.join(FRONTEND_DIR, 'src', 'aws-config.json');
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    
    log('✅ Configuration frontend générée', true);
  } catch (error: any) {
    throw new Error(`Échec génération config: ${error.message}`);
  }
}

async function main() {
  console.log('\n🚀 Déploiement Partner Alliance Suite\n');

  try {
    // Étape 1 : Build CDK
    runCommand('npm run build', 'Build', '[1/6]');

    // Étape 2 : Deploy Backend
    runCommand(
      'npx cdk deploy AuthStack DatabaseStack CatalogLambdasStack PlanningLambdasStack AnalyticsLambdasStack ApiStack --profile dev --require-approval never',
      'Deploy Backend',
      '[2/6]'
    );

    // Étape 3 : Générer config frontend
    if (!isVerbose) {
      process.stdout.write('[3/6] Generate Config...');
    }
    await generateFrontendConfig();
    if (!isVerbose) {
      console.log(' ✅');
    }

    // Étape 4 : Build Frontend avec versioning
    if (!isVerbose) {
      process.stdout.write('[4/6] Build Frontend...');
    } else {
      console.log(`\n${'='.repeat(60)}`);
      console.log(`[4/6] : Build Frontend (versionné)`);
      console.log(`${'='.repeat(60)}\n`);
    }
    
    try {
      execSync('npm run build:versioned', {
        cwd: FRONTEND_DIR,
        stdio: isVerbose ? 'inherit' : 'pipe',
        env: { ...process.env }
      });
      
      if (!isVerbose) {
        console.log(' ✅');
      } else {
        console.log(`\n✅ Build Frontend - Terminé\n`);
      }
    } catch (error: any) {
      if (!isVerbose) {
        console.log(' ❌');
      }
      console.error(`\n❌ Build Frontend - Échec\n`);
      if (error.stdout) console.error(error.stdout.toString());
      if (error.stderr) console.error(error.stderr.toString());
      throw error;
    }

    // Étape 5 : Deploy Frontend
    runCommand(
      'npx cdk deploy FrontendStack --profile dev --require-approval never',
      'Deploy Frontend',
      '[5/6]'
    );

    // Étape 6 : Update Cognito callbacks
    runCommand('npm run update-cognito-callbacks', 'Configuration', '[6/6]');

    // Succès - Récupérer l'URL CloudFront
    const cloudfrontUrl = await getStackOutput('FrontendStack', 'WebsiteURL');

    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║  🎉 Déploiement Réussi                     ║');
    console.log('╚════════════════════════════════════════════╝\n');
    console.log(`🌐 Application : ${cloudfrontUrl}\n`);

  } catch (error: any) {
    console.error('\n╔════════════════════════════════════════════╗');
    console.error('║  ❌ Déploiement Échoué                     ║');
    console.error('╚════════════════════════════════════════════╝\n');
    console.error('Erreur:', error.message);
    process.exit(1);
  }
}

main();
