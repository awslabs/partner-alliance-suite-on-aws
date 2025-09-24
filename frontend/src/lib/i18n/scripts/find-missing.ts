#!/usr/bin/env tsx

/**
 * Script pour détecter les clés de traduction manquantes dans le code source
 * Scanne les fichiers .svelte, .ts, .js pour trouver les appels get(_)() et t() avec des clés inexistantes
 */

import { Command } from 'commander';
import { promises as fs } from 'fs';
import path from 'path';
import { glob } from 'glob';
import { createInterface } from 'readline';
import { TranslationFileManager } from './utils/file-manager.js';
import { TranslationKeyParser } from './utils/key-parser.js';
import { BackupManager } from './utils/backup-manager.js';
import type { MissingTranslation, TranslationFile } from '../types/translation-types.js';
import { _ } from '$lib/i18n';
import { get } from 'svelte/store';

/**
 * Service pour détecter les clés de traduction manquantes
 */
export class MissingKeyDetector {
    private fileManager: TranslationFileManager;
    private keyParser: TranslationKeyParser;
    private backupManager: BackupManager;
    private allTranslations: Map<string, Map<string, TranslationFile>> = new Map();

    constructor() {
        this.fileManager = new TranslationFileManager();
        this.keyParser = new TranslationKeyParser();
        this.backupManager = new BackupManager();
    }

    /**
     * Détecte toutes les clés manquantes dans le code source
     */
    async findMissingKeys(options: {
        sourceDir?: string;
        languages?: string[];
        interactive?: boolean;
        autoCreate?: boolean;
        validateOnly?: boolean;
    } = {}): Promise<MissingTranslation[]> {
        const sourceDir = options.sourceDir || this.getDefaultSourceDir();
        const languages = options.languages || await this.fileManager.getAllLanguages();

        console.log('🔍 Détection des clés de traduction manquantes...');
        console.log(`📁 Répertoire source: ${sourceDir}`);
        console.log(`🌐 Langues: ${languages.join(', ')}`);

        // Charger toutes les traductions existantes
        await this.loadAllTranslations(languages);

        // Scanner les fichiers source
        const sourceFiles = await this.getSourceFiles(sourceDir);
        console.log(`📄 Fichiers à scanner: ${sourceFiles.length}`);

        const missingKeys: MissingTranslation[] = [];

        for (const file of sourceFiles) {
            const fileMissingKeys = await this.scanFileForMissingKeys(file);
            missingKeys.push(...fileMissingKeys);
        }

        // Grouper par clé pour éviter les doublons
        const uniqueMissingKeys = this.deduplicateMissingKeys(missingKeys);

        console.log(`\n📊 Résultats de la détection:`);
        console.log(`❌ Clés manquantes trouvées: ${uniqueMissingKeys.length}`);

        if (uniqueMissingKeys.length > 0) {
            this.displayMissingKeys(uniqueMissingKeys);

            if (options.validateOnly) {
                console.log('🔍 Mode validation uniquement - aucune création effectuée');
            } else if (options.autoCreate) {
                await this.handleAutoCreation(uniqueMissingKeys, languages);
            } else if (options.interactive) {
                await this.handleInteractiveCreation(uniqueMissingKeys, languages);
            }
        } else {
            console.log('✅ Aucune clé manquante détectée !');
        }

        return uniqueMissingKeys;
    }

    /**
     * Scanne un fichier pour détecter les clés manquantes
     */
    private async scanFileForMissingKeys(filePath: string): Promise<MissingTranslation[]> {
        const content = await fs.readFile(filePath, 'utf-8');
        const lines = content.split('\n');
        const missingKeys: MissingTranslation[] = [];

        // Patterns pour détecter les appels de traduction
        const patterns = [
            /\$_\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g,  // "Translation: key"
            /\bt\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g,   // t("key")
        ];

        for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
            const line = lines[lineIndex];
            const lineNumber = lineIndex + 1;

            for (const pattern of patterns) {
                let match;
                pattern.lastIndex = 0; // Reset regex state

                while ((match = pattern.exec(line)) !== null) {
                    const key = match[1];

                    // Vérifier si la clé existe dans les traductions
                    if (!this.keyExistsInTranslations(key)) {
                        missingKeys.push({
                            key,
                            file: filePath,
                            line: lineNumber,
                            context: line.trim()
                        });
                    }
                }
            }
        }

