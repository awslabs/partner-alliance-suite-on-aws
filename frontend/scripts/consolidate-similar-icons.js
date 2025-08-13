#!/usr/bin/env node

/**
 * Script pour détecter et consolider les icônes similaires
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class IconConsolidator {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.iconComponentPath = path.join(this.srcDir, 'lib/components/ui/Icon.svelte');
    this.reportPath = path.join(__dirname, '../.generated/icon-usage-report.json');
    this.allIcons = new Map(); // iconName -> { pathData, usage }
    this.similarGroups = new Map(); // groupKey -> [iconNames]
    this.consolidationPlan = [];
    this.dryRun = false;
  }

  async run(options = {}) {
    this.dryRun = options.dryRun || false;
    
    console.log(`🔍 ${this.dryRun ? 'Simulation de la' : ''} Consolidation des icônes similaires...\n`);
    
    try {
      await this.loadIconsAndUsage();
      await this.detectSimilarIcons();
      await this.createConsolidationPlan();
      
      if (this.consolidationPlan.length === 0) {
        console.log('✅ Aucune consolidation nécessaire ! Toutes les icônes sont uniques.');
        return;
      }
      
      await this.executeConsolidation();
      
      console.log(`\n✅ Consolidation ${this.dryRun ? 'simulée' : 'terminée'} avec succès !`);
      this.printSummary();
      
    } catch (error) {
      console.error('❌ Erreur lors de la consolidation :', error);
      process.exit(1);
    }
  }

  async loadIconsAndUsage() {
    console.log('📖 Chargement des icônes et de leur utilisation...');
    
    // Charger les icônes du composant
    const iconContent = fs.readFileSync(this.iconComponentPath, 'utf8');
    const iconPathsMatch = iconContent.match(/const iconPaths: Record<string, string> = \{([\s\S]*?)\};/);
    
    if (iconPathsMatch) {
      const iconPathsContent = iconPathsMatch[1];
      const iconMatches = iconPathsContent.matchAll(/["']([^"']+)["']:\s*["'](.*?)["'],?/g);
      
      for (const match of iconMatches) {
        const [, name, pathData] = match;
        this.allIcons.set(name, { pathData, usage: 0, usageDetails: [] });
      }
    }
    
    // Charger les données d'utilisation si disponibles
    if (fs.existsSync(this.reportPath)) {
      const reportContent = fs.readFileSync(this.reportPath, 'utf8');
      const report = JSON.parse(reportContent);
      
      for (const [iconName, usageData] of Object.entries(report.iconUsages || {})) {
        if (this.allIcons.has(iconName)) {
          const iconData = this.allIcons.get(iconName);
          iconData.usage = usageData.count;
          iconData.usageDetails = usageData.usages || [];
        }
      }
    }
    
    console.log(`   Chargé ${this.allIcons.size} icônes`);
  }

  async detectSimilarIcons() {
    console.log('🔍 Détection des icônes similaires...');
    
    const icons = Array.from(this.allIcons.entries());
    
    // Détecter les similitudes par nom
    this.detectSimilarByName(icons);
    
    // Détecter les similitudes par contenu visuel
    this.detectSimilarByContent(icons);
    
    console.log(`   Trouvé ${this.similarGroups.size} groupes d'icônes similaires`);
  }

  detectSimilarByName(icons) {
    const nameGroups = new Map();
    
    for (const [iconName, iconData] of icons) {
      // Extraire le nom de base (sans suffixes numériques)
      const baseName = this.extractBaseName(iconName);
      
      if (!nameGroups.has(baseName)) {
        nameGroups.set(baseName, []);
      }
      nameGroups.get(baseName).push({ name: iconName, data: iconData });
    }
    
    // Identifier les groupes avec plusieurs icônes ET contenu similaire
    for (const [baseName, group] of nameGroups) {
      if (group.length > 1) {
        // Vérifier que les icônes ont aussi un contenu similaire (>80%)
        const validGroup = [];
        const referenceIcon = group[0];
        
        for (const icon of group) {
          const similarity = this.calculatePathSimilarity(referenceIcon.data.pathData, icon.data.pathData);
          if (similarity > 0.8) { // 80% de similitude minimum
            validGroup.push(icon);
          }
        }
        
        if (validGroup.length > 1) {
          // Trier par usage décroissant, puis par nom
          validGroup.sort((a, b) => {
            if (b.data.usage !== a.data.usage) {
              return b.data.usage - a.data.usage;
            }
            return a.name.localeCompare(b.name);
          });
          
          this.similarGroups.set(`name-${baseName}`, {
            type: 'name',
            baseName,
            icons: validGroup,
            reason: 'Noms similaires avec contenu similaire'
          });
        }
      }
    }
  }

  detectSimilarByContent(icons) {
    const contentGroups = new Map();
    
    for (const [iconName, iconData] of icons) {
      // Normaliser le path data pour la comparaison
      const normalizedPath = this.normalizePath(iconData.pathData);
      const contentHash = crypto.createHash('md5').update(normalizedPath).digest('hex');
      
      if (!contentGroups.has(contentHash)) {
        contentGroups.set(contentHash, []);
      }
      contentGroups.get(contentHash).push({ name: iconName, data: iconData });
    }
    
    // Identifier les groupes avec plusieurs icônes (contenu identique)
    for (const [contentHash, group] of contentGroups) {
      if (group.length > 1) {
        // Trier par usage décroissant, puis par nom
        group.sort((a, b) => {
          if (b.data.usage !== a.data.usage) {
            return b.data.usage - a.data.usage;
          }
          return a.name.localeCompare(b.name);
        });
        
        this.similarGroups.set(`content-${contentHash}`, {
          type: 'content',
          contentHash,
          icons: group,
          reason: 'Contenu visuel identique'
        });
      }
    }
    
    // Détecter les similitudes visuelles (path data très similaires)
    this.detectVisuallySimilar(icons);
  }

  detectVisuallySimilar(icons) {
    const processed = new Set();
    
    for (let i = 0; i < icons.length; i++) {
      const [iconName1, iconData1] = icons[i];
      
      if (processed.has(iconName1)) continue;
      
      const similarIcons = [{ name: iconName1, data: iconData1 }];
      
      for (let j = i + 1; j < icons.length; j++) {
        const [iconName2, iconData2] = icons[j];
        
        if (processed.has(iconName2)) continue;
        
        const similarity = this.calculatePathSimilarity(iconData1.pathData, iconData2.pathData);
        
        if (similarity > 0.9) { // 90% de similitude
          similarIcons.push({ name: iconName2, data: iconData2 });
          processed.add(iconName2);
        }
      }
      
      if (similarIcons.length > 1) {
        // Trier par usage décroissant, puis par nom
        similarIcons.sort((a, b) => {
          if (b.data.usage !== a.data.usage) {
            return b.data.usage - a.data.usage;
          }
          return a.name.localeCompare(b.name);
        });
        
        const groupKey = `visual-${iconName1}`;
        this.similarGroups.set(groupKey, {
          type: 'visual',
          icons: similarIcons,
          reason: 'Contenu visuel très similaire (>90%)'
        });
      }
      
      processed.add(iconName1);
    }
  }

  extractBaseName(iconName) {
    // Supprimer les suffixes numériques et les variantes communes
    return iconName
      .replace(/-\d+$/, '') // -1, -2, etc.
      .replace(/-fill$/, '') // -fill
      .replace(/-outline$/, '') // -outline
      .replace(/-solid$/, '') // -solid
      .replace(/-light$/, '') // -light
      .replace(/-bold$/, '') // -bold
      .toLowerCase();
  }

  normalizePath(pathData) {
    // Normaliser le path data pour la comparaison
    return pathData
      .replace(/\s+/g, ' ') // Normaliser les espaces
      .replace(/([ML])\s*/g, '$1') // Supprimer les espaces après M et L
      .trim()
      .toLowerCase();
  }

  calculatePathSimilarity(path1, path2) {
    const normalized1 = this.normalizePath(path1);
    const normalized2 = this.normalizePath(path2);
    
    if (normalized1 === normalized2) return 1.0;
    
    // Calculer la similitude basée sur la distance de Levenshtein
    const distance = this.levenshteinDistance(normalized1, normalized2);
    const maxLength = Math.max(normalized1.length, normalized2.length);
    
    return 1 - (distance / maxLength);
  }

  levenshteinDistance(str1, str2) {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  async createConsolidationPlan() {
    console.log('📋 Création du plan de consolidation...');
    
    const processedIcons = new Set();
    const consolidationMap = new Map(); // primaryIcon -> duplicates
    
    // Traiter les groupes par priorité (contenu identique > noms similaires > visuellement similaires)
    const sortedGroups = Array.from(this.similarGroups.entries()).sort(([keyA, groupA], [keyB, groupB]) => {
      const priority = { content: 3, name: 2, visual: 1 };
      return priority[groupB.type] - priority[groupA.type];
    });
    
    for (const [groupKey, group] of sortedGroups) {
      if (group.icons.length < 2) continue;
      
      // Filtrer les icônes déjà traitées
      const availableIcons = group.icons.filter(icon => !processedIcons.has(icon.name));
      if (availableIcons.length < 2) continue;
      
      // Le premier icône (le plus utilisé) devient la référence
      const primaryIcon = availableIcons[0];
      const duplicateIcons = availableIcons.slice(1);
      
      // Marquer toutes les icônes comme traitées
      availableIcons.forEach(icon => processedIcons.add(icon.name));
      
      // Calculer le nombre total d'utilisations qui seront consolidées
      const totalUsage = duplicateIcons.reduce((sum, icon) => sum + icon.data.usage, 0);
      
      if (totalUsage > 0 || duplicateIcons.some(icon => icon.data.usage === 0)) {
        const primaryName = primaryIcon.name;
        
        if (!consolidationMap.has(primaryName)) {
          consolidationMap.set(primaryName, {
            groupKey,
            type: group.type,
            reason: group.reason,
            primaryIcon: primaryName,
            duplicateIcons: [],
            totalUsage: 0,
            savings: 0
          });
        }
        
        const plan = consolidationMap.get(primaryName);
        plan.duplicateIcons.push(...duplicateIcons.map(icon => icon.name));
        plan.totalUsage += totalUsage;
        plan.savings += duplicateIcons.length;
      }
    }
    
    // Convertir en array et trier par économies potentielles décroissantes
    this.consolidationPlan = Array.from(consolidationMap.values())
      .sort((a, b) => b.savings - a.savings);
    
    console.log(`   Plan créé pour ${this.consolidationPlan.length} consolidations uniques`);
  }

  async executeConsolidation() {
    if (this.consolidationPlan.length === 0) return;
    
    console.log(`\n${this.dryRun ? '🔍 Simulation de la' : '🔄'} consolidation des icônes...`);
    
    // Afficher le plan de consolidation
    this.displayConsolidationPlan();
    
    if (!this.dryRun) {
      // Effectuer les remplacements dans les fichiers
      await this.replaceIconsInFiles();
      
      // Supprimer les icônes dupliquées du composant Icon
      await this.removeConsolidatedIcons();
      
      // Mettre à jour la documentation
      await this.updateDocumentation();
    }
  }

  displayConsolidationPlan() {
    console.log('\n📋 Plan de consolidation :');
    
    for (const plan of this.consolidationPlan) {
      console.log(`\n🎯 ${plan.reason} :`);
      console.log(`   Icône principale : ${plan.primaryIcon}`);
      console.log(`   Icônes à remplacer : ${plan.duplicateIcons.join(', ')}`);
      console.log(`   Utilisations consolidées : ${plan.totalUsage}`);
      console.log(`   Économie : ${plan.savings} icônes`);
    }
  }

  async replaceIconsInFiles() {
    console.log('\n🔄 Remplacement des icônes dans les fichiers...');
    
    const files = this.findAllFiles(this.srcDir);
    let totalReplacements = 0;
    
    for (const plan of this.consolidationPlan) {
      for (const duplicateIcon of plan.duplicateIcons) {
        const replacements = await this.replaceIconInAllFiles(files, duplicateIcon, plan.primaryIcon);
        totalReplacements += replacements;
        
        if (replacements > 0) {
          console.log(`   ✓ ${duplicateIcon} → ${plan.primaryIcon} (${replacements} remplacements)`);
        }
      }
    }
    
    console.log(`\n   Total : ${totalReplacements} remplacements effectués`);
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

  async replaceIconInAllFiles(files, oldIconName, newIconName) {
    let totalReplacements = 0;
    
    for (const filePath of files) {
      let content = fs.readFileSync(filePath, 'utf8');
      const originalContent = content;
      
      // Patterns de remplacement
      const patterns = [
        // <Icon name="old-icon" />
        new RegExp(`(<Icon[^>]*name=["'])${oldIconName}(["'][^>]*\/?>)`, 'g'),
        // Icon({ name: "old-icon" })
        new RegExp(`(Icon\\s*\\([^}]*name:\\s*["'])${oldIconName}(["'][^}]*\\))`, 'g'),
        // icon: "old-icon"
        new RegExp(`(icon:\\s*["'])${oldIconName}(["'])`, 'g'),
        // "old-icon" dans les strings
        new RegExp(`(["'])${oldIconName}(["'])`, 'g')
      ];
      
      for (const pattern of patterns) {
        content = content.replace(pattern, `$1${newIconName}$2`);
      }
      
      if (content !== originalContent) {
        fs.writeFileSync(filePath, content, 'utf8');
        
        // Compter les remplacements
        const matches = originalContent.match(new RegExp(oldIconName, 'g'));
        totalReplacements += matches ? matches.length : 0;
      }
    }
    
    return totalReplacements;
  }

  async removeConsolidatedIcons() {
    console.log('\n🗑️ Suppression des icônes consolidées du composant...');
    
    let content = fs.readFileSync(this.iconComponentPath, 'utf8');
    const originalContent = content;
    
    const iconPathsMatch = content.match(/(const iconPaths: Record<string, string> = \{)([\s\S]*?)(\};)/);
    if (!iconPathsMatch) {
      throw new Error('Section iconPaths non trouvée dans le composant Icon');
    }
    
    const [fullMatch, start, iconPathsContent, end] = iconPathsMatch;
    let newIconPathsContent = iconPathsContent;
    let removedCount = 0;
    
    for (const plan of this.consolidationPlan) {
      for (const duplicateIcon of plan.duplicateIcons) {
        const iconPattern = new RegExp(
          `\\s*(?://.*?\\n\\s*)?["']${duplicateIcon.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']:\\s*["'][^"']*["'],?\\n?`,
          'g'
        );
        
        const beforeRemoval = newIconPathsContent;
        newIconPathsContent = newIconPathsContent.replace(iconPattern, '');
        
        if (beforeRemoval !== newIconPathsContent) {
          removedCount++;
          console.log(`   ✓ ${duplicateIcon}`);
        }
      }
    }
    
    // Nettoyer les lignes vides multiples
    newIconPathsContent = newIconPathsContent.replace(/\n\s*\n\s*\n/g, '\n\n');
    
    // Reconstruire le contenu
    const newContent = content.replace(fullMatch, start + newIconPathsContent + end);
    
    if (newContent !== originalContent) {
      fs.writeFileSync(this.iconComponentPath, newContent, 'utf8');
    }
    
    console.log(`   Supprimé ${removedCount} icônes dupliquées`);
  }

  async updateDocumentation() {
    console.log('\n📄 Mise à jour de la documentation...');
    
    const { execSync } = await import('child_process');
    try {
      execSync('npm run svg:docs', { cwd: path.join(__dirname, '..'), stdio: 'inherit' });
      console.log('   ✓ Documentation mise à jour');
    } catch (error) {
      console.log('   ⚠️  Erreur lors de la mise à jour de la documentation');
    }
  }

  printSummary() {
    const totalSavings = this.consolidationPlan.reduce((sum, plan) => sum + plan.savings, 0);
    const totalUsageConsolidated = this.consolidationPlan.reduce((sum, plan) => sum + plan.totalUsage, 0);
    
    console.log('\n📊 Résumé de la consolidation :');
    console.log(`   • ${this.consolidationPlan.length} groupes d'icônes consolidés`);
    console.log(`   • ${totalSavings} icônes ${this.dryRun ? 'identifiées pour suppression' : 'supprimées'}`);
    console.log(`   • ${totalUsageConsolidated} utilisations consolidées`);
    
    if (!this.dryRun) {
      console.log('   • Composant Icon mis à jour');
      console.log('   • Documentation régénérée');
    }
    
    console.log('\n💡 Recommandations :');
    
    if (this.dryRun) {
      console.log('   • Exécutez `npm run svg:consolidate` pour effectuer la consolidation');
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
const consolidator = new IconConsolidator();
consolidator.run({ dryRun }).catch(console.error);