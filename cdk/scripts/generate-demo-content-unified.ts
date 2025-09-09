#!/usr/bin/env ts-node

/**
 * Script unifié de génération de contenu de démonstration
 *
 * Ce script génère les données dans l'ordre suivant pour respecter les dépendances :
 * 
 * VAGUE 0 (entreprise - pré-requis pour tout le système) :
 * - 1 entreprise de démonstration (contexte global)
 * 
 * PREMIÈRE VAGUE (données de base, sans dépendances) :
 * - 113 références clients
 * - 14 package offerings (avec références aux clients)
 * - 9 APN designations (avec références aux clients et package offerings)
 * 
 * DEUXIÈME VAGUE (business plans) :
 * - 8 business plans
 * 
 * TROISIÈME VAGUE (contenus dépendants des BP) :
 * - Éléments SWOT (liés aux business plans)
 * - Matrices de solution (liées aux business plans)
 * - Narratives (génération désactivée)
 * 
 * QUATRIÈME VAGUE (CVP) :
 * - CVP (Customer Value Propositions)
 * - Analyses Working Backwards (liées aux CVP)
 * - Post-its Working Backwards (liés aux analyses)
 *
 * Usage: npm run generate-demo-content
 */

import { TABLES } from './demo-generation/config';
import {
  generateDefaultDemoEnterprise,
  validateDemoEnterprise,
  getDemoEnterpriseStats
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

  const isDryRun = process.argv.includes('--dry-run');
  if (isDryRun) {
    console.log('🔍 Mode test activé - Aucune insertion en base\n');
  } else {
    console.log('💡 Si des tables sont manquantes, elles seront ignorées gracieusement.');
    console.log('   Pour créer toutes les tables : npm run deploy\n');
  }

  try {
    // VAGUE 0 : Génération de l'entreprise (pré-requis)
    console.log('🏢 VAGUE 0 : Génération de l\'entreprise de démonstration...');
    const enterprise = generateDefaultDemoEnterprise();
    
    if (!validateDemoEnterprise(enterprise)) {
      console.error('❌ L\'entreprise générée n\'est pas valide. Arrêt du script.');
      process.exit(1);
    }
    
    console.log(`   ✅ Entreprise générée: ${enterprise.name}`);
    console.log(`   📍 Secteur: ${enterprise.sector}`);
    console.log(`   📏 Taille: ${enterprise.size}`);
    console.log(`   💰 CA: ${enterprise.revenue?.toLocaleString('fr-FR')}€`);
    console.log(`   👥 Employés: ${enterprise.employeeCount}`);
    console.log('');

    // PREMIÈRE VAGUE : Génération des données de base
    console.log('📊 PREMIÈRE VAGUE : Génération des données de base...');
    let customerReferences = generateCustomerReferences(113);
    console.log(`   ✅ ${customerReferences.length} références clients générées`);

    let packagedOfferings = generatePackagedOfferings(14, customerReferences);
    console.log(`   ✅ ${packagedOfferings.length} package offerings générés`);

    let apnDesignations = generateAPNDesignations(9, customerReferences, packagedOfferings);
    console.log(`   ✅ ${apnDesignations.length} APN designations générées\n`);

    // DEUXIÈME VAGUE : Génération des Business Plans
    console.log('📋 DEUXIÈME VAGUE : Génération des Business Plans...');
    const businessPlans = generateBusinessPlans(8);
    console.log(`   ✅ ${businessPlans.length} Business Plans générés\n`);

    // TROISIÈME VAGUE : Génération des contenus dépendants des BP
    console.log('🔄 TROISIÈME VAGUE : Génération des contenus dépendants des Business Plans...');
    const swotItems = generateSwotItems(businessPlans);
    console.log(`   ✅ ${swotItems.length} éléments SWOT générés`);

    let solutionMatrices = generateSolutionMatrices(customerReferences, packagedOfferings, businessPlans);
    console.log(`   ✅ ${solutionMatrices.length} matrices de solution générées`);

    const narratives = generateNarratives(businessPlans, swotItems);
    console.log(`   ✅ ${narratives.length} narratives générés (génération automatique désactivée)\n`);

    // QUATRIÈME VAGUE : Génération des CVP et Working Backwards
    console.log('🎯 QUATRIÈME VAGUE : Génération des CVP et analyses Working Backwards...');
    const cvps = generateCVPs(packagedOfferings);
    console.log(`   ✅ ${cvps.length} CVP générées`);

    const workingBackwardsAnalyses = generateWorkingBackwardsAnalyses(cvps);
    console.log(`   ✅ ${workingBackwardsAnalyses.length} analyses Working Backwards générées`);

    const workingBackwardsPostIts = generateWorkingBackwardsPostIts(workingBackwardsAnalyses);
    console.log(`   ✅ ${workingBackwardsPostIts.length} post-its Working Backwards générés\n`);

    // Validation et correction des données
    const correctedData = validateAndFixData(customerReferences, packagedOfferings, apnDesignations);
    customerReferences = correctedData.customerReferences;
    packagedOfferings = correctedData.packagedOfferings;
    apnDesignations = correctedData.apnDesignations;

    // Validation finale
    console.log('');
    const isValid = validateDataIntegrity(customerReferences, packagedOfferings, apnDesignations);

    if (!isValid) {
      console.error('❌ Les données ne sont pas cohérentes après correction. Arrêt du script.');
      process.exit(1);
    }

    // Insertion dans DynamoDB dans l'ordre des dépendances
    if (!isDryRun) {
      console.log('\n💾 Insertion dans DynamoDB dans l\'ordre des dépendances...');

      try {
        // VAGUE 0 : entreprise (pré-requis)
        console.log('   🏢 Insertion vague 0 (entreprise)...');
        await batchInsert(TABLES.ENTERPRISE, [enterprise]);

        // PREMIÈRE VAGUE : données de base
        console.log('   📊 Insertion première vague...');
        await batchInsert(TABLES.CUSTOMER_REFERENCES, customerReferences);
        await batchInsert(TABLES.PACKAGED_OFFERINGS, packagedOfferings);
        await batchInsert(TABLES.APN_DESIGNATIONS, apnDesignations);

        // DEUXIÈME VAGUE : business plans
        console.log('   📋 Insertion deuxième vague...');
        await batchInsert(TABLES.BUSINESS_PLANS, businessPlans);

        // TROISIÈME VAGUE : contenus dépendants des BP
        console.log('   🔄 Insertion troisième vague...');
        await batchInsert(TABLES.SWOT_ITEMS, swotItems);
        await batchInsert(TABLES.SOLUTION_MATRIX, solutionMatrices);
        await batchInsert(TABLES.NARRATIVES, narratives);

        // QUATRIÈME VAGUE : CVP
        console.log('   🎯 Insertion quatrième vague...');
        await batchInsert(TABLES.CVP, cvps);
        await batchInsert(TABLES.WORKING_BACKWARDS_ANALYSIS, workingBackwardsAnalyses);
        await batchInsert(TABLES.WORKING_BACKWARDS_POSTITS, workingBackwardsPostIts);
      } catch (error: any) {
        if (error.message?.includes('credentials') || error.message?.includes('mwinit')) {
          console.log('\n⚠️  Problème d\'authentification AWS détecté.');
          console.log('   Pour insérer les données en base, authentifiez-vous d\'abord :');
          console.log('   mwinit -o');
          console.log('\n   Les données ont été générées avec succès mais pas insérées.');
        } else {
          throw error;
        }
      }
    } else {
      console.log('\n🔍 Mode test - Insertion en base ignorée');
    }

    console.log('\n🎉 Génération terminée avec succès !');
    console.log('\n📈 Résumé:');
    console.log(`   • 1 entreprise de démonstration (${enterprise.name})`);
    console.log(`   • ${customerReferences.length} références clients`);
    console.log(`   • ${packagedOfferings.length} package offerings`);
    console.log(`   • ${apnDesignations.length} APN designations`);
    console.log(`   • ${solutionMatrices.length} matrices de solution`);
    console.log(`   • ${cvps.length} CVP (Customer Value Propositions)`);
    console.log(`   • ${workingBackwardsAnalyses.length} analyses Working Backwards`);
    console.log(`   • ${workingBackwardsPostIts.length} post-its Working Backwards`);
    console.log(`   • ${businessPlans.length} Business Plans`);
    console.log(`   • ${swotItems.length} éléments SWOT`);
    console.log(`   • ${narratives.length} narratives (génération automatique désactivée)`);

    console.log('\n🔗 Relations créées:');
    console.log(`   • Package offerings → Customer references: ${packagedOfferings.reduce((sum, po) => sum + po.customerReferenceIds.length, 0)} liens`);
    console.log(`   • APN designations → Customer references: ${apnDesignations.reduce((sum, apn) => sum + apn.customerReferenceIds.length, 0)} liens`);
    console.log(`   • APN designations → Package offerings: ${apnDesignations.filter(apn => apn.packagedOfferingId).length} liens`);
    console.log(`   • CVP → Package offerings: ${cvps.filter(cvp => cvp.packagedOfferingId).length} liens`);
    console.log(`   • Working Backwards analyses → CVP: ${workingBackwardsAnalyses.length} liens`);
    console.log(`   • SWOT items → Business Plans: ${swotItems.length} liens`);
    console.log(`   • Narratives → Business Plans: ${narratives.length} liens (génération désactivée)`);
    console.log(`   • Solution Matrices → Business Plans: ${solutionMatrices.filter(matrix => matrix.businessPlanId).length} liens`);

    // Statistiques des Working Backwards
    const totalConnections = workingBackwardsPostIts.reduce((sum, postIt) =>
      sum + (postIt.connectionsRight?.length || 0) + (postIt.connectionsLeft?.length || 0), 0);
    const postItsByQuestion = workingBackwardsPostIts.reduce((acc, postIt) => {
      acc[postIt.question] = (acc[postIt.question] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log('\n📝 Working Backwards détails:');
    console.log(`   • Post-its par question: Customer(${postItsByQuestion.customer || 0}), Problem(${postItsByQuestion.problem || 0}), Big Idea(${postItsByQuestion.big_idea || 0}), Validation(${postItsByQuestion.validation || 0}), Experience(${postItsByQuestion.experience || 0})`);
    console.log(`   • Connexions entre post-its: ${totalConnections / 2} connexions bidirectionnelles`);

    // Statistiques des matrices
    const totalMatrixCells = solutionMatrices.reduce((sum, matrix) =>
      sum + (matrix.verticals.length * matrix.horizontals.length), 0);
    const cellsWithCustomText = solutionMatrices.reduce((sum, matrix) =>
      sum + matrix.cells.flat().filter(cell => cell.content.customText).length, 0);
    const cellsWithLinkedReferences = solutionMatrices.reduce((sum, matrix) =>
      sum + matrix.cells.flat().filter(cell => cell.content.linkedReferences.length > 0).length, 0);
    const cellsWithLinkedOfferings = solutionMatrices.reduce((sum, matrix) =>
      sum + matrix.cells.flat().filter(cell => cell.content.linkedOfferings.length > 0).length, 0);

    console.log(`   • Matrices → Cellules totales: ${totalMatrixCells}`);
    console.log(`   • Matrices → Cellules avec texte personnalisé: ${cellsWithCustomText}`);
    console.log(`   • Matrices → Cellules avec références clients: ${cellsWithLinkedReferences}`);
    console.log(`   • Matrices → Cellules avec offres packagées: ${cellsWithLinkedOfferings}`);

    // Statistiques des roadmaps
    const matricesWithRoadmaps = solutionMatrices.filter(matrix => matrix.roadmap).length;
    const totalWorkstreams = solutionMatrices.reduce((sum, matrix) =>
      sum + (matrix.roadmap?.workstreams.length || 0), 0);
    const totalActivities = solutionMatrices.reduce((sum, matrix) =>
      sum + (matrix.roadmap?.workstreams.reduce((wsSum, ws) => wsSum + ws.activities.length, 0) || 0), 0);
    const totalMilestones = solutionMatrices.reduce((sum, matrix) =>
      sum + (matrix.roadmap?.workstreams.reduce((wsSum, ws) => wsSum + ws.milestones.length, 0) || 0), 0);

    console.log(`   • Matrices → Roadmaps générées: ${matricesWithRoadmaps}`);
    console.log(`   • Roadmaps → Chantiers totaux: ${totalWorkstreams}`);
    console.log(`   • Roadmaps → Activités totales: ${totalActivities}`);
    console.log(`   • Roadmaps → Jalons totaux: ${totalMilestones}`);

    // Statistiques des Business Plans et SWOT
    const swotByCategory = swotItems.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const businessPlansWithSwot = businessPlans.filter(bp =>
      swotItems.some(item => item.businessPlanId === bp.id)
    ).length;

    const businessPlansWithNarratives = businessPlans.filter(bp =>
      narratives.some(narrative => narrative.businessPlanId === bp.id)
    ).length;

    console.log(`   • Business Plans → Avec analyse SWOT: ${businessPlansWithSwot}/${businessPlans.length}`);
    console.log(`   • Business Plans → Avec narrative: ${businessPlansWithNarratives}/${businessPlans.length} (génération désactivée)`);
    console.log(`   • SWOT → Forces: ${swotByCategory.strengths || 0}, Faiblesses: ${swotByCategory.weaknesses || 0}, Opportunités: ${swotByCategory.opportunities || 0}, Menaces: ${swotByCategory.threats || 0}`);
    if (narratives.length > 0) {
      console.log(`   • Narratives → Longueur moyenne: ${Math.round(narratives.reduce((sum, n) => sum + n.content.length, 0) / narratives.length)} caractères`);
    } else {
      console.log(`   • Narratives → Aucune narrative générée automatiquement`);
    }

    console.log('\n✅ Toutes les données sont garanties cohérentes !');

    console.log('\n💡 INFORMATIONS IMPORTANTES:');
    console.log('   • Si des tables ont été ignorées, déployez l\'infrastructure : npm run deploy');
    console.log('   • Pour vérifier l\'état des tables : npm run check-tables-status');
    console.log('   • Pour valider l\'ordre des dépendances : npm run validate-demo-dependencies');

  } catch (error) {
    console.error('❌ Erreur lors de la génération:', error);
    process.exit(1);
  }
}

// Exécution du script
if (require.main === module) {
  main().catch(console.error);
}