import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

/**
 * Interface pour définir un modèle Bedrock
 */
export interface BedrockModel {
  id: string;
  name: string;
  provider: string;
  description: string;
  maxTokens: number;
  supportsStreaming: boolean;
}

/**
 * Service pour interagir avec Amazon Bedrock
 */
export class BedrockService {
  private client: BedrockRuntimeClient;
  private defaultModelId: string;
  private maxTokens: number;
  private temperature: number;
  private topP: number;

  // Liste des modèles disponibles dans Bedrock
  private availableModels: BedrockModel[] = [
    {
      id: 'anthropic.claude-3-haiku-20240307-v1:0',
      name: 'Claude 3 Haiku',
      provider: 'Anthropic',
      description: 'Modèle rapide et efficace pour les tâches courantes',
      maxTokens: 4096,
      supportsStreaming: true
    },
    {
      id: 'anthropic.claude-3-sonnet-20240229-v1:0',
      name: 'Claude 3 Sonnet',
      provider: 'Anthropic',
      description: 'Équilibre entre performance et vitesse',
      maxTokens: 4096,
      supportsStreaming: true
    },
    {
      id: 'anthropic.claude-3-opus-20240229-v1:0',
      name: 'Claude 3 Opus',
      provider: 'Anthropic',
      description: 'Modèle le plus puissant pour les tâches complexes',
      maxTokens: 4096,
      supportsStreaming: true
    },
    {
      id: 'amazon.titan-text-premier-v1:0',
      name: 'Titan Text Premier',
      provider: 'Amazon',
      description: 'Modèle Amazon optimisé pour le texte',
      maxTokens: 3000,
      supportsStreaming: false
    },
    {
      id: 'meta.llama3-70b-instruct-v1:0',
      name: 'Llama 3 70B Instruct',
      provider: 'Meta',
      description: 'Modèle open source performant',
      maxTokens: 2048,
      supportsStreaming: true
    }
  ];

  constructor() {
    // Initialiser le client Bedrock
    this.client = new BedrockRuntimeClient({
      region: process.env.AWS_REGION || 'us-east-1'
    });
    
    // Configurer les paramètres par défaut
    this.defaultModelId = process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-haiku-20240307-v1:0';
    this.maxTokens = parseInt(process.env.BEDROCK_MAX_TOKENS || '2048', 10);
    this.temperature = parseFloat(process.env.BEDROCK_TEMPERATURE || '0.5');
    this.topP = parseFloat(process.env.BEDROCK_TOP_P || '0.8');
  }

  /**
   * Retourne la liste des modèles disponibles
   */
  public getAvailableModels(): BedrockModel[] {
    return this.availableModels;
  }

  /**
   * Retourne les informations d'un modèle spécifique
   */
  public getModelInfo(modelId: string): BedrockModel | undefined {
    return this.availableModels.find(model => model.id === modelId);
  }

