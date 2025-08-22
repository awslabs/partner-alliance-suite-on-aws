import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { bedrockService } from './services/bedrock.service';
import { narrativeStorageService } from './services/narrative-storage.service';
import { narrativeGenerationService } from './services/narrative-generation.service';

import { sourceDataService } from './services/source-data.service';
import { validationService } from './services/validation.service';
import { SourceType } from './types/narrative.types';
import { randomUUID } from 'crypto';

// Helper function to get all versions for response
async function getAllVersionsForResponse(sourceType: string, sourceId: string) {
  let existingNarratives;

  if (sourceType === 'business-plan') {
    existingNarratives = await narrativeStorageService.getNarrativesByBusinessPlan(sourceId);
  } else if (sourceType === 'solution-matrix') {
    existingNarratives = await narrativeStorageService.getNarrativesBySolutionMatrix(sourceId);
  } else {
    existingNarratives = await narrativeStorageService.getNarrativesByCvp(sourceId);
  }

  return existingNarratives.map(n => ({
    id: n.id,
    version: n.version,
    createdAt: n.createdAt,
    createdBy: n.createdBy,
    isGenerated: n.isGenerated
  }));
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {

  // Normaliser le chemin pour gérer à la fois /api/narratives et /narratives
  const normalizedPath = event.path.replace(/^\/api/, '');

  // Headers CORS communs
  const corsHeaders = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  };

  // Si c'est une requête OPTIONS, renvoyer une réponse CORS
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: corsHeaders,
      body: ''
    };
  }

  try {
    // GET /narratives/cvp/{cvpId}
    if (normalizedPath.match(/^\/narratives\/cvp\/[\w-]+$/) && event.httpMethod === 'GET') {
      const cvpId = event.pathParameters?.cvpId || 'unknown';

      try {
        const narratives = await narrativeStorageService.getNarrativesByCvp(cvpId);

        const narrativeMetadata = narratives.map(narrative => ({
          id: narrative.id,
          version: narrative.version,
          createdAt: narrative.createdAt,
          createdBy: narrative.createdBy,
          isGenerated: narrative.isGenerated
        }));

        return {
          statusCode: 200,
          headers: corsHeaders,
          body: JSON.stringify({
            success: true,
            data: {
              narratives: narrativeMetadata,
              sourceType: 'cvp',
              sourceName: `CVP ${cvpId}`
            }
          })
        };
      } catch (error) {
        console.error('Erreur lors de la récupération des narratives pour le CVP:', error);
        return {
          statusCode: 500,
          headers: corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Erreur serveur lors de la récupération des narratives'
          })
        };
      }
    }

    // GET /narratives/business-plan/{businessPlanId}
    if (normalizedPath.match(/^\/narratives\/business-plan\/[\w-]+$/) && event.httpMethod === 'GET') {
      const businessPlanId = event.pathParameters?.businessPlanId || 'unknown';

      try {
        const narratives = await narrativeStorageService.getNarrativesByBusinessPlan(businessPlanId);


        const narrativeMetadata = narratives.map(narrative => ({
          id: narrative.id,
          version: narrative.version,
          createdAt: narrative.createdAt,
          createdBy: narrative.createdBy,
          isGenerated: narrative.isGenerated
        }));

        return {
          statusCode: 200,
          headers: corsHeaders,
          body: JSON.stringify({
            success: true,
            data: {
              narratives: narrativeMetadata,
              sourceType: 'business-plan',
              sourceName: `Business Plan ${businessPlanId}`
            },
            timestamp: new Date().toISOString()
          })
        };
      } catch (error) {
        console.error('❌ ERREUR - Échec de la récupération des narratives pour Business Plan:', error);
        
        // Handle table not found errors gracefully
        if (error instanceof Error && error.message.includes('ResourceNotFoundException')) {
          return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
              success: true,
              data: {
                narratives: [],
                sourceType: 'business-plan',
                sourceName: `Business Plan ${businessPlanId}`
              },
              timestamp: new Date().toISOString()
            })
          };
        }
        
        return {
          statusCode: 500,
          headers: corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Erreur lors de la récupération des narratives',
            message: error instanceof Error ? error.message : 'Erreur technique inconnue',
            timestamp: new Date().toISOString()
          })
        };
      }
    }

    // GET /narratives/{id}/latest - Récupère la dernière version
    if (normalizedPath.match(/^\/narratives\/[\w-]+\/latest$/) && event.httpMethod === 'GET') {
      const id = event.pathParameters?.id || 'unknown';


      try {
        // Récupérer la dernière version (sans spécifier de version)
        const narrative = await narrativeStorageService.getNarrative(id);

        if (narrative) {
          // Récupérer toutes les versions pour la liste déroulante
          const allVersions = await narrativeStorageService.getNarrativeVersions(id);

          const versionMetadata = allVersions.map(v => ({
            id: v.id,
            version: v.version,
            createdAt: v.createdAt,
            createdBy: v.createdBy,
            isGenerated: v.isGenerated
          }));

          return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
              success: true,
              data: {
                narrative: narrative,
                sourceType: narrative.businessPlanId ? 'business-plan' : narrative.solutionMatrixId ? 'solution-matrix' : 'cvp',
                sourceName: `Source ${narrative.businessPlanId || narrative.solutionMatrixId || narrative.cvpId}`,
                versions: versionMetadata
              },
              timestamp: new Date().toISOString()
            })
          };
        } else {
          throw new Error('Narrative non trouvé');
        }
      } catch (error) {
        console.error('❌ ERREUR - Échec de la récupération du narrative:', error);

        // Retourner une erreur 404 si le narrative n'est pas trouvé
        return {
          statusCode: 404,
          headers: corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Narrative non trouvé',
            message: `Aucun narrative trouvé avec l'ID ${id}`,
            timestamp: new Date().toISOString()
          })
        };
      }
    }

    // GET /narratives/{id}/{version}
    if (normalizedPath.match(/^\/narratives\/[\w-]+\/(\d+|latest)$/) && event.httpMethod === 'GET') {
      const id = event.pathParameters?.id || 'unknown';
      const versionParam = event.pathParameters?.version || '1';

      // Si c'est "latest", ne pas spécifier de version pour récupérer la dernière
      const version = versionParam === 'latest' ? undefined : parseInt(versionParam);


      try {
        const narrative = await narrativeStorageService.getNarrative(id, version);

        if (narrative) {
          // Récupérer toutes les versions pour la liste déroulante
          const allVersions = await narrativeStorageService.getNarrativeVersions(id);

          const versionMetadata = allVersions.map(v => ({
            id: v.id,
            version: v.version,
            createdAt: v.createdAt,
            createdBy: v.createdBy,
            isGenerated: v.isGenerated
          }));

          return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
              success: true,
              data: {
                narrative: narrative,
                sourceType: narrative.businessPlanId ? 'business-plan' : narrative.solutionMatrixId ? 'solution-matrix' : 'cvp',
                sourceName: `Source ${narrative.businessPlanId || narrative.solutionMatrixId || narrative.cvpId}`,
                versions: versionMetadata
              },
              timestamp: new Date().toISOString()
            })
          };
        } else {
          return {
            statusCode: 404,
            headers: corsHeaders,
            body: JSON.stringify({
              success: false,
              error: 'Narrative non trouvé',
              message: `Aucun narrative trouvé avec l'ID ${id}${version ? ` et la version ${version}` : ''}`,
              timestamp: new Date().toISOString()
            })
          };
        }
      } catch (error) {
        console.error('❌ ERREUR - Échec de la récupération du narrative:', error);
        return {
          statusCode: 500,
          headers: corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Erreur lors de la récupération du narrative',
            message: error instanceof Error ? error.message : 'Erreur technique inconnue',
            timestamp: new Date().toISOString()
          })
        };
      }
    }

    // POST /narratives/generate
    if (normalizedPath === '/narratives/generate' && event.httpMethod === 'POST') {
      const requestBody = event.body ? JSON.parse(event.body) : {};
      const sourceId = requestBody.businessPlanId || requestBody.solutionMatrixId || requestBody.cvpId || 'unknown';
      const sourceType = requestBody.businessPlanId ? 'business-plan' :
        requestBody.solutionMatrixId ? 'solution-matrix' : 'cvp';
      const userId = requestBody.userId || 'handler';
      const modelId = requestBody.modelId; // Nouveau paramètre pour le modèle sélectionné
      let contextualPrompt = requestBody.contextualPrompt || ''; // Contexte existant

      // Si pas de contexte fourni, récupérer automatiquement la dernière version
      if (!contextualPrompt) {
        try {
          let existingNarratives;
          if (sourceType === 'business-plan') {
            existingNarratives = await narrativeStorageService.getNarrativesByBusinessPlan(sourceId);
          } else if (sourceType === 'solution-matrix') {
            existingNarratives = await narrativeStorageService.getNarrativesBySolutionMatrix(sourceId);
          } else {
            existingNarratives = await narrativeStorageService.getNarrativesByCvp(sourceId);
          }

          if (existingNarratives.length > 0) {
            // Prendre la version la plus récente comme contexte
            const latestVersion = existingNarratives.reduce((latest, current) =>
              current.version > latest.version ? current : latest
            );
            contextualPrompt = latestVersion.content;
          }
        } catch (error) {
          console.warn('⚠️ Impossible de récupérer le contexte existant:', error);
        }
      }

      try {
        // Convertir le type de source en enum
        let sourceTypeEnum: SourceType;
        if (sourceType === 'solution-matrix') {
          sourceTypeEnum = SourceType.SOLUTION_MATRIX;
        } else if (sourceType === 'business-plan') {
          sourceTypeEnum = SourceType.BUSINESS_PLAN;
        } else {
          sourceTypeEnum = SourceType.CVP;
        }

        // Valider les données de la source
        const validationResult = await validationService.validateSourceData(sourceType, sourceId);

        if (!validationResult.isValid) {
          console.error('❌ ERREUR - Validation échouée:', validationResult.errorMessage);
          throw new Error(`Validation échouée: ${validationResult.errorMessage}`);
        }

        // Récupérer les données source pour construire le prompt
        const sourceData = await sourceDataService.getSourceData(sourceTypeEnum, sourceId);
        console.log('🔍 DEBUG - Données de la source récupérées:', {
          id: sourceData.id,
          name: sourceData.name,
          hasRoadmap: !!sourceData.roadmap
        });

        // Valider que la matrice a suffisamment de données pour générer un narrative
        const matrixValidation = validateMatrixForNarrative(sourceData, sourceTypeEnum);
        if (!matrixValidation.isValid) {
          console.error('❌ ERREUR - Matrice insuffisante pour génération:', matrixValidation.errorMessage);
          return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({
              success: false,
              error: 'Matrice insuffisante',
              message: matrixValidation.errorMessage,
              details: matrixValidation.details,
              timestamp: new Date().toISOString()
            })
          };
        }

        // Approche optimisée pour réduire les tokens
        const narrativeResult = await generateOptimizedNarrative(sourceData, sourceTypeEnum, userId, modelId);
        const generatedContent = narrativeResult.content;
        const actualPrompt = narrativeResult.prompt;

        // Récupérer les narratives existants pour déterminer la prochaine version
        let nextVersion = 1;
        let narrativeId = randomUUID();

        try {
          let existingNarratives;
          if (sourceType === 'business-plan') {
            existingNarratives = await narrativeStorageService.getNarrativesByBusinessPlan(sourceId);
          } else if (sourceType === 'solution-matrix') {
            existingNarratives = await narrativeStorageService.getNarrativesBySolutionMatrix(sourceId);
          } else {
            existingNarratives = await narrativeStorageService.getNarrativesByCvp(sourceId);
          }

          if (existingNarratives.length > 0) {
            // Utiliser l'ID du premier narrative existant et incrémenter la version
            narrativeId = existingNarratives[0].id;
            const maxVersion = Math.max(...existingNarratives.map(n => n.version));
            nextVersion = maxVersion + 1;
          }
        } catch (storageError) {
          console.warn('⚠️ Impossible de récupérer les narratives existants, création d\'un nouveau:', storageError);
        }

        // Créer le narrative avec la version correcte
        const narrative = {
          id: narrativeId,
          version: nextVersion,
          content: generatedContent,
          prompt: actualPrompt, // Prompt réel utilisé
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: userId,
          isGenerated: true,
          businessPlanId: requestBody.businessPlanId,
          solutionMatrixId: requestBody.solutionMatrixId,
          cvpId: requestBody.cvpId
        };

        // Essayer de le stocker
        try {
          const storedNarrative = await narrativeStorageService.storeNarrative(narrative);

          // Utiliser le narrative stocké pour la réponse
          narrative.id = storedNarrative.id;
          narrative.version = storedNarrative.version;
          narrative.createdAt = storedNarrative.createdAt;
          narrative.updatedAt = storedNarrative.updatedAt;
        } catch (storageError) {
          console.warn('⚠️ Erreur lors du stockage, narrative généré mais non persisté:', storageError);
        }

        const allVersions = await getAllVersionsForResponse(sourceType, sourceId);

        return {
          statusCode: 201,
          headers: corsHeaders,
          body: JSON.stringify({
            success: true,
            data: {
              narrative: narrative,
              sourceType: sourceType,
              sourceName: `Generated for ${sourceId}`,
              versions: allVersions
            },
            timestamp: new Date().toISOString()
          })
        };

      } catch (error) {
        console.error('❌ ERREUR - Échec de la génération avec Bedrock:', error);

        // Propager l'erreur au lieu d'utiliser un fallback
        return {
          statusCode: 500,
          headers: corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Erreur lors de la génération du narrative',
            message: error instanceof Error ? error.message : 'Erreur inconnue lors de l\'appel à Bedrock',
            timestamp: new Date().toISOString()
          })
        };
      }
    }

    // PUT /narratives/{id}
    if (normalizedPath.match(/^\/narratives\/[\w-]+$/) && event.httpMethod === 'PUT') {
      const id = event.pathParameters?.id || 'unknown';
      const requestBody = event.body ? JSON.parse(event.body) : {};
      const userId = requestBody.userId || 'handler';


      try {
        // Mettre à jour le narrative
        const updatedNarrative = await narrativeStorageService.updateNarrative(id, requestBody.content, userId);

        // Récupérer toutes les versions pour la réponse
        const allVersions = await narrativeStorageService.getNarrativeVersions(id);

        // Convertir en métadonnées pour la réponse
        const versionMetadata = allVersions.map(v => ({
          id: v.id,
          version: v.version,
          createdAt: v.createdAt,
          createdBy: v.createdBy,
          isGenerated: v.isGenerated
        }));

        return {
          statusCode: 200,
          headers: corsHeaders,
          body: JSON.stringify({
            success: true,
            data: {
              narrative: updatedNarrative,
              sourceType: updatedNarrative.businessPlanId ? 'business-plan' : updatedNarrative.solutionMatrixId ? 'solution-matrix' : 'cvp',
              sourceName: `Updated ${id}`,
              versions: versionMetadata
            },
            timestamp: new Date().toISOString()
          })
        };
      } catch (error) {
        console.error('❌ ERREUR - Échec de la mise à jour du narrative:', error);
        return {
          statusCode: 500,
          headers: corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Erreur lors de la mise à jour du narrative',
            message: error instanceof Error ? error.message : 'Erreur technique inconnue',
            timestamp: new Date().toISOString()
          })
        };
      }
    }

    // DELETE /narratives/{id}
    if (normalizedPath.match(/^\/narratives\/[\w-]+$/) && event.httpMethod === 'DELETE') {
      const id = event.pathParameters?.id || 'unknown';

      try {
        await narrativeStorageService.deleteNarrative(id);

        return {
          statusCode: 200,
          headers: corsHeaders,
          body: JSON.stringify({
            success: true,
            message: 'Narrative supprimé avec succès',
            timestamp: new Date().toISOString()
          })
        };
      } catch (error) {
        console.error('❌ ERREUR - Échec de la suppression du narrative:', error);
        return {
          statusCode: 500,
          headers: corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Erreur lors de la suppression du narrative',
            message: error instanceof Error ? error.message : 'Erreur technique inconnue',
            timestamp: new Date().toISOString()
          })
        };
      }
    }

    // GET /narratives/prompt - Récupère le prompt utilisé pour générer un narrative
    if (normalizedPath === '/narratives/prompt' && event.httpMethod === 'GET') {
      try {
        // Récupérer l'ID du narrative depuis les query parameters
        const narrativeId = event.queryStringParameters?.narrativeId;

        if (!narrativeId) {
          return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({
              success: false,
              error: 'Paramètre manquant',
              message: 'Le paramètre narrativeId est requis',
              timestamp: new Date().toISOString()
            })
          };
        }

        // Récupérer le narrative pour obtenir le prompt
        const narrative = await narrativeStorageService.getNarrative(narrativeId);

        if (!narrative || !narrative.prompt) {
          return {
            statusCode: 404,
            headers: corsHeaders,
            body: JSON.stringify({
              success: false,
              error: 'Prompt non trouvé',
              message: `Aucun prompt trouvé pour le narrative ${narrativeId}`,
              timestamp: new Date().toISOString()
            })
          };
        }

        return {
          statusCode: 200,
          headers: corsHeaders,
          body: JSON.stringify({
            success: true,
            data: {
              prompt: narrative.prompt
            },
            timestamp: new Date().toISOString()
          })
        };
      } catch (error) {
        console.error('❌ ERREUR - Échec de la récupération du prompt:', error);

        return {
          statusCode: 500,
          headers: corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Erreur lors de la récupération du prompt',
            message: error instanceof Error ? error.message : 'Erreur inconnue',
            timestamp: new Date().toISOString()
          })
        };
      }
    }

    // GET /narratives/models - Récupère la liste des modèles disponibles
    if (normalizedPath === '/narratives/models' && event.httpMethod === 'GET') {
      try {
        const models = await bedrockService.getAvailableModelsFromAWS();

        return {
          statusCode: 200,
          headers: corsHeaders,
          body: JSON.stringify({
            success: true,
            data: {
              models: models
            },
            timestamp: new Date().toISOString()
          })
        };
      } catch (error) {
        console.error('❌ ERREUR - Échec de la récupération des modèles:', error);

        // Propager l'erreur au lieu d'utiliser un fallback
        return {
          statusCode: 500,
          headers: corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Erreur lors de la récupération des modèles disponibles',
            message: error instanceof Error ? error.message : 'Erreur inconnue lors de la récupération des modèles',
            timestamp: new Date().toISOString()
          })
        };
      }
    }

    // GET /narratives/models/debug - Endpoint temporaire pour analyser la structure des modèles
    if (normalizedPath === '/narratives/models/debug' && event.httpMethod === 'GET') {
      try {
        // Appeler directement l'API AWS pour récupérer les modèles bruts
        const { BedrockClient, ListFoundationModelsCommand } = require('@aws-sdk/client-bedrock');
        const bedrockClient = new BedrockClient({ region: process.env.AWS_REGION || 'us-east-1' });

        const command = new ListFoundationModelsCommand({
          byOutputModality: 'TEXT'
        });

        const response = await bedrockClient.send(command);

        // Analyser les doublons Nova Lite
        const novaLiteModels = response.modelSummaries?.filter((m: any) =>
          m.modelName?.toLowerCase().includes('nova') && m.modelName?.toLowerCase().includes('lite')
        ) || [];

        // Analyser tous les modèles Amazon Nova
        const novaModels = response.modelSummaries?.filter((m: any) =>
          m.modelName?.toLowerCase().includes('nova')
        ) || [];

        return {
          statusCode: 200,
          headers: corsHeaders,
          body: JSON.stringify({
            success: true,
            data: {
              totalModels: response.modelSummaries?.length || 0,
              novaLiteCount: novaLiteModels.length,
              novaLiteModels: novaLiteModels.map((m: any) => ({
                id: m.modelId,
                name: m.modelName,
                provider: m.providerName,
                inputModalities: m.inputModalities,
                outputModalities: m.outputModalities,
                inferenceTypes: m.inferenceTypesSupported,
                customizations: m.customizationsSupported,
                responseStreaming: m.responseStreamingSupported
              })),
              allNovaModels: novaModels.map((m: any) => ({
                id: m.modelId,
                name: m.modelName,
                provider: m.providerName,
                inputModalities: m.inputModalities,
                outputModalities: m.outputModalities
              })),
              sampleModels: response.modelSummaries?.slice(0, 5).map((m: any) => ({
                id: m.modelId,
                name: m.modelName,
                provider: m.providerName,
                inputModalities: m.inputModalities,
                outputModalities: m.outputModalities,
                inferenceTypes: m.inferenceTypesSupported,
                customizations: m.customizationsSupported,
                responseStreaming: m.responseStreamingSupported
              })) || []
            },
            timestamp: new Date().toISOString()
          })
        };
      } catch (error) {
        console.error('❌ ERREUR - Échec de l\'analyse des modèles:', error);
        return {
          statusCode: 500,
          headers: corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Erreur lors de l\'analyse des modèles',
            message: error instanceof Error ? error.message : 'Erreur inconnue',
            timestamp: new Date().toISOString()
          })
        };
      }
    }

    // Route de test
    if (normalizedPath === '/narratives/test' && event.httpMethod === 'GET') {
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          success: true,
          data: {
            narratives: [
              {
                id: 'test-narrative-id',
                version: 1,
                createdAt: new Date().toISOString(),
                createdBy: 'handler',
                isGenerated: true
              }
            ],
            sourceType: 'solution-matrix',
            sourceName: 'Test Matrix'
          },
          timestamp: new Date().toISOString()
        })
      };
    }

    // Route non trouvée
    return {
      statusCode: 404,
      headers: corsHeaders,
      body: JSON.stringify({
        success: false,
        error: 'Route non trouvée',
        path: event.path,
        normalizedPath,
        method: event.httpMethod,
        timestamp: new Date().toISOString()
      })
    };

  } catch (error) {
    console.error('Erreur non gérée dans le handler hybride:', error);

    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({
        success: false,
        error: 'Erreur interne du serveur',
        message: error instanceof Error ? error.message : 'Erreur inconnue',
        timestamp: new Date().toISOString()
      })
    };
  }
};

