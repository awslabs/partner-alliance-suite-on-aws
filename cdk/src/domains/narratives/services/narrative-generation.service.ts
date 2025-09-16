import { bedrockService } from './bedrock.service';
import { sourceDataService } from './source-data.service';
import { validationService } from './validation.service';
import { SourceType, Narrative } from '../types/narrative.types';
import { NarrativeGeneratorFactory } from './narrative-generator-factory';
import { randomUUID } from 'crypto';

/**
 * Service refactorisé pour la génération de narratives avec architecture modulaire
 */
export class NarrativeGenerationService {
  // Stockage du dernier prompt pour le débogage et l'affichage dans le frontend
  private static lastPrompt: string = '';

  /**
   * Récupère le dernier prompt utilisé pour la génération
   * @returns Le dernier prompt utilisé
   */
  public getLastPrompt(): string {
    return NarrativeGenerationService.lastPrompt;
  }

  /**
   * Génère un narrative à partir d'une source (matrice de solutions, CVP ou business plan)
   * @param sourceType Type de source ('solution-matrix', 'cvp' ou 'business-plan')
   * @param sourceId Identifiant de la source
   * @param userId Identifiant de l'utilisateur qui demande la génération
   * @param language Langue pour la génération ('fr' ou 'en', défaut: 'fr')
   * @param enterpriseContext Contexte d'entreprise optionnel (sera récupéré automatiquement si non fourni)
   * @returns Le narrative généré
   */
  public async generateNarrative(sourceType: string, sourceId: string, userId: string, language: string = 'fr', enterpriseContext?: any): Promise<Narrative> {
    try {
      // Valider les données de la source
      const validationResult = await validationService.validateSourceData(sourceType, sourceId);
      if (!validationResult.isValid) {
        throw new Error('Validation echouee: ' + validationResult.errorMessage);
      }

      // 🔍 DEBUG: Tracer le flux dans le service de génération

      // Convertir le type de source en enum
      const sourceTypeEnum = this.convertSourceType(sourceType);

      // Récupérer les données de la source (avec contexte entreprise)
      const sourceData = await sourceDataService.getSourceData(sourceTypeEnum, sourceId, userId);
      
      // Si un contexte entreprise est fourni explicitement, l'utiliser à la place
      if (enterpriseContext) {
        sourceData.enterpriseContext = enterpriseContext;
        console.log(`🏢 Utilisation du contexte entreprise fourni: ${enterpriseContext.name} (${enterpriseContext.sector || 'Secteur non spécifié'})`);
      } else if (sourceData.enterpriseContext) {
        console.log(`🏢 Contexte entreprise récupéré automatiquement: ${sourceData.enterpriseContext.name} (${sourceData.enterpriseContext.sector || 'Secteur non spécifié'})`);
      } else {
        console.log(`ℹ️ Aucun contexte entreprise disponible pour la génération - le narrative sera généré sans personnalisation d'entreprise`);
      }

      // Obtenir le générateur approprié
      const generator = NarrativeGeneratorFactory.getGenerator(sourceTypeEnum);

      // Générer le prompt avec le générateur spécialisé
      const generationResult = generator.generatePrompt(sourceData, userId, language);
      const prompt = generationResult.prompt;

      // Stocker le prompt pour le débogage
      NarrativeGenerationService.lastPrompt = prompt;

      // Vérifier la configuration de Bedrock
      if (!bedrockService.isConfigured()) {
        throw new Error('Le service Amazon Bedrock n\'est pas correctement configure');
      }

      // Générer le contenu avec Bedrock
      const rawContent = await bedrockService.generateText(prompt);

      // Traiter la réponse
      const processedContent = this.processBedrockResponse(rawContent);

      // Créer l'objet narrative (sans titre - il sera déduit du contexte)
      const narrative: Narrative = {
        id: randomUUID(),
        version: 1,
        content: processedContent,
        prompt: prompt, // Stocker le prompt utilisé
        createdAt: new Date().toISOString(),
        createdBy: userId,
        updatedAt: new Date().toISOString(),
        isGenerated: true
      };

      // Ajouter l'ID de la source selon le type
      this.assignSourceId(narrative, sourceTypeEnum, sourceId);


      return narrative;
    } catch (error) {
      console.error('❌ ERREUR - Generation du narrative echouee:', error);
      throw new Error('Impossible de generer le narrative: ' + (error instanceof Error ? error.message : 'Erreur inconnue'));
    }
  }

