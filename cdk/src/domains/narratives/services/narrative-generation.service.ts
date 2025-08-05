import { bedrockService } from './bedrock.service';
import { promptBuilderService } from './prompt-builder.service';
import { sourceDataService } from './source-data.service';
import { validationService } from './validation.service';
import { narrativeConfigService } from '../config/narrative-config';
import { SourceType, Narrative } from '../types/narrative.types';
import { randomUUID } from 'crypto';

/**
 * Service pour la génération de narratives
 */
export class NarrativeGenerationService {
  /**
   * Traite la réponse brute de Bedrock pour la formater correctement en Markdown
   * et vérifier sa taille
   * @param rawContent Contenu brut généré par Bedrock
   * @returns Contenu formaté en Markdown
   */
  private processBedrockResponse(rawContent: string): string {
    try {
      // Vérifier que le contenu n'est pas vide
      if (!rawContent || rawContent.trim() === '') {
        throw new Error('Le contenu généré est vide');
      }
      
      // Récupérer la longueur maximale autorisée depuis la configuration
      const maxLength = narrativeConfigService.getMaxLength();
      
      // Vérifier que le format est bien Markdown
      const format = narrativeConfigService.getFormat();
      if (format.toLowerCase() !== 'markdown') {
        console.warn(`Format attendu (${format}) différent de Markdown. Traitement comme Markdown quand même.`);
      }
      
      // Nettoyer le contenu (supprimer les balises HTML, etc.)
      let cleanContent = this.cleanMarkdownContent(rawContent);
      
      // Vérifier la présence des sections requises
      const requiredSections = narrativeConfigService.getRequiredSections();
      this.validateRequiredSections(cleanContent, requiredSections);
      
      // Tronquer le contenu si nécessaire
      if (cleanContent.length > maxLength) {
        console.warn(`Le contenu généré (${cleanContent.length} caractères) dépasse la limite (${maxLength} caractères). Le contenu sera tronqué.`);
        cleanContent = this.truncateContent(cleanContent, maxLength);
      }
      
      return cleanContent;
    } catch (error) {
      console.error('Erreur lors du traitement de la réponse de Bedrock:', error);
      throw new Error(`Erreur lors du formatage du contenu: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }
  
  /**
   * Nettoie le contenu Markdown en supprimant les balises HTML et autres éléments indésirables
   * @param content Contenu à nettoyer
   * @returns Contenu nettoyé
   */
  private cleanMarkdownContent(content: string): string {
    // Supprimer les balises HTML
    let cleanContent = content.replace(/<[^>]*>/g, '');
    
    // Supprimer les commentaires Markdown
    cleanContent = cleanContent.replace(/<!--[\s\S]*?-->/g, '');
    
    // Normaliser les sauts de ligne
    cleanContent = cleanContent.replace(/\r\n/g, '\n');
    
    // Supprimer les espaces et sauts de ligne en début et fin
    cleanContent = cleanContent.trim();
    
    return cleanContent;
  }
  
  /**
   * Vérifie que le contenu contient toutes les sections requises
   * @param content Contenu à vérifier
   * @param requiredSections Liste des sections requises
   */
  private validateRequiredSections(content: string, requiredSections: { name: string, required: boolean }[]): void {
    // Vérifier chaque section requise
    for (const section of requiredSections) {
      if (section.required) {
        // Rechercher le titre de la section (avec différents niveaux de titres Markdown)
        const sectionRegex = new RegExp(`^#{1,3} ${section.name}`, 'm');
        if (!sectionRegex.test(content)) {
          console.warn(`Section requise "${section.name}" non trouvée dans le contenu généré.`);
          // On ne lance pas d'erreur pour ne pas bloquer la génération
        }
      }
    }
  }
  
  /**
   * Tronque le contenu pour respecter la limite de taille
   * @param content Contenu à tronquer
   * @param maxLength Longueur maximale autorisée
   * @returns Contenu tronqué
   */
  private truncateContent(content: string, maxLength: number): string {
    // Si le contenu est déjà plus court que la limite, le retourner tel quel
    if (content.length <= maxLength) {
      return content;
    }
    
    // Trouver un point de coupure approprié (fin de paragraphe, fin de section)
    const paragraphs = content.split('\n\n');
    let truncatedContent = '';
    
    // Ajouter des paragraphes jusqu'à atteindre la limite
    for (const paragraph of paragraphs) {
      if ((truncatedContent + paragraph + '\n\n').length <= maxLength) {
        truncatedContent += paragraph + '\n\n';
      } else {
        break;
      }
    }
    
    // Si le contenu est encore vide (premier paragraphe trop long), couper à maxLength
    if (truncatedContent.trim() === '') {
      truncatedContent = content.substring(0, maxLength - 50);
      // Ajouter une note indiquant que le contenu a été tronqué
      truncatedContent += '\n\n*Note: Ce contenu a été tronqué car il dépassait la limite de taille autorisée.*';
    } else {
      // Supprimer le dernier saut de ligne double
      truncatedContent = truncatedContent.trim();
      // Ajouter une note indiquant que le contenu a été tronqué
      if (truncatedContent.length + 70 <= maxLength) {
        truncatedContent += '\n\n*Note: Ce contenu a été tronqué car il dépassait la limite de taille autorisée.*';
      }
    }
    
    return truncatedContent;
  }
  
  /**
   * Génère un narrative à partir d'une source (matrice de solutions ou CVP)
   * @param sourceType Type de source ('solution-matrix' ou 'cvp')
   * @param sourceId Identifiant de la source
   * @param userId Identifiant de l'utilisateur qui demande la génération
   * @returns Le narrative généré
   */
  public async generateNarrative(sourceType: string, sourceId: string, userId: string): Promise<Narrative> {
    try {
      // Valider les données de la source
      const validationResult = await validationService.validateSourceData(sourceType, sourceId);
      
      if (!validationResult.isValid) {
        throw new Error(`Validation échouée: ${validationResult.errorMessage}`);
      }
      
      // Convertir le type de source en enum
      const sourceTypeEnum = sourceType === 'solution-matrix' ? SourceType.SOLUTION_MATRIX : SourceType.CVP;
      
      // Récupérer les données de la source
      const sourceData = await sourceDataService.getSourceData(sourceTypeEnum, sourceId);
      
      // Construire le prompt
      const prompt = promptBuilderService.buildNarrativePrompt(sourceData, sourceTypeEnum);
      
      // Vérifier que le service Bedrock est configuré
      if (!bedrockService.isConfigured()) {
        throw new Error('Le service Amazon Bedrock n\'est pas correctement configuré');
      }
      
      // Générer le texte avec Bedrock
      const rawContent = await bedrockService.generateText(prompt);
      
      // Traiter la réponse de Bedrock
      const formattedContent = this.processBedrockResponse(rawContent);
      
      // Créer l'objet narrative
      const narrative: Narrative = {
        id: randomUUID(),
        version: 1,
        content: formattedContent,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: userId,
        isGenerated: true
      };
      
      // Ajouter l'ID de la source selon le type
      if (sourceTypeEnum === SourceType.SOLUTION_MATRIX) {
        narrative.solutionMatrixId = sourceId;
      } else {
        narrative.cvpId = sourceId;
      }
      
      return narrative;
    } catch (error) {
      console.error('Erreur lors de la génération du narrative:', error);
      throw new Error(`Impossible de générer le narrative: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }
}

// Export d'une instance singleton
export const narrativeGenerationService = new NarrativeGenerationService();