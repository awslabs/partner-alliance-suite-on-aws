#!/usr/bin/env tsx

import { Command } from 'commander';
import { promises as fs } from 'fs';
import path from 'path';
import { TranslationFileManager } from './utils/file-manager';
import { TranslationKeyParser } from './utils/key-parser';
import { BackupManager } from './utils/backup-manager';
import { glob } from 'glob';

/**
 * Script de migration des clés françaises vers anglais
 * Analyse les clés existantes, crée un dictionnaire de conversion et met à jour le code source
 */

interface KeyMigrationMapping {
    oldKey: string;
    newKey: string;
    domain: string;
    found: boolean;
}

interface MigrationReport {
    totalKeysAnalyzed: number;
    frenchKeysFound: number;
    keysMigrated: number;
    filesUpdated: number;
    errors: string[];
    warnings: string[];
    mappings: KeyMigrationMapping[];
}

class KeyMigrationService {
    private keyParser: TranslationKeyParser;
    private backupManager: BackupManager;
    private frenchToEnglishDictionary: Record<string, string>;
    private localesPath: string;

    constructor() {
        this.keyParser = new TranslationKeyParser();
        this.backupManager = new BackupManager();
        // Use the correct path for the current translation files structure
        this.localesPath = path.join(process.cwd(), 'src/lib/i18n/locales');

        // Dictionnaire étendu de conversion français → anglais
        this.frenchToEnglishDictionary = {
            // Domaines principaux
            'referencesClients': 'customerReferences',
            'plansAffaires': 'businessPlans',
            'offresPaquets': 'packagedOfferings',
            'designationsApn': 'apnDesignations',
            'travailArebours': 'workingBackwards',
            'matriceSolutions': 'solutionMatrix',
            'analyseSWOT': 'swotAnalysis',
            'planAffaires': 'businessPlan',

            // Sections communes
            'carte': 'card',
            'liste': 'list',
            'formulaire': 'form',
            'messages': 'messages',
            'actions': 'actions',
            'navigation': 'navigation',
            'details': 'details',
            'edition': 'edit',
            'creation': 'create',
            'suppression': 'delete',
            'modification': 'update',
            'affichage': 'display',
            'recherche': 'search',
            'filtres': 'filters',
            'tri': 'sort',
            'pagination': 'pagination',
            'export': 'export',
            'import': 'import',

            // Champs et propriétés
            'titre': 'title',
            'description': 'description',
            'nom': 'name',
            'prenom': 'firstName',
            'nomFamille': 'lastName',
            'client': 'client',
            'projet': 'project',
            'resultats': 'results',
            'temoignage': 'testimonial',
            'visibilite': 'visibility',
            'statut': 'status',
            'etat': 'state',
            'type': 'type',
            'categorie': 'category',
            'priorite': 'priority',
            'niveau': 'level',
            'valeur': 'value',
            'prix': 'price',
            'cout': 'cost',
            'budget': 'budget',
            'devise': 'currency',

            // États et valeurs
            'public': 'public',
            'prive': 'private',
            'actif': 'active',
            'inactif': 'inactive',
            'termine': 'completed',
            'enCours': 'ongoing',
            'enAttente': 'pending',
            'annule': 'cancelled',
            'suspendu': 'paused',
            'archive': 'archived',
            'brouillon': 'draft',
            'publie': 'published',
            'valide': 'validated',
            'rejete': 'rejected',

            // Actions
            'creer': 'create',
            'modifier': 'edit',
            'supprimer': 'delete',
            'sauvegarder': 'save',
            'annuler': 'cancel',
            'retour': 'back',
            'suivant': 'next',
            'precedent': 'previous',
            'confirmer': 'confirm',
            'valider': 'validate',
            'rejeter': 'reject',
            'approuver': 'approve',
            'publier': 'publish',
            'archiver': 'archive',
            'restaurer': 'restore',
            'dupliquer': 'duplicate',
            'copier': 'copy',
            'coller': 'paste',
            'couper': 'cut',
            'rechercher': 'search',
            'filtrer': 'filter',
            'trier': 'sort',
            'exporter': 'export',
            'importer': 'import',
            'telecharger': 'download',
            'televerser': 'upload',
            'partager': 'share',
            'imprimer': 'print',
            'envoyer': 'send',
            'recevoir': 'receive',
            'ouvrir': 'open',
            'fermer': 'close',
            'afficher': 'show',
            'masquer': 'hide',
            'activer': 'enable',
            'desactiver': 'disable',

            // Dates et temps
            'creeA': 'createdAt',
            'misAJourA': 'updatedAt',
            'supprimeeA': 'deletedAt',
            'dateCreation': 'creationDate',
            'dateMiseAJour': 'updateDate',
            'dateSuppression': 'deletionDate',
            'dateDebut': 'startDate',
            'dateFin': 'endDate',
            'datePublication': 'publishDate',
            'dateExpiration': 'expirationDate',
            'duree': 'duration',
            'delai': 'deadline',
            'heure': 'time',
            'minute': 'minute',
            'seconde': 'second',
            'jour': 'day',
            'semaine': 'week',
            'mois': 'month',
            'annee': 'year',

            // Interface utilisateur
            'voirDetails': 'viewDetails',
            'afficherPlus': 'showMore',
            'afficherMoins': 'showLess',
            'toutAfficher': 'showAll',
            'toutMasquer': 'hideAll',
            'selectionner': 'select',
            'deselectionner': 'deselect',
            'toutSelectionner': 'selectAll',
            'toutDeselectionner': 'deselectAll',
            'basculer': 'toggle',
            'actualiser': 'refresh',
            'recharger': 'reload',
            'reinitialiser': 'reset',
            'vider': 'clear',
            'remplir': 'fill',
            'completer': 'complete',
            'terminer': 'finish',
            'commencer': 'start',
            'arreter': 'stop',
            'pauseR': 'pause',
            'reprendre': 'resume',
            'continuer': 'continue',
            'ignorer': 'skip',
            'passer': 'pass',
            'echouer': 'fail',
            'reussir': 'succeed',

            // Messages et notifications
            'succes': 'success',
            'erreur': 'error',
            'avertissement': 'warning',
            'information': 'info',
            'aide': 'help',
            'conseil': 'tip',
            'note': 'note',
            'remarque': 'remark',
            'commentaire': 'comment',
            'feedback': 'feedback',
            'notification': 'notification',
            'alerte': 'alert',
            'message': 'message',
            'texte': 'text',
            'contenu': 'content',
            'donnees': 'data',
            'informations': 'information',
            'resume': 'summary',
            'apercu': 'preview',
            'exemple': 'example',
            'modele': 'template',
            'format': 'format',
            'style': 'style',
            'theme': 'theme',
            'couleur': 'color',
            'taille': 'size',
            'police': 'font',
            'image': 'image',
            'icone': 'icon',
            'logo': 'logo',
            'avatar': 'avatar',
            'photo': 'photo',
            'video': 'video',
            'audio': 'audio',
            'fichier': 'file',
            'document': 'document',
            'dossier': 'folder',
            'repertoire': 'directory',
            'chemin': 'path',
            'lien': 'link',
            'url': 'url',
            'adresse': 'address',
            'email': 'email',
            'telephone': 'phone',
            'fax': 'fax',
            'site': 'website',
            'page': 'page',
            'section': 'section',
            'chapitre': 'chapter',
            'article': 'article',
            'paragraphe': 'paragraph',
            'ligne': 'line',
            'colonne': 'column',
            'rangee': 'row',
            'cellule': 'cell',
            'tableau': 'table',
            'grille': 'grid',
            'element': 'item',
            'entree': 'entry',
            'enregistrement': 'record',
            'champ': 'field',
            'propriete': 'property',
            'attribut': 'attribute',
            'parametre': 'parameter',
            'option': 'option',
            'choix': 'choice',
            'selection': 'selection',
            'preference': 'preference',
            'configuration': 'configuration',
            'reglage': 'setting',
            'controle': 'control',
            'bouton': 'button',
            'lienHypertexte': 'hyperlink',
            'menu': 'menu',
            'onglet': 'tab',
            'fenetre': 'window',
            'dialogue': 'dialog',
            'popup': 'popup',
            'modal': 'modal',
            'tooltip': 'tooltip',
            'bulle': 'bubble',
            'badge': 'badge',
            'etiquette': 'label',
            'sousTitre': 'subtitle',
            'entete': 'header',
            'piedDePage': 'footer',
            'sidebar': 'sidebar',
            'barreNavigation': 'navbar',
            'filAriane': 'breadcrumb',
            'tag': 'tag',
            'mot-cle': 'keyword',
            'index': 'index',
            'glossaire': 'glossary',
            'dictionnaire': 'dictionary',
            'traduction': 'translation',
            'langue': 'language',
            'locale': 'locale',
            'region': 'region',
            'pays': 'country',
            'ville': 'city',
            'codePostal': 'postalCode',
            'adresseComplete': 'fullAddress'
        };
    }

