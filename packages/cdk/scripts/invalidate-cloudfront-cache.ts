#!/usr/bin/env node
/**
 * Script d'invalidation du cache CloudFront
 * 
 * Invalide tous les fichiers du cache CloudFront pour forcer
 * le rechargement depuis S3
 */

import { CloudFrontClient, CreateInvalidationCommand, GetDistributionCommand } from '@aws-sdk/client-cloudfront';
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';

const STACK_NAME = 'FrontendStack';

async function getDistributionId(): Promise<string> {
  const cfnClient = new CloudFormationClient({});
  
  try {
    const response = await cfnClient.send(
      new DescribeStacksCommand({ StackName: STACK_NAME })
    );
    
    const stack = response.Stacks?.[0];
    if (!stack) {
      throw new Error(`Stack ${STACK_NAME} non trouvée`);
    }
    
    const distributionIdOutput = stack.Outputs?.find(
      output => output.OutputKey === 'DistributionId'
    );
    
    if (!distributionIdOutput?.OutputValue) {
      throw new Error('DistributionId non trouvé dans les outputs de la stack');
    }
    
    return distributionIdOutput.OutputValue;
  } catch (error: any) {
    console.error('❌ Erreur lors de la récupération du DistributionId:', error.message);
    throw error;
  }
}

async function invalidateCache(distributionId: string): Promise<void> {
  const cloudFrontClient = new CloudFrontClient({});
  
  try {
    console.log(`🔄 Invalidation du cache pour la distribution ${distributionId}...`);
    
    const response = await cloudFrontClient.send(
      new CreateInvalidationCommand({
        DistributionId: distributionId,
        InvalidationBatch: {
          CallerReference: `invalidation-${Date.now()}`,
          Paths: {
            Quantity: 1,
            Items: ['/*'],
          },
        },
      })
    );
    
    console.log('✅ Invalidation créée avec succès');
    console.log(`📋 Invalidation ID: ${response.Invalidation?.Id}`);
    console.log(`⏳ Status: ${response.Invalidation?.Status}`);
    console.log('\n⚠️  L\'invalidation peut prendre quelques minutes pour se propager');
  } catch (error: any) {
    console.error('❌ Erreur lors de l\'invalidation du cache:', error.message);
    throw error;
  }
}

async function main() {
  console.log('🚀 Invalidation du cache CloudFront\n');
  
  try {
    const distributionId = await getDistributionId();
    console.log(`✅ Distribution trouvée: ${distributionId}\n`);
    
    await invalidateCache(distributionId);
    
    console.log('\n🎉 Invalidation terminée avec succès !');
  } catch (error: any) {
    console.error('\n❌ Échec de l\'invalidation:', error.message);
    process.exit(1);
  }
}

main();
