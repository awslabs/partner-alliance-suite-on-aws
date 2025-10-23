import { SourceType } from '../../types/narrative.types';

/**
 * Interface pour les données source standardisées
 */
export interface SourceData {
  id: string;
  name: string;
  description?: string;
  data?: any;
  roadmap?: any;
  swotAnalysis?: any;
  packagedOffering?: any;
  enterpriseContext?: any;
}

/**
 * Interface pour les résultats de génération
 */
export interface GenerationResult {
  prompt: string;
  extractedData: string;
  swotData: string | null;
}

/**
 * Classe abstraite de base pour tous les générateurs de narratives
 */
export abstract class BaseNarrativeGenerator {
  protected sourceType: SourceType;

  constructor(sourceType: SourceType) {
    this.sourceType = sourceType;
  }

  /**
   * Génère le prompt complet pour ce type de narrative
   * @param sourceData Données de la source
   * @param userName Nom de l'utilisateur
   * @param language Langue pour la génération ('fr' ou 'en', défaut: 'fr')
   * @returns Résultat de génération avec prompt et données extraites
   */
  public generatePrompt(sourceData: SourceData, userName: string, language: string = 'fr'): GenerationResult {
    const extractedData = this.extractSourceData(sourceData);
    const swotData = this.extractSwotData(sourceData, language);
    const prompt = this.buildPrompt(sourceData, extractedData, swotData, userName, language);

    return {
      prompt,
      extractedData,
      swotData
    };
  }

  /**
   * Construit le prompt spécialisé pour ce type de narrative
   * @param sourceData Données source complètes
   * @param extractedData Données extraites et formatées
   * @param swotData Données SWOT formatées (optionnel)
   * @param userName Nom de l'utilisateur
   * @param language Langue pour la génération ('fr' ou 'en', défaut: 'fr')
   * @returns Prompt formaté
   */
  protected abstract buildPrompt(
    sourceData: SourceData, 
    extractedData: string, 
    swotData: string | null, 
    userName: string,
    language?: string
  ): string;

  /**
   * Extrait et formate les données spécifiques à ce type de source
   * @param sourceData Données de la source
   * @returns Données formatées pour le prompt
   */
  protected abstract extractSourceData(sourceData: SourceData): string;



  /**
   * Extrait et formate les données SWOT (commun à tous les types)
   * @param sourceData Données de la source
   * @param language Langue pour la génération ('fr' ou 'en', défaut: 'fr')
   * @returns Données SWOT formatées ou null si pas de SWOT
   */
  protected extractSwotData(sourceData: SourceData, language: string = 'fr'): string | null {
    if (!sourceData.swotAnalysis) {
      return null;
    }

    const swot = sourceData.swotAnalysis;
    let swotText = '';

    // Get language-specific labels
    const labels = this.getSwotLabels(language);

    // Facteurs internes
    if (swot.strengths && swot.strengths.length > 0) {
      swotText += labels.strengths + ':\n';
      swot.strengths.forEach((item: any) => {
        swotText += '- ' + item.title + ': ' + item.description + '\n';
        if (item.actionPlan) {
          swotText += '  ' + labels.amplificationPlan + ': ' + item.actionPlan + '\n';
        }
      });
      swotText += '\n';
    }

    if (swot.weaknesses && swot.weaknesses.length > 0) {
      swotText += labels.weaknesses + ':\n';
      swot.weaknesses.forEach((item: any) => {
        swotText += '- ' + item.title + ': ' + item.description + '\n';
        if (item.actionPlan) {
          swotText += '  ' + labels.mitigationPlan + ': ' + item.actionPlan + '\n';
        }
      });
      swotText += '\n';
    }

    // Facteurs externes
    if (swot.opportunities && swot.opportunities.length > 0) {
      swotText += labels.opportunities + ':\n';
      swot.opportunities.forEach((item: any) => {
        swotText += '- ' + item.title + ': ' + item.description + '\n';
        if (item.actionPlan) {
          swotText += '  ' + labels.accelerationPlan + ': ' + item.actionPlan + '\n';
        }
      });
      swotText += '\n';
    }

    if (swot.threats && swot.threats.length > 0) {
      swotText += labels.threats + ':\n';
      swot.threats.forEach((item: any) => {
        swotText += '- ' + item.title + ': ' + item.description + '\n';
        if (item.actionPlan) {
          swotText += '  ' + labels.addressingPlan + ': ' + item.actionPlan + '\n';
        }
      });
      swotText += '\n';
    }

    return swotText === '' ? null : swotText;
  }

