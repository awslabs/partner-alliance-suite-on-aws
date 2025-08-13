#!/usr/bin/env node

/**
 * Script pour identifier tous les SVG inline dans les fichiers Svelte
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SVGFinder {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.svgFindings = [];
  }

  async run() {
    console.log('🔍 Recherche des SVG inline dans les fichiers Svelte...\n');
    
    try {
      await this.scanSvelteFiles();
      this.displayResults();
    } catch (error) {
      console.error('❌ Erreur :', error);
      process.exit(1);
    }
  }

  async scanSvelteFiles() {
    const svelteFiles = this.findSvelteFiles(this.srcDir);
    console.log(`📁 Scan de ${svelteFiles.length} fichiers .svelte...\n`);
    
    for (const filePath of svelteFiles) {
      await this.scanFileForSVGs(filePath);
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

  async scanFileForSVGs(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    const relativePath = path.relative(this.srcDir, filePath);
    
    // Ignorer le composant Icon lui-même
    if (relativePath.includes('Icon.svelte')) {
      return;
    }
    
    // Regex pour capturer les SVG inline complets
    const svgRegex = /<svg[^>]*>([\s\S]*?)<\/svg>/g;
    let match;
    const lines = content.split('\n');
    
    while ((match = svgRegex.exec(content)) !== null) {
      const fullSvg = match[0];
      const svgContent = match[1];
      
      // Calculer le numéro de ligne
      const beforeMatch = content.substring(0, match.index);
      const lineNumber = beforeMatch.split('\n').length;
      
      // Extraire les informations importantes
      const attributes = this.extractSVGAttributes(fullSvg);
      const pathData = this.extractPathData(svgContent);
      const suggestedName = this.suggestIconName(fullSvg, pathData, relativePath);
      
      this.svgFindings.push({
        file: relativePath,
        lineNumber,
        fullSvg: fullSvg.length > 200 ? fullSvg.substring(0, 200) + '...' : fullSvg,
        attributes,
        pathData,
        suggestedName,
        context: this.getContext(lines, lineNumber - 1)
      });
    }
  }

  extractSVGAttributes(svgString) {
    const attributes = {};
    
    // Extraire les attributs importants
    const attrRegex = /(viewBox|class|fill|stroke|stroke-width|width|height)=["']([^"']+)["']/g;
    let match;
    
    while ((match = attrRegex.exec(svgString)) !== null) {
      attributes[match[1]] = match[2];
    }
    
    return attributes;
  }

  extractPathData(svgContent) {
    const pathMatches = svgContent.matchAll(/<path[^>]*d=["']([^"']+)["'][^>]*>/g);
    const paths = [];
    
    for (const match of pathMatches) {
      paths.push(match[1]);
    }
    
    return paths.length > 0 ? paths.join(' ') : null;
  }

  suggestIconName(fullSvg, pathData, filePath) {
    // Analyser le contexte pour suggérer un nom
    const fileName = path.basename(filePath, '.svelte').toLowerCase();
    
    // Patterns courants
    if (pathData && pathData.includes('M12 9v2m0 4h.01')) {
      return 'warning';
    } else if (pathData && pathData.includes('M9 12l2 2 4-4')) {
      return 'check-circle';
    } else if (pathData && pathData.includes('M10 14l2-2m0 0l2-2')) {
      return 'x-circle';
    } else if (pathData && pathData.includes('M15 19l-7-7 7-7')) {
      return 'chevron-left';
    } else if (pathData && pathData.includes('M9 5l7 7-7 7')) {
      return 'chevron-right';
    } else if (pathData && pathData.includes('M11 5H6a2 2 0 00-2 2v11')) {
      return 'edit';
    } else if (pathData && pathData.includes('M19 7l-.867 12.142')) {
      return 'trash';
    } else if (pathData && pathData.includes('M9.172 16.172a4 4 0 015.656 0')) {
      return 'document-not-found';
    }
    
    // Basé sur le nom du fichier
    if (fileName.includes('error')) return 'error-icon';
    if (fileName.includes('success')) return 'success-icon';
    if (fileName.includes('warning')) return 'warning-icon';
    if (fileName.includes('login')) return 'login-icon';
    if (fileName.includes('auth')) return 'auth-icon';
    
    return 'custom-icon';
  }

  getContext(lines, lineIndex) {
    const start = Math.max(0, lineIndex - 2);
    const end = Math.min(lines.length, lineIndex + 3);
    const contextLines = [];
    
    for (let i = start; i < end; i++) {
      const prefix = i === lineIndex ? '→ ' : '  ';
      const lineNum = (i + 1).toString().padStart(3, ' ');
      contextLines.push(`${prefix}${lineNum}: ${lines[i].trim()}`);
    }
    
    return contextLines.join('\n');
  }

  displayResults() {
    console.log(`\n📊 Résultats de l'analyse :`);
    console.log(`   • ${this.svgFindings.length} SVG inline trouvés`);
    
    if (this.svgFindings.length === 0) {
      console.log('\n✅ Aucun SVG inline trouvé ! Tous les SVG semblent déjà centralisés.');
      return;
    }
    
    console.log(`\n📋 Détails des SVG trouvés :\n`);
    
    // Grouper par fichier
    const byFile = new Map();
    for (const finding of this.svgFindings) {
      if (!byFile.has(finding.file)) {
        byFile.set(finding.file, []);
      }
      byFile.get(finding.file).push(finding);
    }
    
    for (const [file, findings] of byFile) {
      console.log(`📄 ${file} (${findings.length} SVG${findings.length > 1 ? 's' : ''})`);
      
      for (const finding of findings) {
        console.log(`   🎯 Ligne ${finding.lineNumber}`);
        console.log(`      Nom suggéré: ${finding.suggestedName}`);
        
        if (finding.pathData) {
          console.log(`      Path data: ${finding.pathData.substring(0, 80)}${finding.pathData.length > 80 ? '...' : ''}`);
        }
        
        if (Object.keys(finding.attributes).length > 0) {
          console.log(`      Attributs: ${JSON.stringify(finding.attributes)}`);
        }
        
        console.log(`      Contexte:`);
        console.log(finding.context.split('\n').map(line => `        ${line}`).join('\n'));
        console.log('');
      }
      console.log('');
    }
    
    console.log('💡 Suggestions :');
    console.log('   1. Ajoutez ces SVG au composant Icon.svelte');
    console.log('   2. Remplacez les SVG inline par <Icon name="..." />');
    console.log('   3. Utilisez npm run svg:docs pour générer la documentation');
  }
}

// Exécution du script
const finder = new SVGFinder();
finder.run().catch(console.error);