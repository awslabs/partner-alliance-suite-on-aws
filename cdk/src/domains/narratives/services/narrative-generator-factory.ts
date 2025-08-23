import { SourceType } from '../types/narrative.types';
import { 
  BaseNarrativeGenerator, 
  BusinessPlanGenerator, 
  CVPGenerator, 
  SolutionMatrixGenerator 
} from './generators';

/**
 * Factory pour créer les générateurs de narratives appropriés
 */
export class NarrativeGeneratorFactory {
  private static generators: Map<SourceType, BaseNarrativeGenerator> = new Map();

  /**
   * Obtient le générateur approprié pour le type de source
   * @param sourceType Type de source
   * @returns Générateur spécialisé
   */
  public static getGenerator(sourceType: SourceType): BaseNarrativeGenerator {
    
    // Utiliser le cache pour éviter de recréer les instances
    if (!this.generators.has(sourceType)) {
      let generator: BaseNarrativeGenerator;

      switch (sourceType) {
        case SourceType.BUSINESS_PLAN:
          generator = new BusinessPlanGenerator();
          break;
        case SourceType.CVP:
          generator = new CVPGenerator();
          break;
        case SourceType.SOLUTION_MATRIX:
          generator = new SolutionMatrixGenerator();
          break;
        default:
          throw new Error('Type de source non supporte: ' + sourceType);
      }

      this.generators.set(sourceType, generator);
    } else {
    }

    const selectedGenerator = this.generators.get(sourceType)!;
    return selectedGenerator;
  }

  /**
   * Réinitialise le cache des générateurs (utile pour les tests)
   */
  public static clearCache(): void {
    this.generators.clear();
  }
}