  /**
   * Obtient les labels SWOT dans la langue spécifiée
   * @param language Langue ('fr' ou 'en')
   * @returns Labels SWOT localisés
   */
  protected getSwotLabels(language: string) {
    if (language === 'en') {
      return {
        strengths: 'STRENGTHS (positive internal factors)',
        weaknesses: 'WEAKNESSES (negative internal factors)',
        opportunities: 'OPPORTUNITIES (positive external factors)',
        threats: 'THREATS (negative external factors)',
        amplificationPlan: 'Amplification plan',
        mitigationPlan: 'Mitigation plan',
        accelerationPlan: 'Acceleration plan',
        addressingPlan: 'Addressing plan'
      };
    }
    
    // Default to French
    return {
      strengths: 'FORCES (facteurs internes positifs)',
      weaknesses: 'FAIBLESSES (facteurs internes negatifs)',
      opportunities: 'OPPORTUNITES (facteurs externes positifs)',
      threats: 'RISQUES (facteurs externes negatifs)',
      amplificationPlan: 'Plan d\'amplification',
      mitigationPlan: 'Plan de mitigation',
      accelerationPlan: 'Plan d\'acceleration',
      addressingPlan: 'Plan d\'adressage'
    };
  }

  /**
   * Obtient le template d'instructions entreprise dans la langue spécifiée
   * @param language Langue ('fr' ou 'en')
   * @param enterpriseContext Contexte d'entreprise
   * @returns Instructions localisées
   */
  protected getEnterpriseInstructionTemplate(language: string, enterpriseContext: any): string {
    if (language === 'en') {
      return this.getEnglishEnterpriseInstructions(enterpriseContext);
    }
    return this.getFrenchEnterpriseInstructions(enterpriseContext);
  }

  /**
   * Instructions entreprise en français
   */
  private getFrenchEnterpriseInstructions(enterpriseContext: any): string {
    let instructions = '\nINSTRUCTIONS CONTEXTE ENTREPRISE - STYLE NARRATIF:\n';
    instructions += `- OBLIGATOIRE: Utiliser EXCLUSIVEMENT le nom "${enterpriseContext.name}" pour désigner l'entreprise partenaire\n`;
    instructions += `- INTERDICTION ABSOLUE: Ne JAMAIS écrire "notre entreprise", "l'entreprise", "la société", "l'organisation"\n`;
    instructions += `- INTERDICTION ABSOLUE: Ne JAMAIS écrire "nous", "notre", "nos" pour parler de l'entreprise\n`;
    instructions += `- OBLIGATOIRE: Écrire "${enterpriseContext.name}" au lieu de toute formulation générique\n`;
    instructions += `- OBLIGATOIRE: Mentionner "${enterpriseContext.name}" au minimum 2-3 fois dans le narrative\n`;
    instructions += `- STYLE: Parler de "${enterpriseContext.name}" à la troisième personne comme d'un partenaire externe\n`;
    
    if (enterpriseContext.sector) {
      instructions += `- CONTEXTE SECTEUR: Adapter les exemples spécifiquement au secteur "${enterpriseContext.sector}"\n`;
    }
    
    if (enterpriseContext.size) {
      instructions += `- CONTEXTE TAILLE: Recommandations adaptées à une entreprise "${enterpriseContext.size}"\n`;
    }
    
    if (enterpriseContext.strategy) {
      instructions += `- CONTEXTE STRATÉGIE: Aligner avec l'objectif "${enterpriseContext.strategy}"\n`;
    }
    
    instructions += '\nEXEMPLES DE FORMULATIONS CORRECTES:\n';
    instructions += `- "${enterpriseContext.name} dispose d'atouts significatifs..."\n`;
    instructions += `- "Les équipes de ${enterpriseContext.name} pourront..."\n`;
    instructions += `- "Cette approche permettra à ${enterpriseContext.name} de..."\n`;
    instructions += `- "${enterpriseContext.name} bénéficiera de..."\n\n`;
    
    instructions += 'EXEMPLES DE FORMULATIONS INTERDITES:\n';
    instructions += '- "Notre entreprise dispose..." → REMPLACER par "' + enterpriseContext.name + ' dispose..."\n';
    instructions += '- "Nous pourrons..." → REMPLACER par "' + enterpriseContext.name + ' pourra..."\n';
    instructions += '- "L\'entreprise bénéficiera..." → REMPLACER par "' + enterpriseContext.name + ' bénéficiera..."\n\n';
    
    return instructions;
  }

