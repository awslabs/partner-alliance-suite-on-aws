#!/usr/bin/env node

/**
 * Script de vérification du mapping Bootstrap Icons
 * Vérifie que toutes les icônes mappées existent dans Bootstrap Icons
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class BootstrapIconsVerifier {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.iconComponentPath = path.join(this.srcDir, 'lib/components/ui/Icon.svelte');
    this.iconMapping = new Map();
    this.usedIcons = new Set();
    this.missingIcons = new Set();
    
    // Liste des icônes Bootstrap Icons disponibles (version 1.11.3)
    this.availableBootstrapIcons = new Set([
      // Navigation
      'arrow-left', 'arrow-right', 'arrow-up', 'arrow-down',
      'chevron-left', 'chevron-right', 'chevron-up', 'chevron-down',
      'arrow-clockwise', 'arrow-counterclockwise',
      
      // Actions
      'plus', 'plus-lg', 'plus-circle', 'plus-square',
      'dash', 'dash-circle', 'dash-square',
      'x', 'x-lg', 'x-circle', 'x-square',
      'check', 'check-circle', 'check-circle-fill', 'check-square',
      'pencil', 'trash', 'eye', 'eye-slash',
      
      // Files & Documents
      'file', 'file-text', 'file-arrow-down', 'file-arrow-up',
      'file-ppt', 'file-pdf', 'file-word', 'file-excel',
      'file-x', 'folder', 'folder-open',
      'download', 'upload', 'floppy',
      
      // Communication
      'envelope', 'telephone', 'chat', 'send',
      
      // People & Users
      'person', 'people', 'person-circle',
      
      // Business
      'building', 'box', 'archive',
      'patch-check', 'shield-lock',
      
      // Status & Alerts
      'info-circle', 'exclamation-triangle', 'exclamation-circle',
      'question-circle', 'lightbulb',
      
      // Layout & Grid
      'grid', 'grid-3x3', 'list', 'list-ul', 'list-ol',
      'table', 'hr',
      
      // Time
      'calendar', 'clock',
      
      // Charts
      'bar-chart', 'graph-up-arrow', 'star',
      
      // Tools
      'gear', 'bell', 'search', 'funnel',
      
      // Text Formatting
      'type-bold', 'type-italic', 'code', 'code-square',
      'quote', 'link',
      
      // Feedback
      'hand-thumbs-up', 'hand-thumbs-down',
      
      // Auth
      'box-arrow-in-right', 'box-arrow-right',
      
      // Et beaucoup d'autres...
      'house', 'share'
    ]);
  }

  /**
   * Extrait le mapping des icônes depuis le composant Icon.svelte
   */
  extractIconMapping() {
    console.log('📖 Extraction du mapping des icônes...');
    
    const content = fs.readFileSync(this.iconComponentPath, 'utf8');
    
    // Regex pour extraire le mapping
    const mappingRegex = /const iconMapping[^{]*{([^}]*)}/s;
    const match = content.match(mappingRegex);
    
    if (!match) {
      console.error('❌ Impossible de trouver le mapping des icônes');
      return;
    }
    
    const mappingContent = match[1];
    
    // Extraire chaque ligne de mapping
    const lines = mappingContent.split('\n');
    let count = 0;
    
    for (const line of lines) {
      const lineMatch = line.match(/"([^"]+)":\s*"([^"]+)"/);
      if (lineMatch) {
        const [, originalName, bootstrapName] = lineMatch;
        this.iconMapping.set(originalName, bootstrapName);
        count++;
      }
    }
    
    console.log(`   ✅ ${count} mappings d'icônes extraits`);
  }

  /**
   * Trouve toutes les utilisations d'icônes dans le code
   */
  findIconUsages() {
    console.log('🔍 Recherche des utilisations d\'icônes...');
    
    const findUsages = (dir) => {
      const files = fs.readdirSync(dir);
      
      for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        
        if (stat.isDirectory()) {
          findUsages(filePath);
        } else if (file.endsWith('.svelte')) {
          const content = fs.readFileSync(filePath, 'utf8');
          
          // Chercher les utilisations d'Icon
          const iconRegex = /<Icon[^>]*name="([^"]+)"/g;
          let match;
          
          while ((match = iconRegex.exec(content)) !== null) {
            this.usedIcons.add(match[1]);
          }
        }
      }
    };
    
    findUsages(this.srcDir);
    console.log(`   ✅ ${this.usedIcons.size} icônes utilisées trouvées`);
  }

  /**
   * Vérifie que toutes les icônes mappées existent dans Bootstrap Icons
   */
  verifyBootstrapIcons() {
    console.log('🔍 Vérification des icônes Bootstrap...');
    
    let validCount = 0;
    let invalidCount = 0;
    
    for (const [originalName, bootstrapName] of this.iconMapping) {
      if (this.availableBootstrapIcons.has(bootstrapName)) {
        validCount++;
      } else {
        this.missingIcons.add(bootstrapName);
        invalidCount++;
        console.log(`   ⚠️  "${originalName}" → "${bootstrapName}" (icône Bootstrap non trouvée)`);
      }
    }
    
    console.log(`   ✅ ${validCount} icônes valides`);
    if (invalidCount > 0) {
      console.log(`   ❌ ${invalidCount} icônes invalides`);
    }
  }

  /**
   * Vérifie les icônes utilisées mais non mappées
   */
  verifyUsedIcons() {
    console.log('🔍 Vérification des icônes utilisées...');
    
    let mappedCount = 0;
    let unmappedCount = 0;
    const unmappedIcons = new Set();
    
    for (const iconName of this.usedIcons) {
      if (this.iconMapping.has(iconName)) {
        mappedCount++;
      } else if (this.availableBootstrapIcons.has(iconName)) {
        mappedCount++; // Icône Bootstrap utilisée directement
      } else {
        unmappedIcons.add(iconName);
        unmappedCount++;
        console.log(`   ⚠️  Icône utilisée non mappée: "${iconName}"`);
      }
    }
    
    console.log(`   ✅ ${mappedCount} icônes utilisées correctement mappées`);
    if (unmappedCount > 0) {
      console.log(`   ❌ ${unmappedCount} icônes utilisées non mappées`);
    }
    
    return unmappedIcons;
  }

  /**
   * Génère des suggestions pour les icônes manquantes
   */
  generateSuggestions(unmappedIcons) {
    if (unmappedIcons.size === 0) return;
    
    console.log('\n💡 Suggestions de mapping pour les icônes manquantes:');
    
    for (const iconName of unmappedIcons) {
      // Suggestions basées sur le nom
      const suggestions = [];
      
      if (iconName.includes('warning') || iconName.includes('alert')) {
        suggestions.push('exclamation-triangle', 'exclamation-circle');
      }
      if (iconName.includes('error')) {
        suggestions.push('x-circle', 'exclamation-triangle');
      }
      if (iconName.includes('info')) {
        suggestions.push('info-circle');
      }
      if (iconName.includes('check')) {
        suggestions.push('check', 'check-circle');
      }
      if (iconName.includes('edit')) {
        suggestions.push('pencil');
      }
      if (iconName.includes('delete') || iconName.includes('remove')) {
        suggestions.push('trash', 'x');
      }
      
      if (suggestions.length > 0) {
        console.log(`   "${iconName}" → Suggestions: ${suggestions.join(', ')}`);
      } else {
        console.log(`   "${iconName}" → Vérifier manuellement sur https://icons.getbootstrap.com/`);
      }
    }
  }

  /**
   * Génère un rapport complet
   */
  generateReport() {
    console.log('\n📊 Rapport de Vérification Bootstrap Icons');
    console.log('=' .repeat(50));
    
    console.log(`📈 Statistiques:`);
    console.log(`   • ${this.iconMapping.size} mappings définis`);
    console.log(`   • ${this.usedIcons.size} icônes utilisées dans le code`);
    console.log(`   • ${this.missingIcons.size} icônes Bootstrap manquantes`);
    
    if (this.missingIcons.size === 0) {
      console.log('\n✅ Toutes les icônes mappées existent dans Bootstrap Icons !');
    } else {
      console.log('\n⚠️  Icônes Bootstrap manquantes à corriger:');
      for (const icon of this.missingIcons) {
        console.log(`   • ${icon}`);
      }
    }
    
    console.log('\n🔗 Ressources:');
    console.log('   • Bootstrap Icons: https://icons.getbootstrap.com/');
    console.log('   • Documentation: https://getbootstrap.com/docs/5.3/extend/icons/');
  }

  /**
   * Exécute la vérification complète
   */
  async run() {
    console.log('🚀 Vérification du système Bootstrap Icons\n');
    
    try {
      this.extractIconMapping();
      this.findIconUsages();
      this.verifyBootstrapIcons();
      const unmappedIcons = this.verifyUsedIcons();
      this.generateSuggestions(unmappedIcons);
      this.generateReport();
      
      console.log('\n✅ Vérification terminée !');
      
    } catch (error) {
      console.error('❌ Erreur lors de la vérification:', error.message);
      process.exit(1);
    }
  }
}

// Exécution du script
const verifier = new BootstrapIconsVerifier();
verifier.run();