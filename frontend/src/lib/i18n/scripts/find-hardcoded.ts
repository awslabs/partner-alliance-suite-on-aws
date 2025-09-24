#!/usr/bin/env tsx

/**
 * Script pour détecter les textes en dur dans le code source
 * Scanne les fichiers .svelte, .ts, .js pour trouver les chaînes de caractères utilisateur
 * et propose de les remplacer par des clés de traduction
 */

import { Command } from 'commander';
import { promises as fs } from 'fs';
import path from 'path';
import { glob } from 'glob';
import { createInterface } from 'readline';
import { TranslationFileManager } from './utils/file-manager.js';
import { TranslationKeyParser } from './utils/key-parser.js';
import { BackupManager } from './utils/backup-manager.js';
import type { HardcodedText, TranslationFile } from '../types/translation-types.js';

/**
 * Configuration pour la détection intelligente des textes en dur
 */
interface DetectionConfig {
  // Patterns à ignorer (textes techniques)
  excludePatterns: RegExp[];
  
  // Contextes à ignorer
  excludeContexts: string[];
  
  // Taille minimale des chaînes à détecter
  minLength: number;
  
  // Taille maximale des chaînes à détecter
  maxLength: number;
  
  // Langues à détecter (pour filtrer les textes non-français/anglais)
  targetLanguages: string[];
}

/**
 * Résultat de l'analyse d'un texte en dur
 */
interface HardcodedAnalysis {
  text: string;
  file: string;
  line: number;
  context: string;
  isUserFacing: boolean;
  confidence: number; // 0-1, probabilité que ce soit un texte utilisateur
  suggestedKey: string;
  suggestedDomain: string;
}

/**
 * Service pour détecter les textes en dur dans le code source
 */
export class HardcodedTextDetector {
  private fileManager: TranslationFileManager;
  private keyParser: TranslationKeyParser;
  private backupManager: BackupManager;
  private config: DetectionConfig;

  constructor() {
    this.fileManager = new TranslationFileManager();
    this.keyParser = new TranslationKeyParser();
    this.backupManager = new BackupManager();
    this.config = this.getDefaultConfig();
  }

  /**
   * Détecte tous les textes en dur dans le code source
   */
  async findHardcodedTexts(options: {
    sourceDir?: string;
    languages?: string[];
    interactive?: boolean;
    autoReplace?: boolean;
    validateOnly?: boolean;
    minConfidence?: number;
  } = {}): Promise<HardcodedAnalysis[]> {
    const sourceDir = options.sourceDir || this.getDefaultSourceDir();
    const minConfidence = options.minConfidence || 0.7;

    console.log('🔍 Détection des textes en dur...');
    console.log(`📁 Répertoire source: ${sourceDir}`);
    console.log(`🎯 Confiance minimale: ${minConfidence}`);

    // Scanner les fichiers source
    const sourceFiles = await this.getSourceFiles(sourceDir);
    console.log(`📄 Fichiers à scanner: ${sourceFiles.length}`);

    const hardcodedTexts: HardcodedAnalysis[] = [];

    for (const file of sourceFiles) {
      const fileHardcodedTexts = await this.scanFileForHardcodedTexts(file);
      hardcodedTexts.push(...fileHardcodedTexts);
    }

    // Filtrer par confiance
    const filteredTexts = hardcodedTexts.filter(text => text.confidence >= minConfidence);

    console.log(`\n📊 Résultats de la détection:`);
    console.log(`🔤 Textes en dur trouvés: ${hardcodedTexts.length}`);
    console.log(`✅ Textes utilisateur probables: ${filteredTexts.length}`);

    if (filteredTexts.length > 0) {
      this.displayHardcodedTexts(filteredTexts);

      if (options.validateOnly) {
        console.log('🔍 Mode validation uniquement - aucun remplacement effectué');
      } else if (options.autoReplace) {
        await this.handleAutoReplacement(filteredTexts, options.languages || ['fr', 'en']);
      } else if (options.interactive) {
        await this.handleInteractiveReplacement(filteredTexts, options.languages || ['fr', 'en']);
      }
    } else {
      console.log('✅ Aucun texte en dur utilisateur détecté !');
    }

    return filteredTexts;
  }

