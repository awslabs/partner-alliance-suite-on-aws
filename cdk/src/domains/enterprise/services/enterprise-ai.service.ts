// ============================================================================
// ENTERPRISE AI SERVICE - SERVICE D'IA POUR LE PRÉ-PEUPLEMENT
// ============================================================================

import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import {
  AIPopulateRequest,
  AIPopulateResponse,
  EnterpriseSize
} from '../../../shared/types/index';
import { AIServiceError } from '../types/enterprise.types';

/**
 * Service d'IA pour le pré-peuplement des données d'entreprise
 * Utilise AWS Bedrock pour récupérer des informations sur les entreprises
 */
export class EnterpriseAIService {
  private client: BedrockRuntimeClient;
  private modelId: string;
  private maxTokens: number;
  private temperature: number;
  private topP: number;

  constructor() {
    // Initialiser le client Bedrock
    const region = process.env.AWS_REGION || 'us-east-1';
    this.client = new BedrockRuntimeClient({ region });

    // Configuration du modèle optimisée pour les tâches factuelles
    this.modelId = process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-haiku-20240307-v1:0';
    this.maxTokens = parseInt(process.env.BEDROCK_MAX_TOKENS || '1000', 10);
    this.temperature = parseFloat(process.env.BEDROCK_TEMPERATURE || '0.1'); // Faible pour des réponses factuelles
    this.topP = parseFloat(process.env.BEDROCK_TOP_P || '0.9');
  }

  /**
   * Pré-peuple les données d'entreprise en utilisant l'IA générative
   * @param companyName Nom de l'entreprise à rechercher
   * @returns Données d'entreprise pré-peuplées
   */
  async populateEnterpriseData(companyName: string): Promise<AIPopulateResponse> {
    try {
      // Validation de l'entrée
      const sanitizedCompanyName = this.sanitizeCompanyName(companyName);
      if (!sanitizedCompanyName) {
        return {
          success: false,
          error: 'Nom d\'entreprise invalide ou vide'
        };
      }


      // Construction du prompt structuré
      const prompt = this.buildPrompt(sanitizedCompanyName);

      // Appel à Bedrock
      const aiResponse = await this.callBedrock(prompt);

      // Parsing et validation de la réponse
      const parsedData = this.parseAIResponse(aiResponse);

      if (!parsedData) {
        return {
          success: false,
          error: 'Aucune information trouvée pour cette entreprise'
        };
      }

      // Log pour déboguer les données reçues de l'IA
      console.log('🔍 Données brutes de l\'IA:', JSON.stringify(parsedData, null, 2));

      // Validation des données extraites
      const validatedData = this.validateAIData(parsedData);

      // Log pour déboguer les données validées
      console.log('✅ Données validées:', JSON.stringify(validatedData, null, 2));

      // Vérifier si des données valides ont été trouvées
      if (!validatedData || Object.keys(validatedData).length === 0) {
        return {
          success: false,
          error: 'Aucune information trouvée pour cette entreprise'
        };
      }


      return {
        success: true,
        data: validatedData,
        fieldsPopulated: Object.keys(validatedData)
      };

    } catch (error) {
      console.error('❌ Erreur lors du pré-peuplement IA:', error);

      if (error instanceof AIServiceError) {
        // Extraire le message sans le préfixe "AI service error:"
        const cleanMessage = error.message.replace(/^AI service error: /, '');
        return {
          success: false,
          error: cleanMessage
        };
      }

      return {
        success: false,
        error: 'Service d\'IA temporairement indisponible'
      };
    }
  }

