#!/usr/bin/env ts-node

/**
 * Script de génération de contenu de démonstration
 *
 * Ce script génère TOUTES les données de démonstration dans l'ordre des dépendances :
 * 
 * VAGUE 0 : Entreprise (pré-requis global)
 * VAGUE 1 : Données de base (références clients, package offerings, APN designations)
 * VAGUE 2 : Business Plans
 * VAGUE 3 : Contenus dépendants des BP (SWOT, matrices, narratives)
 * VAGUE 4 : CVP et Working Backwards
 *
 * Usage: npm run generate-demo-content
 */

import { TABLES } from './demo-generation/config';
import {
  generateDefaultDemoEnterprise,
  validateDemoEnterprise
} from './demo-generation/wave0-enterprise';
import {
  generateCustomerReferences,
  generatePackagedOfferings,
  generateAPNDesignations
} from './demo-generation/wave1-base-data';
import { generateBusinessPlans } from './demo-generation/wave2-business-plans';
import {
  generateSwotItems,
  generateSolutionMatrices,
  generateNarratives
} from './demo-generation/wave3-bp-dependent';
import {
  generateCVPs,
  generateWorkingBackwardsAnalyses,
  generateWorkingBackwardsPostIts
} from './demo-generation/wave4-cvp';
import {
  validateAndFixData,
  validateDataIntegrity,
  batchInsert
} from './demo-generation/validation-utils';

