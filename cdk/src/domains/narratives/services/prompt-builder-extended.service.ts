import { narrativeConfigExtendedService } from '../config/narrative-config-extended';
import { SourceData, SourceType, RoadmapData } from '../types/narrative.types';

/**
 * Service pour construire les prompts pour Amazon Bedrock en utilisant UNIQUEMENT la configuration comme source de vérité
 */
export class PromptBuilderExtendedService {
  /**
   * Construit un prompt complet pour la génération de narrative en utilisant UNIQUEMENT la configuration
   * @param sourceData Données de la source (matrice de solutions ou CVP)
   * @param sourceType Type de source
   * @param userName Nom de l'utilisateur connecté
   * @returns Prompt formaté pour Amazon Bedrock
   */
  public buildNarrativePrompt(sourceData: SourceData, sourceType: SourceType, userName: string = "Alliance Lead"): string {
    console.log('🔍 DEBUG - Début de la construction du prompt narratif');
    console.log('🔍 DEBUG - Type de source:', sourceType === SourceType.SOLUTION_MATRIX ? 'Matrice de solutions' : 'CVP');
    console.log('🔍 DEBUG - Nom d\'utilisateur:', userName);
    
    try {
      // Vérifier la cohérence de la configuration avant de l'utiliser
      console.log('🔍 DEBUG - Vérification de la cohérence de la configuration...');
      const consistencyCheck = narrativeConfigExtendedService.validateConfigConsistency();
      if (!consistencyCheck.isValid) {
        console.warn('⚠️ ATTENTION - Problèmes de cohérence détectés dans la configuration:', consistencyCheck.issues);
      } else {
        console.log('🔍 DEBUG - Configuration validée avec succès');
      }

      // Extraire les années de la roadmap
      console.log('🔍 DEBUG - Extraction des années de la roadmap...');
      const roadmapStartYear = this.extractRoadmapStartYear(sourceData.roadmap);
      const roadmapEndYear = this.extractRoadmapEndYear(sourceData.roadmap);
      console.log('🔍 DEBUG - Années de la roadmap:', roadmapStartYear, '-', roadmapEndYear);

      // Construire les différentes parties du prompt EN UTILISANT UNIQUEMENT LA CONFIGURATION
      const sourceTypeKey = sourceType === SourceType.SOLUTION_MATRIX ? 'solution_matrix' : 'cvp';
      console.log('🔍 DEBUG - Clé de type de source:', sourceTypeKey);
      
      console.log('🔍 DEBUG - Construction de la persona...');
      const persona = narrativeConfigExtendedService.buildPersonaIntroduction(sourceTypeKey);
      
      console.log('🔍 DEBUG - Construction des règles...');
      const rules = this.buildRulesFromConfig();
      
      console.log('🔍 DEBUG - Construction de la structure...');
      const structure = narrativeConfigExtendedService.buildStructure();
      
      console.log('🔍 DEBUG - Construction des contraintes...');
      const constraints = narrativeConfigExtendedService.buildConstraints();
      
      console.log('🔍 DEBUG - Construction des instructions de formatage strict...');
      const strictFormatting = narrativeConfigExtendedService.buildStrictFormattingInstructions();
      
      console.log('🔍 DEBUG - Construction du contexte de la source...');
      const sourceContext = this.buildSourceContextFromConfig(sourceData, sourceType);
      
      console.log('🔍 DEBUG - Construction du contexte de la roadmap...');
      const roadmapContext = this.buildRoadmapContextFromConfig(sourceData.roadmap);
      
      console.log('🔍 DEBUG - Construction des instructions de génération...');
      const generationInstructions = this.buildGenerationInstructions();
      
      // Assembler le prompt complet
      console.log('🔍 DEBUG - Assemblage du prompt complet...');
      const prompt = `PERSONA ET CONTEXTE:
${persona}

${rules}

${structure}

${constraints}

${strictFormatting}

${sourceContext}

${roadmapContext}

${generationInstructions}

FORMAT DE SORTIE ATTENDU:
**AWS Partnership ${roadmapStartYear} - ${roadmapEndYear}**

**par ${userName}**

[Contenu du narrative structuré EXACTEMENT selon les 7 sections sans titres visibles définies (executive_summary, business_context, solutions_analysis, benefits_risks, strategic_recommendations, implementation_roadmap, leadership_call_to_action), uniquement des paragraphes fluides avec des phrases simples et courtes]

IMPORTANT - FORMATAGE DU DOCUMENT:
1. Police: Calibri 10pt pour tout le document
2. AUCUN TITRE EN GRAS - Ne pas utiliser de format comme "**Titre**" ou "**Point important**"
3. AUCUNE LISTE NUMÉROTÉE - Ne pas utiliser de format comme "1. Point" ou "2. Point"
4. NE PAS répéter les informations suivantes dans le contenu:
   - Le nom de la matrice de solutions
   - La date ou la version
   - Les titres "Résumé exécutif" ou autres titres de section
   - Toute introduction comme "Voici un narrative professionnel..."
5. Le document doit commencer directement par le contenu de la première section (executive_summary) après l'en-tête
6. Ne pas inclure de barre horizontale bleue ou autre séparateur
7. UNIQUEMENT DES PARAGRAPHES - Pas de titres, pas de listes, pas de puces
8. NE PAS INCLURE DE PHRASE D'INTRODUCTION - Commencer directement avec le contenu sans phrase comme "Voici un narrative professionnel concis..."`;

      console.log('🔍 DEBUG - Prompt construit avec succès, longueur:', prompt.length);
      
      // Valider le prompt généré
      console.log('🔍 DEBUG - Validation du prompt généré...');
      const validation = this.validateGeneratedPrompt(prompt);
      if (!validation.isValid) {
        console.warn('⚠️ ATTENTION - Violations détectées dans le prompt généré:', validation.violations);
      } else {
        console.log('🔍 DEBUG - Prompt validé avec succès');
      }
      
      return prompt;
    } catch (error) {
      console.error('❌ ERREUR - Échec de la construction du prompt étendu:', error);
      throw new Error(`Impossible de construire le prompt étendu: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Extrait l'année de début de la roadmap
   */
  private extractRoadmapStartYear(roadmap?: RoadmapData): string {
    if (!roadmap?.workstreams?.length) return new Date().getFullYear().toString();
    
    const startDates = roadmap.workstreams
      .flatMap(ws => ws.activities || [])
      .map(act => act.startDate)
      .filter((date): date is string => !!date)
      .sort();
    
    return startDates.length > 0 ? new Date(startDates[0]).getFullYear().toString() : new Date().getFullYear().toString();
  }

  /**
   * Extrait l'année de fin de la roadmap
   */
  private extractRoadmapEndYear(roadmap?: RoadmapData): string {
    if (!roadmap?.milestones?.length) return (new Date().getFullYear() + 2).toString();
    
    const endDates = roadmap.milestones
      .map(ms => ms.targetDate)
      .filter((date): date is string => !!date)
      .sort()
      .reverse();
    
    return endDates.length > 0 ? new Date(endDates[0]).getFullYear().toString() : (new Date().getFullYear() + 2).toString();
  }

  /**
   * Construit les instructions de génération
   */
  private buildGenerationInstructions(): string {
    const instructions = narrativeConfigExtendedService.getGenerationInstructions();
    const sections = narrativeConfigExtendedService.getAllSectionsExtended();
    
    // Construire une description claire des sections attendues
    const sectionsDescription = sections.map(section =>
      `Section ${section.order}: ${section.internal_name} - ${section.content_focus}`
    ).join('\n');
    
    return `INSTRUCTIONS DE GÉNÉRATION:
${instructions.start_immediately}
${instructions.flow_between_sections}
${instructions.maintain_persona}
Longueur cible: ${instructions.target_length}

IMPORTANT - STRUCTURE STRICTE À RESPECTER:
Votre contenu DOIT suivre EXACTEMENT ces 7 sections dans cet ordre précis, sans aucune autre section:
${sectionsDescription}

IMPORTANT - STYLE DE PHRASES:
Utilisez uniquement des phrases simples et courtes. Évitez absolument les phrases complexes avec des conjonctions comme "et", "car", "mais", etc. Chaque phrase doit exprimer une seule idée claire. Préférez plusieurs phrases courtes à une phrase longue. Limitez chaque phrase à 15-20 mots maximum.

IMPORTANT - FORMATAGE STRICT:
1. N'utilisez JAMAIS de titres en gras comme "**Titre**" ou "**Point important**"
2. N'utilisez JAMAIS de listes numérotées comme "1. Point" ou "2. Point"
3. N'utilisez JAMAIS de puces ou de tirets pour créer des listes
4. Présentez toutes les informations sous forme de paragraphes fluides
5. Chaque section doit être composée uniquement de paragraphes, sans aucun formatage spécial
6. NE JAMAIS commencer par une phrase d'introduction comme "Voici un narrative professionnel..." - commencer directement avec le contenu de la première section`;
  }

  /**
   * Construit la section des règles en utilisant UNIQUEMENT la configuration
   */
  private buildRulesFromConfig(): string {
    const config = narrativeConfigExtendedService.getFullConfig();
    
    // Formater les règles sans bullet points selon la configuration
    const rulesText = config.rules.map((rule, index) => 
      `Règle ${index + 1}: ${rule}`
    ).join('\n');
    
    return `RÈGLES À SUIVRE (Alliance Lead):
${rulesText}`;
  }

  /**
   * Construit la section de contexte de la source en respectant les règles de formatage de la configuration
   */
  private buildSourceContextFromConfig(sourceData: SourceData, sourceType: SourceType): string {
    const { id, name, description, data } = sourceData;
    const formattingRules = narrativeConfigExtendedService.getStrictFormattingRules();
    
    let sourceSpecificContext = '';
    
    if (sourceType === SourceType.SOLUTION_MATRIX) {
      const matrixData = data as any;
      const verticalHeaders = matrixData.verticalHeaders || [];
      const horizontalHeaders = matrixData.horizontalHeaders || [];
      const cells = matrixData.cells || {};
      
      // Utiliser les instructions de formatage de la configuration
      const matrixFormatInstructions = narrativeConfigExtendedService.getMatrixFormattingInstructions();
      
      if (formattingRules.no_bullet_points && formattingRules.paragraphs_only) {
        // Formater sans bullet points selon la configuration
        sourceSpecificContext = `

Contexte de la matrice: ${description}

DONNÉES DE LA MATRICE:
La matrice analyse ${verticalHeaders.join(', ')} selon les critères suivants: ${horizontalHeaders.join(', ')}.

CONTENU DÉTAILLÉ:
${this.formatMatrixCellsWithoutBullets(verticalHeaders, horizontalHeaders, cells)}

Instructions de formatage: ${matrixFormatInstructions}`;
      }
    } else {
      const cvpData = data as any;
      
      sourceSpecificContext = `

Contexte du CVP: ${description}

PROBLÈME CLIENT:
${cvpData.problem || 'Non spécifié'}

SOLUTION PROPOSÉE:
${cvpData.solution || 'Non spécifiée'}

BÉNÉFICES:
${cvpData.benefits || 'Non spécifiés'}`;
    }
    
    return `DONNÉES DE LA SOURCE:
ID: ${id}
Type: ${sourceType === SourceType.SOLUTION_MATRIX ? 'Matrice de solutions' : 'CVP'}${sourceSpecificContext}`;
  }

  /**
   * Formate les cellules d'une matrice SANS utiliser de bullet points, selon la configuration
   */
  private formatMatrixCellsWithoutBullets(verticalHeaders: string[], horizontalHeaders: string[], cells: Record<string, any>): string {
    let result = '';
    
    // Parcourir les lignes et formater en paragraphes
    for (let i = 0; i < verticalHeaders.length; i++) {
      const rowContent: string[] = [];
      
      // Parcourir les colonnes
      for (let j = 0; j < horizontalHeaders.length; j++) {
        const cellKey = `${i}-${j}`;
        const cellContent = cells[cellKey] || '';
        
        if (cellContent) {
          rowContent.push(`${horizontalHeaders[j]}: ${this.truncateText(cellContent, 100)}`);
        }
      }
      
      if (rowContent.length > 0) {
        result += `\n\nPour ${verticalHeaders[i]}, l'analyse révèle que ${rowContent.join(', ')}.`;
      }
    }
    
    return result;
  }

  /**
   * Construit la section de contexte de la roadmap en respectant les règles de formatage de la configuration
   */
  private buildRoadmapContextFromConfig(roadmap?: RoadmapData): string {
    if (!roadmap || !roadmap.workstreams || !roadmap.milestones) {
      return 'DONNÉES DE LA ROADMAP:\nAucune donnée de roadmap disponible.';
    }
    
    const formattingRules = narrativeConfigExtendedService.getStrictFormattingRules();
    const roadmapFormatInstructions = narrativeConfigExtendedService.getRoadmapFormattingInstructions();
    
    if (formattingRules.no_bullet_points && formattingRules.paragraphs_only) {
      // Formater sans bullet points selon la configuration
      let workstreamsText = '';
      for (const ws of roadmap.workstreams) {
        workstreamsText += `\n\nLe workstream "${ws.name}" vise à ${ws.description || 'atteindre les objectifs définis'}.`;
        
        if (ws.activities && ws.activities.length > 0) {
          const activitiesDesc = ws.activities.map(act => {
            const dateInfo = act.startDate && act.endDate ? ` (planifié du ${act.startDate} au ${act.endDate})` : '';
            return `${act.name}${dateInfo}`;
          }).join(', ');
          workstreamsText += ` Les activités clés comprennent ${activitiesDesc}.`;
        }
      }
      
      let milestonesText = '';
      for (const ms of roadmap.milestones) {
        const dateInfo = ms.targetDate ? ` prévu pour ${ms.targetDate}` : '';
        const description = ms.description ? ` ${ms.description}` : '';
        milestonesText += `\n\nLe jalon "${ms.name}"${dateInfo} représente une étape cruciale.${description}`;
      }
      
      return `DONNÉES DE LA ROADMAP:

WORKSTREAMS:${workstreamsText}

JALONS STRATÉGIQUES:${milestonesText}

Instructions de formatage: ${roadmapFormatInstructions}`;
    }
    
    // Fallback (ne devrait pas arriver si la configuration est correcte)
    return 'DONNÉES DE LA ROADMAP:\nErreur de formatage - configuration incohérente.';
  }

  /**
   * Tronque un texte à une longueur maximale
   */
  private truncateText(text: string, maxLength: number): string {
    if (text.length <= maxLength) {
      return text;
    }
    return text.substring(0, maxLength) + '...';
  }

  /**
   * Valide que le prompt généré respecte toutes les règles de la configuration
   */
  public validateGeneratedPrompt(prompt: string): { isValid: boolean; violations: string[] } {
    const violations: string[] = [];
    const config = narrativeConfigExtendedService.getFullConfig();
    
    // Vérifier l'absence de bullet points si configuré
    if (config.formatting.strict_requirements.no_bullet_points) {
      const bulletPatterns = [/^\s*[-*•]\s/gm, /^\s*\d+\.\s/gm];
      bulletPatterns.forEach(pattern => {
        if (pattern.test(prompt)) {
          violations.push('Le prompt contient des bullet points malgré la configuration no_bullet_points: true');
        }
      });
    }
    
    // Vérifier la présence de toutes les sections requises
    config.structure.narrative_sections.forEach(section => {
      if (section.required && !prompt.includes(section.internal_name)) {
        violations.push(`Section requise manquante: ${section.internal_name}`);
      }
    });
    
    // Vérifier la présence de toutes les règles
    config.rules.forEach((rule, index) => {
      // Vérifier au moins les premiers mots de chaque règle
      const ruleStart = rule.substring(0, 20);
      if (!prompt.includes(ruleStart)) {
        violations.push(`Règle ${index + 1} potentiellement manquante: ${ruleStart}...`);
      }
    });
    
    return {
      isValid: violations.length === 0,
      violations
    };
  }
}

// Export d'une instance singleton
export const promptBuilderExtendedService = new PromptBuilderExtendedService();