  /**
   * Nettoie et valide le nom de l'entreprise
   * @param companyName Nom de l'entreprise brut
   * @returns Nom de l'entreprise nettoyé
   */
  private sanitizeCompanyName(companyName: string): string {
    if (!companyName || typeof companyName !== 'string') {
      return '';
    }

    return companyName
      .trim()
      .replace(/[<>\"']/g, '') // Supprimer caractères dangereux
      .substring(0, 200); // Limiter la longueur
  }

  /**
   * Construit le prompt structuré pour l'IA
   * @param companyName Nom de l'entreprise nettoyé
   * @returns Prompt formaté pour Bedrock
   */
  private buildPrompt(companyName: string): string {
    return `Tu es un assistant spécialisé dans la recherche d'informations d'entreprises.
Recherche des informations factuelles et récentes sur l'entreprise suivante : "${companyName}"

Retourne UNIQUEMENT un objet JSON avec les champs suivants (tous optionnels) :
{
  "sector": "secteur d'activité principal en français",
  "size": "TPE|PME|ETI|Grande Entreprise",
  "description": "description factuelle de l'entreprise (max 500 caractères)",
  "website": "site web officiel complet avec https://",
  "headquarters": "adresse complète du siège social avec ville et pays",
  "strategy": "stratégie d'entreprise, positionnement ou mission (max 500 caractères)",
  "estimatedRevenue": nombre_en_euros_si_disponible,
  "estimatedEmployees": nombre_employes_si_disponible
}

Instructions spécifiques :
- Pour le siège social (headquarters) : cherche l'adresse du siège social, bureau principal, ou adresse légale
- Inclus au minimum la ville et le pays, idéalement l'adresse complète
- Pour la stratégie : cherche la mission, vision, positionnement concurrentiel ou stratégie publique
- Si tu ne trouves pas d'information fiable, omets le champ complètement
- Tous les textes en français
- Montants en euros si possible, sinon convertis approximativement
- Retourne UNIQUEMENT le JSON, aucun autre texte`;
  }

  /**
   * Effectue l'appel à AWS Bedrock
   * @param prompt Prompt à envoyer au modèle
   * @returns Réponse brute du modèle
   */
  private async callBedrock(prompt: string): Promise<string> {
    try {
      // Préparer le payload pour Claude
      const payload = {
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: this.maxTokens,
        temperature: this.temperature,
        top_p: this.topP,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      };

      // Créer la commande d'invocation
      const command = new InvokeModelCommand({
        modelId: this.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify(payload)
      });


      // Invoquer le modèle
      const response = await this.client.send(command);

      // Décoder la réponse
      const responseText = new TextDecoder().decode(response.body);
      const responseJson = JSON.parse(responseText);

      // Extraire le contenu de la réponse Claude
      if (responseJson.content && responseJson.content.length > 0) {
        return responseJson.content[0].text;
      }

      throw new AIServiceError('Format de réponse Bedrock inattendu');

    } catch (error) {
      console.error('❌ Erreur lors de l\'appel à Bedrock:', error);

      if (error instanceof Error) {
        if (error.message.includes('AccessDenied')) {
          throw new AIServiceError('Permissions insuffisantes pour accéder au service IA');
        }
        if (error.message.includes('ThrottlingException')) {
          throw new AIServiceError('Service IA temporairement surchargé, veuillez réessayer');
        }
        if (error.message.includes('ValidationException')) {
          throw new AIServiceError('Requête invalide envoyée au service IA');
        }
      }

      throw new AIServiceError('Échec de l\'appel au service IA', error as Error);
    }
  }

  /**
   * Parse la réponse de l'IA et extrait les données structurées
   * @param aiResponse Réponse brute de l'IA
   * @returns Données extraites ou null si parsing échoue
   */
  private parseAIResponse(aiResponse: string): any | null {
    try {
      // Nettoyer la réponse (supprimer les backticks markdown si présents)
      let cleanResponse = aiResponse.trim();

      // Supprimer les balises markdown si présentes
      if (cleanResponse.startsWith('```json')) {
        cleanResponse = cleanResponse.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (cleanResponse.startsWith('```')) {
        cleanResponse = cleanResponse.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }

      // Tenter de parser le JSON
      const parsedData = JSON.parse(cleanResponse);

      // Vérifier que c'est un objet
      if (typeof parsedData !== 'object' || parsedData === null) {
        console.warn('⚠️ Réponse IA n\'est pas un objet JSON valide');
        return null;
      }

      return parsedData;

    } catch (error) {
      console.error('❌ Erreur lors du parsing de la réponse IA:', error);
      console.error('❌ Réponse brute:', aiResponse);
      return null;
    }
  }

  /**
   * Valide et nettoie les données extraites de l'IA
   * @param data Données brutes extraites
   * @returns Données validées et nettoyées
   */
  private validateAIData(data: any): AIPopulateResponse['data'] {
    const validatedData: AIPopulateResponse['data'] = {};

    // Validation du secteur
    if (data.sector && typeof data.sector === 'string') {
      const sector = data.sector.trim();
      if (sector.length > 0 && sector.length <= 100) {
        validatedData.sector = sector;
      }
    }

    // Validation de la taille d'entreprise
    if (data.size && typeof data.size === 'string') {
      const size = data.size.trim() as EnterpriseSize;
      if (['TPE', 'PME', 'ETI', 'Grande Entreprise'].includes(size)) {
        validatedData.size = size;
      }
    }

    // Validation de la description
    if (data.description && typeof data.description === 'string') {
      const description = data.description.trim();
      if (description.length > 0 && description.length <= 1000) {
        validatedData.description = description;
      }
    }

    // Validation du site web
    if (data.website && typeof data.website === 'string') {
      const website = data.website.trim();
      // Validation basique d'URL
      if (website.match(/^https?:\/\/.+\..+/)) {
        validatedData.website = website;
      }
    }

    // Validation du siège social
    if (data.headquarters && typeof data.headquarters === 'string') {
      const headquarters = data.headquarters.trim();
      if (headquarters.length > 0 && headquarters.length <= 500) {
        validatedData.headquarters = headquarters;
      }
    }

    // Validation de la stratégie
    if (data.strategy && typeof data.strategy === 'string') {
      const strategy = data.strategy.trim();
      if (strategy.length > 0 && strategy.length <= 1000) {
        validatedData.strategy = strategy;
      }
    }

    // Validation du chiffre d'affaires estimé
    if (data.estimatedRevenue && typeof data.estimatedRevenue === 'number') {
      const revenue = Math.floor(data.estimatedRevenue);
      if (revenue > 0 && revenue <= 999999999999) { // 999 milliards max
        validatedData.estimatedRevenue = revenue;
      }
    }

    // Validation du nombre d'employés estimé
    if (data.estimatedEmployees && typeof data.estimatedEmployees === 'number') {
      const employees = Math.floor(data.estimatedEmployees);
      if (employees > 0 && employees <= 10000000) { // 10 millions max
        validatedData.estimatedEmployees = employees;
      }
    }

    return validatedData;
  }

  /**
   * Vérifie si le service est correctement configuré
   * @returns true si le service est configuré
   */
  public isConfigured(): boolean {
    return !!this.modelId && !!this.client;
  }

  /**
   * Retourne les informations de configuration du service
   * @returns Configuration actuelle
   */
  public getConfiguration(): {
    modelId: string;
    maxTokens: number;
    temperature: number;
    topP: number;
    region: string;
  } {
    return {
      modelId: this.modelId,
      maxTokens: this.maxTokens,
      temperature: this.temperature,
      topP: this.topP,
      region: process.env.AWS_REGION || 'us-east-1'
    };
  }
}

// Export d'une instance singleton
export const enterpriseAIService = new EnterpriseAIService();