  /**
   * Scanne un fichier pour détecter les textes en dur
   */
  private async scanFileForHardcodedTexts(filePath: string): Promise<HardcodedAnalysis[]> {
    const content = await fs.readFile(filePath, 'utf-8');
    const lines = content.split('\n');
    const hardcodedTexts: HardcodedAnalysis[] = [];

    // Patterns pour détecter les chaînes de caractères
    const stringPatterns = [
      // Chaînes entre guillemets doubles
      /"([^"\\]*(\\.[^"\\]*)*)"/g,
      // Chaînes entre guillemets simples
      /'([^'\\]*(\\.[^'\\]*)*)'/g,
      // Template literals (backticks)
      /`([^`\\]*(\\.[^`\\]*)*)`/g
    ];

    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex];
      const lineNumber = lineIndex + 1;

      // Ignorer les lignes de commentaires
      if (this.isCommentLine(line)) {
        continue;
      }

      for (const pattern of stringPatterns) {
        let match;
        pattern.lastIndex = 0; // Reset regex state

        while ((match = pattern.exec(line)) !== null) {
          const text = match[1] || match[0]; // Prendre le groupe capturé ou le match complet
          const cleanText = this.cleanText(text);
          
          if (this.shouldAnalyzeText(cleanText, line, filePath)) {
            const analysis = this.analyzeHardcodedText(cleanText, filePath, lineNumber, line);
            if (analysis) {
              hardcodedTexts.push(analysis);
            }
          }
        }
      }
    }

    return hardcodedTexts;
  }

  /**
   * Analyse un texte en dur pour déterminer s'il est orienté utilisateur
   */
  private analyzeHardcodedText(
    text: string, 
    filePath: string, 
    lineNumber: number, 
    context: string
  ): HardcodedAnalysis | null {
    // Calculer la confiance que ce soit un texte utilisateur
    const confidence = this.calculateUserFacingConfidence(text, context, filePath);
    
    if (confidence < 0.3) {
      return null; // Trop peu probable d'être un texte utilisateur
    }

    // Générer une suggestion de clé et domaine
    const { suggestedKey, suggestedDomain } = this.generateKeySuggestion(text, filePath);

    return {
      text,
      file: filePath,
      line: lineNumber,
      context: context.trim(),
      isUserFacing: confidence > 0.7,
      confidence,
      suggestedKey,
      suggestedDomain
    };
  }

  /**
   * Calcule la probabilité qu'un texte soit orienté utilisateur
   */
  private calculateUserFacingConfidence(text: string, context: string, filePath: string): number {
    let confidence = 0.5; // Base neutre

    // Facteurs qui augmentent la confiance
    
    // 1. Longueur appropriée pour du texte utilisateur
    if (text.length >= 3 && text.length <= 100) {
      confidence += 0.2;
    }

    // 2. Contient des mots français ou anglais courants
    const userWords = [
      // Français
      'le', 'la', 'les', 'de', 'du', 'des', 'et', 'ou', 'pour', 'avec', 'sans', 'dans', 'sur',
      'créer', 'modifier', 'supprimer', 'ajouter', 'enregistrer', 'annuler', 'valider',
      'titre', 'nom', 'description', 'message', 'erreur', 'succès', 'chargement',
      // Anglais
      'the', 'and', 'or', 'for', 'with', 'without', 'in', 'on', 'at',
      'create', 'edit', 'delete', 'add', 'save', 'cancel', 'validate',
      'title', 'name', 'description', 'message', 'error', 'success', 'loading'
    ];

    const lowerText = text.toLowerCase();
    const hasUserWords = userWords.some(word => lowerText.includes(word));
    if (hasUserWords) {
      confidence += 0.2;
    }

    // 3. Contexte suggère du texte utilisateur
    const userContexts = [
      'label', 'placeholder', 'title', 'alt', 'aria-label', 'data-tip',
      'button', 'span', 'div', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'toast', 'alert', 'modal', 'tooltip'
    ];

    const hasUserContext = userContexts.some(ctx => context.toLowerCase().includes(ctx));
    if (hasUserContext) {
      confidence += 0.3;
    }

    // 4. Dans un fichier .svelte (plus probable d'être du texte UI)
    if (filePath.endsWith('.svelte')) {
      confidence += 0.1;
    }

    // Facteurs qui diminuent la confiance

    // 1. Texte technique ou de développement
    const technicalPatterns = [
      /^[a-z]+[A-Z][a-zA-Z]*$/, // camelCase (probablement une variable)
      /^[A-Z_]+$/, // CONSTANT_CASE
      /^\/[^\/]*\/[gimuy]*$/, // Regex
      /^https?:\/\//, // URLs
      /^[a-f0-9-]{8,}$/, // IDs/hashes
      /^\d+(\.\d+)*$/, // Versions/nombres
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/ // Emails
    ];

    const isTechnical = technicalPatterns.some(pattern => pattern.test(text));
    if (isTechnical) {
      confidence -= 0.4;
    }

    // 2. Contexte technique
    const technicalContexts = [
      'console.log', 'console.error', 'console.warn', 'console.info',
      'throw new Error', 'import', 'export', 'from',
      'class=', 'id=', 'data-', 'aria-',
      'localStorage', 'sessionStorage', 'fetch', 'axios'
    ];

    const hasTechnicalContext = technicalContexts.some(ctx => context.includes(ctx));
    if (hasTechnicalContext) {
      confidence -= 0.3;
    }

    // 3. Texte très court ou très long
    if (text.length < 3 || text.length > 200) {
      confidence -= 0.2;
    }

    // 4. Contient uniquement des caractères spéciaux ou des nombres
    if (/^[^a-zA-ZÀ-ÿ]+$/.test(text)) {
      confidence -= 0.5;
    }

    return Math.max(0, Math.min(1, confidence));
  }

  /**
   * Génère une suggestion de clé et domaine basée sur le texte et le fichier
   */
  private generateKeySuggestion(text: string, filePath: string): {
    suggestedKey: string;
    suggestedDomain: string;
  } {
    // Déterminer le domaine basé sur le chemin du fichier
    const suggestedDomain = this.inferDomainFromPath(filePath);
    
    // Générer une clé basée sur le texte
    const keyBase = this.textToKeyName(text);
    
    // Déterminer la section basée sur le contexte du fichier
    const section = this.inferSectionFromPath(filePath);
    
    const suggestedKey = `domains.${suggestedDomain}.${section}.${keyBase}`;
    
    return { suggestedKey, suggestedDomain };
  }

  /**
   * Infère le domaine basé sur le chemin du fichier
   */
  private inferDomainFromPath(filePath: string): string {
    const pathLower = filePath.toLowerCase();
    
    // Mapping des chemins vers les domaines
    const domainMappings = [
      { pattern: /customer.*reference/i, domain: 'customerReferences' },
      { pattern: /business.*plan/i, domain: 'businessPlans' },
      { pattern: /packaged.*offering/i, domain: 'packagedOfferings' },
      { pattern: /apn.*designation/i, domain: 'apnDesignations' },
      { pattern: /working.*backward/i, domain: 'workingBackwards' },
      { pattern: /solution.*matrix/i, domain: 'solutionMatrix' },
      { pattern: /cvp/i, domain: 'cvp' },
      { pattern: /swot/i, domain: 'swot' },
      { pattern: /narrative/i, domain: 'narratives' },
      { pattern: /dashboard/i, domain: 'dashboard' },
      { pattern: /auth/i, domain: 'auth' },
      { pattern: /navigation/i, domain: 'navigation' }
    ];

    for (const mapping of domainMappings) {
      if (mapping.pattern.test(pathLower)) {
        return mapping.domain;
      }
    }

    // Domaine par défaut
    return 'common';
  }

  /**
   * Infère la section basée sur le chemin du fichier
   */
  private inferSectionFromPath(filePath: string): string {
    const pathLower = filePath.toLowerCase();
    
    // Mapping des chemins vers les sections
    if (pathLower.includes('list') || pathLower.includes('table')) {
      return 'list';
    }
    if (pathLower.includes('form') || pathLower.includes('edit')) {
      return 'form';
    }
    if (pathLower.includes('card') || pathLower.includes('item')) {
      return 'card';
    }
    if (pathLower.includes('modal') || pathLower.includes('dialog')) {
      return 'modal';
    }
    if (pathLower.includes('nav') || pathLower.includes('menu')) {
      return 'navigation';
    }
    if (pathLower.includes('button') || pathLower.includes('action')) {
      return 'actions';
    }
    if (pathLower.includes('message') || pathLower.includes('toast')) {
      return 'messages';
    }

    return 'general';
  }

  /**
   * Convertit un texte en nom de clé valide
   */
  private textToKeyName(text: string): string {
    return text
      .toLowerCase()
      // Remplacer les caractères spéciaux et espaces par des underscores
      .replace(/[^a-z0-9]+/g, '_')
      // Supprimer les underscores en début et fin
      .replace(/^_+|_+$/g, '')
      // Limiter la longueur
      .substring(0, 30)
      // Convertir en camelCase
      .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
  }

  /**
   * Vérifie si un texte doit être analysé
   */
  private shouldAnalyzeText(text: string, context: string, filePath: string): boolean {
    // Ignorer les textes trop courts ou trop longs
    if (text.length < this.config.minLength || text.length > this.config.maxLength) {
      return false;
    }

    // Ignorer les patterns exclus
    for (const pattern of this.config.excludePatterns) {
      if (pattern.test(text)) {
        return false;
      }
    }

    // Ignorer les contextes exclus
    for (const excludeContext of this.config.excludeContexts) {
      if (context.includes(excludeContext)) {
        return false;
      }
    }

    // Ignorer si c'est déjà un appel de traduction
    if (this.isTranslationCall(context)) {
      return false;
    }

    return true;
  }

  /**
   * Vérifie si une ligne est un commentaire
   */
  private isCommentLine(line: string): boolean {
    const trimmed = line.trim();
    return trimmed.startsWith('//') || 
           trimmed.startsWith('/*') || 
           trimmed.startsWith('*') ||
           trimmed.startsWith('<!--');
  }

  /**
   * Vérifie si le contexte est déjà un appel de traduction
   */
  private isTranslationCall(context: string): boolean {
    return /\$_\s*\(|\.t\s*\(|i18n\s*\(/.test(context);
  }

  /**
   * Nettoie un texte extrait
   */
  private cleanText(text: string): string {
    return text
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t')
      .replace(/\\"/g, '"')
      .replace(/\\'/g, "'")
      .replace(/\\\\/g, '\\')
      .trim();
  }

  /**
   * Affiche les textes en dur détectés
   */
  private displayHardcodedTexts(hardcodedTexts: HardcodedAnalysis[]): void {
    console.log('\n📋 Textes en dur détectés:');
    console.log('=' .repeat(80));

    // Grouper par domaine suggéré
    const byDomain = new Map<string, HardcodedAnalysis[]>();

    for (const hardcoded of hardcodedTexts) {
      const domain = hardcoded.suggestedDomain;
      
      if (!byDomain.has(domain)) {
        byDomain.set(domain, []);
      }
      byDomain.get(domain)!.push(hardcoded);
    }

    for (const [domain, texts] of byDomain) {
      console.log(`\n🏷️  Domaine suggéré: ${domain}`);
      
      for (const hardcoded of texts) {
        const relativePath = path.relative(process.cwd(), hardcoded.file);
        const confidenceIcon = hardcoded.confidence > 0.8 ? '🟢' : 
                              hardcoded.confidence > 0.6 ? '🟡' : '🟠';
        
        console.log(`   ${confidenceIcon} "${hardcoded.text}"`);
        console.log(`      📍 ${relativePath}:${hardcoded.line}`);
        console.log(`      🎯 Confiance: ${(hardcoded.confidence * 100).toFixed(0)}%`);
        console.log(`      🔑 Clé suggérée: ${hardcoded.suggestedKey}`);
        console.log(`      💬 ${hardcoded.context}`);
      }
    }
  }

  /**
   * Gère le remplacement interactif des textes en dur
   */
  private async handleInteractiveReplacement(
    hardcodedTexts: HardcodedAnalysis[], 
    languages: string[]
  ): Promise<void> {
    console.log('\n🔧 Remplacement interactif des textes en dur');
    console.log('=' .repeat(60));

    // Créer une sauvegarde avant les modifications
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    await this.backupManager.createBackup(`find-hardcoded-${timestamp}`);
    console.log(`💾 Sauvegarde créée: find-hardcoded-${timestamp}`);

    let replaced = 0;
    let skipped = 0;

    for (const hardcoded of hardcodedTexts) {
      try {
        console.log(`\n➡️  Texte: "${hardcoded.text}"`);
        console.log(`📍 Trouvé dans: ${path.relative(process.cwd(), hardcoded.file)}:${hardcoded.line}`);
        console.log(`🎯 Confiance: ${(hardcoded.confidence * 100).toFixed(0)}%`);
        console.log(`🔑 Clé suggérée: ${hardcoded.suggestedKey}`);
        console.log(`💬 Contexte: ${hardcoded.context}`);

        // Demander si l'utilisateur veut remplacer ce texte
        const shouldReplace = await this.promptYesNo('Remplacer ce texte par une clé de traduction ? (y/n): ');
        
        if (shouldReplace) {
          await this.replaceHardcodedText(hardcoded, languages);
          replaced++;
        } else {
          skipped++;
        }
      } catch (error: any) {
        console.error(`❌ Erreur lors du remplacement de "${hardcoded.text}": ${error.message}`);
      }
    }

    console.log(`\n📊 Résultats: ${replaced} remplacés, ${skipped} ignorés`);
  }

  /**
   * Gère le remplacement automatique des textes en dur
   */
  private async handleAutoReplacement(
    hardcodedTexts: HardcodedAnalysis[], 
    languages: string[]
  ): Promise<void> {
    console.log('\n🤖 Remplacement automatique des textes en dur');
    console.log('=' .repeat(60));

    const shouldProceed = await this.promptYesNo(
      `Remplacer automatiquement ${hardcodedTexts.length} texte(s) en dur ? (y/n): `
    );
    
    if (!shouldProceed) {
      console.log('❌ Remplacement annulé');
      return;
    }

    // Créer une sauvegarde avant les modifications
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    await this.backupManager.createBackup(`auto-replace-${timestamp}`);
    console.log(`💾 Sauvegarde créée: auto-replace-${timestamp}`);

    let replaced = 0;
    let failed = 0;

    for (const hardcoded of hardcodedTexts) {
      try {
        await this.replaceHardcodedText(hardcoded, languages);
        replaced++;
        console.log(`✅ "${hardcoded.text}" → ${hardcoded.suggestedKey}`);
      } catch (error: any) {
        console.error(`❌ "${hardcoded.text}": ${error.message}`);
        failed++;
      }
    }

    console.log(`\n📊 Résultats du remplacement automatique:`);
    console.log(`✅ Remplacés: ${replaced}`);
    console.log(`❌ Échoués: ${failed}`);
  }

  /**
   * Remplace un texte en dur par une clé de traduction
   */
  private async replaceHardcodedText(
    hardcoded: HardcodedAnalysis, 
    languages: string[]
  ): Promise<void> {
    try {
      // 1. Demander la clé finale à utiliser
      console.log(`\n📝 Configuration du remplacement pour: "${hardcoded.text}"`);
      
      const finalKey = await this.promptInput(`Clé de traduction (${hardcoded.suggestedKey}): `) || hardcoded.suggestedKey;
      
      // Valider la clé
      if (!this.keyParser.validateKeyFormat(finalKey)) {
        throw new Error(`Format de clé invalide: ${finalKey}`);
      }

      const parsedKey = this.keyParser.parseKeyPath(finalKey);
      const domain = parsedKey.domain;
      const sections = parsedKey.section;

      // 2. Demander les traductions pour chaque langue
      const translations: Record<string, string> = {};

      for (const language of languages) {
        const defaultTranslation = language === 'fr' ? hardcoded.text : this.translateToEnglish(hardcoded.text);
        const prompt = `Traduction ${language.toUpperCase()} (${defaultTranslation}): `;
        const translation = await this.promptInput(prompt) || defaultTranslation;
        
        if (translation.trim()) {
          translations[language] = translation.trim();
        }
      }

      // 3. Créer les clés de traduction
      for (const [language, translation] of Object.entries(translations)) {
        const domainTranslations = await this.fileManager.loadDomainTranslations(domain, language);
        this.keyParser.setKeyInObject(domainTranslations, sections, translation);
        await this.fileManager.saveDomainTranslations(domain, language, domainTranslations);
        
        console.log(`✅ ${language.toUpperCase()}: "${translation}"`);
      }

      // 4. Remplacer dans le fichier source
      await this.replaceInSourceFile(hardcoded, finalKey);

      console.log(`✅ Texte "${hardcoded.text}" remplacé par ${finalKey}`);

    } catch (error: any) {
      throw new Error(`Impossible de remplacer le texte "${hardcoded.text}": ${error.message}`);
    }
  }

  /**
   * Remplace le texte dans le fichier source
   */
  private async replaceInSourceFile(hardcoded: HardcodedAnalysis, translationKey: string): Promise<void> {
    const content = await fs.readFile(hardcoded.file, 'utf-8');
    const lines = content.split('\n');
    
    // Trouver la ligne et remplacer le texte
    const lineIndex = hardcoded.line - 1;
    if (lineIndex >= 0 && lineIndex < lines.length) {
      const originalLine = lines[lineIndex];
      
      // Créer le remplacement selon le type de fichier
      const replacement = this.createTranslationCall(translationKey, hardcoded.file);
      
      // Remplacer le texte en dur par l'appel de traduction
      const quotedText = `"${hardcoded.text.replace(/"/g, '\\"')}"`;
      const singleQuotedText = `'${hardcoded.text.replace(/'/g, "\\'")}'`;
      
      let newLine = originalLine;
      if (originalLine.includes(quotedText)) {
        newLine = originalLine.replace(quotedText, replacement);
      } else if (originalLine.includes(singleQuotedText)) {
        newLine = originalLine.replace(singleQuotedText, replacement);
      } else {
        // Fallback: remplacer la première occurrence du texte
        newLine = originalLine.replace(hardcoded.text, replacement);
      }
      
      lines[lineIndex] = newLine;
      
      // Sauvegarder le fichier modifié
      const newContent = lines.join('\n');
      await fs.writeFile(hardcoded.file, newContent, 'utf-8');
    } else {
      throw new Error(`Ligne ${hardcoded.line} introuvable dans ${hardcoded.file}`);
    }
  }

  /**
   * Crée l'appel de traduction approprié selon le type de fichier
   */
  private createTranslationCall(key: string, filePath: string): string {
    if (filePath.endsWith('.svelte')) {
      return `$_("${key}")`;
    } else {
      return `t("${key}")`;
    }
  }

  /**
   * Traduction basique vers l'anglais
   */
  private translateToEnglish(text: string): string {
    const translations: Record<string, string> = {
      'Titre': 'Title',
      'Description': 'Description',
      'Nom': 'Name',
      'Créer': 'Create',
      'Modifier': 'Edit',
      'Supprimer': 'Delete',
      'Sauvegarder': 'Save',
      'Annuler': 'Cancel',
      'Chargement': 'Loading',
      'Erreur': 'Error',
      'Succès': 'Success',
      'Retour': 'Back',
      'Suivant': 'Next',
      'Précédent': 'Previous',
      'Soumettre': 'Submit',
      'Fermer': 'Close',
      'Ouvrir': 'Open'
    };

    return translations[text] || text;
  }

  /**
   * Récupère tous les fichiers source à scanner
   */
  private async getSourceFiles(sourceDir: string): Promise<string[]> {
    const patterns = [
      path.join(sourceDir, '**/*.svelte').replace(/\\/g, '/'),
      path.join(sourceDir, '**/*.ts').replace(/\\/g, '/'),
      path.join(sourceDir, '**/*.js').replace(/\\/g, '/')
    ];

    const excludePatterns = [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.svelte-kit/**',
      '**/coverage/**',
      '**/*.test.ts',
      '**/*.test.js',
      '**/*.spec.ts',
      '**/*.spec.js',
      '**/i18n/scripts/**', // Exclure les scripts i18n eux-mêmes
      '**/i18n/locales/**'  // Exclure les fichiers de traduction
    ];

    const files: string[] = [];

    for (const pattern of patterns) {
      try {
        const matchedFiles = await glob(pattern, {
          ignore: excludePatterns,
          absolute: true
        });
        files.push(...matchedFiles);
      } catch (error: any) {
        console.warn(`⚠️ Erreur avec le pattern ${pattern}:`, error.message);
      }
    }

    return [...new Set(files)].sort();
  }

  /**
   * Configuration par défaut pour la détection
   */
  private getDefaultConfig(): DetectionConfig {
    return {
      excludePatterns: [
        // IDs et hashes
        /^[a-f0-9-]{8,}$/i,
        // URLs
        /^https?:\/\//,
        // Emails
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        // Versions
        /^\d+\.\d+(\.\d+)?$/,
        // Constantes techniques
        /^[A-Z_]+$/,
        // Variables camelCase
        /^[a-z]+[A-Z][a-zA-Z]*$/,
        // Regex
        /^\/.*\/[gimuy]*$/,
        // Chemins de fichiers
        /^[\.\/].*\.(js|ts|svelte|css|html|json)$/,
        // Classes CSS
        /^[a-z-]+:[a-z-]+$/,
        // Couleurs hex
        /^#[a-fA-F0-9]{3,8}$/,
        // Nombres purs
        /^\d+$/,
        // Caractères spéciaux seuls
        /^[^\w\s]+$/
      ],
      excludeContexts: [
        'console.log',
        'console.error',
        'console.warn',
        'console.info',
        'throw new Error',
        'import ',
        'export ',
        'from ',
        'localStorage',
        'sessionStorage',
        'JSON.stringify',
        'JSON.parse',
        'fetch(',
        'axios.',
        'class=',
        'id=',
        'data-test-id'
      ],
      minLength: 3,
      maxLength: 200,
      targetLanguages: ['fr', 'en']
    };
  }

  /**
   * Récupère le répertoire source par défaut
   */
  private getDefaultSourceDir(): string {
    const cwd = process.cwd();
    
    if (cwd.endsWith('frontend') || cwd.includes('frontend')) {
      return path.join(cwd, 'src');
    } else {
      return path.join(cwd, 'frontend/src');
    }
  }

  /**
   * Prompt pour yes/no avec readline
   */
  private async promptYesNo(question: string): Promise<boolean> {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout
    });

    return new Promise((resolve) => {
      rl.question(question, (answer) => {
        rl.close();
        const normalized = answer.toLowerCase().trim();
        resolve(normalized === 'y' || normalized === 'yes' || normalized === 'o' || normalized === 'oui');
      });
    });
  }

  /**
   * Prompt pour input avec readline
   */
  private async promptInput(question: string): Promise<string> {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout
    });

    return new Promise((resolve) => {
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer);
      });
    });
  }
}

