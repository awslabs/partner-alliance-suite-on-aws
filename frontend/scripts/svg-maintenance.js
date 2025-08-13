#!/usr/bin/env node

/**
 * Script de maintenance SVG pour centraliser les icônes inline
 * 
 * Ce script :
 * 1. Scanne tous les fichiers .svelte pour trouver les SVG inline
 * 2. Extrait les SVG et génère des identifiants uniques
 * 3. Met à jour le composant Icon.svelte avec les nouveaux SVG
 * 4. Remplace les SVG inline par des composants Icon
 * 5. Génère un fichier HTML de référence avec toutes les icônes
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SVGMaintenance {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.iconComponentPath = path.join(this.srcDir, 'lib/components/ui/Icon.svelte');
    this.outputDir = path.join(__dirname, '../docs');
    this.svgMap = new Map();
    this.existingIcons = new Map();
    this.replacements = [];
  }

  /**
   * Point d'entrée principal
   */
  async run() {
    console.log('🚀 Démarrage du script de maintenance SVG...\n');
    
    try {
      // 1. Charger les icônes existantes
      await this.loadExistingIcons();
      
      // 2. Scanner les fichiers Svelte
      await this.scanSvelteFiles();
      
      // 3. Traiter les SVG trouvés
      await this.processSVGs();
      
      // 4. Mettre à jour le composant Icon
      await this.updateIconComponent();
      
      // 5. Remplacer les SVG inline
      await this.replaceSVGsInFiles();
      
      // 6. Générer la documentation HTML
      await this.generateHTMLReference();
      
      console.log('\n✅ Script terminé avec succès !');
      this.printSummary();
      
    } catch (error) {
      console.error('❌ Erreur lors de l\'exécution :', error);
      process.exit(1);
    }
  }

  /**
   * Charge les icônes existantes du composant Icon
   */
  async loadExistingIcons() {
    console.log('📖 Chargement des icônes existantes...');
    
    if (!fs.existsSync(this.iconComponentPath)) {
      throw new Error(`Composant Icon non trouvé : ${this.iconComponentPath}`);
    }
    
    const content = fs.readFileSync(this.iconComponentPath, 'utf8');
    
    // Extraire les icônes existantes du dictionnaire iconPaths
    const iconPathsMatch = content.match(/const iconPaths: Record<string, string> = \{([\s\S]*?)\};/);
    if (iconPathsMatch) {
      const iconPathsContent = iconPathsMatch[1];
      const iconMatches = iconPathsContent.matchAll(/["']([^"']+)["']:\s*["'](.*?)["'],?/g);
      
      for (const match of iconMatches) {
        const [, name, path] = match;
        this.existingIcons.set(name, path);
      }
    }
    
    console.log(`   Trouvé ${this.existingIcons.size} icônes existantes`);
  }

  /**
   * Scanne récursivement tous les fichiers .svelte
   */
  async scanSvelteFiles() {
    console.log('🔍 Scan des fichiers Svelte...');
    
    const svelteFiles = this.findSvelteFiles(this.srcDir);
    console.log(`   Trouvé ${svelteFiles.length} fichiers .svelte`);
    
    for (const filePath of svelteFiles) {
      await this.scanFileForSVGs(filePath);
    }
  }

  /**
   * Trouve tous les fichiers .svelte récursivement
   */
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

  /**
   * Scanne un fichier pour les SVG inline
   */
  async scanFileForSVGs(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    const relativePath = path.relative(this.srcDir, filePath);
    
    // Regex pour capturer les SVG inline complets
    const svgRegex = /<svg[^>]*>([\s\S]*?)<\/svg>/g;
    let match;
    
    while ((match = svgRegex.exec(content)) !== null) {
      const fullSvg = match[0];
      const svgContent = match[1];
      
      // Ignorer les SVG du composant Icon lui-même
      if (relativePath.includes('Icon.svelte')) {
        continue;
      }
      
      // Extraire les attributs importants
      const attributes = this.extractSVGAttributes(fullSvg);
      const pathData = this.extractPathData(svgContent);
      
      if (pathData) {
        const svgInfo = {
          fullSvg,
          pathData,
          attributes,
          filePath: relativePath,
          position: match.index
        };
        
        const iconName = this.generateIconName(svgInfo);
        
        if (!this.svgMap.has(iconName)) {
          this.svgMap.set(iconName, svgInfo);
        }
        
        // Enregistrer le remplacement à effectuer
        this.replacements.push({
          filePath,
          fullSvg,
          iconName,
          position: match.index
        });
      }
    }
  }

  /**
   * Extrait les attributs SVG importants
   */
  extractSVGAttributes(svgString) {
    const attributes = {};
    
    // Extraire viewBox
    const viewBoxMatch = svgString.match(/viewBox=["']([^"']+)["']/);
    if (viewBoxMatch) {
      attributes.viewBox = viewBoxMatch[1];
    }
    
    // Extraire fill
    const fillMatch = svgString.match(/fill=["']([^"']+)["']/);
    if (fillMatch && fillMatch[1] !== 'none') {
      attributes.fill = fillMatch[1];
    }
    
    // Extraire stroke
    const strokeMatch = svgString.match(/stroke=["']([^"']+)["']/);
    if (strokeMatch) {
      attributes.stroke = strokeMatch[1];
    }
    
    return attributes;
  }

  /**
   * Extrait les données de path du contenu SVG
   */
  extractPathData(svgContent) {
    // Chercher les éléments path
    const pathMatches = svgContent.matchAll(/<path[^>]*d=["']([^"']+)["'][^>]*>/g);
    const paths = [];
    
    for (const match of pathMatches) {
      paths.push(match[1]);
    }
    
    return paths.length > 0 ? paths.join(' ') : null;
  }

  /**
   * Génère un nom d'icône unique basé sur le contenu SVG
   */
  generateIconName(svgInfo) {
    // Créer un hash du path data pour l'unicité
    const hash = crypto.createHash('md5').update(svgInfo.pathData).digest('hex').substring(0, 8);
    
    // Essayer de deviner le nom basé sur le contexte et le contenu
    let baseName = 'icon';
    
    // Analyser le path data pour des patterns connus
    if (svgInfo.pathData.includes('M12 9v2m0 4h.01m-6.938 4h13.856')) {
      baseName = 'warning-triangle';
    } else if (svgInfo.pathData.includes('M9 12l2 2 4-4m6 2a9 9 0 11-18 0')) {
      baseName = 'check-circle';
    } else if (svgInfo.pathData.includes('M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0')) {
      baseName = 'x-circle';
    } else if (svgInfo.pathData.includes('M15 19l-7-7 7-7')) {
      baseName = 'chevron-left';
    } else if (svgInfo.pathData.includes('M9 5l7 7-7 7')) {
      baseName = 'chevron-right';
    } else if (svgInfo.pathData.includes('M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414')) {
      baseName = 'pencil-edit';
    } else if (svgInfo.pathData.includes('M19 7l-.867 12.142A2 2 0 0116.138 21H7.862')) {
      baseName = 'trash-delete';
    } else if (svgInfo.pathData.includes('M9.172 16.172a4 4 0 015.656 0M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5')) {
      baseName = 'document-not-found';
    } else if (svgInfo.pathData.includes('M12 4v16m8-8H4')) {
      baseName = 'plus-add';
    } else if (svgInfo.pathData.includes('M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6')) {
      baseName = 'sign-out';
    } else if (svgInfo.pathData.includes('M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5')) {
      baseName = 'folder-open';
    } else if (svgInfo.pathData.includes('M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5')) {
      baseName = 'download-document';
    } else if (svgInfo.pathData.includes('M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293')) {
      baseName = 'error-circle';
    } else {
      // Analyser le nom du fichier pour des indices
      const fileName = path.basename(svgInfo.filePath, '.svelte').toLowerCase();
      if (fileName.includes('error')) baseName = 'error-icon';
      else if (fileName.includes('success')) baseName = 'success-icon';
      else if (fileName.includes('warning')) baseName = 'warning-icon';
      else if (fileName.includes('login')) baseName = 'login-icon';
      else if (fileName.includes('auth')) baseName = 'auth-icon';
      else if (fileName.includes('narrative')) baseName = 'narrative-icon';
      else if (fileName.includes('sidebar')) baseName = 'sidebar-icon';
      else if (fileName.includes('header')) baseName = 'header-icon';
      else baseName = `auto-${hash}`;
    }
    
    // Vérifier si le nom existe déjà
    let finalName = baseName;
    let counter = 1;
    
    while (this.existingIcons.has(finalName) || this.svgMap.has(finalName)) {
      finalName = `${baseName}-${counter}`;
      counter++;
    }
    
    return finalName;
  }

  /**
   * Traite les SVG trouvés et les prépare pour l'intégration
   */
  async processSVGs() {
    console.log(`🔧 Traitement de ${this.svgMap.size} SVG uniques trouvés...`);
    
    for (const [iconName, svgInfo] of this.svgMap) {
      console.log(`   - ${iconName} (${svgInfo.filePath})`);
    }
  }

  /**
   * Met à jour le composant Icon avec les nouveaux SVG
   */
  async updateIconComponent() {
    if (this.svgMap.size === 0) {
      console.log('⏭️  Aucun nouveau SVG à ajouter au composant Icon');
      return;
    }
    
    console.log('📝 Mise à jour du composant Icon...');
    
    let content = fs.readFileSync(this.iconComponentPath, 'utf8');
    
    // Trouver la section iconPaths
    const iconPathsMatch = content.match(/(const iconPaths: Record<string, string> = \{)([\s\S]*?)(\};)/);
    if (!iconPathsMatch) {
      throw new Error('Section iconPaths non trouvée dans le composant Icon');
    }
    
    const [fullMatch, start, existingPaths, end] = iconPathsMatch;
    
    // Construire les nouvelles entrées avec commentaire
    let newEntries = '\n    // Icônes ajoutées automatiquement par le script de maintenance\n';
    for (const [iconName, svgInfo] of this.svgMap) {
      newEntries += `    "${iconName}": "${svgInfo.pathData}",\n`;
    }
    
    // Remplacer la section
    const newIconPaths = start + existingPaths + newEntries + end;
    content = content.replace(fullMatch, newIconPaths);
    
    // Sauvegarder
    fs.writeFileSync(this.iconComponentPath, content, 'utf8');
    console.log(`   Ajouté ${this.svgMap.size} nouvelles icônes`);
  }

  /**
   * Remplace les SVG inline par des composants Icon
   */
  async replaceSVGsInFiles() {
    if (this.replacements.length === 0) {
      console.log('⏭️  Aucun remplacement SVG à effectuer');
      return;
    }
    
    console.log('🔄 Remplacement des SVG inline...');
    
    // Grouper les remplacements par fichier
    const fileReplacements = new Map();
    
    for (const replacement of this.replacements) {
      if (!fileReplacements.has(replacement.filePath)) {
        fileReplacements.set(replacement.filePath, []);
      }
      fileReplacements.get(replacement.filePath).push(replacement);
    }
    
    // Traiter chaque fichier
    for (const [filePath, replacements] of fileReplacements) {
      await this.replaceInFile(filePath, replacements);
    }
    
    console.log(`   Traité ${fileReplacements.size} fichiers`);
  }

  /**
   * Effectue les remplacements dans un fichier
   */
  async replaceInFile(filePath, replacements) {
    let content = fs.readFileSync(filePath, 'utf8');
    const relativePath = path.relative(this.srcDir, filePath);
    
    // Trier par position décroissante pour éviter les décalages
    replacements.sort((a, b) => b.position - a.position);
    
    let hasChanges = false;
    
    for (const replacement of replacements) {
      const { fullSvg, iconName } = replacement;
      
      // Extraire les classes CSS du SVG original
      const classMatch = fullSvg.match(/class=["']([^"']+)["']/);
      const sizeClasses = classMatch ? classMatch[1] : '';
      
      // Déterminer la taille basée sur les classes
      let size = 'md';
      if (sizeClasses.includes('h-4 w-4') || sizeClasses.includes('size-4')) {
        size = 'sm';
      } else if (sizeClasses.includes('h-6 w-6') || sizeClasses.includes('size-6')) {
        size = 'lg';
      } else if (sizeClasses.includes('h-8 w-8') || sizeClasses.includes('size-8')) {
        size = 'xl';
      }
      
      // Créer le remplacement
      const iconComponent = `<Icon name="${iconName}" size="${size}" className="${sizeClasses}" />`;
      
      // Remplacer dans le contenu
      content = content.replace(fullSvg, iconComponent);
      hasChanges = true;
    }
    
    if (hasChanges) {
      // Ajouter l'import du composant Icon si nécessaire
      if (!content.includes('import Icon from')) {
        const importPath = this.getRelativeImportPath(filePath, this.iconComponentPath);
        const scriptMatch = content.match(/(<script[^>]*>)/);
        if (scriptMatch) {
          const importStatement = `  import Icon from '${importPath}';\n`;
          content = content.replace(scriptMatch[1], scriptMatch[1] + '\n' + importStatement);
        }
      }
      
      // Sauvegarder le fichier
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`   ✓ ${relativePath} (${replacements.length} remplacements)`);
    }
  }

  /**
   * Calcule le chemin d'import relatif
   */
  getRelativeImportPath(fromFile, toFile) {
    const relativePath = path.relative(path.dirname(fromFile), toFile);
    return relativePath.replace(/\\/g, '/').replace(/\.svelte$/, '');
  }

  /**
   * Génère un fichier HTML de référence avec toutes les icônes
   */
  async generateHTMLReference() {
    console.log('📄 Génération de la documentation HTML...');
    
    // Créer le dossier de sortie si nécessaire
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
    
    // Combiner les icônes existantes et nouvelles
    const allIcons = new Map([...this.existingIcons, ...this.svgMap]);
    
    const html = this.generateHTMLContent(allIcons);
    const outputPath = path.join(this.outputDir, 'icons-reference.html');
    
    fs.writeFileSync(outputPath, html, 'utf8');
    console.log(`   ✓ Documentation générée : ${outputPath}`);
  }

  /**
   * Génère le contenu HTML de la documentation
   */
  generateHTMLContent(icons) {
    const iconsList = Array.from(icons.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    
    return `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Référence des Icônes SVG</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f8fafc;
        }
        .header {
            text-align: center;
            margin-bottom: 40px;
        }
        .header h1 {
            color: #1e293b;
            margin-bottom: 10px;
        }
        .header p {
            color: #64748b;
            font-size: 16px;
        }
        .stats {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            margin-bottom: 30px;
            text-align: center;
        }
        .icons-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
            gap: 20px;
            max-width: 1200px;
            margin: 0 auto;
        }
        .icon-card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            text-align: center;
            transition: transform 0.2s, box-shadow 0.2s;
        }
        .icon-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }
        .icon-display {
            width: 48px;
            height: 48px;
            margin: 0 auto 15px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .icon-display svg {
            width: 32px;
            height: 32px;
            stroke: #374151;
            fill: none;
            stroke-width: 2;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
        .icon-name {
            font-weight: 600;
            color: #1e293b;
            margin-bottom: 8px;
            font-size: 14px;
        }
        .icon-usage {
            font-family: 'Monaco', 'Menlo', monospace;
            font-size: 12px;
            color: #64748b;
            background: #f1f5f9;
            padding: 8px;
            border-radius: 4px;
            cursor: pointer;
            user-select: all;
        }
        .icon-usage:hover {
            background: #e2e8f0;
        }
        .search-box {
            width: 100%;
            max-width: 400px;
            padding: 12px 16px;
            border: 1px solid #d1d5db;
            border-radius: 8px;
            font-size: 16px;
            margin: 0 auto 30px;
            display: block;
        }
        .search-box:focus {
            outline: none;
            border-color: #3b82f6;
            box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }
        .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            color: #64748b;
            font-size: 14px;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>Référence des Icônes SVG</h1>
        <p>Collection complète des icônes disponibles dans le composant Icon</p>
    </div>
    
    <div class="stats">
        <strong>${iconsList.length} icônes</strong> disponibles
    </div>
    
    <input 
        type="text" 
        class="search-box" 
        placeholder="Rechercher une icône..." 
        id="searchBox"
    >
    
    <div class="icons-grid" id="iconsGrid">
        ${iconsList.map(([name, pathData]) => `
        <div class="icon-card" data-name="${name}">
            <div class="icon-display">
                <svg viewBox="0 0 24 24">
                    <path d="${pathData}" />
                </svg>
            </div>
            <div class="icon-name">${name}</div>
            <div class="icon-usage" onclick="copyToClipboard(this)">
                &lt;Icon name="${name}" /&gt;
            </div>
        </div>
        `).join('')}
    </div>
    
    <div class="footer">
        <p>Généré automatiquement le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</p>
        <p>Utilisez le composant <code>&lt;Icon name="nom-icone" /&gt;</code> dans vos fichiers Svelte</p>
    </div>

    <script>
        // Fonction de recherche
        const searchBox = document.getElementById('searchBox');
        const iconsGrid = document.getElementById('iconsGrid');
        const iconCards = document.querySelectorAll('.icon-card');

        searchBox.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();
            
            iconCards.forEach(card => {
                const iconName = card.dataset.name.toLowerCase();
                const isVisible = iconName.includes(searchTerm);
                card.style.display = isVisible ? 'block' : 'none';
            });
        });

        // Fonction pour copier dans le presse-papiers
        function copyToClipboard(element) {
            const text = element.textContent;
            navigator.clipboard.writeText(text).then(() => {
                const original = element.textContent;
                element.textContent = 'Copié !';
                element.style.background = '#dcfce7';
                element.style.color = '#166534';
                
                setTimeout(() => {
                    element.textContent = original;
                    element.style.background = '#f1f5f9';
                    element.style.color = '#64748b';
                }, 1000);
            });
        }
    </script>
</body>
</html>`;
  }

  /**
   * Affiche un résumé des opérations effectuées
   */
  printSummary() {
    console.log('\n📊 Résumé des opérations :');
    console.log(`   • ${this.existingIcons.size} icônes existantes`);
    console.log(`   • ${this.svgMap.size} nouveaux SVG trouvés`);
    console.log(`   • ${this.replacements.length} remplacements effectués`);
    console.log(`   • Documentation HTML générée`);
    
    if (this.svgMap.size > 0) {
      console.log('\n🎨 Nouvelles icônes ajoutées :');
      for (const iconName of this.svgMap.keys()) {
        console.log(`   • ${iconName}`);
      }
    }
  }
}

// Exécution du script
const maintenance = new SVGMaintenance();
maintenance.run().catch(console.error);

export default SVGMaintenance;