        return missingKeys;
    }

    /**
     * Vérifie si une clé existe dans les traductions chargées
     */
    private keyExistsInTranslations(key: string): boolean {
        try {
            // Valider le format de la clé
            if (!this.keyParser.validateKeyFormat(key)) {
                return false;
            }

            const parsedKey = this.keyParser.parseKeyPath(key);
            const domain = parsedKey.domain;
            const sections = parsedKey.section;

            // Vérifier dans au moins une langue
            for (const [language, domains] of this.allTranslations) {
                const domainTranslations = domains.get(domain);
                if (domainTranslations) {
                    const value = this.keyParser.findKeyInObject(domainTranslations, sections);
                    if (value !== undefined) {
                        return true;
                    }
                }
            }

            return false;
        } catch {
            // Si le parsing échoue, considérer comme manquante
            return false;
        }
    }

    /**
     * Charge toutes les traductions en mémoire
     */
    private async loadAllTranslations(languages: string[]): Promise<void> {
        this.allTranslations.clear();

        for (const language of languages) {
            const domains = await this.fileManager.getAllDomains();
            const languageTranslations = new Map<string, TranslationFile>();

            for (const domain of domains) {
                try {
                    const translations = await this.fileManager.loadDomainTranslations(domain, language);
                    languageTranslations.set(domain, translations);
                } catch (error) {
                    // Domaine n'existe pas pour cette langue, ignorer
                }
            }

            this.allTranslations.set(language, languageTranslations);
        }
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
            '**/*.spec.js'
        ];

        const files: string[] = [];

        console.log(`🔍 Recherche de fichiers avec les patterns:`, patterns);

        for (const pattern of patterns) {
            try {
                const matchedFiles = await glob(pattern, {
                    ignore: excludePatterns,
                    absolute: true
                });
                console.log(`📁 Pattern ${pattern}: ${matchedFiles.length} fichiers trouvés`);
                files.push(...matchedFiles);
            } catch (error: any) {
                console.warn(`⚠️ Erreur avec le pattern ${pattern}:`, error.message);
            }
        }

        return [...new Set(files)].sort();
    }

    /**
     * Déduplique les clés manquantes par clé
     */
    private deduplicateMissingKeys(missingKeys: MissingTranslation[]): MissingTranslation[] {
        const keyMap = new Map<string, MissingTranslation>();

        for (const missing of missingKeys) {
            if (!keyMap.has(missing.key)) {
                keyMap.set(missing.key, missing);
            }
        }

        return Array.from(keyMap.values()).sort((a, b) => a.key.localeCompare(b.key));
    }

    /**
     * Affiche les clés manquantes de manière organisée
     */
    private displayMissingKeys(missingKeys: MissingTranslation[]): void {
        console.log('\n📋 Clés manquantes détectées:');
        console.log('='.repeat(60));

        // Grouper par domaine
        const byDomain = new Map<string, MissingTranslation[]>();

        for (const missing of missingKeys) {
            try {
                const parsedKey = this.keyParser.parseKeyPath(missing.key);
                const domain = parsedKey.domain;

                if (!byDomain.has(domain)) {
                    byDomain.set(domain, []);
                }
                byDomain.get(domain)!.push(missing);
            } catch {
                // Clé invalide, grouper dans "invalid"
                if (!byDomain.has('invalid')) {
                    byDomain.set('invalid', []);
                }
                byDomain.get('invalid')!.push(missing);
            }
        }

        for (const [domain, keys] of byDomain) {
            console.log(`\n🏷️  Domaine: ${domain}`);

            for (const missing of keys) {
                const relativePath = path.relative(process.cwd(), missing.file);
                console.log(`   ❌ ${missing.key}`);
                console.log(`      📍 ${relativePath}:${missing.line}`);
                console.log(`      💬 ${missing.context}`);
            }
        }
    }

    /**
     * Gère la création interactive des clés manquantes
     */
    private async handleInteractiveCreation(
        missingKeys: MissingTranslation[],
        languages: string[]
    ): Promise<void> {
        console.log('\n🔧 Création interactive des clés manquantes');
        console.log('='.repeat(50));

        // Créer une sauvegarde avant les modifications
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        await this.backupManager.createBackup(`find-missing-${timestamp}`);
        console.log(`💾 Sauvegarde créée: find-missing-${timestamp}`);

        // Demander le mode de création
        console.log('\nModes de création disponibles:');
        console.log('1. Individuel - Créer chaque clé une par une');
        console.log('2. Batch - Créer toutes les clés avec des valeurs par défaut');
        console.log('3. Sélectif - Choisir les clés à créer puis les remplir');

        const mode = await this.promptInput('Choisir le mode (1/2/3): ');

        switch (mode.trim()) {
            case '2':
                await this.handleBatchCreation(missingKeys, languages);
                break;
            case '3':
                await this.handleSelectiveCreation(missingKeys, languages);
                break;
            default:
                await this.handleIndividualCreation(missingKeys, languages);
                break;
        }

        // Mettre à jour le rapport de couverture après toutes les créations
        await this.updateCoverageReport();
    }

    /**
     * Création individuelle des clés manquantes
     */
    private async handleIndividualCreation(
        missingKeys: MissingTranslation[],
        languages: string[]
    ): Promise<void> {
        console.log('\n📝 Mode individuel - Création clé par clé');

        for (const missing of missingKeys) {
            try {
                console.log(`\n➡️  Clé: ${missing.key}`);
                console.log(`📍 Trouvée dans: ${path.relative(process.cwd(), missing.file)}:${missing.line}`);
                console.log(`💬 Contexte: ${missing.context}`);

                // Demander si l'utilisateur veut créer cette clé
                const shouldCreate = await this.promptYesNo('Créer cette clé ? (y/n): ');

                if (shouldCreate) {
                    await this.createMissingKey(missing.key, languages);
                }
            } catch (error: any) {
                console.error(`❌ Erreur lors de la création de ${missing.key}: ${error.message}`);
            }
        }
    }

    /**
     * Création en lot avec valeurs par défaut
     */
    private async handleBatchCreation(
        missingKeys: MissingTranslation[],
        languages: string[]
    ): Promise<void> {
        console.log('\n🚀 Mode batch - Création automatique avec valeurs par défaut');

        const shouldProceed = await this.promptYesNo(
            `Créer ${missingKeys.length} clé(s) avec des valeurs par défaut ? (y/n): `
        );

        if (!shouldProceed) {
            console.log('❌ Création annulée');
            return;
        }

        let created = 0;
        let failed = 0;

        for (const missing of missingKeys) {
            try {
                const defaultTranslations = this.generateDefaultTranslations(missing.key, languages);
                await this.createMissingKeyWithTranslations(missing.key, defaultTranslations, languages);
                created++;
                console.log(`✅ ${missing.key}`);
            } catch (error: any) {
                console.error(`❌ ${missing.key}: ${error.message}`);
                failed++;
            }
        }

        console.log(`\n📊 Résultats: ${created} créées, ${failed} échouées`);
    }

    /**
     * Création sélective des clés manquantes
     */
    private async handleSelectiveCreation(
        missingKeys: MissingTranslation[],
        languages: string[]
    ): Promise<void> {
        console.log('\n🎯 Mode sélectif - Choisir les clés à créer');

        const selectedKeys: MissingTranslation[] = [];

        for (const missing of missingKeys) {
            console.log(`\n➡️  Clé: ${missing.key}`);
            console.log(`📍 ${path.relative(process.cwd(), missing.file)}:${missing.line}`);

            const shouldSelect = await this.promptYesNo('Sélectionner cette clé ? (y/n): ');
            if (shouldSelect) {
                selectedKeys.push(missing);
            }
        }

        if (selectedKeys.length === 0) {
            console.log('❌ Aucune clé sélectionnée');
            return;
        }

        console.log(`\n📝 Création de ${selectedKeys.length} clé(s) sélectionnée(s)`);

        for (const missing of selectedKeys) {
            try {
                await this.createMissingKey(missing.key, languages);
            } catch (error: any) {
                console.error(`❌ Erreur lors de la création de ${missing.key}: ${error.message}`);
            }
        }
    }

    /**
     * Génère des traductions par défaut basées sur la clé
     */
    private generateDefaultTranslations(key: string, languages: string[]): Record<string, string> {
        const translations: Record<string, string> = {};

        try {
            const parsedKey = this.keyParser.parseKeyPath(key);
            const lastSection = parsedKey.section[parsedKey.section.length - 1];

            // Générer des valeurs par défaut basées sur le nom de la clé
            const defaultValue = this.keyToHumanReadable(lastSection);

            for (const language of languages) {
                if (language === 'fr') {
                    translations[language] = this.translateToFrench(defaultValue);
                } else {
                    translations[language] = defaultValue;
                }
            }
        } catch {
            // Si le parsing échoue, utiliser la clé complète
            for (const language of languages) {
                translations[language] = key;
            }
        }

        return translations;
    }

    /**
     * Convertit un nom de clé en texte lisible
     */
    private keyToHumanReadable(key: string): string {
        return key
            .replace(/([A-Z])/g, ' $1') // Ajouter des espaces avant les majuscules
            .replace(/^./, str => str.toUpperCase()) // Première lettre en majuscule
            .trim();
    }

    /**
     * Traduction basique vers le français
     */
    private translateToFrench(text: string): string {
        const translations: Record<string, string> = {
            'Title': 'Titre',
            'Description': 'Description',
            'Name': 'Nom',
            'Create': 'Créer',
            'Edit': 'Modifier',
            'Delete': 'Supprimer',
            'Save': 'Sauvegarder',
            'Cancel': 'Annuler',
            'Loading': 'Chargement',
            'Error': 'Erreur',
            'Success': 'Succès',
            'Back': 'Retour',
            'Next': 'Suivant',
            'Previous': 'Précédent',
            'Submit': 'Soumettre',
            'Close': 'Fermer',
            'Open': 'Ouvrir'
        };

        return translations[text] || text;
    }

    /**
     * Crée une clé avec des traductions prédéfinies
     */
    private async createMissingKeyWithTranslations(
        key: string,
        translations: Record<string, string>,
        languages: string[]
    ): Promise<void> {
        const parsedKey = this.keyParser.parseKeyPath(key);
        const domain = parsedKey.domain;
        const sections = parsedKey.section;

        for (const language of languages) {
            if (translations[language]) {
                const domainTranslations = await this.fileManager.loadDomainTranslations(domain, language);
                this.keyParser.setKeyInObject(domainTranslations, sections, translations[language]);
                await this.fileManager.saveDomainTranslations(domain, language, domainTranslations);
            }
        }

        // Recharger les traductions en mémoire
        await this.loadAllTranslations(languages);
    }

    /**
     * Création automatique de toutes les clés manquantes
     */
    private async handleAutoCreation(
        missingKeys: MissingTranslation[],
        languages: string[]
    ): Promise<void> {
        console.log('\n🤖 Création automatique des clés manquantes');
        console.log('='.repeat(50));

        // Créer une sauvegarde avant les modifications
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        await this.backupManager.createBackup(`auto-create-${timestamp}`);
        console.log(`💾 Sauvegarde créée: auto-create-${timestamp}`);

        let created = 0;
        let failed = 0;

        for (const missing of missingKeys) {
            try {
                const defaultTranslations = this.generateDefaultTranslations(missing.key, languages);
                await this.createMissingKeyWithTranslations(missing.key, defaultTranslations, languages);
                created++;
                console.log(`✅ ${missing.key} → ${Object.values(defaultTranslations).join(' / ')}`);
            } catch (error: any) {
                console.error(`❌ ${missing.key}: ${error.message}`);
                failed++;
            }
        }

        console.log(`\n📊 Résultats de la création automatique:`);
        console.log(`✅ Créées: ${created}`);
        console.log(`❌ Échouées: ${failed}`);

        // Mettre à jour le rapport de couverture
        await this.updateCoverageReport();
    }

    /**
     * Crée une clé manquante pour toutes les langues
     */
    private async createMissingKey(key: string, languages: string[]): Promise<void> {
        try {
            const parsedKey = this.keyParser.parseKeyPath(key);
            const domain = parsedKey.domain;
            const sections = parsedKey.section;

            console.log(`\n📝 Création de la clé: ${key}`);

            // Demander les traductions pour chaque langue
            const translations: Record<string, string> = {};

            for (const language of languages) {
                const prompt = `Traduction ${language.toUpperCase()}: `;
                const translation = await this.promptInput(prompt);

                if (translation.trim()) {
                    translations[language] = translation.trim();
                }
            }

            // Sauvegarder dans chaque langue
            for (const [language, translation] of Object.entries(translations)) {
                const domainTranslations = await this.fileManager.loadDomainTranslations(domain, language);
                this.keyParser.setKeyInObject(domainTranslations, sections, translation);
                await this.fileManager.saveDomainTranslations(domain, language, domainTranslations);

                console.log(`✅ ${language.toUpperCase()}: "${translation}"`);
            }

            // Recharger les traductions en mémoire
            await this.loadAllTranslations(languages);

            console.log(`✅ Clé ${key} créée avec succès dans ${Object.keys(translations).length} langue(s)`);

        } catch (error: any) {
            throw new Error(`Impossible de créer la clé ${key}: ${error.message}`);
        }
    }

    /**
     * Met à jour le rapport de couverture après ajout de clés
     */
    async updateCoverageReport(): Promise<void> {
        try {
            console.log('\n📊 Mise à jour du rapport de couverture...');

            // Importer et exécuter le script de couverture
            const { CoverageReportGenerator } = await import('./coverage-report.js');
            const reporter = new CoverageReportGenerator();

            const report = await reporter.generateCoverageReport({
                verbose: false,
                format: 'table'
            });
            reporter.displayCoverageReport(report, { verbose: false });

            console.log('✅ Rapport de couverture mis à jour');
        } catch (error: any) {
            console.warn(`⚠️  Impossible de mettre à jour le rapport de couverture: ${error.message}`);
        }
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
    .name('i18n-find-missing')
    .description('Détecte les clés de traduction manquantes dans le code source')
    .option('--source-dir <dir>', 'Répertoire source à scanner')
    .option('--languages <langs>', 'Langues à vérifier (séparées par des virgules)')
    .option('--interactive', 'Mode interactif pour créer les clés manquantes')
    .option('--dry-run', 'Afficher les résultats sans créer de clés')
    .option('--auto-create', 'Créer automatiquement toutes les clés avec des valeurs par défaut')
    .option('--validate-only', 'Valider les clés sans les créer')
    .action(async (options) => {
        try {
            const detector = new MissingKeyDetector();

            const languages = options.languages ?
                options.languages.split(',').map((l: string) => l.trim()) :
                undefined;

            const missingKeys = await detector.findMissingKeys({
                sourceDir: options.sourceDir,
                languages,
                interactive: options.interactive && !options.dryRun,
                autoCreate: options.autoCreate && !options.dryRun,
                validateOnly: options.validateOnly
            });

            if (missingKeys.length > 0) {
                console.log(`\n🎯 Résumé: ${missingKeys.length} clé(s) manquante(s) détectée(s)`);

                if (options.dryRun) {
                    console.log('🔍 Mode dry-run: aucune modification effectuée');
                }

                process.exit(1);
            } else {
                console.log('\n✅ Aucune clé manquante détectée');
                process.exit(0);
            }
        } catch (error: any) {
            console.error('❌ Erreur lors de la détection:', error.message);
            process.exit(1);
        }
    });

// Exécuter si appelé directement
if (process.argv[1] && (import.meta.url.endsWith(process.argv[1]) || process.argv[1].endsWith('find-missing.ts'))) {
    program.parse();
}