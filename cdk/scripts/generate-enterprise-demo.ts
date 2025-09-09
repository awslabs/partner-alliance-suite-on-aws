#!/usr/bin/env ts-node

/**
 * Script de génération de données de démonstration pour l'Entreprise
 * 
 * Ce script génère une entreprise de démonstration réaliste qui sera utilisée
 * comme contexte dans toutes les fonctionnalités de l'application.
 * 
 * Fonctionnalités :
 * - Génération d'une entreprise avec données cohérentes
 * - Validation des données générées
 * - Insertion en base de données
 * - Support du mode dry-run pour les tests
 * - Génération de variantes pour différents scénarios
 * 
 * Usage:
 *   npm run generate-enterprise-demo              # Génération standard
 *   npm run generate-enterprise-demo --dry-run    # Mode test (pas d'insertion)
 *   npm run generate-enterprise-demo --variant=1  # Utilise une variante spécifique
 *   npm run generate-enterprise-demo --stats      # Affiche les statistiques seulement
 */

import { TABLES } from './demo-generation/config';
import {
  generateDefaultDemoEnterprise,
  generateDemoEnterprise,
  generateEnterpriseVariants,
  validateDemoEnterprise,
  getDemoEnterpriseStats
} from './demo-generation/wave0-enterprise';
import { batchInsert } from './demo-generation/validation-utils';
import type { Enterprise } from '../src/shared/types';

// Fonction principale
async function main(): Promise<void> {
  console.log('🏢 Génération de données de démonstration Enterprise...\n');

  const isDryRun = process.argv.includes('--dry-run');
  const showStatsOnly = process.argv.includes('--stats');
  const variantArg = process.argv.find(arg => arg.startsWith('--variant='));
  const variantIndex = variantArg ? parseInt(variantArg.split('=')[1]) : undefined;

  if (isDryRun) {
    console.log('🔍 Mode test activé - Aucune insertion en base\n');
  }

  if (showStatsOnly) {
    console.log('📊 Affichage des statistiques des entreprises de démonstration...\n');
    displayEnterpriseStats();
    return;
  }

  try {
    let enterprise: Enterprise;

    // Génération selon les paramètres
    if (variantIndex !== undefined) {
      console.log(`🎯 Génération de la variante ${variantIndex}...`);
      const variants = generateEnterpriseVariants();
      if (variantIndex >= 0 && variantIndex < variants.length) {
        enterprise = variants[variantIndex];
        console.log(`   ✅ Variante ${variantIndex} sélectionnée\n`);
      } else {
        console.error(`❌ Variante ${variantIndex} invalide. Variantes disponibles: 0-${variants.length - 1}`);
        process.exit(1);
      }
    } else {
      console.log('🏗️  Génération de l\'entreprise par défaut...');
      enterprise = generateDefaultDemoEnterprise();
      console.log('   ✅ Entreprise par défaut générée\n');
    }

    // Validation
    console.log('🔍 Validation des données...');
    if (!validateDemoEnterprise(enterprise)) {
      console.error('❌ L\'entreprise générée n\'est pas valide. Arrêt du script.');
      process.exit(1);
    }
    console.log('   ✅ Données validées avec succès\n');

    // Affichage des détails
    displayEnterpriseDetails(enterprise);

    // Insertion en base
    if (!isDryRun) {
      console.log('\n💾 Insertion en base de données...');
      try {
        await batchInsert(TABLES.ENTERPRISE, [enterprise]);
        console.log('   ✅ Entreprise insérée avec succès');
      } catch (error: any) {
        if (error.message?.includes('credentials') || error.message?.includes('mwinit')) {
          console.log('\n⚠️  Problème d\'authentification AWS détecté.');
          console.log('   Pour insérer les données en base, authentifiez-vous d\'abord :');
          console.log('   mwinit -o');
          console.log('\n   L\'entreprise a été générée avec succès mais pas insérée.');
        } else {
          throw error;
        }
      }
    } else {
      console.log('\n🔍 Mode test - Insertion en base ignorée');
    }

    console.log('\n🎉 Génération terminée avec succès !');
    
    // Conseils d'utilisation
    console.log('\n💡 UTILISATION:');
    console.log('   • L\'entreprise est maintenant disponible dans l\'application');
    console.log('   • Elle sera utilisée comme contexte dans toutes les fonctionnalités');
    console.log('   • Pour régénérer avec une autre variante : --variant=1 ou --variant=2');
    console.log('   • Pour voir toutes les statistiques : --stats');

  } catch (error) {
    console.error('❌ Erreur lors de la génération:', error);
    process.exit(1);
  }
}