// Fonction helper pour construire le prompt simplifié
function buildSimplePrompt(sourceData: any, sourceType: SourceType, userName: string): string {

  // Extraire les données nettoyées et pertinentes
  const cleanData = extractCleanData(sourceData, sourceType);

  const prompt = `TÂCHE: Rédiger un business plan AWS Partnership (3500 caractères max)

CONTEXTE:
- Rôle: Alliance Lead AWS
- Audience: Exécutifs partenaire + Leadership AWS
- Période: Décembre 2023 - Août 2027
- Focus: Cloud Migration (maturité 3/5)

DONNÉES:
${cleanData}

DIRECTIVE STRATÉGIQUE BASÉE SUR L'EXPÉRIENCE TERRAIN:
Les votes reflètent l'expérience business concrète de l'équipe. IMPÉRATIVEMENT:
- Justifier chaque priorité par les DATA POINTS concrets (références clients = business existant, offres packagées = go-to-market mature, insights = potentiel identifié)
- Présenter les secteurs/services votés comme des choix éclairés par l'expérience client réelle
- Différencier clairement: BUSINESS EXISTANT (références) vs GO-TO-MARKET MATURE (offres) vs POTENTIEL IDENTIFIÉ (analyses)
- Concentrer 80% du narrative sur les éléments votés avec leurs justifications business

FORMAT: 7 paragraphes fluides couvrant (SANS TITRES DE SECTIONS):
1. Vision stratégique du partenariat basée sur les priorités identifiées (ne pas écrire ce titre)
2. Défis business actuels dans les secteurs prioritaires (ne pas écrire ce titre)
3. Solutions AWS proposées alignées sur les gammes prioritaires (ne pas écrire ce titre)
4. Bénéfices et risques des choix stratégiques priorisés (ne pas écrire ce titre)
5. Recommandations basées sur la priorisation consensuelle (ne pas écrire ce titre)
6. Roadmap (workstreams) orientée priorités stratégiques (ne pas écrire ce titre)
7. Appel à l'action sur les axes prioritaires (ne pas écrire ce titre)

STYLE:
- Français professionnel
- Phrases courtes (15-20 mots)
- INTERDICTION ABSOLUE: pas de titres, sous-titres, listes, gras, formatage
- INTERDICTION ABSOLUE: ne pas écrire "Vision stratégique", "Défis business", etc.
- Ton: données factuelles, humble, orienté consensus d'équipe
- Style dissertation: flux narratif continu
- Vocabulaire de priorisation: "priorité stratégique", "consensus d'équipe", "choix orientés"

IMPORTANT: 
- Commencer directement par le contenu, sans introduction ni titre
- Chaque paragraphe doit commencer directement par son contenu substantiel
- Flux narratif continu comme une dissertation
- Intégrer naturellement les notions de priorisation et consensus dans le texte`;

  return prompt;
}

