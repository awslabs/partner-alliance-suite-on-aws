#!/usr/bin/env node

/**
 * Script pour renommer une icône dans tout le système
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class IconRenamer {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.iconComponentPath = path.join(this.srcDir, 'lib/components/ui/Icon.svelte');
    this.dryRun = false;
  }

  async run(oldName, newName, options = {}) {
    this.dryRun = options.dryRun || false;
    
    if (!oldName || !newName) {
      console.error('❌ Usage: npm run svg:rename <ancien-nom> <nouveau-nom>');
      console.error('   Exemple: npm run svg:rename "svg-82ddfdc7" "connection-line"');
      process.exit(1);
    }
    
    if (oldName === newName) {
      console.error('❌ L\'ancien nom et le nouveau nom sont identiques');
      process.exit(1);
    }
    
    console.log(`🔄 ${this.dryRun ? 'Simulation du' : ''} Renommage d'icône...\n`);
    console.log(`   Ancien nom : ${oldName}`);
    console.log(`   Nouveau nom : ${newName}\n`);
    
    try {
      await this.validateIconExists(oldName);
      await this.validateNewNameAvailable(newName);
      await this.renameInIconComponent(oldName, newName);
      await this.renameInAllFiles(oldName, newName);
      await this.updateDocumentation();
      
      console.log(`\n✅ Renommage ${this.dryRun ? 'simulé' : 'terminé'} avec succès !`);
      this.printSummary(oldName, newName);
      
    } catch (error) {
      console.error('❌ Erreur lors du renommage :', error.message);
      process.exit(1);
    }
  }

  async validateIconExists(iconName) {
    console.log('🔍 Vérification de l\'existence de l\'icône...');
    
    const content = fs.readFileSync(this.iconComponentPath, 'utf8');
    const iconPattern = new RegExp(`["']${iconName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']:\\s*["'][^"']*["']`);
    
    if (!iconPattern.test(content)) {
      throw new Error(`L'icône "${iconName}" n'existe pas dans le composant Icon`);
    }
    
    console.log(`   ✓ Icône "${iconName}" trouvée`);
  }

  async validateNewNameAvailable(iconName) {
    console.log('🔍 Vérification de la disponibilité du nouveau nom...');
    
    const content = fs.readFileSync(this.iconComponentPath, 'utf8');
    const iconPattern = new RegExp(`["']${iconName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']:\\s*["'][^"']*["']`);
    
    if (iconPattern.test(content)) {
      throw new Error(`Le nom "${iconName}" est déjà utilisé par une autre icône`);
    }
    
    // Vérifier que le nom respecte les conventions
    if (!/^[a-z][a-z0-9-]*[a-z0-9]$/.test(iconName) && iconName.length > 1) {
      console.log('   ⚠️  Le nouveau nom ne respecte pas les conventions (minuscules, tirets, pas de chiffres à la fin)');
    }
    
    console.log(`   ✓ Nom "${iconName}" disponible`);
  }

  async renameInIconComponent(oldName, newName) {
    console.log(`${this.dryRun ? '🔍 Simulation du' : '📝'} renommage dans le composant Icon...`);
    
    let content = fs.readFileSync(this.iconComponentPath, 'utf8');
    const originalContent = content;
    
    // Remplacer le nom dans la définition de l'icône
    const iconPattern = new RegExp(`(["'])${oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(["']:\\s*["'][^"']*["'])`, 'g');
    content = content.replace(iconPattern, `$1${newName}$2`);
    
    if (content !== originalContent) {
      if (!this.dryRun) {
        fs.writeFileSync(this.iconComponentPath, content, 'utf8');
      }
      console.log(`   ✓ Renommé dans le composant Icon`);
    } else {
      console.log('   ⚠️  Aucun changement nécessaire dans le composant Icon');
    }
  }

  async renameInAllFiles(oldName, newName) {
    console.log(`${this.dryRun ? '🔍 Simulation du' : '🔄'} renommage dans tous les fichiers...`);
    
    const files = this.findAllFiles(this.srcDir);
    let totalReplacements = 0;
    let modifiedFiles = 0;
    
    for (const filePath of files) {
      const replacements = await this.renameInFile(filePath, oldName, newName);
      if (replacements > 0) {
        totalReplacements += replacements;
        modifiedFiles++;
        
        const relativePath = path.relative(this.srcDir, filePath);
        console.log(`   ✓ ${relativePath} (${replacements} remplacements)`);
      }
    }
    
    console.log(`\n   Total : ${totalReplacements} remplacements dans ${modifiedFiles} fichiers`);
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

  async renameInFile(filePath, oldName, newName) {
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;
    let replacements = 0;
    
    // Patterns de remplacement pour différents contextes
    const patterns = [
      // <Icon name="old-name" />
      {
        pattern: new RegExp(`(<Icon[^>]*name=["'])${oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(["'][^>]*\/?>)`, 'g'),
        replacement: `$1${newName}$2`
      },
      // Icon({ name: "old-name" })
      {
        pattern: new RegExp(`(Icon\\s*\\([^}]*name:\\s*["'])${oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(["'][^}]*\\))`, 'g'),
        replacement: `$1${newName}$2`
      },
      // icon: "old-name"
      {
        pattern: new RegExp(`(icon:\\s*["'])${oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(["'])`, 'g'),
        replacement: `$1${newName}$2`
      },
      // "old-name" dans les strings (avec contexte)
      {
        pattern: new RegExp(`(["'])${oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(["'])(?=\\s*[,}\\]])`, 'g'),
        replacement: `$1${newName}$2`
      }
    ];
    
    for (const { pattern, replacement } of patterns) {
      const matches = content.match(pattern);
      if (matches) {
        replacements += matches.length;
        content = content.replace(pattern, replacement);
      }
    }
    
    if (content !== originalContent && !this.dryRun) {
      fs.writeFileSync(filePath, content, 'utf8');
    }
    
    return replacements;
  }

  async updateDocumentation() {
    if (this.dryRun) {
      console.log('\n🔍 Simulation de la mise à jour de la documentation...');
      return;
    }
    
    console.log('\n📄 Mise à jour de la documentation...');
    
    const { execSync } = await import('child_process');
    try {
      execSync('npm run svg:docs', { cwd: path.join(__dirname, '..'), stdio: 'inherit' });
      console.log('   ✓ Documentation mise à jour');
    } catch (error) {
      console.log('   ⚠️  Erreur lors de la mise à jour de la documentation');
    }
  }

  printSummary(oldName, newName) {
    console.log('\n📊 Résumé du renommage :');
    console.log(`   • Ancien nom : ${oldName}`);
    console.log(`   • Nouveau nom : ${newName}`);
    
    if (!this.dryRun) {
      console.log('   • Composant Icon mis à jour');
      console.log('   • Tous les fichiers mis à jour');
      console.log('   • Documentation régénérée');
    }
    
    console.log('\n💡 Recommandations :');
    
    if (this.dryRun) {
      console.log(`   • Exécutez 'npm run svg:rename "${oldName}" "${newName}"' pour effectuer le renommage`);
    } else {
      console.log('   • Testez votre application pour vérifier que tout fonctionne');
      console.log('   • Vérifiez la documentation mise à jour');
    }
    
    console.log('   • Commitez les changements après vérification');
  }

  // Méthode pour suggérer de meilleurs noms
  static suggestBetterNames(currentNames) {
    console.log('\n💡 Suggestions de renommage pour les icônes mal nommées :\n');
    
    const suggestions = new Map([
      // Icônes avec hash
      ['svg-82ddfdc7', 'connection-line'],
      ['svg-40a95877', 'document-missing'],
      
      // Icônes avec suffixes numériques
      ['header-icon', 'logo'],
      ['header-icon-1', 'dropdown-arrow'],
      ['plus-add', 'add'],
      ['plus-add-1', 'create'],
      ['plus-add-2', 'new-item'],
      
      // Icônes avec noms peu clairs
      ['pencil-edit', 'edit'],
      ['trash-delete', 'delete'],
      ['sign-out-1', 'logout'],
      ['folder-open-1', 'folder-open'],
      ['download-document-1', 'download'],
      ['error-circle-1', 'error'],
      
      // Icônes warning avec numéros
      ['warning-triangle-2', 'warning'],
      ['warning-triangle-5', 'alert'],
      
      // Icônes document avec numéros
      ['document-not-found-6', 'not-found'],
      ['check-circle-1', 'success'],
      ['x-circle-1', 'close']
    ]);
    
    for (const [oldName, newName] of suggestions) {
      if (currentNames.includes(oldName)) {
        console.log(`   ${oldName} → ${newName}`);
        console.log(`   Commande: npm run svg:rename "${oldName}" "${newName}"`);
        console.log('');
      }
    }
  }
}

// Gestion des arguments de ligne de commande
const args = process.argv.slice(2);

if (args.includes('--suggest')) {
  // Mode suggestion - afficher les suggestions de renommage
  console.log('💡 Suggestions de renommage d\'icônes...\n');
  
  // Charger les noms d'icônes actuels
  const iconComponentPath = path.join(path.dirname(__filename), '../src/lib/components/ui/Icon.svelte');
  const content = fs.readFileSync(iconComponentPath, 'utf8');
  const iconMatches = content.matchAll(/["']([^"']+)["']:\s*["'][^"']*["'],?/g);
  const currentNames = Array.from(iconMatches, match => match[1]);
  
  IconRenamer.suggestBetterNames(currentNames);
  process.exit(0);
}

const dryRun = args.includes('--dry-run') || args.includes('-d');
const filteredArgs = args.filter(arg => !['--dry-run', '-d'].includes(arg));

if (filteredArgs.length !== 2) {
  console.error('❌ Usage: npm run svg:rename <ancien-nom> <nouveau-nom>');
  console.error('   Options: --dry-run (simulation)');
  console.error('   Suggestions: npm run svg:rename --suggest');
  console.error('');
  console.error('   Exemples:');
  console.error('     npm run svg:rename "svg-82ddfdc7" "connection-line"');
  console.error('     npm run svg:rename "header-icon-1" "dropdown-arrow" --dry-run');
  process.exit(1);
}

const [oldName, newName] = filteredArgs;

// Exécution du script
const renamer = new IconRenamer();
renamer.run(oldName, newName, { dryRun }).catch(console.error);