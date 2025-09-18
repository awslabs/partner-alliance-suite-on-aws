#!/usr/bin/env node

/**
 * Script pour ajouter une nouvelle langue au système i18n
 * 
 * Usage:
 *   npm run i18n:add-locale es "Español"
 *   npm run i18n:add-locale de "Deutsch" --copy-from=en
 */

import { promises as fs } from 'fs';
import * as path from 'path';

// Configuration
const CONFIG = {
  projectRoot: process.cwd(),
  i18nPath: 'frontend/src/lib/i18n',
  localesPath: 'frontend/src/lib/i18n/locales',
  configFile: 'frontend/src/lib/i18n/config.ts'
};

interface LocaleConfig {
  code: string;
  name: string;
  nativeName: string;
  enabled: boolean;
  rtl: boolean;
  dateFormat: string;
  numberFormat: string;
}

class I18nAddLocaleService {
  private logger: (message: string, level?: 'info' | 'warn' | 'error') => void;

  constructor() {
    this.logger = (message: string, level: 'info' | 'warn' | 'error' = 'info') => {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
      console.log(logMessage);
    };
  }

  /**
   * Ajouter une nouvelle langue
   */
  async addLocale(
    localeCode: string, 
    localeName: string, 
    options: { copyFrom?: string; nativeName?: string } = {}
  ): Promise<void> {
    this.logger(`🌍 Ajout de la nouvelle langue: ${localeCode} (${localeName})`);

    try {
      // 1. Valider les paramètres
      this.validateLocaleCode(localeCode);
      await this.checkLocaleNotExists(localeCode);

      // 2. Créer la configuration de la langue
      const localeConfig = this.createLocaleConfig(localeCode, localeName, options.nativeName);

      // 3. Créer le fichier de traductions
      await this.createTranslationFile(localeCode, options.copyFrom);

      // 4. Mettre à jour la configuration
      await this.updateI18nConfig(localeConfig);

      // 5. Valider l'installation
      await this.validateLocaleInstallation(localeCode);

      this.logger(`✅ Langue ${localeCode} ajoutée avec succès`);
      this.printUsageInstructions(localeCode);

    } catch (error) {
      this.logger(`❌ Erreur lors de l'ajout de la langue: ${error}`, 'error');
      throw error;
    }
  }

  /**
   * Valider le code de langue
   */
  private validateLocaleCode(localeCode: string): void {
    // Vérifier le format (ISO 639-1 ou ISO 639-1 + région)
    const validPattern = /^[a-z]{2}(-[A-Z]{2})?$/;
    if (!validPattern.test(localeCode)) {
      throw new Error(`Code de langue invalide: ${localeCode}. Format attendu: 'fr', 'en', 'es-ES', etc.`);
    }
  }

  /**
   * Vérifier que la langue n'existe pas déjà
   */
  private async checkLocaleNotExists(localeCode: string): Promise<boolean> {
    const localeFilePath = path.join(CONFIG.projectRoot, CONFIG.localesPath, `${localeCode}.json`);
    
    try {
      await fs.access(localeFilePath);
      throw new Error(`La langue ${localeCode} existe déjà`);
    } catch (error) {
      if ((error as any).code === 'ENOENT') {
        return true; // Fichier n'existe pas, c'est bon
      }
      throw error;
    }
  }

  /**
   * Créer la configuration de la langue
   */
  private createLocaleConfig(localeCode: string, localeName: string, nativeName?: string): LocaleConfig {
    // Mapping des noms natifs courants
    const nativeNames: Record<string, string> = {
      'en': 'English',
      'fr': 'Français',
      'es': 'Español',
      'de': 'Deutsch',
      'it': 'Italiano',
      'pt': 'Português',
      'nl': 'Nederlands',
      'ru': 'Русский',
      'ja': '日本語',
      'ko': '한국어',
      'zh': '中文',
      'ar': 'العربية'
    };

    // Langues RTL
    const rtlLanguages = ['ar', 'he', 'fa', 'ur'];

    const baseCode = localeCode.split('-')[0];

    return {
      code: localeCode,
      name: localeName,
      nativeName: nativeName || nativeNames[baseCode] || localeName,
      enabled: true,
      rtl: rtlLanguages.includes(baseCode),
      dateFormat: this.getDateFormat(localeCode),
      numberFormat: this.getNumberFormat(localeCode)
    };
  }