  /**
   * Convertit le type de source string en enum
   * @param sourceType Type de source en string
   * @returns SourceType enum
   */
  private convertSourceType(sourceType: string): SourceType {
    switch (sourceType) {
      case 'solution-matrix':
        return SourceType.SOLUTION_MATRIX;
      case 'cvp':
        return SourceType.CVP;
      case 'business-plan':
        return SourceType.BUSINESS_PLAN;
      default:
        throw new Error('Type de source non supporte: ' + sourceType);
    }
  }

  /**
   * Assigne l'ID de source approprié au narrative
   * @param narrative Narrative à modifier
   * @param sourceType Type de source
   * @param sourceId ID de la source
   */
  private assignSourceId(narrative: Narrative, sourceType: SourceType, sourceId: string): void {
    switch (sourceType) {
      case SourceType.SOLUTION_MATRIX:
        narrative.solutionMatrixId = sourceId;
        break;
      case SourceType.CVP:
        narrative.cvpId = sourceId;
        break;
      case SourceType.BUSINESS_PLAN:
        narrative.businessPlanId = sourceId;
        break;
    }
  }

  /**
   * Traite la réponse brute de Bedrock - version simplifiée
   * @param rawContent Contenu brut généré par Bedrock
   * @returns Contenu nettoyé
   */
  private processBedrockResponse(rawContent: string): string {
    if (!rawContent || rawContent.trim() === '') {
      throw new Error('Le contenu genere est vide');
    }

    // Nettoyage simple : supprimer les balises HTML et normaliser les espaces
    let cleanContent = rawContent
      .replace(/<[^>]*>/g, '') // Supprimer les balises HTML
      .replace(/\r\n/g, '\n')  // Normaliser les sauts de ligne
      .trim();

    // Vérifier la longueur maximale (3500 caractères)
    if (cleanContent.length > 3500) {
      console.warn('⚠️ Contenu tronque: ' + cleanContent.length + ' > 3500 caracteres');
      cleanContent = cleanContent.substring(0, 3450) + '...';
    }

    return cleanContent;
  }

  /**
   * Détecte les éléments SWOT manquants et génère des notifications
   * @param swotAnalysis Analyse SWOT
   * @returns Liste des éléments manquants
   */
  private detectMissingSwotElements(swotAnalysis: any): string[] {
    const missing: string[] = [];

    if (!swotAnalysis) {
      return ['Analyse SWOT complete manquante'];
    }

    if (!swotAnalysis.strengths || swotAnalysis.strengths.length === 0) {
      missing.push('Forces (Strengths)');
    }

    if (!swotAnalysis.weaknesses || swotAnalysis.weaknesses.length === 0) {
      missing.push('Faiblesses (Weaknesses)');
    }

    if (!swotAnalysis.opportunities || swotAnalysis.opportunities.length === 0) {
      missing.push('Opportunites (Opportunities)');
    }

    if (!swotAnalysis.threats || swotAnalysis.threats.length === 0) {
      missing.push('Risques (Threats)');
    }

    // Vérifier les plans d'action manquants
    const allItems = [
      ...(swotAnalysis.strengths || []),
      ...(swotAnalysis.weaknesses || []),
      ...(swotAnalysis.opportunities || []),
      ...(swotAnalysis.threats || [])
    ];

    const itemsWithoutActionPlan = allItems.filter((item: any) => !item.actionPlan || item.actionPlan.trim() === '');
    if (itemsWithoutActionPlan.length > 0) {
      missing.push(itemsWithoutActionPlan.length + ' elements sans plan d\'action');
    }

    return missing;
  }

  /**
   * Génère un narrative avec détection des éléments manquants
   * @param sourceType Type de source
   * @param sourceId ID de la source
   * @param userId ID de l'utilisateur
   * @param language Langue pour la génération ('fr' ou 'en', défaut: 'fr')
   * @param enterpriseContext Contexte d'entreprise optionnel
   * @returns Narrative avec informations sur les éléments manquants
   */
  public async generateNarrativeWithMissingElementsDetection(sourceType: string, sourceId: string, userId: string, language: string = 'fr', enterpriseContext?: any): Promise<{ narrative: Narrative; missingElements: string[] }> {
    const narrative = await this.generateNarrative(sourceType, sourceId, userId, language, enterpriseContext);
    
    // Récupérer les données source pour détecter les éléments manquants
    const sourceTypeEnum = this.convertSourceType(sourceType);
    const sourceData = await sourceDataService.getSourceData(sourceTypeEnum, sourceId, userId);
    const missingElements = this.detectMissingSwotElements(sourceData.swotAnalysis);

    return {
      narrative,
      missingElements
    };
  }
}

// Export d'une instance singleton
export const narrativeGenerationService = new NarrativeGenerationService();