// Fonction helper pour extraire les données nettoyées
function extractCleanData(sourceData: any, sourceType: SourceType): string {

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
      dataText += `\nSecteurs clients: ${matrixData.verticalHeaders.join(', ')}\n`;
      dataText += `Gammes de services: ${matrixData.horizontalHeaders.join(', ')}\n`;

      // Analyser les votes avec les données business concrètes qui les justifient
      if (matrixData.voting && matrixData.cells) {
        const { verticalVotes, horizontalVotes } = matrixData.voting;
        const cells = matrixData.cells;

        // Analyser les secteurs clients votés avec leurs data points
        const votedVerticals = matrixData.verticalHeaders
          .map((header: string, index: number) => ({
            name: header,
            votes: verticalVotes[index] || 0,
            index
          }))
          .filter((item: any) => item.votes > 0)
          .sort((a: any, b: any) => b.votes - a.votes);

        // Analyser les gammes de services votées avec leurs data points
        const votedHorizontals = matrixData.horizontalHeaders
          .map((header: string, index: number) => ({
            name: header,
            votes: horizontalVotes[index] || 0,
            index
          }))
          .filter((item: any) => item.votes > 0)
          .sort((a: any, b: any) => b.votes - a.votes);



        // Analyser les secteurs clients prioritaires avec leurs justifications business
        if (votedVerticals.length > 0) {
          dataText += `\nSECTEURS CLIENTS PRIORISÉS (avec justifications business):\n`;

          votedVerticals.forEach((vertical: any) => {
            dataText += `\n${vertical.name} (${vertical.votes} votes):\n`;

            // Analyser toutes les cellules de ce secteur pour extraire les data points
            const sectorDataPoints = {
              customerReferences: [] as string[],
              packagedOfferings: [] as string[],
              businessInsights: [] as string[]
            };

            matrixData.horizontalHeaders.forEach((_header: string, hIndex: number) => {
              const cell = cells[`${hIndex}-${vertical.index}`];
              if (cell && cell.content) {
                // Extraire les références clients
                if (cell.content.linkedReferences) {
                  cell.content.linkedReferences.forEach((ref: any) => {
                    sectorDataPoints.customerReferences.push(ref.displayName);
                  });
                }

                // Extraire les offres packagées
                if (cell.content.linkedOfferings) {
                  cell.content.linkedOfferings.forEach((offering: any) => {
                    sectorDataPoints.packagedOfferings.push(offering.displayName);
                  });
                }

                // Extraire les insights business (textes libres)
                if (cell.content.customTexts) {
                  cell.content.customTexts.forEach((text: any) => {
                    if (text.text && text.text.length > 20) {
                      sectorDataPoints.businessInsights.push(text.text);
                    }
                  });
                }
              }
            });

            // Présenter les data points qui justifient la priorisation
            if (sectorDataPoints.customerReferences.length > 0) {
              dataText += `  BUSINESS EXISTANT: ${sectorDataPoints.customerReferences.join(', ')}\n`;
            }
            if (sectorDataPoints.packagedOfferings.length > 0) {
              dataText += `  GO-TO-MARKET MATURE: ${sectorDataPoints.packagedOfferings.join(', ')}\n`;
            }
            if (sectorDataPoints.businessInsights.length > 0) {
              dataText += `  POTENTIEL IDENTIFIÉ: ${sectorDataPoints.businessInsights.slice(0, 2).join(' | ')}\n`;
            }


          });
        }

        // Analyser les gammes de services prioritaires avec leurs justifications
        if (votedHorizontals.length > 0) {
          dataText += `\nGAMMES DE SERVICES PRIORISÉES (avec justifications business):\n`;

          votedHorizontals.forEach((horizontal: any) => {
            dataText += `\n${horizontal.name} (${horizontal.votes} votes):\n`;

            // Analyser toutes les cellules de cette gamme pour extraire les data points
            const serviceDataPoints = {
              customerReferences: [] as string[],
              packagedOfferings: [] as string[],
              businessInsights: [] as string[]
            };

            matrixData.verticalHeaders.forEach((_header: string, vIndex: number) => {
              const cell = cells[`${horizontal.index}-${vIndex}`];
              if (cell && cell.content) {
                // Extraire les références clients
                if (cell.content.linkedReferences) {
                  cell.content.linkedReferences.forEach((ref: any) => {
                    serviceDataPoints.customerReferences.push(ref.displayName);
                  });
                }

                // Extraire les offres packagées
                if (cell.content.linkedOfferings) {
                  cell.content.linkedOfferings.forEach((offering: any) => {
                    serviceDataPoints.packagedOfferings.push(offering.displayName);
                  });
                }

                // Extraire les insights business
                if (cell.content.customTexts) {
                  cell.content.customTexts.forEach((text: any) => {
                    if (text.text && text.text.length > 20) {
                      serviceDataPoints.businessInsights.push(text.text);
                    }
                  });
                }
              }
            });

            // Présenter les data points qui justifient la priorisation
            if (serviceDataPoints.customerReferences.length > 0) {
              dataText += `  BUSINESS EXISTANT: ${serviceDataPoints.customerReferences.join(', ')}\n`;
            }
            if (serviceDataPoints.packagedOfferings.length > 0) {
              dataText += `  GO-TO-MARKET MATURE: ${serviceDataPoints.packagedOfferings.join(', ')}\n`;
            }
            if (serviceDataPoints.businessInsights.length > 0) {
              dataText += `  POTENTIEL IDENTIFIÉ: ${serviceDataPoints.businessInsights.slice(0, 2).join(' | ')}\n`;
            }


          });
        }

        // Identifier les intersections stratégiques les plus riches en data points
        const strategicIntersections: string[] = [];
        votedVerticals.slice(0, 2).forEach((vertical: any) => {
          votedHorizontals.slice(0, 2).forEach((horizontal: any) => {
            const cell = cells[`${horizontal.index}-${vertical.index}`];
            if (cell && cell.content) {
              const refCount = cell.content.linkedReferences?.length || 0;
              const offeringCount = cell.content.linkedOfferings?.length || 0;
              const textCount = cell.content.customTexts?.length || 0;

              if (refCount > 0 || offeringCount > 0 || textCount > 0) {
                let intersectionDesc = `[${vertical.name} × ${horizontal.name}]: `;
                if (refCount > 0) intersectionDesc += `${refCount} références clients, `;
                if (offeringCount > 0) intersectionDesc += `${offeringCount} offres packagées, `;
                if (textCount > 0) intersectionDesc += `${textCount} analyses business`;

                strategicIntersections.push(intersectionDesc);
              }
            }
          });
        });

        if (strategicIntersections.length > 0) {
          dataText += `\nINTERSECTIONS STRATÉGIQUES (zones à fort potentiel business):\n${strategicIntersections.join('\n')}\n`;
        }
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

  return dataText;
}

// Interface pour le résultat de validation de matrice
interface MatrixValidationResult {
  isValid: boolean;
  errorMessage: string;
  details?: any;
}

// Fonction de validation pour s'assurer qu'une matrice a suffisamment de données pour générer un narrative
function validateMatrixForNarrative(sourceData: any, sourceType: SourceType): MatrixValidationResult {

  // Validation uniquement pour les matrices de solutions
  if (sourceType !== SourceType.SOLUTION_MATRIX) {
    return { isValid: true, errorMessage: '' };
  }

  const matrixData = sourceData.data;

  // Vérifier que la matrice existe
  if (!matrixData) {
    return {
      isValid: false,
      errorMessage: 'Aucune donnée de matrice trouvée'
    };
  }

  // Vérifier que les en-têtes existent
  if (!matrixData.verticalHeaders || !matrixData.horizontalHeaders) {
    return {
      isValid: false,
      errorMessage: 'Structure de matrice incomplète (en-têtes manquants)'
    };
  }

  // Vérifier que les votes existent
  if (!matrixData.voting) {
    return {
      isValid: false,
      errorMessage: 'Aucune priorisation définie dans la matrice',
      details: {
        suggestion: 'Utilisez les boutons de vote pour prioriser les secteurs clients et gammes de services avant de générer le narrative'
      }
    };
  }

  const { verticalVotes, horizontalVotes } = matrixData.voting;

  // Vérifier qu'il y a au moins des votes
  const hasVerticalVotes = verticalVotes && verticalVotes.some((vote: number) => vote > 0);
  const hasHorizontalVotes = horizontalVotes && horizontalVotes.some((vote: number) => vote > 0);

  if (!hasVerticalVotes && !hasHorizontalVotes) {
    return {
      isValid: false,
      errorMessage: 'Aucune priorisation définie dans la matrice',
      details: {
        suggestion: 'Votez pour au moins un secteur client ou une gamme de services pour établir une direction stratégique'
      }
    };
  }

  // Vérifier qu'il y a un minimum de priorisation (au moins 1 vote vertical ET 1 vote horizontal)
  if (!hasVerticalVotes || !hasHorizontalVotes) {
    const missing = !hasVerticalVotes ? 'secteurs clients' : 'gammes de services';
    return {
      isValid: false,
      errorMessage: `Priorisation incomplète : aucun vote sur les ${missing}`,
      details: {
        suggestion: `Votez pour au moins un ${missing.slice(0, -1)} pour compléter la priorisation stratégique`
      }
    };
  }

  // Compter le nombre total de votes pour s'assurer d'une priorisation suffisante
  const totalVerticalVotes = verticalVotes.reduce((sum: number, vote: number) => sum + vote, 0);
  const totalHorizontalVotes = horizontalVotes.reduce((sum: number, vote: number) => sum + vote, 0);

  if (totalVerticalVotes < 2 || totalHorizontalVotes < 2) {
    return {
      isValid: false,
      errorMessage: 'Priorisation insuffisante pour générer un narrative cohérent',
      details: {
        currentVotes: {
          secteurs: totalVerticalVotes,
          services: totalHorizontalVotes
        },
        suggestion: 'Ajoutez plus de votes pour clarifier les priorités stratégiques (minimum 2 votes par dimension)'
      }
    };
  }

  return { isValid: true, errorMessage: '' };
}

// ============================================================================
// GÉNÉRATION OPTIMISÉE DE NARRATIVE
// ============================================================================

/**
 * Génère un narrative optimisé en un seul appel avec structure améliorée
 */
// Interface pour le résultat de génération optimisée
interface OptimizedNarrativeResult {
  content: string;
  prompt: string;
}

async function generateOptimizedNarrative(
  sourceData: any,
  sourceType: SourceType,
  userId: string,
  modelId?: string
): Promise<OptimizedNarrativeResult> {


  // Extraire et condenser les données
  const condensedData = extractCondensedData(sourceData, sourceType);

  // Estimer les tokens
  const estimatedTokens = estimateTokens(condensedData);

  if (estimatedTokens > 2500) {
    throw new Error(`Données trop volumineuses: ${estimatedTokens} tokens estimés. Veuillez réduire le contenu de la matrice.`);
  }

  // Construire le prompt optimisé
  const prompt = buildOptimizedPrompt(condensedData, sourceData.name, userId);

  const finalTokens = estimateTokens(prompt);

  // Générer le narrative
  const content = await callBedrockWithTimeout(prompt, modelId, 'Narrative optimisé');

  return {
    content,
    prompt
  };
}

/**
 * Extrait et condense les données pour réduire les tokens
 */
function extractCondensedData(sourceData: any, sourceType: SourceType): string {
  let businessData = '';

  // SWOT: Focus sur opportunités et menaces (business partnership)
  if (sourceData.swot?.itemsByCategory) {
    const { opportunities, threats } = sourceData.swot.itemsByCategory;

    const topOpportunities = opportunities?.slice(0, 2).map((o: any) => o.title).join(', ') || '';
    const topThreats = threats?.slice(0, 2).map((t: any) => t.title).join(', ') || '';

    if (topOpportunities) businessData += `OPPORTUNITÉS: ${topOpportunities}\n`;
    if (topThreats) businessData += `RISQUES: ${topThreats}\n`;
  }

  // Matrice: Focus sur intersection prioritaire (zone à fort potentiel business)
  if (sourceType === SourceType.SOLUTION_MATRIX && sourceData.data?.voting) {
    const { verticalVotes, horizontalVotes, verticalHeaders, horizontalHeaders, cells } = sourceData.data;

    // Identifier le secteur et service les plus votés
    const topVertical = verticalHeaders
      ?.map((header: string, index: number) => ({ name: header, votes: verticalVotes[index] || 0, index }))
      .filter((item: any) => item.votes > 0)
      .sort((a: any, b: any) => b.votes - a.votes)[0];

    const topHorizontal = horizontalHeaders
      ?.map((header: string, index: number) => ({ name: header, votes: horizontalVotes[index] || 0, index }))
      .filter((item: any) => item.votes > 0)
      .sort((a: any, b: any) => b.votes - a.votes)[0];

    if (topVertical && topHorizontal) {
      businessData += `FOCUS: ${topVertical.name} × ${topHorizontal.name} (${topVertical.votes + topHorizontal.votes} votes)\n`;

      // Extraire les preuves business de cette intersection
      const cell = cells?.[`${topHorizontal.index}-${topVertical.index}`];
      if (cell?.content) {
        const refs = cell.content.linkedReferences?.length || 0;
        const offers = cell.content.linkedOfferings?.length || 0;
        if (refs > 0) businessData += `BUSINESS EXISTANT: ${refs} références clients\n`;
        if (offers > 0) businessData += `GO-TO-MARKET: ${offers} offres packagées\n`;
      }
    }
  }

  // Roadmap: Focus sur jalons critiques avec métriques
  if (sourceData.roadmap?.workstreams) {
    const keyMilestones = sourceData.roadmap.workstreams
      .flatMap((ws: any) => ws.milestones || [])
      .filter((ms: any) => ms.metric) // Seulement les jalons avec métriques
      .slice(0, 3); // Max 3 jalons critiques

    if (keyMilestones.length > 0) {
      businessData += `JALONS CRITIQUES:\n`;
      keyMilestones.forEach((ms: any) => {
        businessData += `- ${ms.name}: ${ms.metric}\n`;
      });
    }
  }

  return businessData;
}

/**
 * Construit un prompt optimisé pour réduire les tokens
 */
function buildOptimizedPrompt(condensedData: string, sourceName: string, userId: string): string {
  const timestamp = new Date().toISOString();
  const dataLength = condensedData.length;
  const estimatedTokens = Math.ceil(dataLength / 4);

  return `Rédigez un business plan AWS Partnership de 3500 caractères basé sur ces données business:

${condensedData}

Format: 6 paragraphes détaillés sans titres (vision, go-to-market, exécution, risques, recommandations, conclusion). Ton exécutif français. 4-6 phrases par paragraphe. Utilisez uniquement ces données.

Commencez maintenant:`;
}

// Interface pour le résultat de génération structurée
interface StructuredNarrativeResult {
  synthesis: string;
  analyses: {
    swot: string;
    matrix: string;
    roadmap: string;
  };
}

/**
 * Génère un narrative structuré avec analyses intermédiaires + synthèse
 */
async function generateStructuredNarrative(
  sourceData: any,
  sourceType: SourceType,
  userId: string,
  modelId?: string
): Promise<StructuredNarrativeResult> {


  // Estimer les tokens avant génération
  const swotData = extractSwotData(sourceData);
  const matrixData = extractMatrixData(sourceData);
  const roadmapData = extractRoadmapData(sourceData);

  const totalInputTokens = estimateTokens(swotData + matrixData + roadmapData);

  if (totalInputTokens > 8000) {
    console.warn(`⚠️ ATTENTION - Données d'entrée très volumineuses: ${totalInputTokens} tokens`);
    // Optionnel: tronquer les données si trop volumineuses
  }

  // Phase 1 : Générer les analyses intermédiaires en parallèle
  const analyses = await Promise.all([
    generateSwotAnalysis(swotData, userId, modelId),
    generateMatrixAnalysis(matrixData, userId, modelId),
    generateRoadmapAnalysis(roadmapData, userId, modelId)
  ]);

  const [swotAnalysis, matrixAnalysis, roadmapAnalysis] = analyses;

  console.log('✅ Analyses intermédiaires générées:', {
    swotLength: swotAnalysis.length,
    matrixLength: matrixAnalysis.length,
    roadmapLength: roadmapAnalysis.length
  });

  // Phase 2 : Générer la synthèse exécutive
  const executiveSynthesis = await generateExecutiveSynthesis(
    swotAnalysis,
    matrixAnalysis,
    roadmapAnalysis,
    sourceData.name,
    userId,
    modelId
  );


  // Retourner la synthèse ET les analyses intermédiaires
  return {
    synthesis: executiveSynthesis,
    analyses: {
      swot: swotAnalysis,
      matrix: matrixAnalysis,
      roadmap: roadmapAnalysis
    }
  };
}

/**
 * Génère l'analyse SWOT spécialisée
 */
async function generateSwotAnalysis(sourceData: any, userId: string, modelId?: string): Promise<string> {

  const swotData = extractSwotData(sourceData);

  const prompt = `TÂCHE: Analyser le positionnement stratégique de l'entreprise (800 caractères max)

DONNÉES SWOT:
${swotData}

ANALYSE REQUISE:
Rédigez une analyse stratégique concise qui synthétise :
1. Forces internes et avantages concurrentiels
2. Faiblesses à adresser en priorité  
3. Opportunités de marché à saisir
4. Menaces à anticiper

STYLE:
- Français professionnel, ton analytique
- 2-3 paragraphes fluides sans titres
- Focus sur les insights stratégiques clés
- Pas de listes, pas de formatage

IMPORTANT: Commencer directement par l'analyse, sans introduction.`;

  return await callBedrockWithTimeout(prompt, modelId);
}

/**
 * Génère l'analyse de matrice spécialisée
 */
async function generateMatrixAnalysis(sourceData: any, userId: string, modelId?: string): Promise<string> {

  const matrixData = extractMatrixData(sourceData);

  const prompt = `TÂCHE: Analyser la stratégie go-to-market priorisée (800 caractères max)

DONNÉES MATRICE:
${matrixData}

ANALYSE REQUISE:
Rédigez une analyse go-to-market qui explique :
1. Secteurs clients prioritaires et justifications business
2. Gammes de services stratégiques et leur maturité
3. Intersections à fort potentiel avec preuves concrètes
4. Logique de priorisation basée sur l'expérience terrain

STYLE:
- Français professionnel, ton business
- 2-3 paragraphes fluides sans titres
- Justifications par data points concrets
- Pas de listes, pas de formatage

IMPORTANT: Commencer directement par l'analyse, sans introduction.`;

  return await callBedrockWithTimeout(prompt, modelId);
}

/**
 * Génère l'analyse de roadmap spécialisée
 */
async function generateRoadmapAnalysis(sourceData: any, userId: string, modelId?: string): Promise<string> {

  const roadmapData = extractRoadmapData(sourceData);

  const prompt = `TÂCHE: Analyser le plan d'exécution opérationnel (800 caractères max)

DONNÉES ROADMAP:
${roadmapData}

ANALYSE REQUISE:
Rédigez une analyse opérationnelle qui couvre :
1. Chantiers stratégiques et leur séquencement
2. Jalons critiques et métriques de succès
3. Allocation des ressources et timeline
4. Risques d'exécution et mitigation

STYLE:
- Français professionnel, ton opérationnel
- 2-3 paragraphes fluides sans titres
- Focus sur la faisabilité et les risques
- Pas de listes, pas de formatage

IMPORTANT: Commencer directement par l'analyse, sans introduction.`;

  return await callBedrockWithTimeout(prompt, modelId);
}

/**
 * Génère la synthèse exécutive finale
 */
async function generateExecutiveSynthesis(
  swotAnalysis: string,
  matrixAnalysis: string,
  roadmapAnalysis: string,
  sourceName: string,
  userId: string,
  modelId?: string
): Promise<string> {

  const prompt = `TÂCHE: Rédiger un business plan exécutif AWS Partnership (1500 caractères max)

CONTEXTE:
- Source: ${sourceName}
- Rôle: Alliance Lead AWS
- Audience: Exécutifs partenaire + Leadership AWS

ANALYSES SPÉCIALISÉES:

POSITIONNEMENT STRATÉGIQUE:
${swotAnalysis}

STRATÉGIE GO-TO-MARKET:
${matrixAnalysis}

PLAN D'EXÉCUTION:
${roadmapAnalysis}

SYNTHÈSE REQUISE:
Rédigez un business plan exécutif cohérent qui articule ces 3 perspectives en :
1. Vision stratégique unifiée du partenariat
2. Recommandations prioritaires basées sur les analyses
3. Plan d'action concret avec timeline
4. Appel à l'action pour les décideurs

STYLE:
- Français professionnel, ton exécutif
- 4-5 paragraphes fluides sans titres
- Synthèse des insights clés de chaque analyse
- Cohérence narrative entre les perspectives
- Pas de listes, pas de formatage

IMPORTANT: 
- Commencer directement par la synthèse, sans introduction
- Articuler logiquement les 3 analyses en narrative unifié
- Ton décisionnel pour audience exécutive`;

  return await callBedrockWithTimeout(prompt, modelId);
}

/**
 * Estime le nombre de tokens d'un texte (approximation: 1 token ≈ 4 caractères pour le français)
 */
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Appel Bedrock avec timeout et logging des tokens
 */
async function callBedrockWithTimeout(prompt: string, modelId?: string, context?: string): Promise<string> {
  const estimatedTokens = estimateTokens(prompt);

  if (estimatedTokens > 3000) {
    console.warn(`⚠️ ATTENTION - Prompt très long: ${estimatedTokens} tokens`);
  }

  return await Promise.race([
    bedrockService.generateText(prompt, modelId),
    new Promise<string>((_, reject) =>
      setTimeout(() => reject(new Error('Timeout Bedrock')), 25000)
    )
  ]);
}

// ============================================================================
// EXTRACTION DE DONNÉES SPÉCIALISÉES
// ============================================================================

/**
 * Extrait les données SWOT pour l'analyse stratégique
 */
function extractSwotData(sourceData: any): string {
  let swotText = '';

  if (sourceData.swot && sourceData.swot.itemsByCategory) {
    const { strengths, weaknesses, opportunities, threats } = sourceData.swot.itemsByCategory;

    if (strengths?.length > 0) {
      swotText += `FORCES INTERNES:\n`;
      strengths.forEach((item: any) => {
        swotText += `- ${item.title}: ${item.description}\n`;
        if (item.actionPlan) swotText += `  Action: ${item.actionPlan}\n`;
      });
    }

    if (weaknesses?.length > 0) {
      swotText += `\nFAIBLESSES À ADRESSER:\n`;
      weaknesses.forEach((item: any) => {
        swotText += `- ${item.title}: ${item.description}\n`;
        if (item.actionPlan) swotText += `  Action: ${item.actionPlan}\n`;
      });
    }

    if (opportunities?.length > 0) {
      swotText += `\nOPPORTUNITÉS DE MARCHÉ:\n`;
      opportunities.forEach((item: any) => {
        swotText += `- ${item.title}: ${item.description}\n`;
        if (item.actionPlan) swotText += `  Action: ${item.actionPlan}\n`;
      });
    }

    if (threats?.length > 0) {
      swotText += `\nMENACES À ANTICIPER:\n`;
      threats.forEach((item: any) => {
        swotText += `- ${item.title}: ${item.description}\n`;
        if (item.actionPlan) swotText += `  Action: ${item.actionPlan}\n`;
      });
    }
  }

  if (!swotText) {
    swotText = 'Aucune analyse SWOT disponible';
  }

  return swotText;
}

/**
 * Extrait les données de matrice pour l'analyse go-to-market
 */
function extractMatrixData(sourceData: any): string {
  let matrixText = '';

  if (sourceData.data) {
    const matrixData = sourceData.data;

    matrixText += `Secteurs clients: ${matrixData.verticalHeaders?.join(', ') || 'Non définis'}\n`;
    matrixText += `Gammes de services: ${matrixData.horizontalHeaders?.join(', ') || 'Non définis'}\n`;

    // Utiliser la logique existante d'extraction avec votes
    if (matrixData.voting && matrixData.cells) {
      const { verticalVotes, horizontalVotes } = matrixData.voting;
      const cells = matrixData.cells;

      // Secteurs clients votés avec data points
      const votedVerticals = matrixData.verticalHeaders
        ?.map((header: string, index: number) => ({
          name: header,
          votes: verticalVotes[index] || 0,
          index
        }))
        .filter((item: any) => item.votes > 0)
        .sort((a: any, b: any) => b.votes - a.votes) || [];

      // Gammes de services votées avec data points  
      const votedHorizontals = matrixData.horizontalHeaders
        ?.map((header: string, index: number) => ({
          name: header,
          votes: horizontalVotes[index] || 0,
          index
        }))
        .filter((item: any) => item.votes > 0)
        .sort((a: any, b: any) => b.votes - a.votes) || [];

      if (votedVerticals.length > 0) {
        matrixText += `\nSECTEURS CLIENTS PRIORISÉS:\n`;
        votedVerticals.forEach((vertical: any) => {
          matrixText += `${vertical.name} (${vertical.votes} votes):\n`;

          // Extraire data points pour ce secteur
          const sectorDataPoints = extractSectorDataPoints(matrixData, vertical.index, cells);
          matrixText += formatDataPoints(sectorDataPoints);
        });
      }

      if (votedHorizontals.length > 0) {
        matrixText += `\nGAMMES DE SERVICES PRIORISÉES:\n`;
        votedHorizontals.forEach((horizontal: any) => {
          matrixText += `${horizontal.name} (${horizontal.votes} votes):\n`;

          // Extraire data points pour cette gamme
          const serviceDataPoints = extractServiceDataPoints(matrixData, horizontal.index, cells);
          matrixText += formatDataPoints(serviceDataPoints);
        });
      }
    }
  }

  if (!matrixText || matrixText === 'Secteurs clients: Non définis\nGammes de services: Non définis\n') {
    matrixText = 'Aucune matrice de solutions disponible';
  }

  return matrixText;
}

/**
 * Extrait les données de roadmap pour l'analyse opérationnelle
 */
function extractRoadmapData(sourceData: any): string {
  let roadmapText = '';

  if (sourceData.roadmap) {
    const roadmap = sourceData.roadmap;

    roadmapText += `Période: ${roadmap.startQuarter || 'Non défini'} - ${roadmap.endQuarter || 'Non défini'}\n`;

    if (roadmap.workstreams?.length > 0) {
      roadmapText += `\nCHANTIERS STRATÉGIQUES:\n`;
      roadmap.workstreams.forEach((ws: any) => {
        roadmapText += `${ws.name}:\n`;

        if (ws.activities?.length > 0) {
          roadmapText += `  Activités: ${ws.activities.map((act: any) =>
            `${act.name}${act.startDate && act.endDate ? ` (${act.startDate} - ${act.endDate})` : ''}`
          ).join(', ')}\n`;
        }

        if (ws.milestones?.length > 0) {
          roadmapText += `  Jalons: ${ws.milestones.map((ms: any) =>
            `${ms.name}${ms.date ? ` (${ms.date})` : ''}${ms.metric ? ` - ${ms.metric}` : ''}`
          ).join(', ')}\n`;
        }
      });
    }
  }

  if (!roadmapText) {
    roadmapText = 'Aucune roadmap disponible';
  }

  return roadmapText;
}

/**
 * Extrait les data points pour un secteur client
 */
function extractSectorDataPoints(matrixData: any, verticalIndex: number, cells: any) {
  const dataPoints = {
    customerReferences: [] as string[],
    packagedOfferings: [] as string[],
    businessInsights: [] as string[]
  };

  matrixData.horizontalHeaders?.forEach((_header: string, hIndex: number) => {
    const cell = cells[`${hIndex}-${verticalIndex}`];
    if (cell?.content) {
      if (cell.content.linkedReferences) {
        cell.content.linkedReferences.forEach((ref: any) => {
          dataPoints.customerReferences.push(ref.displayName);
        });
      }
      if (cell.content.linkedOfferings) {
        cell.content.linkedOfferings.forEach((offering: any) => {
          dataPoints.packagedOfferings.push(offering.displayName);
        });
      }
      if (cell.content.customTexts) {
        cell.content.customTexts.forEach((text: any) => {
          if (text.text?.length > 20) {
            dataPoints.businessInsights.push(text.text);
          }
        });
      }
    }
  });

  return dataPoints;
}

/**
 * Extrait les data points pour une gamme de services
 */
function extractServiceDataPoints(matrixData: any, horizontalIndex: number, cells: any) {
  const dataPoints = {
    customerReferences: [] as string[],
    packagedOfferings: [] as string[],
    businessInsights: [] as string[]
  };

  matrixData.verticalHeaders?.forEach((_header: string, vIndex: number) => {
    const cell = cells[`${horizontalIndex}-${vIndex}`];
    if (cell?.content) {
      if (cell.content.linkedReferences) {
        cell.content.linkedReferences.forEach((ref: any) => {
          dataPoints.customerReferences.push(ref.displayName);
        });
      }
      if (cell.content.linkedOfferings) {
        cell.content.linkedOfferings.forEach((offering: any) => {
          dataPoints.packagedOfferings.push(offering.displayName);
        });
      }
      if (cell.content.customTexts) {
        cell.content.customTexts.forEach((text: any) => {
          if (text.text?.length > 20) {
            dataPoints.businessInsights.push(text.text);
          }
        });
      }
    }
  });

  return dataPoints;
}

/**
 * Formate les data points pour l'affichage
 */
function formatDataPoints(dataPoints: any): string {
  let formatted = '';

  if (dataPoints.customerReferences.length > 0) {
    formatted += `  BUSINESS EXISTANT: ${dataPoints.customerReferences.join(', ')}\n`;
  }
  if (dataPoints.packagedOfferings.length > 0) {
    formatted += `  GO-TO-MARKET MATURE: ${dataPoints.packagedOfferings.join(', ')}\n`;
  }
  if (dataPoints.businessInsights.length > 0) {
    formatted += `  POTENTIEL IDENTIFIÉ: ${dataPoints.businessInsights.slice(0, 2).join(' | ')}\n`;
  }

  return formatted;
}