    /**
     * Analyse tous les domaines pour identifier les clés françaises
     */
    async analyzeFrenchKeys(targetDomain?: string): Promise<MigrationReport> {
        const report: MigrationReport = {
            totalKeysAnalyzed: 0,
            frenchKeysFound: 0,
            keysMigrated: 0,
            filesUpdated: 0,
            errors: [],
            warnings: [],
            mappings: []
        };

        try {
            console.log(`🔍 Démarrage de l'analyse...`);
            console.log(`📂 Répertoire de base: ${this.localesPath}`);
            const domains = targetDomain ? [targetDomain] : await this.getAllDomains();
            const languages = await this.getAllLanguages();

            console.log(`🔍 Analyse des clés françaises dans ${domains.length} domaine(s)...`);
            console.log(`📁 Domaines trouvés: ${domains.join(', ')}`);

            for (const domain of domains) {
                console.log(`\n📁 Analyse du domaine: ${domain}`);
                console.log(`🌐 Langues disponibles: ${languages.join(', ')}`);

                for (const language of languages) {
                    try {
                        const translations = await this.loadDomainTranslations(domain, language);
                        const allKeys = this.keyParser.getAllKeysFromObject(translations);

                        report.totalKeysAnalyzed += allKeys.length;

                        // Identifier les clés françaises dans ce domaine
                        const frenchKeys = this.findFrenchKeysInDomain(translations, domain);

                        for (const frenchKey of frenchKeys) {
                            const englishKey = this.convertKeyToEnglish(frenchKey);

                            if (frenchKey !== englishKey) {
                                report.frenchKeysFound++;
                                report.mappings.push({
                                    oldKey: frenchKey,
                                    newKey: englishKey,
                                    domain,
                                    found: true
                                });

                                console.log(`  🔄 ${frenchKey} → ${englishKey}`);
                            }
                        }

                    } catch (error: any) {
                        report.errors.push(`Erreur lors de l'analyse de ${domain}/${language}: ${error.message}`);
                    }
                }
            }

            console.log(`\n📊 Résumé de l'analyse:`);
            console.log(`   • Clés totales analysées: ${report.totalKeysAnalyzed}`);
            console.log(`   • Clés françaises trouvées: ${report.frenchKeysFound}`);
            console.log(`   • Mappings générés: ${report.mappings.length}`);

        } catch (error: any) {
            report.errors.push(`Erreur générale d'analyse: ${error.message}`);
        }

        return report;
    }

