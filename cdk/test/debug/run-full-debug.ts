#!/usr/bin/env node

/**
 * Script complet de debug pour valider la connectivité DynamoDB
 * Usage: npm run debug:full
 */

import { execSync } from 'child_process';
import { testTableConnectivity, testLambdaEnvironment, testDomainHandlers } from './connectivity-debug';
import { checkAWSConfig } from './check-aws-config';

console.log('🚀 DÉBUT DU DEBUG COMPLET - BACKEND DYNAMODB');
console.log('=============================================\n');

async function runCommand(command: string, description: string): Promise<boolean> {
  try {
    console.log(`📋 ${description}`);
    console.log(`   Commande: ${command}`);
    console.log('   ' + '-'.repeat(50));
    
    const output = execSync(command, {
      encoding: 'utf8',
      stdio: 'pipe',
      cwd: process.cwd(),
      env: {
        ...process.env,
        AWS_PROFILE: process.env.AWS_PROFILE || 'dev'
      }
    });
    
    console.log(output);
    console.log('   ✅ Succès\n');
    return true;
  } catch (error: any) {
    console.log(`   ❌ Échec: ${error.message}`);
    if (error.stdout) {
      console.log('   Sortie:', error.stdout);
    }
    if (error.stderr) {
      console.log('   Erreur:', error.stderr);
    }
    console.log('');
    return false;
  }
}

async function main(): Promise<void> {
  const results: { step: string; success: boolean }[] = [];
  
  // S'assurer que le profil AWS est configuré
  if (!process.env.AWS_PROFILE) {
    process.env.AWS_PROFILE = 'dev';
    console.log('🔧 Profil AWS défini sur "dev" par défaut\n');
  }
  
  try {
    // Étape 0: Vérification de la configuration AWS
    console.log('🔧 ÉTAPE 0: Vérification de la configuration AWS');
    console.log('===============================================');
    
    try {
      await checkAWSConfig();
      results.push({ step: 'Configuration AWS', success: true });
    } catch (error) {
      console.error('❌ Erreur lors de la vérification AWS:', error);
      results.push({ step: 'Configuration AWS', success: false });
      // Si la config AWS échoue, on arrête ici
      throw error;
    }
    
    // Étape 1: Vérification de l'environnement
    console.log('\n🔍 ÉTAPE 1: Vérification de l\'environnement');
    console.log('===========================================');
    
    try {
      await testLambdaEnvironment();
      results.push({ step: 'Environnement Lambda', success: true });
    } catch (error) {
      console.error('❌ Erreur lors de la vérification de l\'environnement:', error);
      results.push({ step: 'Environnement Lambda', success: false });
    }
    
    // Étape 2: Test de connectivité basique
    console.log('\n🔗 ÉTAPE 2: Test de connectivité DynamoDB');
    console.log('=========================================');
    
    try {
      await testDomainHandlers();
      results.push({ step: 'Connectivité DynamoDB', success: true });
    } catch (error) {
      console.error('❌ Erreur lors du test de connectivité:', error);
      results.push({ step: 'Connectivité DynamoDB', success: false });
    }
    
    // Étape 3: Tests unitaires de connectivité
    console.log('\n🧪 ÉTAPE 3: Tests unitaires DynamoDB');
    console.log('===================================');
    
    const dynamoTestSuccess = await runCommand(
      'npm run test:dynamodb',
      'Tests de connectivité DynamoDB avec Jest'
    );
    results.push({ step: 'Tests unitaires DynamoDB', success: dynamoTestSuccess });
    
    // Étape 4: Tests d'intégration Lambda-DynamoDB
    console.log('🔧 ÉTAPE 4: Tests d\'intégration Lambda-DynamoDB');
    console.log('===============================================');
    
    const lambdaTestSuccess = await runCommand(
      'npm run test:lambda-dynamodb',
      'Tests d\'intégration des handlers Lambda'
    );
    results.push({ step: 'Tests intégration Lambda', success: lambdaTestSuccess });
    
    // Étape 5: Compilation TypeScript
    console.log('📦 ÉTAPE 5: Vérification de la compilation');
    console.log('==========================================');
    
    const buildSuccess = await runCommand(
      'npm run build',
      'Compilation TypeScript du projet'
    );
    results.push({ step: 'Compilation TypeScript', success: buildSuccess });
    
    // Résumé final
    console.log('📊 RÉSUMÉ FINAL DU DEBUG');
    console.log('========================');
    
    results.forEach((result, index) => {
      const status = result.success ? '✅ SUCCÈS' : '❌ ÉCHEC';
      console.log(`${index + 1}. ${status} - ${result.step}`);
    });
    
    const successCount = results.filter(r => r.success).length;
    const totalCount = results.length;
    
    console.log('\n' + '='.repeat(50));
    
    if (successCount === totalCount) {
      console.log('🎉 TOUS LES TESTS ONT RÉUSSI !');
      console.log(`✅ ${successCount}/${totalCount} étapes validées`);
      console.log('\n🚀 Votre backend est prêt à être déployé !');
      
      console.log('\n📋 Prochaines étapes recommandées:');
      console.log('1. Déployer les stacks: npm run deploy');
      console.log('2. Tester l\'API en production');
      console.log('3. Configurer le monitoring CloudWatch');
      
    } else {
      console.log('⚠️  CERTAINS TESTS ONT ÉCHOUÉ');
      console.log(`❌ ${totalCount - successCount} étape(s) en échec sur ${totalCount}`);
      
      console.log('\n🔧 Actions recommandées:');
      const failedSteps = results.filter(r => !r.success);
      failedSteps.forEach(step => {
        console.log(`- Corriger: ${step.step}`);
      });
      
      console.log('\n📖 Consultez le DEBUG_GUIDE.md pour plus d\'informations');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('\n💥 ERREUR CRITIQUE DURANT LE DEBUG:', error);
    process.exit(1);
  }
}

// Informations sur l'environnement
function displayEnvironmentInfo(): void {
  console.log('🔧 INFORMATIONS SYSTÈME');
  console.log('=======================');
  console.log(`Node.js: ${process.version}`);
  console.log(`Plateforme: ${process.platform}`);
  console.log(`Architecture: ${process.arch}`);
  console.log(`Répertoire: ${process.cwd()}`);
  console.log(`AWS_REGION: ${process.env.AWS_REGION || 'Non définie'}`);
  console.log(`AWS_PROFILE: ${process.env.AWS_PROFILE || 'dev (par défaut)'}`);
  console.log('');
}

// Exécution si appelé directement
if (require.main === module) {
  displayEnvironmentInfo();
  main().catch(console.error);
}

export { main as runFullDebug };