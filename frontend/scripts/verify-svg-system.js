#!/usr/bin/env node

/**
 * Script de vérification du système SVG
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SVGSystemVerifier {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.iconComponentPath = path.join(this.srcDir, 'lib/components/ui/Icon.svelte');
    this.docsPath = path.join(__dirname, '../docs/icons-reference.html');
    this.issues = [];
    this.stats = {
      totalIcons: 0,
      inlineRemaining: 0,
      filesWithIcons: 0,
      docsGenerated: false
    };
  }

  async run() {
    console.log('🔍 Vérification du système SVG...\n');
    
    try {
      await this.checkIconComponent();
      await this.checkInlineSVGs();
      await this.checkIconUsage();
      await this.checkDocumentation();
      
      this.printReport();
      
    } catch (error) {
      console.error('❌ Erreur lors de la vérification :', error);
      process.exit(1);
    }
  }

  async checkIconComponent() {
    console.log('📖 Vérification du composant Icon...');
    
    if (!fs.existsSync(this.iconComponentPath)) {
      this.issues.push('❌ Composant Icon.svelte non trouvé');
      return;
    }
    
    const content = fs.readFileSync(this.iconComponentPath, 'utf8');
    const iconPathsMatch = content.match(/const iconPaths: Record<string, string> = \{([\s\S]*?)\};/);
    
    if (iconPathsMatch) {
      const iconMatches = iconPathsMatch[1].matchAll(/["']([^"']+)["']:\s*["'](.*?)["'],?/g);
      this.stats.totalIcons = Array.from(iconMatches).length;
      console.log(`   ✓ ${this.stats.totalIcons} icônes trouvées dans le composant`);
    } else {
      this.issues.push('❌ Section iconPaths non trouvée dans Icon.svelte');
    }
  }

  async checkInlineSVGs() {
    console.log('🔍 Vérification des SVG inline restants...');
    
    const svelteFiles = this.findSvelteFiles(this.srcDir);
    let inlineCount = 0;
    
    for (const filePath of svelteFiles) {
      const relativePath = path.relative(this.srcDir, filePath);
      
      // Ignorer le composant Icon lui-même
      if (relativePath.includes('Icon.svelte')) continue;
      
      const content = fs.readFileSync(filePath, 'utf8');
      const svgMatches = content.match(/<svg[^>]*>[\s\S]*?<\/svg>/g);
      
      if (svgMatches) {
        inlineCount += svgMatches.length;
      }
    }
    
    this.stats.inlineRemaining = inlineCount;
    
    if (inlineCount <= 2) {
      console.log(`   ✓ ${inlineCount} SVG inline restants (acceptable)`);
    } else {
      console.log(`   ⚠️  ${inlineCount} SVG inline restants (plus que prévu)`);
      this.issues.push(`⚠️ ${inlineCount} SVG inline restants - considérez les centraliser`);
    }
  }

  async checkIconUsage() {
    console.log('🎯 Vérification de l\'utilisation des composants Icon...');
    
    const svelteFiles = this.findSvelteFiles(this.srcDir);
    let filesWithIcons = 0;
    let incorrectImports = 0;
    
    for (const filePath of svelteFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Vérifier les utilisations d'Icon
      if (content.includes('<Icon ')) {
        filesWithIcons++;
        
        // Vérifier l'import
        if (!content.includes('import Icon from') && !content.includes("import Icon from")) {
          const relativePath = path.relative(this.srcDir, filePath);
          this.issues.push(`❌ ${relativePath} utilise Icon sans import`);
        }
        
        // Vérifier les imports incorrects
        if (content.match(/import Icon from ['"'][^'"]*[^e]['"]/)) {
          incorrectImports++;
          const relativePath = path.relative(this.srcDir, filePath);
          this.issues.push(`❌ ${relativePath} a un import Icon incorrect (manque .svelte)`);
        }
      }
    }
    
    this.stats.filesWithIcons = filesWithIcons;
    console.log(`   ✓ ${filesWithIcons} fichiers utilisent le composant Icon`);
    
    if (incorrectImports > 0) {
      console.log(`   ❌ ${incorrectImports} imports Icon incorrects trouvés`);
    }
  }

  async checkDocumentation() {
    console.log('📄 Vérification de la documentation...');
    
    if (fs.existsSync(this.docsPath)) {
      const stats = fs.statSync(this.docsPath);
      const age = Date.now() - stats.mtime.getTime();
      const ageHours = age / (1000 * 60 * 60);
      
      this.stats.docsGenerated = true;
      console.log(`   ✓ Documentation générée (${ageHours < 1 ? 'récente' : Math.round(ageHours) + 'h'})`);
      
      // Vérifier le contenu
      const content = fs.readFileSync(this.docsPath, 'utf8');
      const iconCount = (content.match(/class="icon-card"/g) || []).length;
      
      if (iconCount !== this.stats.totalIcons) {
        this.issues.push(`⚠️ Documentation contient ${iconCount} icônes mais le composant en a ${this.stats.totalIcons}`);
      }
    } else {
      this.issues.push('❌ Documentation HTML non trouvée');
    }
  }

  findSvelteFiles(dir) {
    const files = [];
    
    const scan = (currentDir) => {
      const items = fs.readdirSync(currentDir);
      
      for (const item of items) {
        const fullPath = path.join(currentDir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          scan(fullPath);
        } else if (stat.isFile() && item.endsWith('.svelte')) {
          files.push(fullPath);
        }
      }
    };
    
    scan(dir);
    return files;
  }

  printReport() {
    console.log('\n📊 Rapport de Vérification du Système SVG');
    console.log('==========================================\n');
    
    // Statistiques
    console.log('📈 Statistiques :');
    console.log(`   • ${this.stats.totalIcons} icônes dans le composant Icon`);
    console.log(`   • ${this.stats.inlineRemaining} SVG inline restants`);
    console.log(`   • ${this.stats.filesWithIcons} fichiers utilisent le composant Icon`);
    console.log(`   • Documentation ${this.stats.docsGenerated ? '✓' : '❌'} générée`);
    
    // Issues
    if (this.issues.length > 0) {
      console.log('\n⚠️  Problèmes détectés :');
      for (const issue of this.issues) {
        console.log(`   ${issue}`);
      }
    } else {
      console.log('\n✅ Aucun problème détecté !');
    }
    
    // Recommandations
    console.log('\n💡 Recommandations :');
    
    if (this.stats.inlineRemaining > 2) {
      console.log('   • Exécutez `npm run svg:add-all` pour ajouter les SVG restants');
      console.log('   • Exécutez `npm run svg:replace` pour remplacer les SVG inline');
    }
    
    if (!this.stats.docsGenerated) {
      console.log('   • Exécutez `npm run svg:docs` pour générer la documentation');
    }
    
    if (this.issues.some(issue => issue.includes('import Icon incorrect'))) {
      console.log('   • Exécutez `npm run svg:fix-imports` pour corriger les imports');
    }
    
    console.log('   • Consultez docs/icons-reference.html pour voir toutes les icônes');
    console.log('   • Utilisez `npm run svg:find` pour détecter de nouveaux SVG inline');
    
    // Status final
    const hasErrors = this.issues.some(issue => issue.startsWith('❌'));
    const hasWarnings = this.issues.some(issue => issue.startsWith('⚠️'));
    
    console.log('\n' + '='.repeat(42));
    
    if (hasErrors) {
      console.log('🔴 Système SVG : Erreurs détectées');
      process.exit(1);
    } else if (hasWarnings) {
      console.log('🟡 Système SVG : Fonctionnel avec avertissements');
    } else {
      console.log('🟢 Système SVG : Parfaitement fonctionnel !');
    }
  }
}

// Exécution du script
const verifier = new SVGSystemVerifier();
verifier.run().catch(console.error);