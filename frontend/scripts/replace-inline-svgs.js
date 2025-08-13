#!/usr/bin/env node

/**
 * Script pour remplacer automatiquement tous les SVG inline par des composants Icon
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SVGReplacer {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.iconComponentPath = path.join(this.srcDir, 'lib/components/ui/Icon.svelte');
    this.iconMap = new Map(); // pathData -> iconName
    this.replacements = [];
  }

  async run() {
    console.log('🔄 Remplacement automatique des SVG inline par des composants Icon...\n');
    
    try {
      await this.loadIconMappings();
      await this.scanAndReplaceAllSVGs();
      
      console.log('\n✅ Remplacement terminé avec succès !');
      this.printSummary();
      
    } catch (error) {
      console.error('❌ Erreur :', error);
      process.exit(1);
    }
  }

  async loadIconMappings() {
    console.log('📖 Chargement des mappings d\'icônes...');
    
    const content = fs.readFileSync(this.iconComponentPath, 'utf8');
    const iconPathsMatch = content.match(/const iconPaths: Record<string, string> = \{([\s\S]*?)\};/);
    
    if (iconPathsMatch) {
      const iconPathsContent = iconPathsMatch[1];
      const iconMatches = iconPathsContent.matchAll(/["']([^"']+)["']:\s*["'](.*?)["'],?/g);
      
      for (const match of iconMatches) {
        const [, name, pathData] = match;
        this.iconMap.set(pathData, name);
      }
    }
    
    console.log(`   Chargé ${this.iconMap.size} mappings d'icônes`);
  }

  async scanAndReplaceAllSVGs() {
    console.log('🔍 Scan et remplacement des SVG inline...');
    
    const svelteFiles = this.findSvelteFiles(this.srcDir);
    let totalReplacements = 0;
    
    for (const filePath of svelteFiles) {
      const relativePath = path.relative(this.srcDir, filePath);
      
      // Ignorer le composant Icon lui-même
      if (relativePath.includes('Icon.svelte')) continue;
      
      const replacements = await this.replaceInFile(filePath);
      if (replacements > 0) {
        console.log(`   ✓ ${relativePath} (${replacements} remplacements)`);
        totalReplacements += replacements;
      }
    }
    
    console.log(`\n   Total : ${totalReplacements} SVG remplacés`);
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

  async replaceInFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;
    let replacements = 0;
    
    // Trouver tous les SVG dans le fichier
    const svgRegex = /<svg[^>]*>([\s\S]*?)<\/svg>/g;
    const svgsToReplace = [];
    let match;
    
    while ((match = svgRegex.exec(content)) !== null) {
      const fullSvg = match[0];
      const svgContent = match[1];
      const pathData = this.extractPathData(svgContent);
      
      if (pathData && this.iconMap.has(pathData)) {
        const iconName = this.iconMap.get(pathData);
        const iconComponent = this.createIconComponent(fullSvg, iconName);
        
        svgsToReplace.push({
          original: fullSvg,
          replacement: iconComponent,
          iconName
        });
      }
    }
    
    // Effectuer les remplacements
    for (const replacement of svgsToReplace) {
      content = content.replace(replacement.original, replacement.replacement);
      replacements++;
    }
    
    // Ajouter l'import du composant Icon si nécessaire et s'il y a eu des remplacements
    if (replacements > 0) {
      content = this.ensureIconImport(content, filePath);
      
      // Sauvegarder le fichier seulement s'il y a eu des changements
      if (content !== originalContent) {
        fs.writeFileSync(filePath, content, 'utf8');
      }
    }
    
    return replacements;
  }

  extractPathData(svgContent) {
    const pathMatches = svgContent.matchAll(/<path[^>]*d=["']([^"']+)["'][^>]*>/g);
    const paths = [];
    
    for (const match of pathMatches) {
      paths.push(match[1]);
    }
    
    return paths.length > 0 ? paths.join(' ') : null;
  }

  createIconComponent(originalSvg, iconName) {
    // Extraire les classes CSS du SVG original
    const classMatch = originalSvg.match(/class=["']([^"']+)["']/);
    const className = classMatch ? classMatch[1] : '';
    
    // Déterminer la taille basée sur les classes
    let size = 'md'; // taille par défaut
    
    if (className.includes('h-3 w-3') || className.includes('size-3')) {
      size = 'xs';
    } else if (className.includes('h-4 w-4') || className.includes('size-4')) {
      size = 'sm';
    } else if (className.includes('h-5 w-5') || className.includes('size-5')) {
      size = 'md';
    } else if (className.includes('h-6 w-6') || className.includes('size-6')) {
      size = 'lg';
    } else if (className.includes('h-8 w-8') || className.includes('size-8')) {
      size = 'xl';
    } else if (className.includes('h-12 w-12') || className.includes('size-12')) {
      size = '2xl';
    }
    
    // Construire le composant Icon
    let iconComponent = `<Icon name="${iconName}"`;
    
    if (size !== 'md') {
      iconComponent += ` size="${size}"`;
    }
    
    if (className) {
      iconComponent += ` className="${className}"`;
    }
    
    iconComponent += ' />';
    
    return iconComponent;
  }

  ensureIconImport(content, filePath) {
    // Vérifier si l'import existe déjà
    if (content.includes('import Icon from') || content.includes("import Icon from")) {
      return content;
    }
    
    // Calculer le chemin d'import relatif
    const importPath = this.getRelativeImportPath(filePath, this.iconComponentPath);
    const importStatement = `  import Icon from '${importPath}';`;
    
    // Trouver la section script et ajouter l'import
    const scriptMatch = content.match(/(<script[^>]*>)([\s\S]*?)(<\/script>)/);
    if (scriptMatch) {
      const [fullScript, openTag, scriptContent, closeTag] = scriptMatch;
      
      // Ajouter l'import après les autres imports ou au début du script
      let newScriptContent = scriptContent;
      
      // Chercher la dernière ligne d'import
      const importLines = scriptContent.match(/^\s*import\s+.*?;$/gm);
      if (importLines && importLines.length > 0) {
        // Ajouter après le dernier import
        const lastImport = importLines[importLines.length - 1];
        newScriptContent = scriptContent.replace(lastImport, lastImport + '\n' + importStatement);
      } else {
        // Ajouter au début du script
        newScriptContent = '\n' + importStatement + '\n' + scriptContent;
      }
      
      const newScript = openTag + newScriptContent + closeTag;
      content = content.replace(fullScript, newScript);
    } else {
      // Pas de section script, en créer une
      const scriptSection = `<script>\n${importStatement}\n</script>\n\n`;
      content = scriptSection + content;
    }
    
    return content;
  }

  getRelativeImportPath(fromFile, toFile) {
    const relativePath = path.relative(path.dirname(fromFile), toFile);
    return relativePath.replace(/\\/g, '/').replace(/\.svelte$/, '');
  }

  printSummary() {
    console.log('\n📊 Résumé du remplacement :');
    console.log(`   • ${this.iconMap.size} icônes disponibles`);
    console.log(`   • Tous les SVG inline correspondants ont été remplacés`);
    console.log(`   • Les imports Icon ont été ajoutés automatiquement`);
    
    console.log('\n💡 Vérifications recommandées :');
    console.log('   1. Testez votre application pour vérifier que tout fonctionne');
    console.log('   2. Vérifiez que les tailles et styles sont corrects');
    console.log('   3. Consultez docs/icons-reference.html pour voir toutes les icônes');
    console.log('   4. Commitez vos changements après vérification');
  }
}

// Exécution du script
const replacer = new SVGReplacer();
replacer.run().catch(console.error);