    /**
     * Migre les clés françaises vers anglais dans un domaine spécifique
     */
    async migrateKeysInDomain(domain: string, dryRun: boolean = false): Promise<MigrationReport> {
        const report: MigrationReport = {
            totalKeysAnalyzed: 0,
            frenchKeysFound: 0,
            keysMigrated: 0,
            filesUpdated: 0,
            errors: [],
            warnings: [],
            mappings: []
        };

        try {
            console.log(`🚀 Migration des clés pour le domaine: ${domain}`);

            if (!dryRun) {
                // Créer une sauvegarde avant migration
                const backupId = await this.backupManager.createBackup(`migrate-keys-${domain}`);
                console.log(`💾 Sauvegarde créée: ${backupId}`);
            }

            const languages = await this.getAllLanguages();

            for (const language of languages) {
                try {
                    const translations = await this.loadDomainTranslations(domain, language);
                    const originalTranslations = JSON.parse(JSON.stringify(translations)); // Deep copy

                    // Identifier et migrer les clés françaises
                    const migratedTranslations = this.migrateKeysInObject(translations, domain, report);

                    if (!dryRun && JSON.stringify(originalTranslations) !== JSON.stringify(migratedTranslations)) {
                        await this.saveDomainTranslations(domain, language, migratedTranslations);
                        report.filesUpdated++;
                        console.log(`✅ Fichier mis à jour: ${domain}/${language}`);
                    }

                } catch (error: any) {
                    report.errors.push(`Erreur lors de la migration de ${domain}/${language}: ${error.message}`);
                }
            }

            // Mettre à jour les références dans le code source
            if (!dryRun) {
                await this.updateSourceCodeReferences(report.mappings, domain);
            }

            console.log(`\n📊 Résumé de la migration:`);
            console.log(`   • Clés migrées: ${report.keysMigrated}`);
            console.log(`   • Fichiers mis à jour: ${report.filesUpdated}`);
            console.log(`   • Erreurs: ${report.errors.length}`);

        } catch (error: any) {
            report.errors.push(`Erreur générale de migration: ${error.message}`);
        }

        return report;
    }

