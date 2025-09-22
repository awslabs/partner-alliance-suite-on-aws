/**
 * Outil d'audit des textes codés en dur
 * Scanne les fichiers Svelte et TypeScript pour identifier les textes français non traduits
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { join, extname, relative } from 'path';
import type { TranslationContext } from '../types';
  import { t } from '$lib/i18n';

/**
 * Interface pour un texte codé en dur détecté
 */
export interface HardcodedText {
  /** Chemin du fichier contenant le texte */
  file: string;
  /** Numéro de ligne */
  line: number;
  /** Numéro de colonne */
  column: number;
  /** Texte français détecté */
  text: string;
  /** Contexte où le texte a été trouvé */
  context: 'template' | 'script' | 'attribute' | 'string';
  /** Clé de traduction suggérée */
  suggestedKey?: string;
  /** Domaine métier suggéré */
  domain?: string;
  /** Type d'élément UI suggéré */
  elementType?: TranslationContext['type'];
  /** Ligne complète pour le contexte */
  fullLine?: string;
}

/**
 * Interface pour le rapport d'audit
 */
export interface AuditReport {
  /** Nombre total de fichiers scannés */
  totalFiles: number;
  /** Nombre total de textes détectés */
  totalTexts: number;
  /** Textes groupés par domaine */
  textsByDomain: Record<string, HardcodedText[]>;
  /** Textes groupés par type */
  textsByType: Record<string, HardcodedText[]>;
  /** Nombre estimé de clés de traduction nécessaires */
  estimatedKeys: number;
  /** Statistiques par fichier */
  fileStats: Record<string, number>;
  /** Date de génération du rapport */
  generatedAt: string;
  /** Durée du scan en millisecondes */
  scanDuration: number;
}

/**
 * Classe principale pour l'audit des textes codés en dur
 */
