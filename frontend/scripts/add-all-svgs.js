#!/usr/bin/env node

/**
 * Script pour ajouter automatiquement TOUTES les icônes SVG inline trouvées au composant Icon
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SVGAdder {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.iconComponentPath = path.join(this.srcDir, 'lib/components/ui/Icon.svelte');
    this.svgMap = new Map();
    this.existingIcons = new Map();
  }

  async run() {
    console.log('🚀 Ajout automatique de TOUTES les icônes SVG inline...\n');
    
    try {
      await this.loadExistingIcons();
      await this.scanAllSVGs();
      await this.addAllIconsToComponent();
      await this.generateUpdatedDocs();
      
      console.log('\n✅ Toutes les icônes ont été ajoutées avec succès !');
      this.printSummary();
      
    } catch (error) {
      console.error('❌ Erreur :', error);
      process.exit(1);
    }
  }

  async loadExistingIcons() {
    console.log('📖 Chargement des icônes existantes...');
    
    const content = fs.readFileSync(this.iconComponentPath, 'utf8');
    const iconPathsMatch = content.match(/const iconPaths: Record<string, string> = \{([\s\S]*?)\};/);
    
    if (iconPathsMatch) {
      const iconPathsContent = iconPathsMatch[1];
      const iconMatches = iconPathsContent.matchAll(/["']([^"']+)["']:\s*["'](.*?)["'],?/g);
      
      for (const match of iconMatches) {
        const [, name, pathData] = match;
        this.existingIcons.set(name, pathData);
      }
    }
    
    console.log(`   Trouvé ${this.existingIcons.size} icônes existantes`);
  }

  async scanAllSVGs() {
    console.log('🔍 Scan de tous les SVG inline...');
    
    const svelteFiles = this.findSvelteFiles(this.srcDir);
    let totalFound = 0;
    
    for (const filePath of svelteFiles) {
      const relativePath = path.relative(this.srcDir, filePath);
      
      // Ignorer le composant Icon lui-même
      if (relativePath.includes('Icon.svelte')) continue;
      
      const content = fs.readFileSync(filePath, 'utf8');
      const svgRegex = /<svg[^>]*>([\s\S]*?)<\/svg>/g;
      let match;
      
      while ((match = svgRegex.exec(content)) !== null) {
        const fullSvg = match[0];
        const svgContent = match[1];
        
        const pathData = this.extractPathData(svgContent);
        if (pathData) {
          const iconName = this.generateUniqueIconName(fullSvg, pathData, relativePath);
          
          if (!this.svgMap.has(iconName) && !this.existingIcons.has(iconName)) {
            this.svgMap.set(iconName, {
              pathData,
              source: relativePath,
              fullSvg: fullSvg.substring(0, 100) + '...'
            });
            totalFound++;
          }
        }
      }
    }
    
    console.log(`   Trouvé ${totalFound} nouvelles icônes à ajouter`);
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

  extractPathData(svgContent) {
    const pathMatches = svgContent.matchAll(/<path[^>]*d=["']([^"']+)["'][^>]*>/g);
    const paths = [];
    
    for (const match of pathMatches) {
      paths.push(match[1]);
    }
    
    return paths.length > 0 ? paths.join(' ') : null;
  }

  generateUniqueIconName(fullSvg, pathData, filePath) {
    // Créer un hash unique basé sur le path data
    const hash = crypto.createHash('md5').update(pathData).digest('hex').substring(0, 8);
    
    // Analyser le contenu pour deviner le nom
    let baseName = this.guessIconName(fullSvg, pathData, filePath);
    
    // Si on n'arrive pas à deviner, utiliser le hash
    if (baseName === 'unknown') {
      baseName = `svg-${hash}`;
    }
    
    // S'assurer que le nom est unique
    let finalName = baseName;
    let counter = 1;
    
    while (this.existingIcons.has(finalName) || this.svgMap.has(finalName)) {
      finalName = `${baseName}-${counter}`;
      counter++;
    }
    
    return finalName;
  }

  guessIconName(fullSvg, pathData, filePath) {
    // Patterns de path data reconnaissables
    const patterns = {
      'warning-triangle': 'M12 9v2m0 4h.01m-6.938 4h13.856',
      'check-circle': 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0',
      'x-circle': 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0',
      'chevron-left': 'M15 19l-7-7 7-7',
      'chevron-right': 'M9 5l7 7-7 7',
      'pencil-edit': 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414',
      'trash-delete': 'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862',
      'document-not-found': 'M9.172 16.172a4 4 0 015.656 0M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5',
      'plus-add': 'M12 4v16m8-8H4',
      'sign-out': 'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6',
      'folder-open': 'M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5',
      'download-document': 'M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5',
      'error-circle': 'M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293'
    };
    
    // Chercher des correspondances partielles
    for (const [name, pattern] of Object.entries(patterns)) {
      if (pathData.includes(pattern.substring(0, 20))) {
        return name;
      }
    }
    
    // Analyser le nom du fichier
    const fileName = path.basename(filePath, '.svelte').toLowerCase();
    const dirName = path.dirname(filePath).split(path.sep).pop().toLowerCase();
    
    if (fileName.includes('error') || dirName.includes('error')) return 'error-icon';
    if (fileName.includes('success') || dirName.includes('success')) return 'success-icon';
    if (fileName.includes('warning') || dirName.includes('warning')) return 'warning-icon';
    if (fileName.includes('auth') || dirName.includes('auth')) return 'auth-icon';
    if (fileName.includes('narrative') || dirName.includes('narrative')) return 'narrative-icon';
    if (fileName.includes('sidebar') || dirName.includes('sidebar')) return 'sidebar-icon';
    if (fileName.includes('header') || dirName.includes('header')) return 'header-icon';
    if (fileName.includes('dashboard') || dirName.includes('dashboard')) return 'dashboard-icon';
    if (fileName.includes('callback') || dirName.includes('callback')) return 'callback-icon';
    
    return 'unknown';
  }

  async addAllIconsToComponent() {
    if (this.svgMap.size === 0) {
      console.log('⏭️  Aucune nouvelle icône à ajouter');
      return;
    }
    
    console.log(`📝 Ajout de ${this.svgMap.size} nouvelles icônes au composant Icon...`);
    
    let content = fs.readFileSync(this.iconComponentPath, 'utf8');
    
    // Trouver la section iconPaths
    const iconPathsMatch = content.match(/(const iconPaths: Record<string, string> = \{)([\s\S]*?)(\};)/);
    if (!iconPathsMatch) {
      throw new Error('Section iconPaths non trouvée dans le composant Icon');
    }
    
    const [fullMatch, start, existingPaths, end] = iconPathsMatch;
    
    // Construire les nouvelles entrées
    let newEntries = '\n    // Icônes ajoutées automatiquement le ' + new Date().toLocaleDateString('fr-FR') + '\n';
    
    // Trier les icônes par nom pour une meilleure organisation
    const sortedIcons = Array.from(this.svgMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    
    for (const [iconName, iconData] of sortedIcons) {
      newEntries += `    "${iconName}": "${iconData.pathData}",\n`;
    }
    
    // Remplacer la section
    const newIconPaths = start + existingPaths + newEntries + end;
    content = content.replace(fullMatch, newIconPaths);
    
    // Sauvegarder
    fs.writeFileSync(this.iconComponentPath, content, 'utf8');
    console.log(`   ✅ ${this.svgMap.size} icônes ajoutées avec succès`);
  }

  async generateUpdatedDocs() {
    console.log('📄 Génération de la documentation mise à jour...');
    
    // Utiliser le script de génération de docs existant
    const { execSync } = await import('child_process');
    try {
      execSync('npm run svg:docs', { cwd: path.join(__dirname, '..'), stdio: 'inherit' });
    } catch (error) {
      console.log('   ⚠️  Erreur lors de la génération de la documentation, mais les icônes ont été ajoutées');
    }
  }

  printSummary() {
    console.log('\n📊 Résumé :');
    console.log(`   • ${this.existingIcons.size} icônes existantes`);
    console.log(`   • ${this.svgMap.size} nouvelles icônes ajoutées`);
    console.log(`   • ${this.existingIcons.size + this.svgMap.size} icônes au total`);
    
    if (this.svgMap.size > 0) {
      console.log('\n🎨 Nouvelles icônes ajoutées :');
      for (const [iconName, iconData] of this.svgMap) {
        console.log(`   • ${iconName} (depuis ${iconData.source})`);
      }
      
      console.log('\n💡 Prochaines étapes :');
      console.log('   1. Vérifiez le composant Icon.svelte');
      console.log('   2. Remplacez manuellement les SVG inline par <Icon name="..." />');
      console.log('   3. Consultez docs/icons-reference.html pour voir toutes les icônes');
    }
  }
}

// Exécution du script
const adder = new SVGAdder();
adder.run().catch(console.error);