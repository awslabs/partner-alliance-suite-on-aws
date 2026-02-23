#!/usr/bin/env node
/**
 * Script de déploiement complet et robuste
 * 
 * Gère automatiquement :
 * - Nettoyage des domaines Cognito orphelins
 * - Vérification de l'état des ressources AWS
 * - Déploiement backend + frontend
 * - Configuration automatique
 * 
 * Point d'entrée unique : npm run deploy
 */

import { execSync } from 'child_process';
import * as path from 'path';
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';

import { fromIni } from '@aws-sdk/credential-providers';

const CDK_DIR = path.join(__dirname, '..');
const FRONTEND_DIR = path.join(__dirname, '../../frontend');
const REGION = process.env.AWS_REGION || process.env.CDK_DEFAULT_REGION || 'us-east-1';
const PROFILE = process.env.AWS_PROFILE || 'dev';

// Vérifier si mode verbose
const isVerbose = process.argv.includes('--verbose') || process.argv.includes('-v');

function log(message: string, alwaysShow = false): void {
  if (isVerbose || alwaysShow) {
    console.log(message);
  }
}

function logSuccess(message: string): void {
  console.log(`✅ ${message}`);
}

function logError(message: string): void {
  console.error(`❌ ${message}`);
}

function logWarning(message: string): void {
  console.log(`⚠️  ${message}`);
}

function logInfo(message: string): void {
  console.log(`ℹ️  ${message}`);
}