// Fonction principale
async function main(): Promise<void> {
  console.log('🚀 Génération du contenu de démonstration...\n');
  console.log('💡 Les tables manquantes seront ignorées gracieusement.');
  console.log('   Pour créer toutes les tables : npm run deploy\n');

  try {
    // VAGUE 0 : Génération de l'entreprise
    console.log('🏢 VAGUE 0 : Génération de l\'entreprise...');
    const enterprise = generateDefaultDemoEnterprise();
    
    if (!validateDemoEnterprise(enterprise)) {
      console.error('❌ L\'entreprise générée n\'est pas valide. Arrêt du script.');
      process.exit(1);
    }
    
    console.log(`   ✅ Entreprise: ${enterprise.name}`);
    console.log(`   📍 Secteur: ${enterprise.sector}`);
    console.log(`   📏 Taille: ${enterprise.size}`);
    console.log(`   💰 CA: ${enterprise.revenue?.toLocaleString('fr-FR')}€`);
    console.log(`   👥 Employés: ${enterprise.employeeCount}\n`);

    // VAGUE 1 : Données de base
    console.log('📊 VAGUE 1 : Génération des données de base...');
    let customerReferences = generateCustomerReferences(113);
    console.log(`   ✅ ${customerReferences.length} références clients`);

    let packagedOfferings = generatePackagedOfferings(14, customerReferences);
    console.log(`   ✅ ${packagedOfferings.length} package offerings`);

    let apnDesignations = generateAPNDesignations(9, customerReferences, packagedOfferings);
    console.log(`   ✅ ${apnDesignations.length} APN designations\n`);

    // VAGUE 2 : Business Plans
    console.log('📋 VAGUE 2 : Génération des Business Plans...');
    const businessPlans = generateBusinessPlans(8);
    console.log(`   ✅ ${businessPlans.length} Business Plans\n`);

    // VAGUE 3 : Contenus dépendants des BP
    console.log('🔄 VAGUE 3 : Génération des contenus dépendants...');
    const swotItems = generateSwotItems(businessPlans);
    console.log(`   ✅ ${swotItems.length} éléments SWOT`);

    let solutionMatrices = generateSolutionMatrices(customerReferences, packagedOfferings, businessPlans);
    console.log(`   ✅ ${solutionMatrices.length} matrices de solution`);

    const narratives = generateNarratives(businessPlans, swotItems);
    console.log(`   ✅ ${narratives.length} narratives\n`);

    // VAGUE 4 : CVP et Working Backwards
    console.log('🎯 VAGUE 4 : Génération des CVP et Working Backwards...');
    const cvps = generateCVPs(packagedOfferings);
    console.log(`   ✅ ${cvps.length} CVP`);

    const workingBackwardsAnalyses = generateWorkingBackwardsAnalyses(cvps);
    console.log(`   ✅ ${workingBackwardsAnalyses.length} analyses Working Backwards`);

    const workingBackwardsPostIts = generateWorkingBackwardsPostIts(workingBackwardsAnalyses);
    console.log(`   ✅ ${workingBackwardsPostIts.length} post-its Working Backwards\n`);

    // Validation et correction des données
    const correctedData = validateAndFixData(customerReferences, packagedOfferings, apnDesignations);
    customerReferences = correctedData.customerReferences;
    packagedOfferings = correctedData.packagedOfferings;
    apnDesignations = correctedData.apnDesignations;

    // Validation finale
    const isValid = validateDataIntegrity(customerReferences, packagedOfferings, apnDesignations);
    if (!isValid) {
      console.error('❌ Les données ne sont pas cohérentes. Arrêt du script.');
      process.exit(1);
    }

    // Insertion dans DynamoDB
    console.log('💾 Insertion dans DynamoDB...\n');

    try {
      // VAGUE 0 - Transformer l'entreprise pour le format DynamoDB
      console.log('   🏢 Insertion entreprise...');
      const enterpriseForDb = {
        ...enterprise,
        PK: `USER#demo-user`,
        SK: 'ENTERPRISE',
        GSI1PK: 'ENTERPRISE',
        GSI1SK: `USER#demo-user`
      };
      await batchInsert(TABLES.ENTERPRISE, [enterpriseForDb]);

      // VAGUE 1
      console.log('   📊 Insertion données de base...');
      await batchInsert(TABLES.CUSTOMER_REFERENCES, customerReferences);
      await batchInsert(TABLES.PACKAGED_OFFERINGS, packagedOfferings);
      await batchInsert(TABLES.APN_DESIGNATIONS, apnDesignations);

      // VAGUE 2
      console.log('   📋 Insertion Business Plans...');
      await batchInsert(TABLES.BUSINESS_PLANS, businessPlans);

      // VAGUE 3
      console.log('   🔄 Insertion contenus dépendants...');
      await batchInsert(TABLES.SWOT_ITEMS, swotItems);
      await batchInsert(TABLES.SOLUTION_MATRIX, solutionMatrices);
      await batchInsert(TABLES.NARRATIVES, narratives);

      // VAGUE 4
      console.log('   🎯 Insertion CVP et Working Backwards...');
      await batchInsert(TABLES.CVP, cvps);
      await batchInsert(TABLES.WORKING_BACKWARDS_ANALYSIS, workingBackwardsAnalyses);
      await batchInsert(TABLES.WORKING_BACKWARDS_POSTITS, workingBackwardsPostIts);

      console.log('\n✅ Toutes les données ont été insérées avec succès !');

    } catch (error: any) {
      if (error.message?.includes('credentials') || error.message?.includes('mwinit')) {
        console.log('\n⚠️  Problème d\'authentification AWS détecté.');
        console.log('   Authentifiez-vous d\'abord : mwinit -o');
        console.log('   Les données ont été générées mais pas insérées.');
        process.exit(1);
      } else {
        throw error;
      }
    }

    // Résumé
    console.log('\n📈 RÉSUMÉ:');
    console.log(`   • 1 entreprise (${enterprise.name})`);
    console.log(`   • ${customerReferences.length} références clients`);
    console.log(`   • ${packagedOfferings.length} package offerings`);
    console.log(`   • ${apnDesignations.length} APN designations`);
    console.log(`   • ${businessPlans.length} Business Plans`);
    console.log(`   • ${swotItems.length} éléments SWOT`);
    console.log(`   • ${solutionMatrices.length} matrices de solution`);
    console.log(`   • ${narratives.length} narratives`);
    console.log(`   • ${cvps.length} CVP`);
    console.log(`   • ${workingBackwardsAnalyses.length} analyses Working Backwards`);
    console.log(`   • ${workingBackwardsPostIts.length} post-its Working Backwards`);

    console.log('\n🔗 RELATIONS:');
    console.log(`   • Package offerings → Références: ${packagedOfferings.reduce((sum, po) => sum + po.customerReferenceIds.length, 0)} liens`);
    console.log(`   • APN designations → Références: ${apnDesignations.reduce((sum, apn) => sum + apn.customerReferenceIds.length, 0)} liens`);
    console.log(`   • CVP → Package offerings: ${cvps.filter(cvp => cvp.packagedOfferingId).length} liens`);
    console.log(`   • SWOT → Business Plans: ${swotItems.length} liens`);
    console.log(`   • Matrices → Business Plans: ${solutionMatrices.filter(m => m.businessPlanId).length} liens`);

    console.log('\n🎉 Génération terminée avec succès !');

  } catch (error) {
    console.error('❌ Erreur lors de la génération:', error);
    process.exit(1);
  }
}

// Exécution
if (require.main === module) {
  main().catch(console.error);
}
