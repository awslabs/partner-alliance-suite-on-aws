#!/usr/bin/env node

/**
 * Script pour supprimer automatiquement les icônes inutilisées
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class UnusedIconCleaner {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.iconComponentPath = path.join(this.srcDir, 'lib/components/ui/Icon.svelte');
    this.reportPath = path.join(__dirname, '../.generated/icon-usage-report.json');
    this.unusedIcons = [];
    this.dryRun = false;
  }

  async run(options = {}) {
    this.dryRun = options.dryRun || false;
    
    console.log(`🧹 ${this.dryRun ? 'Simulation de' : ''} Nettoyage des icônes inutilisées...\n`);
    
    try {
      await this.loadUnusedIcons();
      
      if (this.unusedIcons.length === 0) {
        console.log('✅ Aucune icône inutilisée trouvée ! Le système est déjà optimisé.');
        return;
      }
      
      await this.confirmCleaning();
      await this.removeUnusedIcons();
      await this.updateDocumentation();
      
      console.log(`\n✅ Nettoyage ${this.dryRun ? 'simulé' : 'terminé'} avec succès !`);
      this.printSummary();
      
    } catch (error) {
      console.error('❌ Erreur lors du nettoyage :', error);
      process.exit(1);
    }
  }

  async loadUnusedIcons() {
    console.log('📖 Chargement du rapport d\'utilisation...');
    
    if (!fs.existsSync(this.reportPath)) {
      console.log('⚠️  Rapport d\'utilisation non trouvé. Génération en cours...');
      
      // Exécuter le script de vérification d'usage
      const { execSync } = await import('child_process');
      try {
        execSync('npm run svg:check-usage', { cwd: path.join(__dirname, '..'), stdio: 'inherit' });
      } catch (error) {
        throw new Error('Impossible de générer le rapport d\'utilisation');
      }
    }
    
    const reportContent = fs.readFileSync(this.reportPath, 'utf8');
    const report = JSON.parse(reportContent);
    
    this.unusedIcons = report.unusedIcons || [];
    
    console.log(`   Trouvé ${this.unusedIcons.length} icônes inutilisées`);
    
    if (this.unusedIcons.length > 0) {
      console.log('\n📋 Icônes inutilisées :');
      for (const iconName of this.unusedIcons) {
        console.log(`   • ${iconName}`);
      }
    }
  }

  async confirmCleaning() {
    if (this.dryRun) {
      console.log('\n🔍 Mode simulation activé - aucune modification ne sera effectuée');
      return;
    }
    
    console.log(`\n⚠️  Vous êtes sur le point de supprimer ${this.unusedIcons.length} icônes inutilisées.`);
    console.log('Cette action est irréversible !');
    
    // En mode automatique, on continue sans confirmation
    // En mode interactif, on pourrait ajouter une confirmation
    console.log('🚀 Procédure de nettoyage...');
  }

  async removeUnusedIcons() {
    console.log(`\n${this.dryRun ? '🔍 Simulation de la' : '🗑️ '} suppression des icônes inutilisées...`);
    
    if (!fs.existsSync(this.iconComponentPath)) {
      throw new Error(`Composant Icon non trouvé : ${this.iconComponentPath}`);
    }
    
    let content = fs.readFileSync(this.iconComponentPath, 'utf8');
    const originalContent = content;
    
    // Trouver la section iconPaths
    const iconPathsMatch = content.match(/(const iconPaths: Record<string, string> = \{)([\s\S]*?)(\};)/);
    if (!iconPathsMatch) {
      throw new Error('Section iconPaths non trouvée dans le composant Icon');
    }
    
    const [fullMatch, start, iconPathsContent, end] = iconPathsMatch;
    
    // Supprimer les icônes inutilisées
    let newIconPathsContent = iconPathsContent;
    let removedCount = 0;
    
    for (const iconName of this.unusedIcons) {
      // Pattern pour matcher l'icône avec ses commentaires éventuels
      const iconPattern = new RegExp(
        `\\s*(?://.*?\\n\\s*)?["']${iconName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']:\\s*["'][^"']*["'],?\\n?`,
        'g'
      );
      
      const beforeRemoval = newIconPathsContent;
      newIconPathsContent = newIconPathsContent.replace(iconPattern, '');
      
      if (beforeRemoval !== newIconPathsContent) {
        removedCount++;
        console.log(`   ${this.dryRun ? '🔍' : '✓'} ${iconName}`);
      }
    }
    
    // Nettoyer les lignes vides multiples
    newIconPathsContent = newIconPathsContent.replace(/\n\s*\n\s*\n/g, '\n\n');
    
    // Reconstruire le contenu
    const newContent = content.replace(fullMatch, start + newIconPathsContent + end);
    
    if (!this.dryRun && newContent !== originalContent) {
      // Sauvegarder le fichier
      fs.writeFileSync(this.iconComponentPath, newContent, 'utf8');
    }
    
    console.log(`\n   ${this.dryRun ? 'Simulerait la suppression de' : 'Supprimé'} ${removedCount} icônes`);
  }

  async updateDocumentation() {
    if (this.dryRun) {
      console.log('\n🔍 Simulation de la mise à jour de la documentation...');
      return;
    }
    
    console.log('\n📄 Mise à jour de la documentation...');
    
    // Régénérer la documentation
    const { execSync } = await import('child_process');
    try {
      execSync('npm run svg:docs', { cwd: path.join(__dirname, '..'), stdio: 'inherit' });
      console.log('   ✓ Documentation mise à jour');
    } catch (error) {
      console.log('   ⚠️  Erreur lors de la mise à jour de la documentation');
    }
  }

  printSummary() {
    console.log('\n📊 Résumé du nettoyage :');
    console.log(`   • ${this.unusedIcons.length} icônes ${this.dryRun ? 'identifiées pour suppression' : 'supprimées'}`);
    
    if (!this.dryRun) {
      console.log('   • Composant Icon mis à jour');
      console.log('   • Documentation régénérée');
    }
    
    console.log('\n💡 Recommandations :');
    
    if (this.dryRun) {
      console.log('   • Exécutez `npm run svg:clean-unused` pour effectuer le nettoyage');
    } else {
      console.log('   • Testez votre application pour vérifier que tout fonctionne');
      console.log('   • Exécutez `npm run svg:check-usage` pour vérifier le nouveau statut');
    }
    
    console.log('   • Commitez les changements après vérification');
  }
}

// Gestion des arguments de ligne de commande
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run') || args.includes('-d');

// Exécution du script
const cleaner = new UnusedIconCleaner();
cleaner.run({ dryRun }).catch(console.error);