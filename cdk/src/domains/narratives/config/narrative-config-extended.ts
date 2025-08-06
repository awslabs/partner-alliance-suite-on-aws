import * as fs from 'fs';
import * as path from 'path';
import * as narrativeRulesConfig from './narrative-rules-extended.json';

export interface NarrativePersona {
  role: string;
  context: string;
  objective: string;
  audience: string;
}

export interface DocumentHeader {
  line1: string;
  line1_format: string;
  line2: string;
  line2_format: string;
  line3: string;
}

export interface DocumentTypography {
  font: string;
  no_titles: boolean;
  no_headers: boolean;
  no_section_markers: boolean;
  no_bold_text: boolean;
  narrative_flow: boolean;
  dissertation_style: boolean;
}

export interface DocumentFormat {
  header: DocumentHeader;
  typography: DocumentTypography;
}

export interface NarrativeConstraints {
  maxLength: number;
  format: string;
  tone: string;
  style: string[];
}

export interface NarrativeSectionExtended {
  order: number;
  internal_name: string;
  content_focus: string;
  required: boolean;
  paragraph_count: string;
}

export interface NarrativeStructureExtended {
  narrative_sections: NarrativeSectionExtended[];
}

export interface StrictRequirements {
  no_bullet_points: boolean;
  no_numbered_lists: boolean;
  no_section_titles: boolean;
  no_headers: boolean;
  paragraphs_only: boolean;
  simple_sentences: boolean;
}

export interface DataIntegration {
  matrix_format: string;
  roadmap_format: string;
  avoid_repetition: string;
}

export interface NarrativeFormatting {
  strict_requirements: StrictRequirements;
  data_integration: DataIntegration;
}

export interface GenerationInstructions {
  start_immediately: string;
  flow_between_sections: string;
  maintain_persona: string;
  target_length: string;
}

export interface NarrativeSourceTypes {
  solution_matrix: string;
  cvp: string;
}

export interface NarrativeConfigExtended {
  persona: NarrativePersona;
  document_format: DocumentFormat;
  rules: string[];
  constraints: NarrativeConstraints;
  structure: NarrativeStructureExtended;
  formatting: NarrativeFormatting;
  generation_instructions: GenerationInstructions;
  source_types: NarrativeSourceTypes;
}

class NarrativeConfigExtendedService {
  private config: NarrativeConfigExtended | null = null;
  private readonly configPath = path.join(__dirname, 'narrative-rules-extended.json');

  /**
   * Charge la configuration étendue des règles de narration
   */
  public loadConfig(): NarrativeConfigExtended {
    if (this.config) {
      return this.config;
    }

    try {
      // Utiliser l'import direct du JSON au lieu de fs.readFileSync
      const parsedConfig = narrativeRulesConfig as NarrativeConfigExtended;

      // Validation de la configuration étendue
      this.validateExtendedConfig(parsedConfig);

      this.config = parsedConfig;
      return this.config;
    } catch (error) {
      console.error('Erreur lors du chargement de la configuration étendue:', error);
      throw new Error('Impossible de charger la configuration étendue');
    }
  }

  /**
   * Valide la structure de la configuration étendue
   */
  private validateExtendedConfig(config: NarrativeConfigExtended): void {
    // Validation du persona
    if (!config.persona || !config.persona.role || !config.persona.context) {
      throw new Error('La configuration doit contenir un persona complet');
    }

    // Validation du format de document
    if (!config.document_format || !config.document_format.header || !config.document_format.typography) {
      throw new Error('La configuration doit contenir un format de document complet');
    }

    // Validation des règles
    if (!config.rules || !Array.isArray(config.rules) || config.rules.length === 0) {
      throw new Error('La configuration doit contenir un tableau de règles non vide');
    }

    // Validation des contraintes
    if (!config.constraints || !config.constraints.maxLength || !config.constraints.format) {
      throw new Error('La configuration doit contenir des contraintes complètes');
    }

    // Validation de la structure
    if (!config.structure || !config.structure.narrative_sections || !Array.isArray(config.structure.narrative_sections)) {
      throw new Error('La configuration doit contenir une structure avec des sections narratives');
    }

    // Validation du formatage
    if (!config.formatting || !config.formatting.strict_requirements || !config.formatting.data_integration) {
      throw new Error('La configuration doit contenir des règles de formatage strictes');
    }

    // Validation des instructions de génération
    if (!config.generation_instructions) {
      throw new Error('La configuration doit contenir des instructions de génération');
    }
  }

  /**
   * Construit l'introduction du prompt à partir du persona
   */
  public buildPersonaIntroduction(sourceType: 'solution_matrix' | 'cvp'): string {
    const config = this.loadConfig();
    const sourceTypeName = config.source_types[sourceType];

    return `${config.persona.context}
${config.persona.objective}
Audience cible: ${config.persona.audience}
Source de données: ${sourceTypeName}`;
  }

