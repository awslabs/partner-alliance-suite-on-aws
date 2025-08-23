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
    console.log('🔍 DEBUG FACTORY - getGenerator appelé avec sourceType:', sourceType);
    
    // Utiliser le cache pour éviter de recréer les instances
    if (!this.generators.has(sourceType)) {
      let generator: BaseNarrativeGenerator;

      switch (sourceType) {
        case SourceType.BUSINESS_PLAN:
          console.log('🔍 DEBUG FACTORY - Création BusinessPlanGenerator');
          generator = new BusinessPlanGenerator();
          break;
        case SourceType.CVP:
          console.log('🔍 DEBUG FACTORY - Création CVPGenerator');
          generator = new CVPGenerator();
          break;
        case SourceType.SOLUTION_MATRIX:
          console.log('🔍 DEBUG FACTORY - Création SolutionMatrixGenerator');
          generator = new SolutionMatrixGenerator();
          break;
        default:
          console.log('🔍 DEBUG FACTORY - Type de source non supporté:', sourceType);
          throw new Error('Type de source non supporte: ' + sourceType);
      }

      this.generators.set(sourceType, generator);
      console.log('🔍 DEBUG FACTORY - Générateur créé et mis en cache:', generator.constructor.name);
    } else {
      console.log('🔍 DEBUG FACTORY - Générateur récupéré du cache');
    }

    const selectedGenerator = this.generators.get(sourceType)!;
    console.log('🔍 DEBUG FACTORY - Générateur retourné:', selectedGenerator.constructor.name);
    return selectedGenerator;
  }

  /**
   * Réinitialise le cache des générateurs (utile pour les tests)
   */
  public static clearCache(): void {
    this.generators.clear();
  }
}