  /**
   * Obtenir le format de date pour une langue
   */
  private getDateFormat(localeCode: string): string {
    const dateFormats: Record<string, string> = {
      'en': 'MM/dd/yyyy',
      'fr': 'dd/MM/yyyy',
      'de': 'dd.MM.yyyy',
      'es': 'dd/MM/yyyy',
      'it': 'dd/MM/yyyy',
      'pt': 'dd/MM/yyyy',
      'nl': 'dd-MM-yyyy',
      'ja': 'yyyy/MM/dd',
      'ko': 'yyyy. MM. dd.',
      'zh': 'yyyy/MM/dd'
    };

    const baseCode = localeCode.split('-')[0];
    return dateFormats[baseCode] || 'dd/MM/yyyy';
  }

  /**
   * Obtenir le format de nombre pour une langue
   */
  private getNumberFormat(localeCode: string): string {
    const numberFormats: Record<string, string> = {
      'en': '1,234.56',
      'fr': '1 234,56',
      'de': '1.234,56',
      'es': '1.234,56',
      'it': '1.234,56',
      'pt': '1.234,56',
      'nl': '1.234,56'
    };

    const baseCode = localeCode.split('-')[0];
    return numberFormats[baseCode] || '1,234.56';
  }

  /**
   * Créer le fichier de traductions
   */
  private async createTranslationFile(localeCode: string, copyFrom?: string): Promise<void> {
    this.logger(`📄 Création du fichier de traductions ${localeCode}.json...`);

    const localeFilePath = path.join(CONFIG.projectRoot, CONFIG.localesPath, `${localeCode}.json`);

    let translations: any = {};

    if (copyFrom) {
      // Copier depuis une langue existante
      const sourceFilePath = path.join(CONFIG.projectRoot, CONFIG.localesPath, `${copyFrom}.json`);
      
      try {
        const sourceContent = await fs.readFile(sourceFilePath, 'utf-8');
        translations = JSON.parse(sourceContent);
        
        // Mettre à jour les métadonnées
        if (translations._metadata) {
          translations._metadata.locale = localeCode;
          translations._metadata.lastUpdated = new Date().toISOString();
          translations._metadata.completeness = 0; // À traduire
          translations._metadata.description = `Traductions ${localeCode} copiées depuis ${copyFrom}`;
        }

        this.logger(`📋 Traductions copiées depuis ${copyFrom}`);
      } catch (error) {
        this.logger(`⚠️ Impossible de copier depuis ${copyFrom}, création d'un fichier vide`, 'warn');
        translations = this.createEmptyTranslations(localeCode);
      }
    } else {
      // Créer un fichier vide avec la structure de base
      translations = this.createEmptyTranslations(localeCode);
    }

    await fs.writeFile(localeFilePath, JSON.stringify(translations, null, 2));
    this.logger(`✅ Fichier ${localeCode}.json créé`);
  }

  /**
   * Créer un fichier de traductions vide avec la structure de base
   */
  private createEmptyTranslations(localeCode: string): any {
    return {
      "_comment": `Fichier de traductions ${localeCode} - Partner Alliance Suite on AWS`,
      "_metadata": {
        "version": "1.0.0",
        "lastUpdated": new Date().toISOString(),
        "completeness": 0,
        "locale": localeCode,
        "maintainer": "Équipe i18n",
        "description": `Traductions ${localeCode} avec métadonnées contextuelles intégrées`
      },
      "common": {
        "actions": {
          "create": "Create",
          "edit": "Edit",
          "delete": "Delete",
          "save": "Save",
          "cancel": "Cancel",
          "back": "Back"
        },
        "states": {
          "loading": "Loading...",
          "error": "Error",
          "success": "Success"
        },
        "messages": {
          "saveSuccess": "Save successful",
          "saveError": "Save error"
        }
      }
    };
  }