export class TranslationAuditor {
  private static readonly FRENCH_TEXT_PATTERNS = [
    // Mots français courants avec accents
    /\b(?:à|de|du|des|le|la|les|un|une|et|ou|avec|pour|dans|sur|par|ce|cette|ces|qui|que|dont|où|très|plus|moins|bien|mal|tout|tous|toute|toutes|être|avoir|faire|aller|venir|voir|savoir|pouvoir|vouloir|devoir|dire|prendre|donner|mettre|partir|sortir|entrer|monter|descendre|passer|rester|devenir|tenir|porter|suivre|vivre|mourir|naître|grandir|changer|créer|modifier|supprimer|ajouter|enregistrer|sauvegarder|annuler|confirmer|valider|rechercher|filtrer|trier|exporter|importer|télécharger|envoyer|recevoir|ouvrir|fermer|nouveau|nouvelle|ancien|ancienne|premier|première|dernier|dernière|suivant|suivante|précédent|précédente|actuel|actuelle|futur|future|passé|passée|présent|présente|disponible|indisponible|actif|active|inactif|inactive|public|publique|privé|privée|gratuit|gratuite|payant|payante|obligatoire|facultatif|facultative|nécessaire|inutile|important|importante|urgent|urgente|normal|normale|spécial|spéciale|général|générale|particulier|particulière|simple|complexe|facile|difficile|rapide|lent|lente|grand|grande|petit|petite|haut|haute|bas|basse|long|longue|court|courte|large|étroit|étroite|épais|épaisse|mince|fin|fine|gros|grosse|maigre|fort|forte|faible|dur|dure|mou|molle|chaud|chaude|froid|froide|sec|sèche|humide|propre|sale|neuf|neuve|vieux|vieille|jeune|âgé|âgée|beau|belle|laid|laide|bon|bonne|mauvais|mauvaise|meilleur|meilleure|pire|excellent|excellente|parfait|parfaite|correct|correcte|incorrect|incorrecte|vrai|vraie|faux|fausse|juste|injuste|égal|égale|différent|différente|même|autre|plusieurs|quelques|beaucoup|peu|assez|trop|encore|déjà|jamais|toujours|souvent|parfois|rarement|maintenant|aujourd|hier|demain|bientôt|tard|tôt|avant|après|pendant|depuis|jusqu|vers|chez|contre|entre|parmi|selon|malgré|grâce|cause|effet|raison|but|objectif|résultat|conséquence|avantage|inconvénient|problème|solution|question|réponse|demande|offre|commande|livraison|paiement|facture|devis|contrat|accord|désaccord|succès|échec|erreur|faute|correction|amélioration|développement|croissance|diminution|augmentation|réduction|changement|modification|transformation|évolution|révolution|innovation|tradition|modernité|technologie|science|art|culture|société|économie|politique|histoire|géographie|nature|environnement|écologie|santé|maladie|médecine|éducation|formation|apprentissage|enseignement|école|université|travail|emploi|métier|profession|entreprise|société|organisation|association|groupe|équipe|famille|ami|amie|personne|individu|homme|femme|enfant|adulte|client|cliente|utilisateur|utilisatrice|visiteur|visiteuse|membre|participant|participante|responsable|directeur|directrice|manager|chef|employé|employée|collègue|partenaire|concurrent|concurrente|fournisseur|fournisseuse|vendeur|vendeuse|acheteur|acheteuse|consommateur|consommatrice)\b/gi,
    
    // Expressions françaises courantes
    /\b(?:c'est|c'était|il y a|il faut|il peut|il doit|je suis|tu es|il est|elle est|nous sommes|vous êtes|ils sont|elles sont|j'ai|tu as|il a|elle a|nous avons|vous avez|ils ont|elles ont|je fais|tu fais|il fait|elle fait|nous faisons|vous faites|ils font|elles font|je vais|tu vas|il va|elle va|nous allons|vous allez|ils vont|elles vont|je veux|tu veux|il veut|elle veut|nous voulons|vous voulez|ils veulent|elles veulent|je peux|tu peux|il peut|elle peut|nous pouvons|vous pouvez|ils peuvent|elles peuvent|je dois|tu dois|il doit|elle doit|nous devons|vous devez|ils doivent|elles doivent)\b/gi,
    
    // Mots avec caractères spéciaux français
    /\b\w*[àâäéèêëïîôöùûüÿçÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇ]\w*\b/g,
    
    // Phrases complètes en français (au moins 3 mots avec des mots français)
    /\b(?:[A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇ][a-zàâäéèêëïîôöùûüÿç]+\s+){2,}[a-zàâäéèêëïîôöùûüÿç]+\b/g
  ];

  private static readonly DOMAIN_KEYWORDS = {
    businessPlan: ['business', 'plan', 'stratégie', 'objectif', 'analyse', 'marché'],
    swot: ['swot', 'force', 'faiblesse', 'opportunité', 'menace', 'analyse'],
    cvp: ['cvp', 'valeur', 'proposition', 'client', 'segment', 'canvas'],
    solutionMatrix: ['matrice', 'solution', 'problème', 'innovation', 'technologie'],
    customerReferences: ['référence', 'client', 'témoignage', 'cas', 'étude'],
    apnDesignations: ['apn', 'désignation', 'certification', 'partenaire', 'aws'],
    enterprise: ['entreprise', 'company', 'société', 'organisation', 'business', 'corporate'],
    common: ['commun', 'général', 'action', 'bouton', 'formulaire', 'validation'],
    navigation: ['navigation', 'menu', 'lien', 'breadcrumb', 'retour']
  };

  private static readonly ELEMENT_TYPE_KEYWORDS = {
    title: ['titre', 'heading', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    action: ['bouton', 'button', 'btn', 'action', 'cliquer', 'click'],
    description: ['description', 'texte', 'paragraphe', 'explication'],
    error: ['erreur', 'error', 'échec', 'problème', 'invalide'],
    placeholder: ['placeholder', 'exemple', 'saisir', 'entrer'],
    tooltip: ['tooltip', 'aide', 'info', 'information', 'bulle'],
    message: ['message', 'notification', 'alerte', 'succès'],
    label: ['label', 'libellé', 'étiquette', 'nom']
  };

  /**
   * Scanne tout le projet pour identifier les textes codés en dur
   */
  static async auditProject(rootPath: string = 'frontend/src'): Promise<AuditReport> {
    const startTime = Date.now();
    const allTexts: HardcodedText[] = [];
    const fileStats: Record<string, number> = {};

    console.log('🔍 Début de l\'audit des textes codés en dur...');

    try {
      const files = this.getAllFiles(rootPath, ['.svelte', '.ts', '.js']);
      console.log(`📁 ${files.length} fichiers à scanner`);

      for (const file of files) {
        try {
          const texts = await this.auditFile(file);
          allTexts.push(...texts);
          fileStats[file] = texts.length;
          
          if (texts.length > 0) {
            console.log(`📄 ${file}: ${texts.length} texte(s) détecté(s)`);
          }
        } catch (error) {
          console.warn(`⚠️ Erreur lors du scan de ${file}:`, error);
        }
      }

      const report = this.generateReport(allTexts, files.length, startTime, fileStats);
      console.log(`✅ Audit terminé: ${report.totalTexts} textes détectés dans ${report.totalFiles} fichiers`);
      
      return report;
    } catch (error) {
      console.error('❌ Erreur lors de l\'audit:', error);
      throw error;
    }
  }

  /**
   * Scanne un fichier spécifique pour les textes codés en dur
   */
  static async auditFile(filePath: string): Promise<HardcodedText[]> {
    try {
      const content = readFileSync(filePath, 'utf-8');
      const lines = content.split('\n');
      const texts: HardcodedText[] = [];

      for (let lineIndex: number = 0; lineIndex < lines.length; lineIndex++) {
        const line = lines[lineIndex];
        const lineNumber = lineIndex + 1;

        // Scanner selon le type de fichier
        if (filePath.endsWith('.svelte')) {
          texts.push(...this.scanSvelteFile(line, lineNumber, filePath));
        } else if (filePath.endsWith('.ts') || filePath.endsWith('.js')) {
          texts.push(...this.scanTypeScriptFile(line, lineNumber, filePath));
        }
      }

      return texts;
    } catch (error) {
      console.error(`Erreur lors du scan de ${filePath}:`, error);
      return [];
    }
  }

  /**
   * Scanne une ligne d'un fichier Svelte
   */
  private static scanSvelteFile(line: string, lineNumber: number, filePath: string): HardcodedText[] {
    const texts: HardcodedText[] = [];

    // Scanner les templates Svelte (entre balises HTML)
    texts.push(...this.scanTemplate(line, lineNumber, filePath));
    
    // Scanner les attributs HTML
    texts.push(...this.scanAttributes(line, lineNumber, filePath));
    
    // Scanner les scripts (entre <script> et </script>)
    texts.push(...this.scanScript(line, lineNumber, filePath));

    return texts;
  }

  /**
   * Scanne une ligne d'un fichier TypeScript/JavaScript
   */
  private static scanTypeScriptFile(line: string, lineNumber: number, filePath: string): HardcodedText[] {
    return this.scanScript(line, lineNumber, filePath);
  }

  /**
   * Scanne les templates HTML/Svelte
   */
  private static scanTemplate(line: string, lineNumber: number, filePath: string): HardcodedText[] {
    const texts: HardcodedText[] = [];
    
    // Ignorer les lignes de script et de style
    if (line.trim().includes('<script') || line.trim().includes('<style') || 
        line.trim().includes('</script>') || line.trim().includes('</style>')) {
      return texts;
    }

    // Chercher du texte français dans le contenu des balises
    const templateTextRegex = />([^<]+)</g;
    let match;
    
    while ((match = templateTextRegex.exec(line)) !== null) {
      const text = match[1].trim();
      if (this.isFrenchText(text) && !this.isTranslationCall(text)) {
        texts.push({
          file: filePath,
          line: lineNumber,
          column: match.index,
          text: text,
          context: 'template',
          fullLine: line.trim(),
          ...this.generateSuggestions(text, filePath)
        });
      }
    }

    return texts;
  }

  /**
   * Scanne les attributs HTML
   */
  private static scanAttributes(line: string, lineNumber: number, filePath: string): HardcodedText[] {
    const texts: HardcodedText[] = [];
    
    // Attributs à scanner
    const attributePatterns = [
      /placeholder=["']([^"']+)["']/g,
      /title=["']([^"']+)["']/g,
      /alt=["']([^"']+)["']/g,
      /aria-label=["']([^"']+)["']/g,
      /data-tip=["']([^"']+)["']/g
    ];

    for (const pattern of attributePatterns) {
      let match;
      while ((match = pattern.exec(line)) !== null) {
        const text = match[1].trim();
        if (this.isFrenchText(text) && !this.isTranslationCall(text)) {
          texts.push({
            file: filePath,
            line: lineNumber,
            column: match.index,
            text: text,
            context: 'attribute',
            fullLine: line.trim(),
            ...this.generateSuggestions(text, filePath)
          });
        }
      }
    }

    return texts;
  }

  /**
   * Scanne le code JavaScript/TypeScript
   */
  private static scanScript(line: string, lineNumber: number, filePath: string): HardcodedText[] {
    const texts: HardcodedText[] = [];
    
    // Ignorer les commentaires
    if (line.trim().startsWith('//') || line.trim().startsWith('/*') || line.trim().startsWith('*')) {
      return texts;
    }

    // Chercher les chaînes de caractères
    const stringPatterns = [
      /"([^"\\]*(\\.[^"\\]*)*)"/g,  // Chaînes avec guillemets doubles
      /'([^'\\]*(\\.[^'\\]*)*)'/g,  // Chaînes avec guillemets simples
      /`([^`\\]*(\\.[^`\\]*)*)`/g   // Template literals
    ];

    for (const pattern of stringPatterns) {
      let match;
      while ((match = pattern.exec(line)) !== null) {
        const text = match[1].trim();
        if (this.isFrenchText(text) && !this.isTranslationCall(line)) {
          texts.push({
            file: filePath,
            line: lineNumber,
            column: match.index,
            text: text,
            context: 'string',
            fullLine: line.trim(),
            ...this.generateSuggestions(text, filePath)
          });
        }
      }
    }

    return texts;
  }

  /**
   * Vérifie si un texte est en français
   */
  private static isFrenchText(text: string): boolean {
    if (!text || text.length < 2) return false;
    
    // Ignorer les textes qui sont clairement techniques
    if (this.isTechnicalText(text)) return false;
    
    // Vérifier avec les patterns français
    return this.FRENCH_TEXT_PATTERNS.some(pattern => pattern.test(text));
  }

  /**
   * Vérifie si un texte est technique (URLs, emails, etc.)
   */
  private static isTechnicalText(text: string): boolean {
    const technicalPatterns = [
      /^https?:\/\//,           // URLs
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, // Emails
      /^[A-Z_][A-Z0-9_]*$/,     // Constantes
      /^\d+(\.\d+)*$/,          // Versions/nombres
      /^[a-z]+[A-Z]/,           // camelCase
      /^[a-z-]+$/,              // kebab-case
      /^[a-z_]+$/,              // snake_case
      /^\$[a-zA-Z]/,            // Variables Svelte
      /^{.*}$/,                 // Expressions Svelte
      /^class:/,                // Directives Svelte
      /^on:/,                   // Event handlers Svelte
    ];

    return technicalPatterns.some(pattern => pattern.test(text));
  }

  /**
   * Vérifie si une ligne contient déjà un appel de traduction
   */
  private static isTranslationCall(text: string): boolean {
    const translationPatterns = [
      /\$_\(/,                  // svelte-i18n
      /\$t\(/,                  // Alternative
      /t\(/,                    // Fonction t
      /translate\(/,            // Fonction translate
      /i18n\./,                 // Objet i18n
    ];

    return translationPatterns.some(pattern => pattern.test(text));
  }

  /**
   * Génère des suggestions pour une clé de traduction
   */
  private static generateSuggestions(text: string, filePath: string): Partial<HardcodedText> {
    const domain = this.suggestDomain(text, filePath);
    const elementType = this.suggestElementType(text, filePath);
    const suggestedKey = this.suggestKey(text, domain, elementType);

    return {
      domain,
      elementType,
      suggestedKey
    };
  }

  /**
   * Suggère un domaine basé sur le texte et le chemin du fichier
   */
  private static suggestDomain(text: string, filePath: string): string {
    const lowerText = text.toLowerCase();
    const lowerPath = filePath.toLowerCase();

    // Vérifier le chemin du fichier d'abord
    for (const [domain, keywords] of Object.entries(this.DOMAIN_KEYWORDS)) {
      if (keywords.some(keyword => lowerPath.includes(keyword))) {
        return domain;
      }
    }

    // Vérifier le contenu du texte
    for (const [domain, keywords] of Object.entries(this.DOMAIN_KEYWORDS)) {
      if (keywords.some(keyword => lowerText.includes(keyword))) {
        return domain;
      }
    }

    return 'common';
  }

  /**
   * Suggère un type d'élément basé sur le texte
   */
  private static suggestElementType(text: string, filePath: string): TranslationContext['type'] {
    const lowerText = text.toLowerCase();

    for (const [type, keywords] of Object.entries(this.ELEMENT_TYPE_KEYWORDS)) {
      if (keywords.some(keyword => lowerText.includes(keyword))) {
        return type as TranslationContext['type'];
      }
    }

    // Heuristiques basées sur la longueur et le contenu
    if (text.length < 20 && text.includes('?')) return 'message';
    if (text.length < 15) return 'action';
    if (text.length > 50) return 'description';
    
    return 'label';
  }

  /**
   * Suggère une clé de traduction
   */
  private static suggestKey(text: string, domain: string, elementType: TranslationContext['type']): string {
    // Nettoyer le texte pour créer une clé
    const cleanText = text
      .toLowerCase()
      .replace(/[àâäéèêëïîôöùûüÿç]/g, (char: any) => {
        const map: Record<string, string> = {
          'à': 'a', 'â': 'a', 'ä': 'a',
          'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
          'ï': 'i', 'î': 'i',
          'ô': 'o', 'ö': 'o',
          'ù': 'u', 'û': 'u', 'ü': 'u',
          'ÿ': 'y',
          'ç': 'c'
        };
        return map[char] || char;
      })
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, '_')
      .substring(0, 30);

    return `${domain}.${elementType}.${cleanText}`;
  }

  /**
   * Génère le rapport d'audit
   */
  private static generateReport(
    allTexts: HardcodedText[], 
    totalFiles: number, 
    startTime: number,
    fileStats: Record<string, number>
  ): AuditReport {
    const textsByDomain: Record<string, HardcodedText[]> = {};
    const textsByType: Record<string, HardcodedText[]> = {};

    // Grouper par domaine et type
    for (const text of allTexts) {
      const domain = text.domain || 'unknown';
      const type = text.context;

      if (!textsByDomain[domain]) textsByDomain[domain] = [];
      if (!textsByType[type]) textsByType[type] = [];

      textsByDomain[domain].push(text);
      textsByType[type].push(text);
    }

    // Estimer le nombre de clés uniques nécessaires
    const uniqueTexts = new Set(allTexts.map(t => t.text.toLowerCase()));
    const estimatedKeys = uniqueTexts.size;

    return {
      totalFiles,
      totalTexts: allTexts.length,
      textsByDomain,
      textsByType,
      estimatedKeys,
      fileStats,
      generatedAt: new Date().toISOString(),
      scanDuration: Date.now() - startTime
    };
  }

  /**
   * Obtient tous les fichiers d'un répertoire avec les extensions spécifiées
   */
  private static getAllFiles(dirPath: string, extensions: string[]): string[] {
    const files: string[] = [];

    try {
      const items = readdirSync(dirPath);

      for (const item of items) {
        const fullPath = join(dirPath, item);
        const stat = statSync(fullPath);

        if (stat.isDirectory()) {
          // Ignorer certains répertoires
          if (!['node_modules', '.git', '.svelte-kit', 'build', 'dist'].includes(item)) {
            files.push(...this.getAllFiles(fullPath, extensions));
          }
        } else if (stat.isFile()) {
          const ext = extname(fullPath);
          if (extensions.includes(ext)) {
            files.push(fullPath);
          }
        }
      }
    } catch (error) {
      console.warn(`Impossible de lire le répertoire ${dirPath}:`, error);
    }

    return files;
  }

  /**
   * Exporte le rapport en format JSON
   */
  static exportReportAsJSON(report: AuditReport): string {
    return JSON.stringify(report, null, 2);
  }

  /**
   * Exporte le rapport en format CSV
   */
  static exportReportAsCSV(report: AuditReport): string {
    const headers = ['File', 'Line', 'Column', 'Text', 'Context', 'Domain', 'ElementType', 'SuggestedKey'];
    const rows = [headers.join(',')];

    for (const texts of Object.values(report.textsByDomain)) {
      for (const text of texts) {
        const row = [
          `"${text.file}"`,
          text.line.toString(),
          text.column.toString(),
          `"${text.text.replace(/"/g, '""')}"`,
          text.context,
          text.domain || '',
          text.elementType || '',
          `"${text.suggestedKey || ''}"`
        ];
        rows.push(row.join(','));
      }
    }

    return rows.join('\n');
  }

  /**
   * Exporte le rapport en format HTML
   */
  static exportReportAsHTML(report: AuditReport): string {
    const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rapport d'Audit i18n</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background: #f5f5f5; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
        .stats { display: flex; gap: 20px; margin-bottom: 20px; }
        .stat { background: #e3f2fd; padding: 15px; border-radius: 5px; text-align: center; }
        .stat h3 { margin: 0; color: #1976d2; }
        .stat p { margin: 5px 0 0 0; font-size: 24px; font-weight: bold; }
        .section { margin-bottom: 30px; }
        .section h2 { color: #333; border-bottom: 2px solid #ddd; padding-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f5f5f5; }
        .text-preview { max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .domain-tag { background: #4caf50; color: white; padding: 2px 6px; border-radius: 3px; font-size: 12px; }
        .context-tag { background: #ff9800; color: white; padding: 2px 6px; border-radius: 3px; font-size: 12px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>📊 Rapport d'Audit i18n</h1>
        <p>Généré le ${new Date(report.generatedAt).toLocaleString('fr-FR')}</p>
        <p>Durée du scan: ${report.scanDuration}ms</p>
    </div>

    <div class="stats">
        <div class="stat">
            <h3>Fichiers scannés</h3>
            <p>${report.totalFiles}</p>
        </div>
        <div class="stat">
            <h3>Textes détectés</h3>
            <p>${report.totalTexts}</p>
        </div>
        <div class="stat">
            <h3>Clés estimées</h3>
            <p>${report.estimatedKeys}</p>
        </div>
    </div>

    <div class="section">
        <h2>📁 Répartition par domaine</h2>
        <table>
            <thead>
                <tr>
                    <th>Domaine</th>
                    <th>Nombre de textes</th>
                    <th>Pourcentage</th>
                </tr>
            </thead>
            <tbody>
                ${Object.entries(report.textsByDomain)
                  .sort(([,a], [,b]) => b.length - a.length)
                  .map(([domain, texts]) => `
                    <tr>
                        <td><span class="domain-tag">${domain}</span></td>
                        <td>${texts.length}</td>
                        <td>${((texts.length / report.totalTexts) * 100).toFixed(1)}%</td>
                    </tr>
                  `).join('')}
            </tbody>
        </table>
    </div>

    <div class="section">
        <h2>🏷️ Répartition par contexte</h2>
        <table>
            <thead>
                <tr>
                    <th>Contexte</th>
                    <th>Nombre de textes</th>
                    <th>Pourcentage</th>
                </tr>
            </thead>
            <tbody>
                ${Object.entries(report.textsByType)
                  .sort(([,a], [,b]) => b.length - a.length)
                  .map(([type, texts]) => `
                    <tr>
                        <td><span class="context-tag">${type}</span></td>
                        <td>${texts.length}</td>
                        <td>${((texts.length / report.totalTexts) * 100).toFixed(1)}%</td>
                    </tr>
                  `).join('')}
            </tbody>
        </table>
    </div>

    <div class="section">
        <h2>📝 Détail des textes détectés</h2>
        <table>
            <thead>
                <tr>
                    <th>Fichier</th>
                    <th>Ligne</th>
                    <th>Texte</th>
                    <th>Contexte</th>
                    <th>Domaine</th>
                    <th>Clé suggérée</th>
                </tr>
            </thead>
            <tbody>
                ${Object.values(report.textsByDomain)
                  .flat()
                  .slice(0, 100) // Limiter à 100 pour la performance
                  .map(text => `
                    <tr>
                        <td title="${text.file}">${text.file.split('/').pop()}</td>
                        <td>${text.line}</td>
                        <td class="text-preview" title="${text.text}">${text.text}</td>
                        <td><span class="context-tag">${text.context}</span></td>
                        <td><span class="domain-tag">${text.domain || 'unknown'}</span></td>
                        <td class="text-preview" title="${text.suggestedKey || ''}">${text.suggestedKey || ''}</td>
                    </tr>
                  `).join('')}
            </tbody>
        </table>
        ${Object.values(report.textsByDomain).flat().length > 100 ? 
          `<p><em>Affichage limité aux 100 premiers résultats. Total: ${Object.values(report.textsByDomain).flat().length}</em></p>` : 
          ''}
    </div>
</body>
</html>`;

    return html;
  }
}