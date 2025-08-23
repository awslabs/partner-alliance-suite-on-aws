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
   * @returns Résultat de génération avec prompt et données extraites
   */
  public generatePrompt(sourceData: SourceData, userName: string): GenerationResult {
    const extractedData = this.extractSourceData(sourceData);
    const swotData = this.extractSwotData(sourceData);
    const prompt = this.buildPrompt(sourceData, extractedData, swotData, userName);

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
   * @returns Prompt formaté
   */
  protected abstract buildPrompt(
    sourceData: SourceData, 
    extractedData: string, 
    swotData: string | null, 
    userName: string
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
   * @returns Données SWOT formatées ou null si pas de SWOT
   */
  protected extractSwotData(sourceData: SourceData): string | null {
    if (!sourceData.swotAnalysis) {
      return null;
    }

    const swot = sourceData.swotAnalysis;
    let swotText = '';

    // Facteurs internes
    if (swot.strengths && swot.strengths.length > 0) {
      swotText += 'FORCES (facteurs internes positifs):\n';
      swot.strengths.forEach((item: any) => {
        swotText += '- ' + item.title + ': ' + item.description + '\n';
        if (item.actionPlan) {
          swotText += '  Plan d\'amplification: ' + item.actionPlan + '\n';
        }
      });
      swotText += '\n';
    }

    if (swot.weaknesses && swot.weaknesses.length > 0) {
      swotText += 'FAIBLESSES (facteurs internes negatifs):\n';
      swot.weaknesses.forEach((item: any) => {
        swotText += '- ' + item.title + ': ' + item.description + '\n';
        if (item.actionPlan) {
          swotText += '  Plan de mitigation: ' + item.actionPlan + '\n';
        }
      });
      swotText += '\n';
    }

    // Facteurs externes
    if (swot.opportunities && swot.opportunities.length > 0) {
      swotText += 'OPPORTUNITES (facteurs externes positifs):\n';
      swot.opportunities.forEach((item: any) => {
        swotText += '- ' + item.title + ': ' + item.description + '\n';
        if (item.actionPlan) {
          swotText += '  Plan d\'acceleration: ' + item.actionPlan + '\n';
        }
      });
      swotText += '\n';
    }

    if (swot.threats && swot.threats.length > 0) {
      swotText += 'RISQUES (facteurs externes negatifs):\n';
      swot.threats.forEach((item: any) => {
        swotText += '- ' + item.title + ': ' + item.description + '\n';
        if (item.actionPlan) {
          swotText += '  Plan d\'adressage: ' + item.actionPlan + '\n';
        }
      });
      swotText += '\n';
    }

    return swotText === '' ? null : swotText;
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