  /**
   * Mettre à jour la configuration i18n
   */
  private async updateI18nConfig(localeConfig: LocaleConfig): Promise<void> {
    this.logger('⚙️ Mise à jour de la configuration i18n...');

    const configFilePath = path.join(CONFIG.projectRoot, CONFIG.configFile);
    const content = await fs.readFile(configFilePath, 'utf-8');

    // Trouver la section SUPPORTED_LOCALES
    const supportedLocalesRegex = /export const SUPPORTED_LOCALES: LocaleConfig\[\] = \[([\s\S]*?)\];/;
    const match = content.match(supportedLocalesRegex);

    if (!match) {
      throw new Error('Section SUPPORTED_LOCALES non trouvée dans config.ts');
    }

    // Créer la nouvelle entrée de configuration
    const newLocaleEntry = `  {
    code: '${localeConfig.code}',
    name: '${localeConfig.name}',
    nativeName: '${localeConfig.nativeName}',
    enabled: ${localeConfig.enabled},
    rtl: ${localeConfig.rtl},
    dateFormat: '${localeConfig.dateFormat}',
    numberFormat: '${localeConfig.numberFormat}'
  }`;

    // Ajouter la nouvelle langue à la liste
    const existingLocales = match[1].trim();
    const updatedLocales = existingLocales ? `${existingLocales},\n${newLocaleEntry}` : newLocaleEntry;

    const updatedContent = content.replace(
      supportedLocalesRegex,
      `export const SUPPORTED_LOCALES: LocaleConfig[] = [\n${updatedLocales}\n];`
    );

    await fs.writeFile(configFilePath, updatedContent);
    this.logger('✅ Configuration mise à jour');
  }

  /**
   * Valider l'installation de la langue
   */
  private async validateLocaleInstallation(localeCode: string): Promise<void> {
    this.logger('🔍 Validation de l\'installation...');

    // Vérifier que le fichier de traductions existe et est valide
    const localeFilePath = path.join(CONFIG.projectRoot, CONFIG.localesPath, `${localeCode}.json`);
    const content = await fs.readFile(localeFilePath, 'utf-8');
    
    try {
      JSON.parse(content);
    } catch (error) {
      throw new Error(`Fichier JSON invalide pour ${localeCode}: ${error}`);
    }

    // Vérifier que la configuration a été mise à jour
    const configFilePath = path.join(CONFIG.projectRoot, CONFIG.configFile);
    const configContent = await fs.readFile(configFilePath, 'utf-8');
    
    if (!configContent.includes(`code: '${localeCode}'`)) {
      throw new Error(`Configuration non mise à jour pour ${localeCode}`);
    }

    this.logger('✅ Installation validée');
  }

  /**
   * Afficher les instructions d'utilisation
   */
  private printUsageInstructions(localeCode: string): void {
    console.log('\n' + '='.repeat(60));
    console.log(`🎉 LANGUE ${localeCode.toUpperCase()} AJOUTÉE AVEC SUCCÈS`);
    console.log('='.repeat(60));
    console.log('📋 PROCHAINES ÉTAPES:');
    console.log('');
    console.log('1. 📝 Traduire le contenu:');
    console.log(`   - Éditer: frontend/src/lib/i18n/locales/${localeCode}.json`);
    console.log(`   - Ou utiliser: npm run i18n:translate ${localeCode}`);
    console.log('');
    console.log('2. 🧪 Tester la nouvelle langue:');
    console.log(`   - Changer la langue dans l'interface`);
    console.log(`   - Ou utiliser: npm run i18n:validate -- --locale=${localeCode}`);
    console.log('');
    console.log('3. 🔧 Commandes utiles:');
    console.log(`   npm run i18n:validate                # Valider toutes les langues`);
    console.log(`   npm run i18n:extract                 # Extraire nouvelles clés`);
    console.log(`   npm run i18n:audit                   # Audit complet`);
    console.log('');
    console.log('4. 📊 Fichiers créés/modifiés:');
    console.log(`   - frontend/src/lib/i18n/locales/${localeCode}.json`);
    console.log(`   - frontend/src/lib/i18n/config.ts (mis à jour)`);
    console.log('='.repeat(60));
  }
}

// Point d'entrée du script
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length < 2) {
    console.log('Usage: npm run i18n:add-locale <code> <name> [options]');
    console.log('');
    console.log('Exemples:');
    console.log('  npm run i18n:add-locale es "Español"');
    console.log('  npm run i18n:add-locale de "Deutsch" --copy-from=en');
    console.log('  npm run i18n:add-locale pt-BR "Português (Brasil)" --native-name="Português"');
    process.exit(1);
  }

  const localeCode = args[0];
  const localeName = args[1];
  
  const options: { copyFrom?: string; nativeName?: string } = {};
  
  // Parser les options
  for (let i = 2; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--copy-from=')) {
      options.copyFrom = arg.split('=')[1];
    } else if (arg.startsWith('--native-name=')) {
      options.nativeName = arg.split('=')[1];
    }
  }

  const service = new I18nAddLocaleService();
  
  try {
    await service.addLocale(localeCode, localeName, options);
    process.exit(0);
  } catch (error) {
    console.error('❌ Échec de l\'ajout de la langue:', error);
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { I18nAddLocaleService };