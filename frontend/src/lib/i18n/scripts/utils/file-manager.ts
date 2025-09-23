import { promises as fs } from 'fs';
import path from 'path';
import type { TranslationFile, ValidationResult } from '../../types/translation-types';

/**
 * Gestionnaire de fichiers pour les traductions i18n
 * Fournit des méthodes sécurisées pour la lecture/écriture des fichiers de traduction
 */
export class TranslationFileManager {
  private readonly localesPath: string;

  constructor(basePath?: string) {
    // Detect if we're already in the frontend directory
    const cwd = process.cwd();
    const isInFrontend = cwd.endsWith('frontend') || cwd.includes('frontend');
    
    if (basePath) {
      this.localesPath = basePath;
    } else if (isInFrontend && !cwd.includes('frontend/frontend')) {
      this.localesPath = path.join(cwd, 'src/lib/i18n/locales/domains');
    } else {
      this.localesPath = path.join(cwd, 'frontend/src/lib/i18n/locales/domains');
    }
  }

  /**
   * Obtient le chemin vers le répertoire des locales
   */
  getLocalesPath(): string {
    return this.localesPath;
  }

  /**
   * Charge les traductions d'un domaine pour une langue donnée
   */
  async loadDomainTranslations(domain: string, language: string): Promise<TranslationFile> {
    const filePath = this.getDomainFilePath(domain, language);
    
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const translations = JSON.parse(content);
      
      // Valider la structure
      if (typeof translations !== 'object' || translations === null || Array.isArray(translations)) {
        throw new Error(`Invalid translation structure in ${filePath}`);
      }
      
      return translations;
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        // Fichier n'existe pas, retourner un objet vide
        return {};
      }
      throw new Error(`Erreur lors du chargement de ${filePath}: ${error.message}`);
    }
  }

  /**
   * Sauvegarde les traductions d'un domaine pour une langue donnée
   */
  async saveDomainTranslations(
    domain: string, 
    language: string, 
    translations: TranslationFile
  ): Promise<void> {
    const filePath = this.getDomainFilePath(domain, language);
    
    // Créer le répertoire si nécessaire
    await this.ensureDirectoryExists(path.dirname(filePath));
    
    // Formater le JSON avec préservation de l'encodage UTF-8
    const content = this.formatJson(translations);
    
    // Écrire le fichier avec encodage UTF-8 explicite
    await fs.writeFile(filePath, content, 'utf-8');
  }

  /**
   * Récupère tous les domaines disponibles
   */
  async getAllDomains(): Promise<string[]> {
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
  async getAllLanguages(): Promise<string[]> {
    try {
      const entries = await fs.readdir(this.localesPath, { withFileTypes: true });
      return entries
        .filter(entry => entry.isDirectory())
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
   * Crée une sauvegarde des fichiers avec timestamp
   */
  async backupFiles(timestamp: string): Promise<void> {
    const backupPath = path.join(this.localesPath, '..', 'backups', timestamp);
    await this.ensureDirectoryExists(backupPath);
    
    const languages = await this.getAllLanguages();
    
    for (const language of languages) {
      const sourcePath = path.join(this.localesPath, language);
      const targetPath = path.join(backupPath, language);
      
      await this.copyDirectory(sourcePath, targetPath);
    }
  }

  /**
   * Valide la syntaxe JSON d'un fichier
   */
  async validateJsonSyntax(filePath: string): Promise<ValidationResult> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      
      // Vérifier l'encodage UTF-8
      const encodingResult = this.validateEncoding(content);
      if (!encodingResult.isValid) {
        return encodingResult;
      }
      
      // Vérifier la syntaxe JSON
      JSON.parse(content);
      
      return {
        isValid: true,
        errors: [],
        warnings: []
      };
    } catch (error: any) {
      return {
        isValid: false,
        errors: [{
          type: 'syntax',
          message: `Erreur de syntaxe JSON: ${error.message}`,
          file: filePath
        }],
        warnings: []
      };
    }
  }

  /**
   * Vérifie si un fichier existe
   */
  async fileExists(domain: string, language: string): Promise<boolean> {
    const filePath = this.getDomainFilePath(domain, language);
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Supprime un fichier de domaine
   */
  async deleteDomainFile(domain: string, language: string): Promise<void> {
    const filePath = this.getDomainFilePath(domain, language);
    try {
      await fs.unlink(filePath);
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  // Méthodes privées

  private getDomainFilePath(domain: string, language: string): string {
    return path.join(this.localesPath, language, `${domain}.json`);
  }

  private async ensureDirectoryExists(dirPath: string): Promise<void> {
    try {
      await fs.mkdir(dirPath, { recursive: true });
    } catch (error: any) {
      if (error.code !== 'EEXIST') {
        throw error;
      }
    }
  }

  private async copyDirectory(source: string, target: string): Promise<void> {
    await this.ensureDirectoryExists(target);
    
    const entries = await fs.readdir(source, { withFileTypes: true });
    
    for (const entry of entries) {
      const sourcePath = path.join(source, entry.name);
      const targetPath = path.join(target, entry.name);
      
      if (entry.isDirectory()) {
        await this.copyDirectory(sourcePath, targetPath);
      } else {
        await fs.copyFile(sourcePath, targetPath);
      }
    }
  }

  private formatJson(obj: any): string {
    // Formater avec indentation de 2 espaces et préserver l'ordre des clés
    return JSON.stringify(obj, null, 2) + '\n';
  }

  private validateEncoding(content: string): ValidationResult {
    try {
      // Vérifier que le contenu peut être encodé/décodé en UTF-8
      const buffer = Buffer.from(content, 'utf-8');
      const decoded = buffer.toString('utf-8');
      
      if (decoded !== content) {
        return {
          isValid: false,
          errors: [{
            type: 'encoding',
            message: 'Problème d\'encodage UTF-8 détecté'
          }],
          warnings: []
        };
      }
      
      return {
        isValid: true,
        errors: [],
        warnings: []
      };
    } catch (error: any) {
      return {
        isValid: false,
        errors: [{
          type: 'encoding',
          message: `Erreur d'encodage: ${error.message}`
        }],
        warnings: []
      };
    }
  }
}