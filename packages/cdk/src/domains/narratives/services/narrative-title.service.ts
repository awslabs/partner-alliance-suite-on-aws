import { SourceType } from '../types/narrative.types';
import { sourceDataService } from './source-data.service';

/**
 * Service centralisé pour la génération des titres de narratives
 * Les narratives n'ont pas de titre intrinsèque - le titre est déduit du contexte
 */
export class NarrativeTitleService {
  
  /**
   * Génère le titre d'affichage pour un narrative basé sur sa source
   * @param sourceType Type de source (CVP, Business Plan, Solution Matrix)
   * @param sourceId ID de la source
   * @returns Titre formaté pour l'affichage
   */
  public static async generateDisplayTitle(sourceType: SourceType, sourceId: string): Promise<string> {
    try {
      const sourceData = await sourceDataService.getSourceData(sourceType, sourceId);
      
      switch (sourceType) {
        case SourceType.CVP:
          return `Plan de mise sur marché - ${sourceData.name}`;
          
        case SourceType.BUSINESS_PLAN:
          return `Business Plan - ${sourceData.name}`;
          
        case SourceType.SOLUTION_MATRIX:
          return `Matrice de solutions - ${sourceData.name}`;
          
        default:
          throw new Error(`Type de source non supporté: ${sourceType}`);
      }
    } catch (error) {
      console.warn('⚠️ Impossible de générer le titre depuis la source:', error);
      throw error; // Propager l'erreur au lieu d'utiliser un fallback
    }
  }

  /**
   * Génère le titre d'affichage pour un narrative existant
   * @param narrative Objet narrative avec les IDs de source
   * @returns Titre formaté pour l'affichage
   */
  public static async generateDisplayTitleFromNarrative(narrative: any): Promise<string> {
    try {
      if (!narrative) {
        throw new Error('Narrative sans source identifiable');
      }
      
      if (narrative.cvpId) {
        return await this.generateDisplayTitle(SourceType.CVP, narrative.cvpId);
      } else if (narrative.businessPlanId) {
        return await this.generateDisplayTitle(SourceType.BUSINESS_PLAN, narrative.businessPlanId);
      } else if (narrative.solutionMatrixId) {
        return await this.generateDisplayTitle(SourceType.SOLUTION_MATRIX, narrative.solutionMatrixId);
      } else {
        throw new Error('Narrative sans source identifiable');
      }
    } catch (error) {
      console.warn('⚠️ Impossible de générer le titre du narrative:', error);
      throw error; // Propager l'erreur au lieu d'utiliser un fallback
    }
  }

  /**
   * Détermine le type de source d'un narrative
   * @param narrative Objet narrative
   * @returns Type de source
   */
  public static getSourceTypeFromNarrative(narrative: any): string {
    if (!narrative) return 'unknown';
    if (narrative.cvpId) return 'cvp';
    if (narrative.businessPlanId) return 'business-plan';
    if (narrative.solutionMatrixId) return 'solution-matrix';
    return 'unknown';
  }
}

// Export d'instance pour compatibilité
export const narrativeTitleService = new NarrativeTitleService();