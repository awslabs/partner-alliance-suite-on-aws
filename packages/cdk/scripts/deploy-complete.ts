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
      'npx cdk deploy AuthStack DatabaseStack CatalogLambdasStack PlanningLambdasStack AnalyticsLambdasStack ApiStack --profile dev --require-approval never',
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
      'npx cdk deploy FrontendStack --profile dev --require-approval never',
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
    process.exit(1);
  }
}

main();
