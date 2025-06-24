#!/usr/bin/env node

/**
 * Script pour vérifier la configuration AWS avant les tests
 * Usage: npx ts-node test/debug/check-aws-config.ts
 */

import { execSync } from 'child_process';

async function checkAWSConfig(): Promise<void> {
  console.log('🔍 VÉRIFICATION DE LA CONFIGURATION AWS');
  console.log('=====================================\n');

  // S'assurer que le profil AWS est configuré
  if (!process.env.AWS_PROFILE) {
    process.env.AWS_PROFILE = 'dev';
    console.log('🔧 Profil AWS défini sur "dev" par défaut');
  }

  console.log(`📋 Profil AWS utilisé: ${process.env.AWS_PROFILE}`);
  console.log(`📋 Région AWS: ${process.env.AWS_REGION || 'us-east-1 (par défaut)'}\n`);

  try {
    // Test 1: Vérifier l'identité AWS
    console.log('1️⃣ Vérification de l\'identité AWS...');
    const identity = execSync(`aws sts get-caller-identity --profile ${process.env.AWS_PROFILE}`, { 
      encoding: 'utf8' 
    });
    const identityData = JSON.parse(identity);
    console.log(`   ✅ Utilisateur: ${identityData.Arn}`);
    console.log(`   ✅ Compte: ${identityData.Account}`);
    console.log(`   ✅ User ID: ${identityData.UserId}\n`);

    // Test 2: Vérifier la configuration du profil
    console.log('2️⃣ Vérification de la configuration du profil...');
    const config = execSync(`aws configure list --profile ${process.env.AWS_PROFILE}`, { 
      encoding: 'utf8' 
    });
    console.log(config);

    // Test 3: Lister les tables DynamoDB
    console.log('3️⃣ Vérification de l\'accès à DynamoDB...');
    const tables = execSync(`aws dynamodb list-tables --region ${process.env.AWS_REGION || 'us-east-1'} --profile ${process.env.AWS_PROFILE}`, { 
      encoding: 'utf8' 
    });
    const tablesData = JSON.parse(tables);
    
    console.log(`   ✅ ${tablesData.TableNames.length} table(s) trouvée(s):`);
    tablesData.TableNames.forEach((table: string) => {
      console.log(`      - ${table}`);
    });

    // Test 4: Vérifier les tables spécifiques
    console.log('\n4️⃣ Vérification des tables du projet...');
    const requiredTables = ['APNDesignations', 'CustomerReferences', 'PackagedOfferings'];
    
    requiredTables.forEach(tableName => {
      if (tablesData.TableNames.includes(tableName)) {
        console.log(`   ✅ ${tableName} - Trouvée`);
      } else {
        console.log(`   ❌ ${tableName} - Manquante`);
      }
    });

    console.log('\n🎉 Configuration AWS validée avec succès !');
    console.log('✅ Vous pouvez maintenant exécuter les tests de connectivité.\n');
    
    console.log('📋 Prochaines étapes:');
    console.log('   npm run debug:connectivity');
    console.log('   npm run test:dynamodb');
    
  } catch (error: any) {
    console.error('\n❌ Erreur lors de la vérification AWS:');
    console.error(error.message);
    
    if (error.message.includes('could not be found')) {
      console.log('\n🔧 Solutions possibles:');
      console.log('1. Configurer le profil AWS dev:');
      console.log('   aws configure --profile dev');
      console.log('2. Ou définir les variables d\'environnement:');
      console.log('   export AWS_ACCESS_KEY_ID=your-key');
      console.log('   export AWS_SECRET_ACCESS_KEY=your-secret');
    }
    
    if (error.message.includes('AccessDenied')) {
      console.log('\n🔧 Problème de permissions:');
      console.log('1. Vérifier les permissions DynamoDB');
      console.log('2. Vérifier que l\'utilisateur a accès aux tables');
    }
    
    process.exit(1);
  }
}

// Exécution si appelé directement
if (require.main === module) {
  checkAWSConfig().catch(console.error);
}

export { checkAWSConfig };