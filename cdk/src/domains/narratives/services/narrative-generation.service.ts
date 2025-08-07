import { bedrockService } from './bedrock.service';
import { sourceDataService } from './source-data.service';
import { validationService } from './validation.service';
import { SourceType, Narrative } from '../types/narrative.types';
import { randomUUID } from 'crypto';

/**
 * Service simplifié pour la génération de narratives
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
   * Génère un narrative à partir d'une source (matrice de solutions ou CVP) - Version simplifiée
   * @param sourceType Type de source ('solution-matrix' ou 'cvp')
   * @param sourceId Identifiant de la source
   * @param userId Identifiant de l'utilisateur qui demande la génération
   * @returns Le narrative généré
   */
  public async generateNarrative(sourceType: string, sourceId: string, userId: string): Promise<Narrative> {
    console.log('🔍 DEBUG - Génération simplifiée du narrative:', { sourceType, sourceId, userId });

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
      console.log('🔍 DEBUG - Données récupérées:', {
        id: sourceData.id,
        name: sourceData.name,
        hasRoadmap: !!sourceData.roadmap
      });

      // Construire le prompt simplifié
      const prompt = this.buildSimplePrompt(sourceData, sourceTypeEnum, userId);
      console.log('🔍 DEBUG - Prompt simplifié construit, longueur:', prompt.length);

      // Stocker le prompt pour le débogage
      NarrativeGenerationService.lastPrompt = prompt;

      // Vérifier la configuration de Bedrock
      if (!bedrockService.isConfigured()) {
        throw new Error('Le service Amazon Bedrock n\'est pas correctement configuré');
      }

      // Générer le contenu avec Bedrock
      console.log('🔍 DEBUG - Génération avec Bedrock...');
      const rawContent = await bedrockService.generateText(prompt);
      console.log('🔍 DEBUG - Contenu brut généré, longueur:', rawContent.length);

      // Traiter la réponse
      const processedContent = this.processBedrockResponse(rawContent);

      // Créer l'objet narrative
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
      if (sourceTypeEnum === SourceType.SOLUTION_MATRIX) {
        narrative.solutionMatrixId = sourceId;
      } else {
        narrative.cvpId = sourceId;
      }

      console.log('🔍 DEBUG - Narrative généré avec succès:', {
        id: narrative.id,
        contentLength: narrative.content.length
      });

      return narrative;
    } catch (error) {
      console.error('❌ ERREUR - Génération du narrative échouée:', error);
      throw new Error(`Impossible de générer le narrative: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Traite la réponse brute de Bedrock - version simplifiée
   * @param rawContent Contenu brut généré par Bedrock
   * @returns Contenu nettoyé
   */
  private processBedrockResponse(rawContent: string): string {
    console.log('🔍 DEBUG - Traitement simplifié de la réponse de Bedrock');
    
    if (!rawContent || rawContent.trim() === '') {
      throw new Error('Le contenu généré est vide');
    }

    // Nettoyage simple : supprimer les balises HTML et normaliser les espaces
    let cleanContent = rawContent
      .replace(/<[^>]*>/g, '') // Supprimer les balises HTML
      .replace(/\r\n/g, '\n')  // Normaliser les sauts de ligne
      .trim();

    // Vérifier la longueur maximale (3500 caractères)
    if (cleanContent.length > 3500) {
      console.warn(`⚠️ Contenu tronqué: ${cleanContent.length} > 3500 caractères`);
      cleanContent = cleanContent.substring(0, 3450) + '...';
    }

    console.log('🔍 DEBUG - Contenu traité, longueur finale:', cleanContent.length);
    return cleanContent;
  }

  /**
   * Construit le prompt simplifié pour la génération de narrative
   * @param sourceData Données de la source
   * @param sourceType Type de source
   * @param userName Nom de l'utilisateur
   * @returns Prompt formaté
   */
  private buildSimplePrompt(sourceData: any, sourceType: SourceType, userName: string): string {
    console.log('🔍 DEBUG - Construction du prompt simplifié');
    
    // Extraire les données nettoyées et pertinentes
    const cleanData = this.extractCleanData(sourceData, sourceType);
    
    const prompt = `TÂCHE: Rédiger un business plan AWS Partnership (3500 caractères max)

CONTEXTE:
- Rôle: Alliance Lead AWS
- Audience: Exécutifs partenaire + Leadership AWS
- Période: Décembre 2023 - Août 2027
- Focus: Cloud Migration (maturité 3/5)

DONNÉES:
${cleanData}

FORMAT: 7 paragraphes fluides couvrant (SANS TITRES DE SECTIONS):
1. Vision stratégique du partenariat (ne pas écrire ce titre)
2. Défis business actuels (ne pas écrire ce titre)
3. Solutions AWS proposées (ne pas écrire ce titre)
4. Bénéfices et risques (ne pas écrire ce titre)
5. Recommandations (ne pas écrire ce titre)
6. Roadmap (workstreams) (ne pas écrire ce titre)
7. Appel à l'action (ne pas écrire ce titre)

STYLE:
- Français professionnel
- Phrases courtes (15-20 mots)
- INTERDICTION ABSOLUE: pas de titres, sous-titres, listes, gras, formatage
- INTERDICTION ABSOLUE: ne pas écrire "Vision stratégique", "Défis business", etc.
- Ton: données factuelles, humble
- Style dissertation: flux narratif continu

INTERDICTIONS CRITIQUES:
- Ne JAMAIS écrire "Vision stratégique du partenariat"
- Ne JAMAIS écrire "Défis business actuels"  
- Ne JAMAIS écrire "Solutions AWS proposées"
- Ne JAMAIS écrire "Bénéfices et risques"
- Ne JAMAIS écrire "Recommandations"
- Ne JAMAIS écrire "Roadmap (workstreams)" ou "Roadmap"
- Ne JAMAIS écrire "Appel à l'action"
- Ne JAMAIS utiliser de titres, sous-titres, ou marqueurs de section

IMPORTANT: 
- Commencer directement par le contenu, sans introduction ni titre
- Chaque paragraphe doit commencer directement par son contenu substantiel
- Flux narratif continu comme une dissertation`;

    return prompt;
  }

  /**
   * Extrait les données nettoyées et pertinentes de la source
   * @param sourceData Données de la source
   * @param sourceType Type de source
   * @returns Données formatées pour le prompt
   */
  private extractCleanData(sourceData: any, sourceType: SourceType): string {
    console.log('🔍 DEBUG - Extraction des données nettoyées');
    
    let dataText = '';
    
    // Informations de base
    dataText += `Source: ${sourceData.name}\n`;
    if (sourceData.description) {
      dataText += `Description: ${sourceData.description}\n`;
    }
    
    // Données spécifiques selon le type
    if (sourceType === SourceType.SOLUTION_MATRIX) {
      const matrixData = sourceData.data;
      
      if (matrixData.verticalHeaders && matrixData.horizontalHeaders) {
        dataText += `\nSecteurs clients (défis business): ${matrixData.verticalHeaders.join(', ')}\n`;
        dataText += `Gammes de services (solutions AWS): ${matrixData.horizontalHeaders.join(', ')}\n`;
        
        // Extraire les contenus des cellules les plus pertinents
        const cells = matrixData.cells || {};
        const cellContents = Object.values(cells)
          .filter((content: any) => content && typeof content === 'string' && content.length > 10)
          .slice(0, 5); // Limiter à 5 contenus les plus pertinents
        
        if (cellContents.length > 0) {
          dataText += `\nAnalyses clés (intersections prioritaires):\n${cellContents.join('\n')}\n`;
        }
      }
    } else {
      // CVP
      const cvpData = sourceData.data;
      if (cvpData.problem) dataText += `\nProblème: ${cvpData.problem}\n`;
      if (cvpData.solution) dataText += `Solution: ${cvpData.solution}\n`;
      if (cvpData.benefits) dataText += `Bénéfices: ${cvpData.benefits}\n`;
    }
    
    // Données de la roadmap
    if (sourceData.roadmap) {
      const roadmap = sourceData.roadmap;
      
      if (roadmap.workstreams && roadmap.workstreams.length > 0) {
        dataText += `\nWorkstreams détaillés:\n`;
        roadmap.workstreams.forEach((ws: any) => {
          dataText += `- ${ws.name}: ${ws.description || 'Workstream stratégique'}\n`;
          
          // Ajouter les activités si elles existent
          if (ws.activities && ws.activities.length > 0) {
            const activitiesText = ws.activities
              .map((act: any) => `${act.name}${act.startDate && act.endDate ? ` (${act.startDate} - ${act.endDate})` : ''}`)
              .join(', ');
            dataText += `  Activités: ${activitiesText}\n`;
          }
        });
      }
      
      if (roadmap.milestones && roadmap.milestones.length > 0) {
        dataText += `\nJalons critiques:\n`;
        roadmap.milestones.forEach((ms: any) => {
          dataText += `- ${ms.name} (${ms.targetDate || 'Date à définir'}): ${ms.description || 'Jalon stratégique'}\n`;
        });
      }
    }
    
    console.log('🔍 DEBUG - Données extraites, longueur:', dataText.length);
    return dataText;
  }
}

// Export d'une instance singleton
export const narrativeGenerationService = new NarrativeGenerationService();