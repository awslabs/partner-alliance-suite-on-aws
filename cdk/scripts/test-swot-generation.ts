#!/usr/bin/env ts-node

/**
 * Script de test pour vérifier la génération des données SWOT
 */

import { generateBusinessPlans } from './demo-generation/wave2-business-plans';
import { generateSwotItems } from './demo-generation/wave3-bp-dependent';

async function testSwotGeneration(): Promise<void> {
  console.log('🧪 Test de génération des données SWOT...\n');

  try {
    // Générer des business plans de test
    console.log('📋 Génération de 3 business plans de test...');
    const businessPlans = generateBusinessPlans(3);
    console.log(`   ✅ ${businessPlans.length} business plans générés`);
    
    businessPlans.forEach((bp, index) => {
      console.log(`   ${index + 1}. ${bp.title} (ID: ${bp.id})`);
    });

    // Générer les données SWOT
    console.log('\n🔄 Génération des données SWOT...');
    const swotItems = generateSwotItems(businessPlans);
    console.log(`   ✅ ${swotItems.length} éléments SWOT générés`);

    // Vérifier la cohérence des données
    console.log('\n🔍 Vérification de la cohérence...');
    
    // Vérifier que chaque SWOT est bien lié à un BP
    const swotByBp = swotItems.reduce((acc, item) => {
      if (!acc[item.businessPlanId]) acc[item.businessPlanId] = [];
      acc[item.businessPlanId].push(item);
      return acc;
    }, {} as Record<string, any[]>);

    let allValid = true;

    businessPlans.forEach(bp => {
      const bpSwots = swotByBp[bp.id] || [];
      console.log(`   📊 BP "${bp.title}": ${bpSwots.length} éléments SWOT`);
      
      if (bpSwots.length === 0) {
        console.log(`   ❌ Aucun élément SWOT pour le BP ${bp.id}`);
        allValid = false;
      } else {
        // Vérifier les catégories
        const categories = bpSwots.reduce((acc, item) => {
          acc[item.category] = (acc[item.category] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        console.log(`      - Forces: ${categories.strengths || 0}`);
        console.log(`      - Faiblesses: ${categories.weaknesses || 0}`);
        console.log(`      - Opportunités: ${categories.opportunities || 0}`);
        console.log(`      - Menaces: ${categories.threats || 0}`);

        // Vérifier que chaque élément a les champs requis
        bpSwots.forEach(item => {
          if (!item.title || !item.description || !item.actionPlan) {
            console.log(`   ❌ Élément SWOT incomplet: ${item.id}`);
            allValid = false;
          }
        });
      }
    });

    // Vérifier qu'il n'y a pas d'éléments SWOT orphelins
    const validBpIds = new Set(businessPlans.map(bp => bp.id));
    const orphanSwots = swotItems.filter(item => !validBpIds.has(item.businessPlanId));
    
    if (orphanSwots.length > 0) {
      console.log(`   ❌ ${orphanSwots.length} éléments SWOT orphelins détectés`);
      allValid = false;
    }

    console.log('\n📈 Résumé des données générées:');
    console.log(`   • Business Plans: ${businessPlans.length}`);
    console.log(`   • Éléments SWOT: ${swotItems.length}`);
    console.log(`   • Moyenne SWOT par BP: ${(swotItems.length / businessPlans.length).toFixed(1)}`);

    const categoryStats = swotItems.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log('\n📊 Répartition par catégorie:');
    console.log(`   • Forces: ${categoryStats.strengths || 0}`);
    console.log(`   • Faiblesses: ${categoryStats.weaknesses || 0}`);
    console.log(`   • Opportunités: ${categoryStats.opportunities || 0}`);
    console.log(`   • Menaces: ${categoryStats.threats || 0}`);

    if (allValid) {
      console.log('\n✅ Toutes les données SWOT sont cohérentes !');
      
      // Afficher un exemple d'élément SWOT
      const exampleSwot = swotItems[0];
      console.log('\n📝 Exemple d\'élément SWOT généré:');
      console.log(`   Titre: ${exampleSwot.title}`);
      console.log(`   Catégorie: ${exampleSwot.category}`);
      console.log(`   Description: ${exampleSwot.description}`);
      console.log(`   Plan d'action: ${exampleSwot.actionPlan}`);
      console.log(`   Business Plan ID: ${exampleSwot.businessPlanId}`);
      
    } else {
      console.log('\n❌ Des problèmes de cohérence ont été détectés !');
      process.exit(1);
    }

  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
    process.exit(1);
  }
}

// Exécution du script
if (require.main === module) {
  testSwotGeneration().catch(console.error);
}