    /**
     * Met à jour les références dans le code source
     */
    private async updateSourceCodeReferences(mappings: KeyMigrationMapping[], domain: string): Promise<void> {
        console.log(`\n🔄 Mise à jour des références dans le code source...`);

        // Chercher tous les fichiers source
        const sourceFiles = await glob('frontend/src/**/*.{svelte,ts,js}', {
            ignore: ['**/node_modules/**', '**/dist/**', '**/*.test.*', '**/*.spec.*']
        });

        let filesUpdated = 0;

        for (const filePath of sourceFiles) {
            try {
                let content = await fs.readFile(filePath, 'utf-8');
                let hasChanges = false;

                for (const mapping of mappings) {
                    if (mapping.domain === domain) {
                        // Chercher les patterns de traduction avec cette clé
                        const patterns = [
                            `$_('${mapping.oldKey}')`,
                            `$_("${mapping.oldKey}")`,
                            `t('${mapping.oldKey}')`,
                            `t("${mapping.oldKey}")`,
                            `$_('domains.${mapping.oldKey}')`,
                            `$_("domains.${mapping.oldKey}")`,
                            `t('domains.${mapping.oldKey}')`,
                            `t("domains.${mapping.oldKey}")`
                        ];

                        for (const pattern of patterns) {
                            const newPattern = pattern.replace(mapping.oldKey, mapping.newKey);
                            if (content.includes(pattern)) {
                                content = content.replace(new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), newPattern);
                                hasChanges = true;
                                console.log(`  🔄 ${path.basename(filePath)}: ${pattern} → ${newPattern}`);
                            }
                        }
                    }
                }

                if (hasChanges) {
                    await fs.writeFile(filePath, content, 'utf-8');
                    filesUpdated++;
                }

            } catch (error: any) {
                console.error(`❌ Erreur lors de la mise à jour de ${filePath}: ${error.message}`);
            }
        }