function checkFrontendAssets(): boolean {
  const buildS3Path = path.join(FRONTEND_DIR, 'build-s3');
  const fs = require('fs');
  
  if (!fs.existsSync(buildS3Path)) {
    return false;
  }
  
  const indexPath = path.join(buildS3Path, 'index.html');
  if (!fs.existsSync(indexPath)) {
    return false;
  }
  
  const files = fs.readdirSync(buildS3Path);
  const hasVersionDir = files.some((file: string) => {
    const filePath = path.join(buildS3Path, file);
    return fs.statSync(filePath).isDirectory() && file !== 'node_modules';
  });
  
  return hasVersionDir;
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
  const credentials = fromIni({ profile: PROFILE });
  const cfnClient = new CloudFormationClient({ region: REGION, credentials });
  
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

/**
 * Vérifie l'état du déploiement AWS
 * Ne supprime RIEN - vérifie juste que tout est prêt
 */
async function checkAwsEnvironment(): Promise<void> {
  logInfo('Vérification de l\'environnement AWS...');
  
  try {
    const credentials = fromIni({ profile: PROFILE });
    const cfnClient = new CloudFormationClient({ region: REGION, credentials });
    
    // Vérifier si AuthStack existe
    try {
      const response = await cfnClient.send(new DescribeStacksCommand({
        StackName: 'AuthStack'
      }));
      
      if (response.Stacks && response.Stacks.length > 0) {
        const stack = response.Stacks[0];
        const status = stack.StackStatus;
        
        if (status?.includes('ROLLBACK') || status?.includes('FAILED')) {
          logWarning(`AuthStack en état: ${status}`);
          logWarning('Le déploiement pourrait nécessiter un nettoyage manuel');
          logInfo('Utilisez: npm run clean-retained-resources');
        } else {
          logSuccess(`AuthStack en état: ${status}`);
        }
      }
    } catch (error: any) {
      if (error.name === 'ValidationError') {
        logInfo('AuthStack non trouvée (premier déploiement)');
      } else {
        logWarning(`Impossible de vérifier AuthStack: ${error.message}`);
      }
    }
    
  } catch (error: any) {
    logWarning(`Erreur lors de la vérification: ${error.message}`);
    logInfo('Poursuite du déploiement...');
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
        awsProfile: PROFILE,
        awsAccountId: process.env.CDK_DEFAULT_ACCOUNT || '',
        awsRegion: REGION
      },
      aws: {
        region: REGION,
        userPoolId,
        userPoolWebClientId: clientId,
        identityPoolId,
        apiUrl
      },
      cognito: {
        authority: `https://cognito-idp.${REGION}.amazonaws.com/${userPoolId}`,
        domainName: cognitoDomain,
        domainURL: `https://${cognitoDomain}.auth.${REGION}.amazoncognito.com`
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
    // ÉTAPE 0 : Vérification de l'environnement AWS (sans suppression)
    console.log('╔════════════════════════════════════════════╗');
    console.log('║  🔍 Vérification AWS                       ║');
    console.log('╚════════════════════════════════════════════╝\n');
    
    await checkAwsEnvironment();
    
    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║  📦 Déploiement Infrastructure             ║');
    console.log('╚════════════════════════════════════════════╝\n');

    // Vérification préliminaire des assets frontend
    if (!checkFrontendAssets()) {
      console.log('⚠️  Assets frontend manquants, construction automatique...\n');
      
      // Build frontend d'urgence
      if (!isVerbose) {
        process.stdout.write('[0/7] Emergency Build Frontend...');
      } else {
        console.log(`\n${'='.repeat(60)}`);
        console.log(`[0/7] : Build Frontend d'urgence`);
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
          console.log(`\n✅ Build Frontend d'urgence - Terminé\n`);
        }
      } catch (error: any) {
        if (!isVerbose) {
          console.log(' ❌');
        }
        console.error(`\n❌ Build Frontend d'urgence - Échec\n`);
        console.error('Le frontend doit être construit avant le déploiement.');
        console.error('Exécutez manuellement: cd packages/frontend && npm run build:versioned');
        throw error;
      }
    } else {
      console.log('✅ Assets frontend détectés, poursuite du déploiement...\n');
    }

    // Étape 1 : Build CDK
    runCommand('npm run build', 'Build CDK', '[1/7]');

    // Étape 2 : Deploy Backend (sans FrontendStack)
    runCommand(
      `npx cdk deploy AuthStack DatabaseStack CatalogLambdasStack PlanningLambdasStack AnalyticsLambdasStack ApiStack --profile ${PROFILE} --require-approval never`,
      'Deploy Backend',
      '[2/7]'
    );

    // Étape 3 : Générer config frontend
    if (!isVerbose) {
      process.stdout.write('[3/7] Generate Config...');
    }
    await generateFrontendConfig();
    if (!isVerbose) {
      console.log(' ✅');
    }

    // Étape 4 : Build Frontend avec versioning
    if (!isVerbose) {
      process.stdout.write('[4/7] Build Frontend...');
    } else {
      console.log(`\n${'='.repeat(60)}`);
      console.log(`[4/7] : Build Frontend (versionné)`);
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

    // Étape 5 : Vérifier que build-s3 existe et contient les assets
    const buildS3Path = path.join(FRONTEND_DIR, 'build-s3');
    const fs = require('fs');
    
    if (!fs.existsSync(buildS3Path)) {
      throw new Error(`Le répertoire build-s3 n'existe pas: ${buildS3Path}`);
    }
    
    // Vérifier que index.html existe
    const indexPath = path.join(buildS3Path, 'index.html');
    if (!fs.existsSync(indexPath)) {
      throw new Error(`index.html manquant dans build-s3: ${indexPath}`);
    }
    
    // Vérifier qu'il y a au moins un répertoire de version (commit hash)
    const files = fs.readdirSync(buildS3Path);
    const hasVersionDir = files.some((file: string) => {
      const filePath = path.join(buildS3Path, file);
      return fs.statSync(filePath).isDirectory() && file !== 'node_modules';
    });
    
    if (!hasVersionDir) {
      throw new Error(`Aucun répertoire de version trouvé dans build-s3`);
    }
    
    if (!isVerbose) {
      process.stdout.write('[5/7] Verify Assets...');
      console.log(' ✅');
    } else {
      console.log(`✅ Assets frontend vérifiés: ${buildS3Path}`);
      console.log(`   - index.html: ✅`);
      console.log(`   - Répertoires de version: ✅`);
    }

    // Étape 6 : Deploy Frontend
    runCommand(
      `npx cdk deploy FrontendStack --profile ${PROFILE} --require-approval never`,
      'Deploy Frontend',
      '[6/7]'
    );

    // Étape 7 : Update Cognito callbacks
    runCommand('npm run update-cognito-callbacks', 'Configuration', '[7/7]');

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
    
    if (error.message.includes('UserPoolDomain')) {
      console.error('\n💡 Suggestion:');
      console.error('   Erreur liée au domaine Cognito détectée.');
      console.error('   1. Vérifiez l\'état de l\'AuthStack dans la console AWS');
      console.error('   2. Si nécessaire, nettoyez les ressources: npm run clean-retained-resources');
      console.error('   3. Relancez le déploiement: npm run deploy');
    }
    
    process.exit(1);
  }
}

main();