/**
 * Affiche les détails d'une entreprise
 */
function displayEnterpriseDetails(enterprise: Enterprise): void {
  console.log('📋 DÉTAILS DE L\'ENTREPRISE:');
  console.log(`   🏢 Nom: ${enterprise.name}`);
  console.log(`   📍 Secteur: ${enterprise.sector || 'Non spécifié'}`);
  console.log(`   📏 Taille: ${enterprise.size || 'Non spécifiée'}`);
  
  if (enterprise.revenue) {
    console.log(`   💰 Chiffre d'affaires: ${enterprise.revenue.toLocaleString('fr-FR')} ${enterprise.revenueCurrency || 'EUR'}`);
  }
  
  if (enterprise.employeeCount) {
    console.log(`   👥 Nombre d'employés: ${enterprise.employeeCount.toLocaleString('fr-FR')}`);
  }
  
  if (enterprise.headquarters) {
    console.log(`   🏛️  Siège social: ${enterprise.headquarters}`);
  }
  
  if (enterprise.website) {
    console.log(`   🌐 Site web: ${enterprise.website}`);
  }
  
  if (enterprise.description) {
    const shortDescription = enterprise.description.length > 150 
      ? enterprise.description.substring(0, 150) + '...'
      : enterprise.description;
    console.log(`   📝 Description: ${shortDescription}`);
  }
  
  if (enterprise.isAIGenerated) {
    console.log(`   🤖 Générée avec IA: Oui`);
    if (enterprise.aiGeneratedFields && enterprise.aiGeneratedFields.length > 0) {
      console.log(`   🎯 Champs IA: ${enterprise.aiGeneratedFields.join(', ')}`);
    }
  }
  
  console.log(`   📅 Créée le: ${new Date(enterprise.createdAt).toLocaleString('fr-FR')}`);
  console.log(`   🆔 ID: ${enterprise.id}`);
}

/**
 * Affiche les statistiques des entreprises de démonstration
 */
function displayEnterpriseStats(): void {
  const stats = getDemoEnterpriseStats();
  
  console.log('📊 STATISTIQUES DES ENTREPRISES DE DÉMONSTRATION:');
  console.log(`   📈 Total d'entreprises disponibles: ${stats.total}`);
  console.log('');
  
  console.log('   📍 Répartition par secteur:');
  Object.entries(stats.bySector).forEach(([sector, count]) => {
    console.log(`      • ${sector}: ${count}`);
  });
  console.log('');
  
  console.log('   📏 Répartition par taille:');
  Object.entries(stats.bySize).forEach(([size, count]) => {
    console.log(`      • ${size}: ${count}`);
  });
  console.log('');
  
  console.log('   💰 Métriques financières:');
  console.log(`      • CA total: ${stats.totalRevenue.toLocaleString('fr-FR')} EUR`);
  console.log(`      • CA moyen: ${Math.round(stats.totalRevenue / stats.total).toLocaleString('fr-FR')} EUR`);
  console.log('');
  
  console.log('   👥 Métriques RH:');
  console.log(`      • Employés total: ${stats.totalEmployees.toLocaleString('fr-FR')}`);
  console.log(`      • Employés moyen: ${Math.round(stats.totalEmployees / stats.total)} par entreprise`);
  console.log('');
  
  console.log('   🎯 Variantes disponibles:');
  console.log('      • Variante 0: Entreprise complète (par défaut)');
  console.log('      • Variante 1: Entreprise avec données IA');
  console.log('      • Variante 2: Entreprise minimale (nom seulement)');
  console.log('');
  
  console.log('   💡 Utilisation:');
  console.log('      • npm run generate-enterprise-demo                # Génération standard');
  console.log('      • npm run generate-enterprise-demo --variant=1    # Variante avec IA');
  console.log('      • npm run generate-enterprise-demo --dry-run      # Mode test');
}

// Exécution du script
if (require.main === module) {
  main().catch(console.error);
}