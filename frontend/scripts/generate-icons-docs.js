#!/usr/bin/env node

/**
 * Script simple pour générer la documentation HTML des icônes
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class IconsDocsGenerator {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.iconComponentPath = path.join(this.srcDir, 'lib/components/ui/Icon.svelte');
    this.outputDir = path.join(__dirname, '../docs');
    this.icons = new Map();
  }

  async run() {
    console.log('📄 Génération de la documentation des icônes...\n');
    
    try {
      await this.loadIcons();
      await this.generateHTMLReference();
      console.log('\n✅ Documentation générée avec succès !');
    } catch (error) {
      console.error('❌ Erreur :', error);
      process.exit(1);
    }
  }

  async loadIcons() {
    console.log('📖 Chargement des icônes...');
    
    if (!fs.existsSync(this.iconComponentPath)) {
      throw new Error(`Composant Icon non trouvé : ${this.iconComponentPath}`);
    }
    
    const content = fs.readFileSync(this.iconComponentPath, 'utf8');
    
    // Extraire les icônes du dictionnaire iconPaths
    const iconPathsMatch = content.match(/const iconPaths: Record<string, string> = \{([\s\S]*?)\};/);
    if (iconPathsMatch) {
      const iconPathsContent = iconPathsMatch[1];
      const iconMatches = iconPathsContent.matchAll(/["']([^"']+)["']:\s*["'](.*?)["'],?/g);
      
      for (const match of iconMatches) {
        const [, name, pathData] = match;
        this.icons.set(name, pathData);
      }
    }
    
    console.log(`   Trouvé ${this.icons.size} icônes`);
  }

  async generateHTMLReference() {
    console.log('📝 Génération du fichier HTML...');
    
    // Créer le dossier de sortie si nécessaire
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
    
    const html = this.generateHTMLContent();
    const outputPath = path.join(this.outputDir, 'icons-reference.html');
    
    fs.writeFileSync(outputPath, html, 'utf8');
    console.log(`   ✓ Documentation générée : ${outputPath}`);
  }

  generateHTMLContent() {
    const iconsList = Array.from(this.icons.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    
    return `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Référence des Icônes SVG</title>
    <style>
        * {
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f8fafc;
            line-height: 1.6;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
        }
        .header {
            text-align: center;
            margin-bottom: 40px;
        }
        .header h1 {
            color: #1e293b;
            margin-bottom: 10px;
            font-size: 2.5rem;
        }
        .header p {
            color: #64748b;
            font-size: 18px;
            margin: 0;
        }
        .stats {
            background: white;
            padding: 20px;
            border-radius: 12px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            margin-bottom: 30px;
            text-align: center;
        }
        .stats strong {
            font-size: 24px;
            color: #3b82f6;
        }
        .search-container {
            margin-bottom: 30px;
            text-align: center;
        }
        .search-box {
            width: 100%;
            max-width: 400px;
            padding: 12px 16px;
            border: 2px solid #e5e7eb;
            border-radius: 8px;
            font-size: 16px;
            transition: border-color 0.2s;
        }
        .search-box:focus {
            outline: none;
            border-color: #3b82f6;
            box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }
        .icons-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
            gap: 20px;
        }
        .icon-card {
            background: white;
            padding: 24px;
            border-radius: 12px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            text-align: center;
            transition: all 0.2s ease;
            border: 2px solid transparent;
        }
        .icon-card:hover {
            transform: translateY(-4px);
            box-shadow: 0 8px 25px rgba(0,0,0,0.15);
            border-color: #3b82f6;
        }
        .icon-display {
            width: 64px;
            height: 64px;
            margin: 0 auto 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #f8fafc;
            border-radius: 12px;
            transition: background-color 0.2s;
        }
        .icon-card:hover .icon-display {
            background: #eff6ff;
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
            margin-bottom: 12px;
            font-size: 16px;
        }
        .icon-usage {
            font-family: 'SF Mono', 'Monaco', 'Menlo', monospace;
            font-size: 13px;
            color: #64748b;
            background: #f1f5f9;
            padding: 10px 12px;
            border-radius: 6px;
            cursor: pointer;
            user-select: all;
            transition: all 0.2s;
            border: 1px solid #e2e8f0;
        }
        .icon-usage:hover {
            background: #e2e8f0;
            border-color: #cbd5e1;
        }
        .icon-usage.copied {
            background: #dcfce7 !important;
            color: #166534 !important;
            border-color: #bbf7d0 !important;
        }
        .footer {
            text-align: center;
            margin-top: 60px;
            padding-top: 30px;
            border-top: 1px solid #e5e7eb;
            color: #64748b;
            font-size: 14px;
        }
        .footer p {
            margin: 8px 0;
        }
        .footer code {
            background: #f1f5f9;
            padding: 2px 6px;
            border-radius: 4px;
            font-family: 'SF Mono', 'Monaco', 'Menlo', monospace;
        }
        .no-results {
            text-align: center;
            padding: 60px 20px;
            color: #64748b;
        }
        .no-results h3 {
            color: #374151;
            margin-bottom: 8px;
        }
        @media (max-width: 768px) {
            .icons-grid {
                grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
                gap: 16px;
            }
            .icon-card {
                padding: 20px;
            }
            .header h1 {
                font-size: 2rem;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎨 Référence des Icônes</h1>
            <p>Collection complète des icônes disponibles dans le composant Icon</p>
        </div>
        
        <div class="stats">
            <strong>${iconsList.length}</strong> icônes disponibles
        </div>
        
        <div class="search-container">
            <input 
                type="text" 
                class="search-box" 
                placeholder="Rechercher une icône..." 
                id="searchBox"
            >
        </div>
        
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
        
        <div class="no-results" id="noResults" style="display: none;">
            <h3>Aucune icône trouvée</h3>
            <p>Essayez avec un autre terme de recherche</p>
        </div>
        
        <div class="footer">
            <p><strong>Généré automatiquement</strong> le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</p>
            <p>Utilisez le composant <code>&lt;Icon name="nom-icone" /&gt;</code> dans vos fichiers Svelte</p>
            <p>Tailles disponibles : <code>xs</code>, <code>sm</code>, <code>md</code>, <code>lg</code>, <code>xl</code>, <code>2xl</code></p>
        </div>
    </div>

    <script>
        // Fonction de recherche
        const searchBox = document.getElementById('searchBox');
        const iconsGrid = document.getElementById('iconsGrid');
        const noResults = document.getElementById('noResults');
        const iconCards = document.querySelectorAll('.icon-card');

        searchBox.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase().trim();
            let visibleCount = 0;
            
            iconCards.forEach(card => {
                const iconName = card.dataset.name.toLowerCase();
                const isVisible = !searchTerm || iconName.includes(searchTerm);
                card.style.display = isVisible ? 'block' : 'none';
                if (isVisible) visibleCount++;
            });
            
            // Afficher/masquer le message "aucun résultat"
            noResults.style.display = visibleCount === 0 ? 'block' : 'none';
            iconsGrid.style.display = visibleCount === 0 ? 'none' : 'grid';
        });

        // Fonction pour copier dans le presse-papiers
        function copyToClipboard(element) {
            const text = element.textContent;
            navigator.clipboard.writeText(text).then(() => {
                const original = element.textContent;
                element.textContent = '✓ Copié !';
                element.classList.add('copied');
                
                setTimeout(() => {
                    element.textContent = original;
                    element.classList.remove('copied');
                }, 1500);
            }).catch(() => {
                // Fallback pour les navigateurs plus anciens
                const textArea = document.createElement('textarea');
                textArea.value = text;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                
                const original = element.textContent;
                element.textContent = '✓ Copié !';
                element.classList.add('copied');
                
                setTimeout(() => {
                    element.textContent = original;
                    element.classList.remove('copied');
                }, 1500);
            });
        }

        // Raccourci clavier pour la recherche
        document.addEventListener('keydown', function(e) {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                searchBox.focus();
            }
        });
    </script>
</body>
</html>`;
  }
}

// Exécution du script
const generator = new IconsDocsGenerator();
generator.run().catch(console.error);