  /**
   * Construit l'en-tête du document
   */
  public buildDocumentHeader(roadmapStartYear: string, roadmapEndYear: string, userName: string): string {
    const config = this.loadConfig();
    const header = config.document_format.header;

    const line1 = header.line1
      .replace('{roadmap_start_year}', roadmapStartYear)
      .replace('{roadmap_end_year}', roadmapEndYear);
    const line2 = header.line2.replace('{user_name}', userName);

    return `**${line1}**

**${line2}**

`;
  }

  /**
   * Retourne les règles formatées pour le prompt
   */
  public getRulesAsPrompt(): string {
    const config = this.loadConfig();
    return config.rules.join('\n- ');
  }

  /**
   * Construit les contraintes à partir de la configuration sans bullet points
   */
  public buildConstraints(): string {
    const config = this.loadConfig();
    const constraints = config.constraints;

    let constraintsText = `CONTRAINTES:
Format de sortie: ${constraints.format}
Longueur maximale: ${constraints.maxLength} caractères
Ton: ${constraints.tone}`;

    // Ajouter les règles de style sans bullet points
    constraints.style.forEach((styleRule, index) => {
      constraintsText += `\nRègle de style ${index + 1}: ${styleRule}`;
    });

    return constraintsText;
  }

  /**
   * Retourne toutes les sections avec descriptions
   */
  public getAllSectionsExtended(): NarrativeSectionExtended[] {
    const config = this.loadConfig();
    return config.structure.narrative_sections;
  }

  /**
   * Construit la section structure du prompt
   */
  public buildStructure(): string {
    const sections = this.getAllSectionsExtended();
    const sectionsText = sections.map(section =>
      `Section ${section.order} (${section.internal_name}): ${section.content_focus} (${section.paragraph_count} paragraphes)`
    ).join('\n');

    return `STRUCTURE NARRATIVE:
${sectionsText}`;
  }

  /**
   * Retourne les règles de formatage strictes
   */
  public getStrictFormattingRules(): StrictRequirements {
    const config = this.loadConfig();
    return config.formatting.strict_requirements;
  }

  /**
   * Retourne les instructions de génération
   */
  public getGenerationInstructions(): GenerationInstructions {
    const config = this.loadConfig();
    return config.generation_instructions;
  }

  /**
   * Vérifie si les bullet points doivent être évités
   */
  public shouldAvoidBulletPoints(): boolean {
    const config = this.loadConfig();
    return config.formatting.strict_requirements.no_bullet_points;
  }

  /**
   * Retourne les instructions de formatage pour les matrices
   */
  public getMatrixFormattingInstructions(): string {
    const config = this.loadConfig();
    return config.formatting.data_integration.matrix_format;
  }

  /**
   * Retourne les instructions de formatage pour les roadmaps
   */
  public getRoadmapFormattingInstructions(): string {
    const config = this.loadConfig();
    return config.formatting.data_integration.roadmap_format;
  }

  /**
   * Construit les instructions de formatage strictes
   */
  public buildStrictFormattingInstructions(): string {
    const strict = this.getStrictFormattingRules();
    const instructions = [];

    if (strict.no_bullet_points) instructions.push("Aucun bullet point autorisé");
    if (strict.no_numbered_lists) instructions.push("Aucune liste numérotée autorisée");
    if (strict.no_section_titles) instructions.push("Aucun titre de section visible");
    if (strict.no_headers) instructions.push("Aucun en-tête de section");
    if (strict.paragraphs_only) instructions.push("Uniquement des paragraphes");
    if (strict.simple_sentences) instructions.push("Phrases simples et courtes");

    return `FORMATAGE STRICT:
${instructions.join('\n')}`;
  }

  /**
   * Retourne la configuration complète
   */
  public getFullConfig(): NarrativeConfigExtended {
    return this.loadConfig();
  }

  /**
   * Vérifie la cohérence de la configuration
   */
  public validateConfigConsistency(): { isValid: boolean; issues: string[] } {
    const config = this.loadConfig();
    const issues: string[] = [];

    // Vérifier la cohérence des règles sur les bullet points
    const bulletPointRule = config.rules.find(rule =>
      rule.toLowerCase().includes('bullet points') || rule.toLowerCase().includes('puces')
    );

    if (bulletPointRule && !config.formatting.strict_requirements.no_bullet_points) {
      issues.push('Incohérence: règle interdit les bullet points mais strict_requirements.no_bullet_points est false');
    }

    // Vérifier que toutes les sections ont un focus de contenu
    config.structure.narrative_sections.forEach((section, index) => {
      if (!section.content_focus || section.content_focus.trim() === '') {
        issues.push(`Section ${index + 1} (${section.internal_name}) manque de focus de contenu`);
      }
    });

    // Vérifier que les sections sont bien ordonnées
    const orders = config.structure.narrative_sections.map(s => s.order);
    const expectedOrders = Array.from({ length: orders.length }, (_, i) => i + 1);
    if (!orders.every((order, index) => expectedOrders.includes(order))) {
      issues.push('Les sections ne sont pas correctement ordonnées (1 à 7)');
    }

    return {
      isValid: issues.length === 0,
      issues
    };
  }
}

// Export d'une instance singleton
export const narrativeConfigExtendedService = new NarrativeConfigExtendedService();