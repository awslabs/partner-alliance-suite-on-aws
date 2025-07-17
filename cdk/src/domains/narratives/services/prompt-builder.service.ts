import { narrativeConfigService } from '../config/narrative-config';
import { SourceData, SourceType, RoadmapData } from '../types/narrative.types';

/**
 * Service pour construire les prompts pour Amazon Bedrock
 */
export class PromptBuilderService {
  /**
   * Construit un prompt complet pour la génération de narrative
   * @param sourceData Données de la source (matrice de solutions ou CVP)
   * @param sourceType Type de source
   * @returns Prompt formaté pour Amazon Bedrock
   */
  public buildNarrativePrompt(sourceData: SourceData, sourceType: SourceType): string {
    try {
      // Charger la configuration des règles de narration
      const config = narrativeConfigService.getFullConfig();
      
      // Construire les différentes parties du prompt
      const introduction = this.buildIntroduction(sourceType);
      const rules = this.buildRules();
      const structure = this.buildStructure();
      const constraints = this.buildConstraints();
      const sourceContext = this.buildSourceContext(sourceData, sourceType);
      const roadmapContext = this.buildRoadmapContext(sourceData.roadmap);
      
      // Assembler le prompt complet
      return `${introduction}

${rules}

${structure}

${constraints}

${sourceContext}

${roadmapContext}

Générez maintenant le narrative en respectant toutes les règles et contraintes ci-dessus.`;
    } catch (error) {
      console.error('Erreur lors de la construction du prompt:', error);
      throw new Error(`Impossible de construire le prompt: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Construit l'introduction du prompt
   * @param sourceType Type de source
   * @returns Introduction formatée
   */
  private buildIntroduction(sourceType: SourceType): string {
    const sourceTypeName = sourceType === SourceType.SOLUTION_MATRIX ? 'matrice de solutions' : 'CVP (Customer Value Proposition)';
    
    return `Vous êtes un expert en rédaction de documents techniques professionnels.
Votre tâche est de générer un narrative basé sur les données d'une ${sourceTypeName}.
Ce narrative doit être concis, professionnel et basé sur les données fournies.`;
  }

  /**
   * Construit la section des règles du prompt
   * @returns Règles formatées
   */
  private buildRules(): string {
    const rulesPrompt = narrativeConfigService.getRulesAsPrompt();
    
    return `RÈGLES À SUIVRE:
- ${rulesPrompt}`;
  }

  /**
   * Construit la section de structure du prompt
   * @returns Structure formatée
   */
  private buildStructure(): string {
    const sections = narrativeConfigService.getAllSections();
    const sectionsText = sections.map(section => 
      `- ${section.name}${section.required ? ' (OBLIGATOIRE)' : ' (optionnel)'}`
    ).join('\n');
    
    return `STRUCTURE REQUISE:
${sectionsText}`;
  }

  /**
   * Construit la section des contraintes du prompt
   * @returns Contraintes formatées
   */
  private buildConstraints(): string {
    const maxLength = narrativeConfigService.getMaxLength();
    const format = narrativeConfigService.getFormat();
    
    return `CONTRAINTES:
- Format de sortie: ${format}
- Longueur maximale: ${maxLength} caractères
- Ton: professionnel, humble, basé sur des données
- Utilisez des phrases courtes et précises
- Évitez le jargon technique excessif
- Utilisez des puces pour les listes`;
  }

  /**
   * Construit la section de contexte de la source
   * @param sourceData Données de la source
   * @param sourceType Type de source
   * @returns Contexte de la source formaté
   */
  private buildSourceContext(sourceData: SourceData, sourceType: SourceType): string {
    // Extraire les informations de base
    const { id, name, description, data } = sourceData;
    
    // Construire un contexte différent selon le type de source
    let sourceSpecificContext = '';
    
    if (sourceType === SourceType.SOLUTION_MATRIX) {
      // Formater les données de la matrice de solutions
      const matrixData = data as any;
      
      // Extraire les en-têtes
      const verticalHeaders = matrixData.verticalHeaders || [];
      const horizontalHeaders = matrixData.horizontalHeaders || [];
      
      // Extraire les cellules
      const cells = matrixData.cells || {};
      
      // Formater la matrice pour le prompt
      sourceSpecificContext = `
Nom de la matrice: ${name}
Description: ${description}

STRUCTURE DE LA MATRICE:
- Lignes (verticales): ${verticalHeaders.join(', ')}
- Colonnes (horizontales): ${horizontalHeaders.join(', ')}

CONTENU DE LA MATRICE:
${this.formatMatrixCells(verticalHeaders, horizontalHeaders, cells)}`;
    } else {
      // Formater les données du CVP
      const cvpData = data as any;
      
      sourceSpecificContext = `
Nom du CVP: ${name}
Description: ${description}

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
   * Formate les cellules d'une matrice pour le prompt
   * @param verticalHeaders En-têtes verticaux
   * @param horizontalHeaders En-têtes horizontaux
   * @param cells Cellules de la matrice
   * @returns Cellules formatées
   */
  private formatMatrixCells(verticalHeaders: string[], horizontalHeaders: string[], cells: Record<string, any>): string {
    let result = '';
    
    // Parcourir les lignes
    for (let i = 0; i < verticalHeaders.length; i++) {
      result += `\n${verticalHeaders[i]}:`;
      
      // Parcourir les colonnes
      for (let j = 0; j < horizontalHeaders.length; j++) {
        const cellKey = `${i}-${j}`;
        const cellContent = cells[cellKey] || '';
        
        if (cellContent) {
          result += `\n  - ${horizontalHeaders[j]}: ${this.truncateText(cellContent, 100)}`;
        }
      }
    }
    
    return result;
  }

  /**
   * Construit la section de contexte de la roadmap
   * @param roadmap Données de la roadmap
   * @returns Contexte de la roadmap formaté
   */
  private buildRoadmapContext(roadmap?: RoadmapData): string {
    if (!roadmap || !roadmap.workstreams || !roadmap.milestones) {
      return 'DONNÉES DE LA ROADMAP:\nAucune donnée de roadmap disponible.';
    }
    
    // Formater les workstreams
    let workstreamsText = '';
    for (const ws of roadmap.workstreams) {
      workstreamsText += `\n- ${ws.name}:`;
      workstreamsText += `\n  Description: ${ws.description || 'Non spécifiée'}`;
      
      // Ajouter les activités
      if (ws.activities && ws.activities.length > 0) {
        workstreamsText += '\n  Activités:';
        for (const act of ws.activities) {
          workstreamsText += `\n    - ${act.name}`;
          if (act.startDate && act.endDate) {
            workstreamsText += ` (${act.startDate} à ${act.endDate})`;
          }
        }
      }
    }
    
    // Formater les milestones
    let milestonesText = '';
    for (const ms of roadmap.milestones) {
      milestonesText += `\n- ${ms.name}`;
      if (ms.targetDate) {
        milestonesText += ` (${ms.targetDate})`;
      }
      if (ms.description) {
        milestonesText += `\n  ${ms.description}`;
      }
    }
    
    return `DONNÉES DE LA ROADMAP:

WORKSTREAMS:${workstreamsText}

JALONS:${milestonesText}`;
  }

  /**
   * Tronque un texte à une longueur maximale
   * @param text Texte à tronquer
   * @param maxLength Longueur maximale
   * @returns Texte tronqué
   */
  private truncateText(text: string, maxLength: number): string {
    if (text.length <= maxLength) {
      return text;
    }
    return text.substring(0, maxLength) + '...';
  }
}

// Export d'une instance singleton
export const promptBuilderService = new PromptBuilderService();