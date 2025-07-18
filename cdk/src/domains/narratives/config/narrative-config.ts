import * as fs from 'fs';
import * as path from 'path';

export interface NarrativeSection {
  name: string;
  required: boolean;
}

export interface NarrativeStructure {
  sections: NarrativeSection[];
}

export interface NarrativeConfig {
  rules: string[];
  maxLength: number;
  format: string;
  structure: NarrativeStructure;
}

class NarrativeConfigService {
  private config: NarrativeConfig | null = null;
  private readonly configPath = path.join(__dirname, 'narrative-rules.json');

  /**
   * Charge la configuration des règles de narration depuis le fichier JSON
   */
  public loadConfig(): NarrativeConfig {
    if (this.config) {
      return this.config;
    }

    try {
      const configData = fs.readFileSync(this.configPath, 'utf8');
      const parsedConfig = JSON.parse(configData) as NarrativeConfig;
      
      // Validation basique de la configuration
      this.validateConfig(parsedConfig);
      
      this.config = parsedConfig;
      return this.config;
    } catch (error) {
      // Si c'est une erreur de validation, la propager
      if (error instanceof Error && 
          (error.message.includes('La configuration doit') || 
           error.message.includes('La section'))) {
        throw error;
      }
      console.error('Erreur lors du chargement de la configuration des règles de narration:', error);
      throw new Error('Impossible de charger la configuration');
    }
  }

  /**
   * Valide la structure de la configuration
   */
  private validateConfig(config: NarrativeConfig): void {
    if (!config.rules || !Array.isArray(config.rules) || config.rules.length === 0) {
      throw new Error('La configuration doit contenir un tableau de règles non vide');
    }

    if (!config.maxLength || typeof config.maxLength !== 'number' || config.maxLength <= 0) {
      throw new Error('La configuration doit contenir une longueur maximale valide');
    }

    if (!config.format || typeof config.format !== 'string') {
      throw new Error('La configuration doit contenir un format valide');
    }

    if (!config.structure || !config.structure.sections || !Array.isArray(config.structure.sections)) {
      throw new Error('La configuration doit contenir une structure avec des sections');
    }

    // Vérifier que chaque section a un nom et un indicateur required
    config.structure.sections.forEach((section, index) => {
      if (!section.name || typeof section.name !== 'string') {
        throw new Error(`La section ${index} doit avoir un nom valide`);
      }
      if (typeof section.required !== 'boolean') {
        throw new Error(`La section ${index} doit avoir un indicateur`);
      }
    });
  }

  /**
   * Retourne les règles de narration sous forme de chaîne formatée pour le prompt
   */
  public getRulesAsPrompt(): string {
    const config = this.loadConfig();
    return config.rules.join('\n- ');
  }

  /**
   * Retourne la structure des sections requises
   */
  public getRequiredSections(): NarrativeSection[] {
    const config = this.loadConfig();
    return config.structure.sections.filter(section => section.required);
  }

  /**
   * Retourne toutes les sections
   */
  public getAllSections(): NarrativeSection[] {
    const config = this.loadConfig();
    return config.structure.sections;
  }

  /**
   * Retourne la longueur maximale autorisée
   */
  public getMaxLength(): number {
    const config = this.loadConfig();
    return config.maxLength;
  }

  /**
   * Retourne le format de sortie
   */
  public getFormat(): string {
    const config = this.loadConfig();
    return config.format;
  }

  /**
   * Retourne la configuration complète
   */
  public getFullConfig(): NarrativeConfig {
    return this.loadConfig();
  }
}

// Export d'une instance singleton
export const narrativeConfigService = new NarrativeConfigService();