        console.log(`✅ ${filesUpdated} fichier(s) source mis à jour`);
    }

    /**
     * Trouve les clés françaises dans un objet de traduction
     */
    private findFrenchKeysInDomain(obj: any, domain: string, prefix: string = ''): string[] {
        const frenchKeys: string[] = [];

        Object.entries(obj).forEach(([key, value]) => {
            // Ignorer les métadonnées
            if (key === '_metadata') {
                return;
            }

            const fullKey = prefix ? `${prefix}.${key}` : key;

            // Vérifier si la clé est française
            if (this.isFrenchKey(key)) {
                frenchKeys.push(fullKey);
            }

            if (typeof value === 'object' && value !== null) {
                frenchKeys.push(...this.findFrenchKeysInDomain(value, domain, fullKey));
            }
        });

        return frenchKeys;
    }

    /**
     * Migre les clés dans un objet de traduction
     */
    private migrateKeysInObject(obj: any, domain: string, report: MigrationReport): any {
        const migratedObj: any = {};

        Object.entries(obj).forEach(([key, value]) => {
            let newKey = key;

            // Migrer la clé si elle est française
            if (this.isFrenchKey(key)) {
                newKey = this.convertKeyToEnglish(key);
                if (newKey !== key) {
                    report.keysMigrated++;
                    console.log(`  🔄 Clé migrée: ${key} → ${newKey}`);
                }
            }

            if (typeof value === 'object' && value !== null) {
                migratedObj[newKey] = this.migrateKeysInObject(value, domain, report);
            } else {
                migratedObj[newKey] = value;
            }
        });

        return migratedObj;
    }

    /**
     * Vérifie si une clé est française
     */
    private isFrenchKey(key: string): boolean {
        return Object.keys(this.frenchToEnglishDictionary).includes(key);
    }

    /**
     * Convertit une clé française en anglais
     */
    private convertKeyToEnglish(key: string): string {
        return this.frenchToEnglishDictionary[key] || key;
    }

    /**
     * Récupère tous les domaines disponibles
     */
    private async getAllDomains(): Promise<string[]> {
        const domains = new Set<string>();

        try {
            const languages = await this.getAllLanguages();

            for (const language of languages) {
                const languagePath = path.join(this.localesPath, language);
                const files = await fs.readdir(languagePath);

                for (const file of files) {
                    if (file.endsWith('.json')) {
                        const domain = file.replace('.json', '');
                        domains.add(domain);
                    }
                }
            }
        } catch (error: any) {
            if (error.code !== 'ENOENT') {
                throw error;
            }
        }

        return Array.from(domains).sort();
    }

    /**
     * Récupère toutes les langues disponibles
     */
    private async getAllLanguages(): Promise<string[]> {
        try {
            const entries = await fs.readdir(this.localesPath, { withFileTypes: true });
            return entries
                .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
                .map(entry => entry.name)
                .sort();
        } catch (error: any) {
            if (error.code === 'ENOENT') {
                return [];
            }
            throw error;
        }
    }

    /**
     * Charge les traductions d'un domaine pour une langue donnée
     */
    private async loadDomainTranslations(domain: string, language: string): Promise<any> {
        const filePath = path.join(this.localesPath, language, `${domain}.json`);

        try {
            const content = await fs.readFile(filePath, 'utf-8');
            const translations = JSON.parse(content);

            if (typeof translations !== 'object' || translations === null || Array.isArray(translations)) {
                throw new Error(`Invalid translation structure in ${filePath}`);
            }

            return translations;
        } catch (error: any) {
            if (error.code === 'ENOENT') {
                return {};
            }
            throw new Error(`Erreur lors du chargement de ${filePath}: ${error.message}`);
        }
    }

    /**
     * Sauvegarde les traductions d'un domaine pour une langue donnée
     */
    private async saveDomainTranslations(domain: string, language: string, translations: any): Promise<void> {
        const filePath = path.join(this.localesPath, language, `${domain}.json`);

        // Créer le répertoire si nécessaire
        await fs.mkdir(path.dirname(filePath), { recursive: true });

        // Formater le JSON avec préservation de l'encodage UTF-8
        const content = JSON.stringify(translations, null, 2) + '\n';

        // Écrire le fichier avec encodage UTF-8 explicite
        await fs.writeFile(filePath, content, 'utf-8');
    }

    /**
     * Génère un rapport détaillé de migration
     */
    async generateMigrationReport(report: MigrationReport, outputPath?: string): Promise<void> {
        const reportContent = {
            timestamp: new Date().toISOString(),
            summary: {
                totalKeysAnalyzed: report.totalKeysAnalyzed,
                frenchKeysFound: report.frenchKeysFound,
                keysMigrated: report.keysMigrated,
                filesUpdated: report.filesUpdated,
                errorsCount: report.errors.length,
                warningsCount: report.warnings.length
            },
            mappings: report.mappings,
            errors: report.errors,
            warnings: report.warnings
        };

        const reportJson = JSON.stringify(reportContent, null, 2);

        if (outputPath) {
            await fs.writeFile(outputPath, reportJson, 'utf-8');
            console.log(`📄 Rapport sauvegardé: ${outputPath}`);
        } else {
            console.log('\n📄 Rapport de migration:');
            console.log(reportJson);
        }
    }
}

