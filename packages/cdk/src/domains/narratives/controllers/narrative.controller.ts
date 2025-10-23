import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { narrativeStorageService } from '../services/narrative-storage.service';
import { narrativeGenerationService } from '../services/narrative-generation.service';
import { GenerateNarrativeRequest, NarrativeResponse, UpdateNarrativeRequest } from '../types/narrative.types';

/**
 * Contrôleur pour les endpoints API des narratives
 */
export class NarrativeController {
  /**
   * Récupère toutes les versions de narrative pour une matrice de solutions
   * @param event Événement API Gateway
   * @returns Réponse API Gateway
   */
  public async getNarrativesBySolutionMatrix(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
      // Récupérer l'ID de la matrice de solutions depuis les paramètres de chemin
      const solutionMatrixId = event.pathParameters?.solutionMatrixId;
      
      if (!solutionMatrixId) {
        return this.createErrorResponse(400, 'L\'ID de la matrice de solutions est requis');
      }
      
      // Récupérer les narratives associés à la matrice de solutions
      const narratives = await narrativeStorageService.getNarrativesBySolutionMatrix(solutionMatrixId);
      
      // Créer la réponse
      const response: NarrativeResponse = {
        success: true,
        data: narratives,
        message: `${narratives.length} narrative(s) trouvé(s) pour la matrice de solutions ${solutionMatrixId}`
      };
      
      return this.createSuccessResponse(response);
    } catch (error) {
      console.error('Erreur lors de la récupération des narratives par matrice de solutions:', error);
      return this.createErrorResponse(500, `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }
  
  /**
   * Récupère toutes les versions de narrative pour un CVP
   * @param event Événement API Gateway
   * @returns Réponse API Gateway
   */
  public async getNarrativesByCvp(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
      // Récupérer l'ID du CVP depuis les paramètres de chemin
      const cvpId = event.pathParameters?.cvpId;
      
      if (!cvpId) {
        return this.createErrorResponse(400, 'L\'ID du CVP est requis');
      }
      
      // Récupérer les narratives associés au CVP
      const narratives = await narrativeStorageService.getNarrativesByCvp(cvpId);
      
      // Créer la réponse
      const response: NarrativeResponse = {
        success: true,
        data: narratives,
        message: `${narratives.length} narrative(s) trouvé(s) pour le CVP ${cvpId}`
      };
      
      return this.createSuccessResponse(response);
    } catch (error) {
      console.error('Erreur lors de la récupération des narratives par CVP:', error);
      return this.createErrorResponse(500, `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Récupère toutes les versions de narrative pour un Business Plan
   * @param event Événement API Gateway
   * @returns Réponse API Gateway
   */
  public async getNarrativesByBusinessPlan(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
      // Récupérer l'ID du Business Plan depuis les paramètres de chemin
      const businessPlanId = event.pathParameters?.businessPlanId;
      
      if (!businessPlanId) {
        return this.createErrorResponse(400, 'L\'ID du Business Plan est requis');
      }
      
      // Récupérer les narratives associés au Business Plan
      const narratives = await narrativeStorageService.getNarrativesByBusinessPlan(businessPlanId);
      
      // Créer la réponse
      const response: NarrativeResponse = {
        success: true,
        data: narratives,
        message: `${narratives.length} narrative(s) trouvé(s) pour le Business Plan ${businessPlanId}`
      };
      
      return this.createSuccessResponse(response);
    } catch (error) {
      console.error('Erreur lors de la récupération des narratives par Business Plan:', error);
      return this.createErrorResponse(500, `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }
  
  /**
   * Récupère une version spécifique d'un narrative
   * @param event Événement API Gateway
   * @returns Réponse API Gateway
   */
  public async getNarrativeByIdAndVersion(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
      // Récupérer l'ID et la version du narrative depuis les paramètres de chemin
      const id = event.pathParameters?.id;
      const versionStr = event.pathParameters?.version;
      
      if (!id) {
        return this.createErrorResponse(400, 'L\'ID du narrative est requis');
      }
      
      if (!versionStr) {
        return this.createErrorResponse(400, 'La version du narrative est requise');
      }
      
      // Convertir la version en nombre
      const version = parseInt(versionStr, 10);
      if (isNaN(version)) {
        return this.createErrorResponse(400, 'La version doit être un nombre');
      }
      
      // Récupérer le narrative spécifique
      const narrative = await narrativeStorageService.getNarrative(id, version);
      
      if (!narrative) {
        return this.createErrorResponse(404, `Narrative avec ID ${id} et version ${version} non trouvé`);
      }
      
      // Créer la réponse
      const response: NarrativeResponse = {
        success: true,
        data: narrative,
        message: `Narrative avec ID ${id} et version ${version} récupéré avec succès`
      };
      
      return this.createSuccessResponse(response);
    } catch (error) {
      console.error('Erreur lors de la récupération du narrative par ID et version:', error);
      return this.createErrorResponse(500, `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }
  
  /**
   * Génère un nouveau narrative pour une matrice de solutions ou un CVP
   * @param event Événement API Gateway
   * @returns Réponse API Gateway
   */
  public async generateNarrative(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
      // Vérifier que le corps de la requête existe
      if (!event.body) {
        return this.createErrorResponse(400, 'Le corps de la requête est requis');
      }
      
      // Parser le corps de la requête
      const requestBody: GenerateNarrativeRequest = JSON.parse(event.body);
      
      // Valider les paramètres de la requête
      if (!requestBody.userId) {
        return this.createErrorResponse(400, 'L\'ID de l\'utilisateur est requis');
      }
      
      if (!requestBody.solutionMatrixId && !requestBody.cvpId && !requestBody.businessPlanId) {
        return this.createErrorResponse(400, 'L\'ID de la matrice de solutions, du CVP ou du Business Plan est requis');
      }
      
      // Vérifier qu'un seul type de source est spécifié
      const sourceCount = [requestBody.solutionMatrixId, requestBody.cvpId, requestBody.businessPlanId].filter(Boolean).length;
      if (sourceCount > 1) {
        return this.createErrorResponse(400, 'Vous ne pouvez spécifier qu\'un seul type de source (matrice de solutions, CVP ou Business Plan)');
      }
      
      // Déterminer le type de source
      const sourceType = requestBody.solutionMatrixId ? 'solution-matrix' : 
                        requestBody.cvpId ? 'cvp' : 'business-plan';
      const sourceId = requestBody.solutionMatrixId || requestBody.cvpId || requestBody.businessPlanId;
      
      // Générer le narrative avec le contexte entreprise si fourni
      const narrative = await narrativeGenerationService.generateNarrative(
        sourceType, 
        sourceId!, 
        requestBody.userId,
        requestBody.language || 'fr', // Utiliser la langue spécifiée ou français par défaut
        requestBody.enterpriseContext
      );
      
      // Stocker le narrative généré
      const storedNarrative = await narrativeStorageService.storeNarrative(narrative);
      
      // Créer la réponse
      const response: NarrativeResponse = {
        success: true,
        data: storedNarrative,
        message: `Narrative généré avec succès pour ${sourceType} ${sourceId}`
      };
      
      return this.createSuccessResponse(response, 201); // 201 Created
    } catch (error) {
      console.error('Erreur lors de la génération du narrative:', error);
      
      // Gérer les erreurs spécifiques
      if (error instanceof Error) {
        if (error.message.includes('Validation échouée')) {
          return this.createErrorResponse(400, error.message);
        }
        
        if (error.message.includes('trop long')) {
          return this.createErrorResponse(400, error.message);
        }
      }
      
      return this.createErrorResponse(500, `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }
  
  /**
   * Met à jour un narrative existant en créant une nouvelle version
   * @param event Événement API Gateway
   * @returns Réponse API Gateway
   */
  public async updateNarrative(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
      // Récupérer l'ID du narrative depuis les paramètres de chemin
      const id = event.pathParameters?.id;
      
      if (!id) {
        return this.createErrorResponse(400, 'L\'ID du narrative est requis');
      }
      
      // Vérifier que le corps de la requête existe
      if (!event.body) {
        return this.createErrorResponse(400, 'Le corps de la requête est requis');
      }
      
      // Parser le corps de la requête
      const requestBody: UpdateNarrativeRequest = JSON.parse(event.body);
      
      // Valider les paramètres de la requête
      if (!requestBody.content) {
        return this.createErrorResponse(400, 'Le contenu du narrative est requis');
      }
      
      if (!requestBody.userId) {
        return this.createErrorResponse(400, 'L\'ID de l\'utilisateur est requis');
      }
      
      // Mettre à jour le narrative
      const updatedNarrative = await narrativeStorageService.updateNarrative(
        id,
        requestBody.content,
        requestBody.userId
      );
      
      // Créer la réponse
      const response: NarrativeResponse = {
        success: true,
        data: updatedNarrative,
        message: `Narrative avec ID ${id} mis à jour avec succès (nouvelle version: ${updatedNarrative.version})`
      };
      
      return this.createSuccessResponse(response);
    } catch (error) {
      console.error('Erreur lors de la mise à jour du narrative:', error);
      
      // Gérer les erreurs spécifiques
      if (error instanceof Error) {
        if (error.message.includes('non trouvé')) {
          return this.createErrorResponse(404, error.message);
        }
        
        if (error.message.includes('trop long')) {
          return this.createErrorResponse(400, error.message);
        }
      }
      
      return this.createErrorResponse(500, `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }
  
  /**
   * Supprime toutes les versions d'un narrative
   * @param event Événement API Gateway
   * @returns Réponse API Gateway
   */
  public async deleteNarrative(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
      // Récupérer l'ID du narrative depuis les paramètres de chemin
      const id = event.pathParameters?.id;
      
      if (!id) {
        return this.createErrorResponse(400, 'L\'ID du narrative est requis');
      }
      
      // Vérifier si le narrative existe avant de le supprimer
      const narrative = await narrativeStorageService.getNarrative(id);
      
      if (!narrative) {
        return this.createErrorResponse(404, `Narrative avec ID ${id} non trouvé`);
      }
      
      // Supprimer toutes les versions du narrative
      await narrativeStorageService.deleteNarrative(id);
      
      // Créer la réponse
      const response: NarrativeResponse = {
        success: true,
        message: `Narrative avec ID ${id} et toutes ses versions ont été supprimés avec succès`
      };
      
      return this.createSuccessResponse(response);
    } catch (error) {
      console.error('Erreur lors de la suppression du narrative:', error);
      return this.createErrorResponse(500, `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Récupère le prompt utilisé pour générer un narrative
   * @param event Événement API Gateway
   * @returns Réponse API Gateway
   */
  public async getPrompt(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
      // Récupérer l'ID du narrative depuis les paramètres de chemin
      const id = event.pathParameters?.id;
      
      if (!id) {
        return this.createErrorResponse(400, 'L\'ID du narrative est requis');
      }
      
      // Récupérer le prompt depuis le service de génération
      const prompt = narrativeGenerationService.getLastPrompt();
      
      // Créer la réponse
      const response = {
        success: true,
        prompt: prompt || 'Aucun prompt disponible pour ce narrative'
      };
      
      return this.createSuccessResponse(response);
    } catch (error) {
      console.error('Erreur lors de la récupération du prompt:', error);
      return this.createErrorResponse(500, `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }
  
  /**
   * Crée une réponse de succès
   * @param data Données à inclure dans la réponse
   * @param statusCode Code de statut HTTP (défaut: 200)
   * @returns Réponse API Gateway
   */
  private createSuccessResponse(data: any, statusCode: number = 200): APIGatewayProxyResult {
    return {
      statusCode,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*', // Pour CORS
        'Access-Control-Allow-Credentials': true
      },
      body: JSON.stringify(data)
    };
  }
  
  /**
   * Crée une réponse d'erreur
   * @param statusCode Code de statut HTTP
   * @param message Message d'erreur
   * @returns Réponse API Gateway
   */
  private createErrorResponse(statusCode: number, message: string): APIGatewayProxyResult {
    const response: NarrativeResponse = {
      success: false,
      error: message
    };
    
    return {
      statusCode,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*', // Pour CORS
        'Access-Control-Allow-Credentials': true
      },
      body: JSON.stringify(response)
    };
  }
}

// Export d'une instance singleton
export const narrativeController = new NarrativeController();