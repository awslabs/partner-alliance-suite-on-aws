#!/usr/bin/env node

/**
 * Script d'optimisation ultime du système SVG
 * Combine toutes les optimisations : consolidation + nettoyage + vérification
 */

import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class UltimateSVGOptimizer {
  constructor() {
    this.frontendDir = path.join(__dirname, '..');
  }

  async run(options = {}) {
    const { dryRun = false, skipConsolidation = false } = options;
    
    console.log(`🚀 Optimisation ultime du système SVG ${dryRun ? '(simulation)' : ''}...\n`);
    
    try {
      // Étape 1 : État initial
      console.log('📊 Étape 1/6 : Analyse initiale du système');
      await this.runCommand('npm run svg:check-usage');
      
      // Étape 2 : Consolidation des icônes similaires
      if (!skipConsolidation) {
        console.log('\n🔄 Étape 2/6 : Consolidation des icônes similaires');
        const consolidateCommand = dryRun ? 'npm run svg:consolidate-dry' : 'npm run svg:consolidate';
        await this.runCommand(consolidateCommand);
      } else {
        console.log('\n⏭️  Étape 2/6 : Consolidation ignorée');
      }
      
      // Étape 3 : Nouvelle analyse après consolidation
      console.log('\n📊 Étape 3/6 : Analyse après consolidation');
      await this.runCommand('npm run svg:check-usage');
      
      // Étape 4 : Nettoyage des icônes inutilisées
      console.log('\n🧹 Étape 4/6 : Nettoyage des icônes inutilisées');
      const cleanCommand = dryRun ? 'npm run svg:clean-unused-dry' : 'npm run svg:clean-unused';
      await this.runCommand(cleanCommand);
      
      // Étape 5 : Vérification finale du système
      console.log('\n🔍 Étape 5/6 : Vérification finale du système');
      await this.runCommand('npm run svg:verify');
      
      // Étape 6 : Analyse finale
      console.log('\n📊 Étape 6/6 : Analyse finale optimisée');
      await this.runCommand('npm run svg:check-usage');
      
      console.log(`\n🎉 Optimisation ultime ${dryRun ? 'simulée' : 'terminée'} avec succès !`);
      this.printRecommendations(dryRun);
      
    } catch (error) {
      console.error('\n❌ Erreur lors de l\'optimisation ultime :', error.message);
      process.exit(1);
    }
  }

  async runCommand(command) {
    try {
      execSync(command, { 
        cwd: this.frontendDir, 
        stdio: 'inherit',
        encoding: 'utf8'
      });
    } catch (error) {
      throw new Error(`Échec de la commande: ${command}`);
    }
  }

  printRecommendations(dryRun) {
    console.log('\n💡 Recommandations finales :');
    
    if (dryRun) {
      console.log('   • Exécutez `npm run svg:ultimate-optimize` pour effectuer l\'optimisation complète');
      console.log('   • Ou utilisez `npm run svg:ultimate-optimize --no-consolidate` pour ignorer la consolidation');
    } else {
      console.log('   • ✅ Système SVG entièrement optimisé !');
      console.log('   • Testez votre application pour vérifier que tout fonctionne');
      console.log('   • Commitez les changements après vérification');
    }
    
    console.log('   • Consultez docs/icons-reference.html pour voir le système optimisé');
    console.log('   • Exécutez `npm run svg:ultimate-optimize-dry` périodiquement pour maintenir l\'optimisation');
    
    console.log('\n🎯 Système SVG maintenant optimisé au maximum ! 🚀');
  }
}

// Gestion des arguments de ligne de commande
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run') || args.includes('-d');
const skipConsolidation = args.includes('--no-consolidate') || args.includes('--skip-consolidation');

// Exécution du script
const optimizer = new UltimateSVGOptimizer();
optimizer.run({ dryRun, skipConsolidation }).catch(console.error);