// Configuration CLI
const program = new Command();

program
    .name('migrate-keys')
    .description('Migre les clés de traduction françaises vers anglais')
    .version('1.0.0');

program
    .command('analyze')
    .description('Analyse les clés françaises sans les migrer')
    .option('-d, --domain <domain>', 'Domaine spécifique à analyser')
    .option('-r, --report <path>', 'Chemin pour sauvegarder le rapport')
    .action(async (options) => {
        const service = new KeyMigrationService();

        try {
            console.log('🔍 Analyse des clés françaises...\n');

            const report = await service.analyzeFrenchKeys(options.domain);

            if (options.report) {
                await service.generateMigrationReport(report, options.report);
            }

            if (report.errors.length > 0) {
                console.log('\n❌ Erreurs rencontrées:');
                report.errors.forEach(error => console.log(`   • ${error}`));
                process.exit(1);
            }

            console.log('\n✅ Analyse terminée avec succès');

        } catch (error: any) {
            console.error('❌ Erreur lors de l\'analyse:', error.message);
            process.exit(1);
        }
    });

program
    .command('migrate')
    .description('Migre les clés françaises vers anglais')
    .argument('<domain>', 'Domaine à migrer (ex: customerReferences)')
    .option('--dry-run', 'Simulation sans modification des fichiers')
    .option('-r, --report <path>', 'Chemin pour sauvegarder le rapport')
    .action(async (domain, options) => {
        const service = new KeyMigrationService();

        try {
            if (options.dryRun) {
                console.log('🧪 Mode simulation - aucun fichier ne sera modifié\n');
            }

            const report = await service.migrateKeysInDomain(domain, options.dryRun);

            if (options.report) {
                await service.generateMigrationReport(report, options.report);
            }

            if (report.errors.length > 0) {
                console.log('\n❌ Erreurs rencontrées:');
                report.errors.forEach(error => console.log(`   • ${error}`));
                process.exit(1);
            }

            console.log('\n✅ Migration terminée avec succès');

        } catch (error: any) {
            console.error('❌ Erreur lors de la migration:', error.message);
            process.exit(1);
        }
    });

program
    .command('list-french')
    .description('Liste toutes les clés françaises détectées')
    .option('-d, --domain <domain>', 'Domaine spécifique à analyser')
    .action(async (options) => {
        const service = new KeyMigrationService();

        try {
            console.log('🔍 Recherche des clés françaises...\n');

            const report = await service.analyzeFrenchKeys(options.domain);

            if (report.mappings.length === 0) {
                console.log('✅ Aucune clé française trouvée');
                return;
            }

            console.log(`📋 ${report.mappings.length} clé(s) française(s) trouvée(s):\n`);

            const groupedByDomain = report.mappings.reduce((acc, mapping) => {
                if (!acc[mapping.domain]) {
                    acc[mapping.domain] = [];
                }
                acc[mapping.domain].push(mapping);
                return acc;
            }, {} as Record<string, KeyMigrationMapping[]>);

            Object.entries(groupedByDomain).forEach(([domain, mappings]) => {
                console.log(`📁 ${domain}:`);
                mappings.forEach(mapping => {
                    console.log(`   🔄 ${mapping.oldKey} → ${mapping.newKey}`);
                });
                console.log('');
            });

        } catch (error: any) {
            console.error('❌ Erreur lors de la recherche:', error.message);
            process.exit(1);
        }
    });

// Exécution du programme seulement si le script est exécuté directement
if (process.argv[1]?.includes('migrate-keys.ts')) {
    program.parse();
}

export { KeyMigrationService };