// CLI Interface
const program = new Command();

program
  .name('i18n-find-hardcoded')
  .description('Détecte les textes en dur dans le code source et propose de les remplacer par des clés de traduction')
  .option('--source-dir <dir>', 'Répertoire source à scanner')
  .option('--languages <langs>', 'Langues à créer (séparées par des virgules)', 'fr,en')
  .option('--interactive', 'Mode interactif pour remplacer les textes')
  .option('--dry-run', 'Afficher les résultats sans effectuer de remplacements')
  .option('--auto-replace', 'Remplacer automatiquement tous les textes avec des valeurs par défaut')
  .option('--validate-only', 'Valider les textes sans les remplacer')
  .option('--min-confidence <number>', 'Confiance minimale pour considérer un texte (0-1)', '0.7')
  .option('--summary', 'Afficher seulement un résumé des statistiques')
  .action(async (options) => {
    try {
      const detector = new HardcodedTextDetector();
      
      const languages = options.languages.split(',').map((l: string) => l.trim());
      const minConfidence = parseFloat(options.minConfidence);

      const hardcodedTexts = await detector.findHardcodedTexts({
        sourceDir: options.sourceDir,
        languages,
        interactive: options.interactive && !options.dryRun,
        autoReplace: options.autoReplace && !options.dryRun,
        validateOnly: options.validateOnly,
        minConfidence
      });

      if (options.summary) {
        // Mode résumé pour intégration avec le rapport de couverture
        const userTexts = hardcodedTexts.filter(h => h.confidence >= minConfidence);
        console.log(`Textes en dur trouvés: ${hardcodedTexts.length}`);
        console.log(`Textes utilisateur probables: ${userTexts.length}`);
        process.exit(0);
      }

      if (hardcodedTexts.length > 0) {
        console.log(`\n🎯 Résumé: ${hardcodedTexts.length} texte(s) en dur détecté(s)`);
        
        if (options.dryRun) {
          console.log('🔍 Mode dry-run: aucune modification effectuée');
        }
        
        process.exit(1);
      } else {
        console.log('\n✅ Aucun texte en dur détecté');
        process.exit(0);
      }
    } catch (error: any) {
      console.error('❌ Erreur lors de la détection:', error.message);
      process.exit(1);
    }
  });

// Exécuter si appelé directement
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1].endsWith('find-hardcoded.ts')) {
  program.parse();
}