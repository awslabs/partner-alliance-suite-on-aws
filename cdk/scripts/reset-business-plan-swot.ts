#!/usr/bin/env ts-node

/**
 * Script de réinitialisation complète des données Business Plans et SWOT
 * 
 * Ce script combine le nettoyage et la régénération des données Business Plans,
 * SWOT et narratives en une seule opération.
 * 
 * Usage: 
 * - Mode normal: npm run reset-business-plan-swot
 * - Mode test: npm run reset-business-plan-swot -- --dry-run
 * - Mode force: npm run reset-business-plan-swot -- --force
 */

import { execSync } from 'child_process';
import { randomUUID } from 'crypto';

// Utilitaires
function generateId(): string {
  try {
    return randomUUID();
  } catch {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      const v = c == 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}

/**
 * Exécute une commande et affiche la sortie en temps réel
 */
function executeCommand(command: string, description: string): void {
  console.log(`🔄 ${description}...`);
  try {
    execSync(command, { 
      stdio: 'inherit',
      cwd: process.cwd()
    });
    console.log(`✅ ${description} terminé avec succès\n`);
  } catch (error) {
    console.error(`❌ Erreur lors de ${description.toLowerCase()}:`, error);
    throw error;
  }
}

/**
 * Fonction de confirmation interactive
 */
async function confirmAction(): Promise<boolean> {
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  return new Promise((resolve) => {
    rl.question('⚠️  ATTENTION: Cette action va supprimer et régénérer toutes les données Business Plans et SWOT.\nÊtes-vous sûr de vouloir continuer ? (oui/non): ', (answer: string) => {
      rl.close();
      resolve(answer.toLowerCase() === 'oui' || answer.toLowerCase() === 'o' || answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y');
    });
  });
}

/**
 * Fonction principale
 */
async function main(): Promise<void> {
  const sessionId = generateId().substring(0, 8);
  console.log(`🚀 Démarrage de la réinitialisation Business Plans & SWOT [${sessionId}]\n`);
  
  const isDryRun = process.argv.includes('--dry-run');
  const isForce = process.argv.includes('--force');
  
  if (isDryRun) {
    console.log('🔍 Mode test activé - Aucune modification en base\n');
  }
  
  const startTime = Date.now();
  
  try {
    // Confirmation si pas en mode force ou dry-run
    if (!isForce && !isDryRun) {
      const confirmed = await confirmAction();
      if (!confirmed) {
        console.log('❌ Opération annulée par l\'utilisateur.');
        process.exit(0);
      }
      console.log('');
    }
    
    if (!isDryRun) {
      // Étape 1: Nettoyage des tables existantes
      console.log('📋 ÉTAPE 1/2: Nettoyage des données existantes');
      console.log('=' .repeat(50));
      
      const cleanCommand = isForce 
        ? 'npx ts-node scripts/clean-tables-content.ts --business-plan-only --force'
        : 'npx ts-node scripts/clean-tables-content.ts --business-plan-only --force'; // Force pour éviter double confirmation
      
      executeCommand(cleanCommand, 'Nettoyage des tables Business Plans, SWOT et Narratives');
    }
    
    // Étape 2: Génération des nouvelles données
    console.log('📋 ÉTAPE 2/2: Génération des nouvelles données');
    console.log('=' .repeat(50));
    
    const generateCommand = isDryRun
      ? 'npx ts-node scripts/generate-business-plan-swot-only.ts --dry-run'
      : 'npx ts-node scripts/generate-business-plan-swot-only.ts';
    
    executeCommand(generateCommand, 'Génération des nouvelles données Business Plans et SWOT');
    
    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);
    
    console.log('🎉 Réinitialisation terminée avec succès !');
    console.log(`⏱️  Durée totale: ${duration} secondes`);
    console.log(`🔖 Session: ${sessionId}`);
    
    if (isDryRun) {
      console.log('\n💡 Pour exécuter réellement les modifications, relancez sans --dry-run');
    } else {
      console.log('\n💡 Les nouvelles données sont maintenant disponibles dans l\'application');
    }
    
  } catch (error) {
    console.error('💥 Erreur lors de la réinitialisation:', error);
    process.exit(1);
  }
}

// Exécution du script
if (require.main === module) {
  main().catch(console.error);
}