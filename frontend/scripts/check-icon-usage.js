#!/usr/bin/env node

/**
 * Script pour vérifier l'utilisation de chaque icône et identifier les icônes inutilisées
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class IconUsageChecker {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.iconComponentPath = path.join(this.srcDir, 'lib/components/ui/Icon.svelte');
    this.allIcons = new Map(); // iconName -> pathData
    this.usedIcons = new Set();
    this.iconUsages = new Map(); // iconName -> [{ file, line, context }]
    this.unusedIcons = new Set();
  }

  async run() {
    console.log('🔍 Vérification de l\'utilisation des icônes...\n');
    
    try {
      await this.loadAllIcons();
      await this.scanIconUsage();
      await this.analyzeUsage();
      this.generateReport();
      
    } catch (error) {
      console.error('❌ Erreur lors de la vérification :', error);
      process.exit(1);
    }
  }

  async loadAllIcons() {
    console.log('📖 Chargement de toutes les icônes...');
    
    if (!fs.existsSync(this.iconComponentPath)) {
      throw new Error(`Composant Icon non trouvé : ${this.iconComponentPath}`);
    }
    
    const content = fs.readFileSync(this.iconComponentPath, 'utf8');
    const iconPathsMatch = content.match(/const iconPaths: Record<string, string> = \{([\s\S]*?)\};/);
    
    if (iconPathsMatch) {
      const iconPathsContent = iconPathsMatch[1];
      const iconMatches = iconPathsContent.matchAll(/["']([^"']+)["']:\s*["'](.*?)["'],?/g);
      
      for (const match of iconMatches) {
        const [, name, pathData] = match;
        this.allIcons.set(name, pathData);
      }
    }
    
    console.log(`   Trouvé ${this.allIcons.size} icônes dans le composant`);
  }

  async scanIconUsage() {
    console.log('🔍 Scan de l\'utilisation des icônes...');
    
    const files = this.findAllFiles(this.srcDir);
    let totalUsages = 0;
    
    for (const filePath of files) {
      const usages = await this.scanFileForIconUsage(filePath);
      totalUsages += usages;
    }
    
    console.log(`   Trouvé ${totalUsages} utilisations d'icônes dans ${files.length} fichiers`);
  }

  findAllFiles(dir) {
    const files = [];
    
    const scan = (currentDir) => {
      const items = fs.readdirSync(currentDir);
      
      for (const item of items) {
        const fullPath = path.join(currentDir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          scan(fullPath);
        } else if (stat.isFile() && (item.endsWith('.svelte') || item.endsWith('.ts') || item.endsWith('.js'))) {
          files.push(fullPath);
        }
      }
    };
    
    scan(dir);
    return files;
  }

  async scanFileForIconUsage(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    const relativePath = path.relative(this.srcDir, filePath);
    const lines = content.split('\n');
    let usageCount = 0;
    
    // Patterns pour détecter l'utilisation d'icônes
    const patterns = [
      // <Icon name="icon-name" />
      /<Icon\s+[^>]*name=["']([^"']+)["'][^>]*\/?>/g,
      // <Icon name={iconName} />
      /<Icon\s+[^>]*name=\{([^}]+)\}[^>]*\/?>/g,
      // Icon({ name: "icon-name" })
      /Icon\s*\(\s*\{[^}]*name:\s*["']([^"']+)["'][^}]*\}\s*\)/g,
      // Références dans les strings
      /["']([^"']*-icon[^"']*)["']/g,
      // Références dans les objets/configs
      /icon:\s*["']([^"']+)["']/g
    ];
    
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        const iconName = match[1];
        
        // Ignorer les variables et expressions dynamiques
        if (iconName.includes('${') || iconName.includes('+') || /^[a-z][a-zA-Z]*$/.test(iconName)) {
          continue;
        }
        
        // Vérifier si l'icône existe
        if (this.allIcons.has(iconName)) {
          this.usedIcons.add(iconName);
          
          // Trouver le numéro de ligne
          const beforeMatch = content.substring(0, match.index);
          const lineNumber = beforeMatch.split('\n').length;
          const context = this.getContext(lines, lineNumber - 1);
          
          if (!this.iconUsages.has(iconName)) {
            this.iconUsages.set(iconName, []);
          }
          
          this.iconUsages.get(iconName).push({
            file: relativePath,
            line: lineNumber,
            context: context.trim(),
            usage: match[0]
          });
          
          usageCount++;
        }
      }
    }
    
    return usageCount;
  }

  getContext(lines, lineIndex) {
    const start = Math.max(0, lineIndex - 1);
    const end = Math.min(lines.length, lineIndex + 2);
    const contextLines = [];
    
    for (let i = start; i < end; i++) {
      const prefix = i === lineIndex ? '→ ' : '  ';
      const lineNum = (i + 1).toString().padStart(3, ' ');
      contextLines.push(`${prefix}${lineNum}: ${lines[i].trim()}`);
    }
    
    return contextLines.join('\n');
  }

  async analyzeUsage() {
    console.log('📊 Analyse de l\'utilisation...');
    
    // Identifier les icônes inutilisées
    for (const iconName of this.allIcons.keys()) {
      if (!this.usedIcons.has(iconName)) {
        this.unusedIcons.add(iconName);
      }
    }
    
    console.log(`   ${this.usedIcons.size} icônes utilisées`);
    console.log(`   ${this.unusedIcons.size} icônes inutilisées`);
  }

  generateReport() {
    console.log('\n📋 Rapport d\'Utilisation des Icônes');
    console.log('=====================================\n');
    
    // Statistiques générales
    console.log('📈 Statistiques :');
    console.log(`   • ${this.allIcons.size} icônes au total`);
    console.log(`   • ${this.usedIcons.size} icônes utilisées (${Math.round(this.usedIcons.size / this.allIcons.size * 100)}%)`);
    console.log(`   • ${this.unusedIcons.size} icônes inutilisées (${Math.round(this.unusedIcons.size / this.allIcons.size * 100)}%)`);
    
    // Icônes les plus utilisées
    if (this.iconUsages.size > 0) {
      console.log('\n🏆 Icônes les plus utilisées :');
      const sortedUsages = Array.from(this.iconUsages.entries())
        .sort((a, b) => b[1].length - a[1].length)
        .slice(0, 10);
      
      for (const [iconName, usages] of sortedUsages) {
        console.log(`   • ${iconName} (${usages.length} utilisations)`);
      }
    }
    
    // Icônes inutilisées
    if (this.unusedIcons.size > 0) {
      console.log('\n⚠️  Icônes inutilisées :');
      const sortedUnused = Array.from(this.unusedIcons).sort();
      
      // Grouper par catégorie
      const categories = this.categorizeIcons(sortedUnused);
      
      for (const [category, icons] of Object.entries(categories)) {
        if (icons.length > 0) {
          console.log(`\n   ${category} :`);
          for (const icon of icons) {
            console.log(`     • ${icon}`);
          }
        }
      }
    }
    
    // Détails des utilisations
    if (this.iconUsages.size > 0) {
      console.log('\n📍 Détails des utilisations :');
      
      const sortedUsages = Array.from(this.iconUsages.entries()).sort();
      
      for (const [iconName, usages] of sortedUsages) {
        console.log(`\n🎯 ${iconName} (${usages.length} utilisations) :`);
        
        // Grouper par fichier
        const byFile = new Map();
        for (const usage of usages) {
          if (!byFile.has(usage.file)) {
            byFile.set(usage.file, []);
          }
          byFile.get(usage.file).push(usage);
        }
        
        for (const [file, fileUsages] of byFile) {
          console.log(`   📄 ${file} (${fileUsages.length}x)`);
          for (const usage of fileUsages.slice(0, 3)) { // Limiter à 3 exemples par fichier
            console.log(`      Ligne ${usage.line}: ${usage.usage}`);
          }
          if (fileUsages.length > 3) {
            console.log(`      ... et ${fileUsages.length - 3} autres utilisations`);
          }
        }
      }
    }
    
    // Recommandations
    console.log('\n💡 Recommandations :');
    
    if (this.unusedIcons.size > 0) {
      console.log(`   • Considérez supprimer les ${this.unusedIcons.size} icônes inutilisées pour optimiser le bundle`);
      console.log('   • Utilisez `npm run svg:clean-unused` pour les supprimer automatiquement');
    }
    
    if (this.unusedIcons.size === 0) {
      console.log('   • ✅ Toutes les icônes sont utilisées ! Excellent travail !');
    }
    
    console.log('   • Consultez docs/icons-reference.html pour voir toutes les icônes');
    console.log('   • Exécutez ce script régulièrement pour maintenir un système optimisé');
    
    // Génération d'un fichier de rapport
    this.generateReportFile();
    
    // Status final
    console.log('\n' + '='.repeat(37));
    
    if (this.unusedIcons.size === 0) {
      console.log('🟢 Utilisation des icônes : Optimale !');
    } else if (this.unusedIcons.size <= 5) {
      console.log('🟡 Utilisation des icônes : Bonne (quelques icônes inutilisées)');
    } else {
      console.log('🟠 Utilisation des icônes : À optimiser (plusieurs icônes inutilisées)');
    }
  }

  categorizeIcons(iconNames) {
    const categories = {
      'Icônes générées automatiquement': [],
      'Icônes de navigation': [],
      'Icônes d\'actions': [],
      'Icônes d\'état': [],
      'Icônes de documents': [],
      'Autres icônes': []
    };
    
    for (const iconName of iconNames) {
      if (iconName.startsWith('svg-') || iconName.includes('auto-')) {
        categories['Icônes générées automatiquement'].push(iconName);
      } else if (iconName.includes('chevron') || iconName.includes('arrow') || iconName.includes('back')) {
        categories['Icônes de navigation'].push(iconName);
      } else if (iconName.includes('plus') || iconName.includes('edit') || iconName.includes('delete') || iconName.includes('trash')) {
        categories['Icônes d\'actions'].push(iconName);
      } else if (iconName.includes('warning') || iconName.includes('error') || iconName.includes('success') || iconName.includes('check')) {
        categories['Icônes d\'état'].push(iconName);
      } else if (iconName.includes('document') || iconName.includes('file') || iconName.includes('folder')) {
        categories['Icônes de documents'].push(iconName);
      } else {
        categories['Autres icônes'].push(iconName);
      }
    }
    
    return categories;
  }

  generateReportFile() {
    const outputDir = path.join(__dirname, '../.generated');
    const reportPath = path.join(outputDir, 'icon-usage-report.json');
    
    // Créer le répertoire s'il n'existe pas
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        totalIcons: this.allIcons.size,
        usedIcons: this.usedIcons.size,
        unusedIcons: this.unusedIcons.size,
        usagePercentage: Math.round(this.usedIcons.size / this.allIcons.size * 100)
      },
      usedIcons: Array.from(this.usedIcons).sort(),
      unusedIcons: Array.from(this.unusedIcons).sort(),
      iconUsages: Object.fromEntries(
        Array.from(this.iconUsages.entries()).map(([name, usages]) => [
          name,
          {
            count: usages.length,
            files: [...new Set(usages.map(u => u.file))],
            usages: usages.map(u => ({
              file: u.file,
              line: u.line,
              usage: u.usage
            }))
          }
        ])
      )
    };
    
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');
    console.log(`\n📄 Rapport détaillé généré : .generated/icon-usage-report.json`);
  }
}

// Exécution du script
const checker = new IconUsageChecker();
checker.run().catch(console.error);