  /**
   * Génère un texte à partir d'un prompt en utilisant Amazon Bedrock
   * @param prompt Le prompt à envoyer au modèle
   * @param modelId ID du modèle à utiliser (optionnel, utilise le modèle par défaut si non spécifié)
   * @returns Le texte généré
   */
  public async generateText(prompt: string, modelId?: string): Promise<string> {
    const selectedModelId = modelId || this.defaultModelId;
    const modelInfo = this.getModelInfo(selectedModelId);
    
    try {
      console.log('Génération de texte avec Bedrock:', { 
        modelId: selectedModelId, 
        modelName: modelInfo?.name || 'Unknown',
        promptLength: prompt.length 
      });
      
      // Préparer le payload selon le type de modèle
      const payload = this.preparePayload(selectedModelId, prompt, modelInfo);

      // Créer la commande d'invocation
      const command = new InvokeModelCommand({
        modelId: selectedModelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify(payload)
      });

      // Invoquer le modèle
      const response = await this.client.send(command);
      
      // Décoder et extraire la réponse selon le type de modèle
      const generatedText = this.extractResponse(selectedModelId, response.body);
      
      console.log('Texte généré avec succès:', { 
        modelId: selectedModelId,
        length: generatedText.length 
      });
      
      return generatedText;
      
    } catch (error) {
      console.error('Erreur lors de l\'appel à Amazon Bedrock:', error);
      
      // En cas d'erreur, retourner un texte de fallback pour les tests
      if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') {
        console.warn('🔄 Mode développement: utilisation d\'un texte de fallback Bedrock');
        return this.generateFallbackText(prompt, selectedModelId);
      }
      
      throw new Error(`Erreur lors de la génération du texte avec ${modelInfo?.name || selectedModelId}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Prépare le payload selon le type de modèle
   */
  private preparePayload(modelId: string, prompt: string, modelInfo?: BedrockModel): any {
    if (modelId.startsWith('anthropic.claude-3')) {
      // Payload pour Claude 3
      return {
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: Math.min(this.maxTokens, modelInfo?.maxTokens || 4096),
        temperature: this.temperature,
        top_p: this.topP,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      };
    } else if (modelId.startsWith('amazon.titan')) {
      // Payload pour Titan
      return {
        inputText: prompt,
        textGenerationConfig: {
          maxTokenCount: Math.min(this.maxTokens, modelInfo?.maxTokens || 3000),
          temperature: this.temperature,
          topP: this.topP
        }
      };
    } else if (modelId.startsWith('meta.llama')) {
      // Payload pour Llama
      return {
        prompt: prompt,
        max_gen_len: Math.min(this.maxTokens, modelInfo?.maxTokens || 2048),
        temperature: this.temperature,
        top_p: this.topP
      };
    } else {
      // Fallback vers Claude 3 format
      return {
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
    }
  }

  /**
   * Extrait la réponse selon le type de modèle
   */
  private extractResponse(modelId: string, responseBody: Uint8Array): string {
    const responseText = new TextDecoder().decode(responseBody);
    const responseJson = JSON.parse(responseText);
    
    if (modelId.startsWith('anthropic.claude-3')) {
      // Réponse Claude 3
      if (responseJson.content && responseJson.content.length > 0) {
        return responseJson.content[0].text;
      }
    } else if (modelId.startsWith('amazon.titan')) {
      // Réponse Titan
      if (responseJson.results && responseJson.results.length > 0) {
        return responseJson.results[0].outputText;
      }
    } else if (modelId.startsWith('meta.llama')) {
      // Réponse Llama
      if (responseJson.generation) {
        return responseJson.generation;
      }
    }
    
    throw new Error('Format de réponse non reconnu pour le modèle: ' + modelId);
  }

  /**
   * Génère un texte de fallback pour les tests et le développement
   * @param prompt Le prompt original
   * @param modelId Le modèle qui était censé être utilisé
   * @returns Un texte de test basé sur le prompt
   */
  private generateFallbackText(prompt: string, modelId?: string): string {
    const timestamp = new Date().toLocaleString();
    const modelInfo = this.getModelInfo(modelId || this.defaultModelId);
    
    return `# Narrative Généré (Mode Test)

Ce narrative a été généré en mode test le ${timestamp}.
**Modèle sélectionné**: ${modelInfo?.name || 'Modèle par défaut'} (${modelId || this.defaultModelId})

Ce narrative a été généré en mode test le ${timestamp}.

## Résumé Exécutif

Ce document présente une vue d'ensemble de la solution proposée basée sur l'analyse des données fournies.

## Architecture Recommandée

L'architecture proposée comprend les composants suivants :

### Infrastructure Cloud
- **Compute** : Services de calcul élastiques pour gérer les charges variables
- **Storage** : Solutions de stockage sécurisées et scalables
- **Networking** : Architecture réseau optimisée pour les performances

### Services Applicatifs
- **API Gateway** : Point d'entrée centralisé pour tous les services
- **Microservices** : Architecture modulaire pour une meilleure maintenabilité
- **Base de données** : Solutions de persistance adaptées aux besoins

## Bénéfices Attendus

### Techniques
- **Scalabilité** : Capacité à gérer l'augmentation de charge
- **Résilience** : Haute disponibilité et récupération rapide
- **Performance** : Temps de réponse optimisés

### Business
- **Réduction des coûts** : Optimisation des ressources et automatisation
- **Time-to-market** : Déploiement plus rapide des nouvelles fonctionnalités
- **Flexibilité** : Adaptation rapide aux changements du marché

## Roadmap d'Implémentation

### Phase 1 : Fondations (0-3 mois)
- Mise en place de l'infrastructure de base
- Configuration des environnements
- Implémentation des services core

### Phase 2 : Développement (3-6 mois)
- Développement des fonctionnalités métier
- Intégration des services externes
- Tests et validation

### Phase 3 : Déploiement (6-9 mois)
- Déploiement en production
- Formation des équipes
- Monitoring et optimisation

## Conclusion

Cette solution offre une base solide pour répondre aux besoins actuels et futurs, avec une architecture moderne et évolutive.

---
*Généré automatiquement en mode test - ${timestamp}*`;
  }

  /**
   * Vérifie si le service Bedrock est correctement configuré
   * @returns true si le service est configuré, false sinon
   */
  public isConfigured(): boolean {
    return !!this.defaultModelId && !!this.client;
  }
}

// Export d'une instance singleton
export const bedrockService = new BedrockService();