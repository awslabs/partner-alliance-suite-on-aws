#!/usr/bin/env node

/**
 * Script pour corriger tous les imports Icon incorrects
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class IconImportFixer {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.fixes = 0;
  }

  async run() {
    console.log('🔧 Correction des imports Icon incorrects...\n');
    
    try {
      await this.fixAllIconImports();
      console.log(`\n✅ ${this.fixes} imports Icon corrigés !`);
    } catch (error) {
      console.error('❌ Erreur :', error);
      process.exit(1);
    }
  }

  async fixAllIconImports() {
    const svelteFiles = this.findSvelteFiles(this.srcDir);
    
    for (const filePath of svelteFiles) {
      await this.fixIconImportsInFile(filePath);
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

  async fixIconImportsInFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;
    
    // Patterns d'imports Icon incorrects
    const incorrectPatterns = [
      /import Icon from '([^']+)\/Icon';/g,
      /import Icon from "([^"]+)\/Icon";/g,
      /import Icon from '([^']+)\/Icon\.js';/g,
      /import Icon from "([^"]+)\/Icon\.js";/g
    ];
    
    for (const pattern of incorrectPatterns) {
      content = content.replace(pattern, (match, path) => {
        return `import Icon from '${path}/Icon.svelte';`;
      });
    }
    
    // Sauvegarder si des changements ont été effectués
    if (content !== originalContent) {
      fs.writeFileSync(filePath, content, 'utf8');
      const relativePath = path.relative(this.srcDir, filePath);
      console.log(`   ✓ ${relativePath}`);
      this.fixes++;
    }
  }
}

// Exécution du script
const fixer = new IconImportFixer();
fixer.run().catch(console.error);