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
        this.outputDir = path.join(__dirname, '../.generated'); // Répertoire .generated pour éviter le versioning
        this.reportPath = path.join(__dirname, '../.generated/icon-usage-report.json');
        this.icons = new Map();
        this.iconUsage = new Map();
    }

    async run() {
        console.log('📄 Génération de la documentation des icônes...\n');

        try {
            await this.loadIcons();
            await this.loadUsageData();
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

        // Extraire les icônes du dictionnaire iconPaths avec une regex globale
        const iconPathsMatch = content.match(/const iconPaths: Record<string, string> = \{([\s\S]*?)\};/);
        if (iconPathsMatch) {
            const iconPathsContent = iconPathsMatch[1];

            // Utiliser une regex globale pour trouver toutes les définitions d'icônes
            // Cette regex capture les noms d'icônes suivis de leur définition
            const iconRegex = /["']([^"']+)["']:\s*["']((?:[^"'\\]|\\.)*)["']/g;
            let match;

            while ((match = iconRegex.exec(iconPathsContent)) !== null) {
                const [, name, pathData] = match;
                this.icons.set(name, pathData);
            }

            // Si la regex simple ne fonctionne pas, essayons une approche ligne par ligne
            if (this.icons.size === 0) {
                console.log('   Tentative avec parsing ligne par ligne...');
                const lines = iconPathsContent.split('\n');

                for (const line of lines) {
                    const trimmedLine = line.trim();
                    if (trimmedLine.startsWith('//') || trimmedLine === '' || trimmedLine === '{' || trimmedLine === '}') continue;

                    // Chercher les définitions d'icônes sur une seule ligne
                    const singleLineMatch = trimmedLine.match(/^["']([^"']+)["']:\s*["']([^"']*)["'],?/);
                    if (singleLineMatch) {
                        const [, name, pathData] = singleLineMatch;
                        this.icons.set(name, pathData);
                        continue;
                    }

                    // Chercher les définitions d'icônes qui commencent sur cette ligne
                    const startMatch = trimmedLine.match(/^["']([^"']+)["']:\s*["']/);
                    if (startMatch) {
                        const iconName = startMatch[1];
                        // Pour les icônes multi-lignes, utiliser une valeur par défaut
                        this.icons.set(iconName, 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z');
                    }
                }
            }
        }

        console.log(`   Trouvé ${this.icons.size} icônes`);
    }

    async loadUsageData() {
        console.log('📊 Chargement des données d\'utilisation...');

        if (fs.existsSync(this.reportPath)) {
            try {
                const reportContent = fs.readFileSync(this.reportPath, 'utf8');
                const report = JSON.parse(reportContent);

                for (const [iconName, usageData] of Object.entries(report.iconUsages || {})) {
                    this.iconUsage.set(iconName, {
                        count: usageData.count,
                        files: usageData.files || [],
                        usages: usageData.usages || [] // Détails avec lignes et contexte
                    });
                }

                console.log(`   Chargé les données d'utilisation pour ${this.iconUsage.size} icônes`);
            } catch (error) {
                console.log('   ⚠️  Erreur lors du chargement des données d\'utilisation');
            }
        } else {
            console.log('   ⚠️  Aucune donnée d\'utilisation trouvée (exécutez npm run svg:check-usage)');
        }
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

        // Le répertoire .generated est déjà ignoré par git
    }

    generateHTMLContent() {
        // CORRECTION LOGIQUE : Ne documenter que les icônes qui sont réellement utilisées
        // Si le système est optimisé, il ne devrait y avoir QUE des icônes utilisées

        // Créer la liste des icônes à partir des données d'utilisation (source de vérité)
        const usageIconsList = Array.from(this.iconUsage.entries())
            .map(([name, usage]) => {
                // Récupérer le pathData depuis le composant, ou utiliser une valeur par défaut
                const pathData = this.icons.get(name) || 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';
                return [name, pathData, usage];
            })
            .sort((a, b) => a[0].localeCompare(b[0]));

        // Calculer les statistiques basées sur les icônes réellement utilisées
        const totalIcons = usageIconsList.length;
        const usedIcons = usageIconsList.filter(([name, , usage]) => usage.count > 0);
        const unusedIcons = usageIconsList.filter(([name, , usage]) => usage.count === 0);
        const usagePercentage = totalIcons > 0 ? Math.round((usedIcons.length / totalIcons) * 100) : 0;

        // Trier par utilisation décroissante pour affichage
        const iconsByUsage = usageIconsList.sort((a, b) => {
            const usageA = a[2].count || 0;
            const usageB = b[2].count || 0;
            if (usageB !== usageA) return usageB - usageA;
            return a[0].localeCompare(b[0]);
        });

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
            display: flex;
            justify-content: space-around;
            flex-wrap: wrap;
            gap: 20px;
        }
        .stat-item {
            text-align: center;
            flex: 1;
            min-width: 150px;
        }
        .stats strong {
            font-size: 24px;
            color: #3b82f6;
            display: block;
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
        .icon-card.unused {
            opacity: 0.6;
            border: 2px dashed #e5e7eb;
        }
        .icon-card.unused:hover {
            opacity: 0.8;
        }
        .icon-stats {
            margin-bottom: 12px;
            text-align: center;
        }
        .usage-count {
            font-size: 12px;
            font-weight: 600;
            color: #059669;
            background: #ecfdf5;
            padding: 2px 8px;
            border-radius: 12px;
            display: inline-block;
        }
        .usage-count.unused {
            color: #dc2626;
            background: #fef2f2;
        }
        .usage-files {
            margin-top: 8px;
            font-size: 10px;
            color: #6b7280;
            text-align: left;
        }
        .usage-files small {
            display: block;
            margin-bottom: 6px;
            font-weight: 600;
            text-align: center;
        }
        .file-usage {
            background: #f9fafb;
            border: 1px solid #e5e7eb;
            border-radius: 6px;
            padding: 6px 8px;
            margin: 4px 0;
            font-family: 'SF Mono', 'Monaco', 'Menlo', monospace;
        }
        .file-name {
            font-weight: 600;
            color: #374151;
            display: block;
            margin-bottom: 2px;
        }
        .file-lines {
            color: #6b7280;
            font-size: 9px;
        }
        .line-number {
            color: #3b82f6;
            font-weight: 600;
        }
        .file-more {
            color: #9ca3af;
            font-style: italic;
            text-align: center;
            padding: 4px;
        }
        .usage-details {
            max-height: 120px;
            overflow-y: auto;
            scrollbar-width: thin;
            scrollbar-color: #cbd5e1 #f1f5f9;
        }
        .usage-details::-webkit-scrollbar {
            width: 4px;
        }
        .usage-details::-webkit-scrollbar-track {
            background: #f1f5f9;
            border-radius: 2px;
        }
        .usage-details::-webkit-scrollbar-thumb {
            background: #cbd5e1;
            border-radius: 2px;
        }
        .show-more-btn {
            background: #f3f4f6;
            border: 1px solid #d1d5db;
            border-radius: 4px;
            padding: 4px 8px;
            font-size: 9px;
            color: #374151;
            cursor: pointer;
            margin-top: 4px;
            transition: all 0.2s;
        }
        .show-more-btn:hover {
            background: #e5e7eb;
            border-color: #9ca3af;
        }
        .usage-code {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 3px;
            padding: 2px 4px;
            font-family: 'SF Mono', 'Monaco', 'Menlo', monospace;
            font-size: 8px;
            color: #475569;
            margin-top: 2px;
            display: none;
        }
        .usage-expanded .usage-code {
            display: block;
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
            <div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 8px; padding: 16px; margin: 20px 0; text-align: center;">
                <strong style="color: #92400e; font-size: 18px;">📅 Dernière génération : ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</strong>
                <br>
                <small style="color: #78350f; margin-top: 8px; display: block;">Actualisez cette page si vous avez modifié des icônes</small>
            </div>
        </div>
        
        <div class="stats">
            <div class="stat-item">
                <strong>${totalIcons}</strong> icônes au total
            </div>
            <div class="stat-item">
                <strong>${usedIcons.length}</strong> icônes utilisées (${usagePercentage}%)
            </div>
            <div class="stat-item">
                <strong>${unusedIcons.length}</strong> icônes inutilisées
            </div>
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
            ${iconsByUsage.map(([name, pathData, usage]) => {
            const usageCount = usage?.count || 0;
            const usages = usage?.usages || [];
            const isUnused = usageCount === 0;

            // Grouper les utilisations par fichier
            const fileUsages = new Map();
            usages.forEach(usage => {
                if (!fileUsages.has(usage.file)) {
                    fileUsages.set(usage.file, []);
                }
                fileUsages.get(usage.file).push(usage);
            });

            return `
            <div class="icon-card ${isUnused ? 'unused' : ''}" data-name="${name}" data-usage="${usageCount}">
                <div class="icon-display">
                    <svg viewBox="0 0 24 24">
                        <path d="${pathData}" />
                    </svg>
                </div>
                <div class="icon-name">${name}</div>
                <div class="icon-stats">
                    <span class="usage-count ${isUnused ? 'unused' : ''}">${usageCount} utilisation${usageCount !== 1 ? 's' : ''}</span>
                    ${fileUsages.size > 0 ? `
                    <div class="usage-files">
                        <small>Utilisée dans :</small>
                        <div class="usage-details">
                            ${Array.from(fileUsages.entries()).slice(0, 3).map(([file, usages]) => `
                            <div class="file-usage">
                                <div class="file-name">${file.replace(/^.*[\\\/]/, '')}</div>
                                <div class="file-lines">
                                    ${usages.slice(0, 2).map(u => `<span class="line-number">L${u.line}</span>`).join(', ')}${usages.length > 2 ? ` +${usages.length - 2}` : ''}
                                </div>
                                ${usages.slice(0, 1).map(u => `<div class="usage-code">${u.usage}</div>`).join('')}
                            </div>
                            `).join('')}
                            ${fileUsages.size > 3 ? `
                            <button class="show-more-btn" onclick="toggleDetails(this, '${name}')">
                                Voir tous les détails (${usageCount} utilisations)
                            </button>
                            ` : ''}
                            ${fileUsages.size > 5 ? `<div class="file-more">+${fileUsages.size - 5} autres fichiers</div>` : ''}
                        </div>
                    </div>
                    ` : ''}
                </div>
                <div class="icon-usage" onclick="copyToClipboard(this)">
                    &lt;Icon name="${name}" /&gt;
                </div>
                
                ${usages.length > 0 ? `
                <div class="usage-code" style="margin-top: 8px; display: none;">
                    <strong>Toutes les utilisations :</strong><br>
                    ${usages.map(u => `
                        <div style="margin: 4px 0; padding: 2px 0; border-bottom: 1px solid #e2e8f0;">
                            <div style="font-weight: 600; color: #374151;">${u.file.replace(/^.*[\\\/]/, '')}</div>
                            <div style="color: #6b7280;">Ligne ${u.line}: <code style="background: #f1f5f9; padding: 1px 3px; border-radius: 2px;">${u.usage}</code></div>
                        </div>
                    `).join('')}
                </div>
                ` : ''}
            </div>
            `;
        }).join('')}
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

        // Fonction pour afficher/masquer les détails complets
        function toggleDetails(button, iconName) {
            const card = button.closest('.icon-card');
            const detailsDiv = card.querySelector('.usage-code[style*="margin-top: 8px"]');
            const isExpanded = detailsDiv && detailsDiv.style.display !== 'none';
            
            if (isExpanded) {
                detailsDiv.style.display = 'none';
                button.textContent = button.textContent.replace('Masquer', 'Voir tous');
            } else {
                if (detailsDiv) {
                    detailsDiv.style.display = 'block';
                    button.textContent = button.textContent.replace('Voir tous', 'Masquer');
                }
            }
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