  /**
   * Instructions entreprise en anglais
   */
  private getEnglishEnterpriseInstructions(enterpriseContext: any): string {
    let instructions = '\nENTERPRISE CONTEXT INSTRUCTIONS - NARRATIVE STYLE:\n';
    instructions += `- MANDATORY: Use EXCLUSIVELY the name "${enterpriseContext.name}" to designate the partner enterprise\n`;
    instructions += `- ABSOLUTE PROHIBITION: NEVER write "our company", "the company", "the organization"\n`;
    instructions += `- ABSOLUTE PROHIBITION: NEVER write "we", "our", "us" when talking about the enterprise\n`;
    instructions += `- MANDATORY: Write "${enterpriseContext.name}" instead of any generic formulation\n`;
    instructions += `- MANDATORY: Mention "${enterpriseContext.name}" at least 2-3 times in the narrative\n`;
    instructions += `- STYLE: Speak of "${enterpriseContext.name}" in third person as an external partner\n`;
    
    if (enterpriseContext.sector) {
      instructions += `- SECTOR CONTEXT: Adapt examples specifically to the "${enterpriseContext.sector}" sector\n`;
    }
    
    if (enterpriseContext.size) {
      instructions += `- SIZE CONTEXT: Recommendations adapted to a "${enterpriseContext.size}" company\n`;
    }
    
    if (enterpriseContext.strategy) {
      instructions += `- STRATEGY CONTEXT: Align with the objective "${enterpriseContext.strategy}"\n`;
    }
    
    instructions += '\nCORRECT FORMULATION EXAMPLES:\n';
    instructions += `- "${enterpriseContext.name} has significant assets..."\n`;
    instructions += `- "${enterpriseContext.name} teams will be able to..."\n`;
    instructions += `- "This approach will enable ${enterpriseContext.name} to..."\n`;
    instructions += `- "${enterpriseContext.name} will benefit from..."\n\n`;
    
    instructions += 'PROHIBITED FORMULATION EXAMPLES:\n';
    instructions += '- "Our company has..." → REPLACE with "' + enterpriseContext.name + ' has..."\n';
    instructions += '- "We will be able to..." → REPLACE with "' + enterpriseContext.name + ' will be able to..."\n';
    instructions += '- "The company will benefit..." → REPLACE with "' + enterpriseContext.name + ' will benefit..."\n\n';
    
    return instructions;
  }

  /**
   * Enrichit le contexte de base avec les informations d'entreprise
   * @param baseContext Contexte de base
   * @param enterpriseContext Contexte d'entreprise
   * @returns Contexte enrichi avec les informations d'entreprise
   */
  protected enrichContextWithEnterprise(baseContext: string, enterpriseContext: any): string {
    if (!enterpriseContext || !enterpriseContext.name) {
      return baseContext;
    }

    // Enrichir le contexte existant avec les informations d'entreprise
    let enrichedContext = baseContext;
    
    // Ajouter l'entreprise partenaire dans le contexte
    enrichedContext += `- Entreprise partenaire: ${enterpriseContext.name}`;
    
    if (enterpriseContext.sector) {
      enrichedContext += ` (${enterpriseContext.sector})`;
    }
    
    if (enterpriseContext.size) {
      enrichedContext += ` - ${enterpriseContext.size}`;
    }
    
    enrichedContext += '\n';
    
    if (enterpriseContext.description) {
      enrichedContext += `- Profil entreprise: ${enterpriseContext.description}\n`;
    }
    
    if (enterpriseContext.strategy) {
      enrichedContext += `- Stratégie entreprise: ${enterpriseContext.strategy}\n`;
    }
    
    if (enterpriseContext.employeeCount) {
      enrichedContext += `- Taille équipe: ${enterpriseContext.employeeCount} employés\n`;
    }
    
    // Ajouter des instructions sur le style narratif
    enrichedContext += `- STYLE NARRATIF: Toujours utiliser "${enterpriseContext.name}" (jamais "notre entreprise" ou "nous")\n`;
    enrichedContext += `- PERSPECTIVE: Parler de "${enterpriseContext.name}" comme d'un partenaire externe à la troisième personne\n`;
    
    return enrichedContext;
  }

  /**
   * Génère les instructions spécifiques pour intégrer le contexte entreprise
   * @param enterpriseContext Contexte d'entreprise
   * @param language Langue pour les instructions ('fr' ou 'en', défaut: 'fr')
   * @returns Instructions pour l'intégration du contexte entreprise
   */
  protected buildEnterpriseInstructions(enterpriseContext: any, language: string = 'fr'): string {
    if (!enterpriseContext || !enterpriseContext.name) {
      return '';
    }

    return this.getEnterpriseInstructionTemplate(language, enterpriseContext);
  }

  /**
   * Extrait les données de roadmap (commun à tous les types)
   * @param sourceData Données de la source
   * @returns Texte formaté de la roadmap
   */
  protected extractRoadmapData(sourceData: SourceData): string {
    let roadmapText = '';

    if (!sourceData.roadmap) {
      return roadmapText;
    }

    const roadmap = sourceData.roadmap;

    if (roadmap.workstreams && roadmap.workstreams.length > 0) {
      roadmapText += '\nWorkstreams detailles:\n';
      roadmap.workstreams.forEach((ws: any) => {
        roadmapText += '- ' + ws.name + ': ' + (ws.description || 'Workstream strategique') + '\n';
        
        // Ajouter les activités si elles existent
        if (ws.activities && ws.activities.length > 0) {
          const activitiesText = ws.activities
            .map((act: any) => act.name + (act.startDate && act.endDate ? ' (' + act.startDate + ' - ' + act.endDate + ')' : ''))
            .join(', ');
          roadmapText += '  Activites: ' + activitiesText + '\n';
        }
      });
    }
    
    if (roadmap.milestones && roadmap.milestones.length > 0) {
      roadmapText += '\nJalons critiques:\n';
      roadmap.milestones.forEach((ms: any) => {
        roadmapText += '- ' + ms.name + ' (' + (ms.targetDate || 'Date a definir') + '): ' + (ms.description || 'Jalon strategique') + '\n';
      });
    }

    return roadmapText;
  }
}