// ============================================================================
// ENTERPRISE AI SERVICE - TESTS UNITAIRES
// ============================================================================

// ============================================================================
// MOCKS AWS SDK
// ============================================================================

// Mock du module AWS SDK
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

const mockSend = vi.fn();

vi.mock('@aws-sdk/client-bedrock-runtime', () => ({
  BedrockRuntimeClient: vi.fn().mockImplementation(() => ({
    send: mockSend
  })),
  InvokeModelCommand: vi.fn((params) => params)
}));

import { EnterpriseAIService } from '../../../src/domains/enterprise/services/enterprise-ai.service';
import { AIServiceError } from '../../../src/domains/enterprise/types/enterprise.types';
import { AIPopulateResponse } from '../../../src/shared/types/index';

// ============================================================================
// TEST DATA
// ============================================================================

const mockCompanyName = 'Test Company';
const mockSanitizedCompanyName = 'Test Company';

// Réponse Bedrock valide simulée
const mockValidBedrockResponse = {
  body: new TextEncoder().encode(JSON.stringify({
    content: [{
      text: JSON.stringify({
        sector: 'Technology',
        size: '11-250',
        description: 'Une entreprise de technologie innovante spécialisée dans le développement de solutions cloud.',
        website: 'https://test-company.com',
        estimatedRevenue: 2000000,
        estimatedEmployees: 50
      })
    }]
  }))
};

// Réponse Bedrock avec JSON malformé
const mockInvalidJsonResponse = {
  body: new TextEncoder().encode(JSON.stringify({
    content: [{
      text: 'Ceci n\'est pas du JSON valide'
    }]
  }))
};

// Réponse Bedrock avec données partielles
const mockPartialDataResponse = {
  body: new TextEncoder().encode(JSON.stringify({
    content: [{
      text: JSON.stringify({
        sector: 'Finance',
        description: 'Une banque traditionnelle'
        // Pas de size, website, etc.
      })
    }]
  }))
};

// Réponse Bedrock avec données invalides
const mockInvalidDataResponse = {
  body: new TextEncoder().encode(JSON.stringify({
    content: [{
      text: JSON.stringify({
        sector: '', // Secteur vide
        size: 'INVALID_SIZE', // Taille invalide
        description: 'x'.repeat(2000), // Description trop longue
        website: 'not-a-valid-url', // URL invalide
        estimatedRevenue: -1000, // Revenus négatifs
        estimatedEmployees: 0 // Employés zéro
      })
    }]
  }))
};

// Réponse Bedrock vide
const mockEmptyResponse = {
  body: new TextEncoder().encode(JSON.stringify({
    content: [{
      text: '{}'
    }]
  }))
};

// ============================================================================
// TESTS
// ============================================================================

describe('EnterpriseAIService', () => {
  let service: EnterpriseAIService;

  beforeEach(() => {
    // Réinitialiser tous les mocks
    vi.clearAllMocks();
    
    // Créer une nouvelle instance du service
    service = new EnterpriseAIService();
  });

  // ============================================================================
  // TESTS - Configuration et initialisation
  // ============================================================================

  describe('Configuration', () => {
    it('should be properly configured', () => {
      expect(service.isConfigured()).toBe(true);
    });

    it('should return correct configuration', () => {
      const config = service.getConfiguration();
      
      expect(config).toEqual({
        modelId: expect.any(String),
        maxTokens: expect.any(Number),
        temperature: expect.any(Number),
        topP: expect.any(Number),
        region: expect.any(String)
      });
      
      // Vérifier les valeurs par défaut
      expect(config.modelId).toBe('anthropic.claude-3-haiku-20240307-v1:0');
      expect(config.maxTokens).toBe(1000);
      expect(config.temperature).toBe(0.1);
      expect(config.topP).toBe(0.9);
    });
  });

  // ============================================================================
  // TESTS - populateEnterpriseData - Cas de succès
  // ============================================================================

  describe('populateEnterpriseData - Success Cases', () => {
    it('should successfully populate enterprise data with valid response', async () => {
      // Configurer le mock pour retourner une réponse valide
      mockSend.mockResolvedValue(mockValidBedrockResponse);

      const result = await service.populateEnterpriseData(mockCompanyName);

      // Vérifier le résultat
      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        sector: 'Technology',
        size: '11-250',
        description: 'Une entreprise de technologie innovante spécialisée dans le développement de solutions cloud.',
        website: 'https://test-company.com',
        estimatedRevenue: 2000000,
        estimatedEmployees: 50
      });
      expect(result.fieldsPopulated).toEqual([
        'sector', 'size', 'description', 'website', 'estimatedRevenue', 'estimatedEmployees'
      ]);
      expect(result.error).toBeUndefined();

      // Vérifier que Bedrock a été appelé correctement
      expect(mockSend).toHaveBeenCalledTimes(1);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
          contentType: 'application/json',
          accept: 'application/json',
          body: expect.any(String)
        })
      );
    });

    it('should handle partial data response correctly', async () => {
      // Configurer le mock pour retourner des données partielles
      mockSend.mockResolvedValue(mockPartialDataResponse);

      const result = await service.populateEnterpriseData(mockCompanyName);

      // Vérifier le résultat
      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        sector: 'Finance',
        description: 'Une banque traditionnelle'
      });
      expect(result.fieldsPopulated).toEqual(['sector', 'description']);
      expect(result.error).toBeUndefined();
    });

    it('should handle empty response gracefully', async () => {
      // Configurer le mock pour retourner une réponse vide
      mockSend.mockResolvedValue(mockEmptyResponse);

      const result = await service.populateEnterpriseData(mockCompanyName);

      // Vérifier le résultat
      expect(result.success).toBe(false);
      expect(result.error).toBe('Aucune information trouvée pour cette entreprise');
      expect(result.data).toBeUndefined();
      expect(result.fieldsPopulated).toBeUndefined();
    });
  });

  // ============================================================================
  // TESTS - populateEnterpriseData - Validation des données
  // ============================================================================

  describe('populateEnterpriseData - Data Validation', () => {
    it('should filter out invalid data fields', async () => {
      // Configurer le mock pour retourner des données invalides
      mockSend.mockResolvedValue(mockInvalidDataResponse);

      const result = await service.populateEnterpriseData(mockCompanyName);

      // Vérifier que les données invalides sont filtrées
      expect(result.success).toBe(false);
      expect(result.error).toBe('Aucune information trouvée pour cette entreprise');
    });

    it('should validate enterprise size correctly', async () => {
      const validSizes = ['1-10', '11-250', '251-5000', '5000+'];
      
      for (const size of validSizes) {
        const response = {
          body: new TextEncoder().encode(JSON.stringify({
            content: [{
              text: JSON.stringify({ size })
            }]
          }))
        };
        
        mockSend.mockResolvedValue(response);
        const result = await service.populateEnterpriseData(mockCompanyName);
        
        expect(result.success).toBe(true);
        expect(result.data?.size).toBe(size);
      }
    });

    it('should validate website URL format', async () => {
      const validUrls = [
        'https://example.com',
        'http://test.org',
        'https://sub.domain.co.uk'
      ];
      
      for (const website of validUrls) {
        const response = {
          body: new TextEncoder().encode(JSON.stringify({
            content: [{
              text: JSON.stringify({ website })
            }]
          }))
        };
        
        mockSend.mockResolvedValue(response);
        const result = await service.populateEnterpriseData(mockCompanyName);
        
        expect(result.success).toBe(true);
        expect(result.data?.website).toBe(website);
      }
    });

    it('should reject invalid website URLs', async () => {
      const invalidUrls = [
        'not-a-url',
        'ftp://example.com',
        'just-text',
        ''
      ];
      
      for (const website of invalidUrls) {
        const response = {
          body: new TextEncoder().encode(JSON.stringify({
            content: [{
              text: JSON.stringify({ website })
            }]
          }))
        };
        
        mockSend.mockResolvedValue(response);
        const result = await service.populateEnterpriseData(mockCompanyName);
        
        // Le website invalide ne devrait pas être inclus
        expect(result.data?.website).toBeUndefined();
      }
    });

    it('should validate revenue and employee ranges', async () => {
      const response = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{
            text: JSON.stringify({
              estimatedRevenue: 1000000,
              estimatedEmployees: 100
            })
          }]
        }))
      };
      
      mockSend.mockResolvedValue(response);
      const result = await service.populateEnterpriseData(mockCompanyName);
      
      expect(result.success).toBe(true);
      expect(result.data?.estimatedRevenue).toBe(1000000);
      expect(result.data?.estimatedEmployees).toBe(100);
    });
  });

  // ============================================================================
  // TESTS - populateEnterpriseData - Gestion des erreurs
  // ============================================================================

  describe('populateEnterpriseData - Error Handling', () => {
    it('should handle invalid company name', async () => {
      const invalidNames = ['', '   ', null, undefined];
      
      for (const invalidName of invalidNames) {
        const result = await service.populateEnterpriseData(invalidName as any);
        
        expect(result.success).toBe(false);
        expect(result.error).toBe('Nom d\'entreprise invalide ou vide');
        expect(mockSend).not.toHaveBeenCalled();
      }
    });

    it('should sanitize company name correctly', async () => {
      const dangerousName = 'Test<script>alert("xss")</script>Company"\'';
      mockSend.mockResolvedValue(mockValidBedrockResponse);

      const result = await service.populateEnterpriseData(dangerousName);

      // Vérifier que le nom a été nettoyé
      expect(result.success).toBe(true);
      
      // Vérifier que les caractères dangereux ont été supprimés
      const calledPayload = JSON.parse(mockSend.mock.calls[0][0].body);
      const prompt = calledPayload.messages[0].content;
      expect(prompt).not.toContain('<script>');
      expect(prompt).toContain('Testscriptalert(xss)/scriptCompany'); // Caractères dangereux supprimés
      expect(prompt).not.toContain('<script>alert("xss")</script>'); // Script complet supprimé
    });

    it('should handle Bedrock access denied error', async () => {
      const accessDeniedError = new Error('AccessDenied: User is not authorized');
      mockSend.mockRejectedValue(accessDeniedError);

      const result = await service.populateEnterpriseData(mockCompanyName);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Permissions insuffisantes pour accéder au service IA');
    });

    it('should handle Bedrock throttling error', async () => {
      const throttlingError = new Error('ThrottlingException: Rate exceeded');
      mockSend.mockRejectedValue(throttlingError);

      const result = await service.populateEnterpriseData(mockCompanyName);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Service IA temporairement surchargé, veuillez réessayer');
    });

    it('should handle Bedrock validation error', async () => {
      const validationError = new Error('ValidationException: Invalid request');
      mockSend.mockRejectedValue(validationError);

      const result = await service.populateEnterpriseData(mockCompanyName);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Requête invalide envoyée au service IA');
    });

    it('should handle generic Bedrock errors', async () => {
      const genericError = new Error('Some other Bedrock error');
      mockSend.mockRejectedValue(genericError);

      const result = await service.populateEnterpriseData(mockCompanyName);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Échec de l\'appel au service IA');
    });

    it('should handle invalid JSON response from Bedrock', async () => {
      mockSend.mockResolvedValue(mockInvalidJsonResponse);

      const result = await service.populateEnterpriseData(mockCompanyName);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Aucune information trouvée pour cette entreprise');
    });

    it('should handle malformed Bedrock response structure', async () => {
      const malformedResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          // Structure incorrecte - pas de content
          wrongField: 'wrong value'
        }))
      };
      
      mockSend.mockResolvedValue(malformedResponse);

      const result = await service.populateEnterpriseData(mockCompanyName);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Échec de l\'appel au service IA');
    });
  });

  // ============================================================================
  // TESTS - Méthodes privées (via comportement public)
  // ============================================================================

  describe('Internal Methods Behavior', () => {
    it('should build correct prompt structure', async () => {
      mockSend.mockResolvedValue(mockValidBedrockResponse);

      await service.populateEnterpriseData('Test Company');

      // Vérifier que le payload contient le bon prompt
      const calledPayload = JSON.parse(mockSend.mock.calls[0][0].body);
      const prompt = calledPayload.messages[0].content;
      
      expect(prompt).toContain('Test Company');
      expect(prompt).toContain('secteur d\'activité principal');
      expect(prompt).toContain('1-10|11-250|251-5000|5000+');
      expect(prompt).toContain('UNIQUEMENT un objet JSON');
    });

    it('should use correct Bedrock model configuration', async () => {
      mockSend.mockResolvedValue(mockValidBedrockResponse);

      await service.populateEnterpriseData(mockCompanyName);

      // Vérifier la configuration du modèle
      const calledCommand = mockSend.mock.calls[0][0];
      expect(calledCommand.modelId).toBe('anthropic.claude-3-haiku-20240307-v1:0');
      expect(calledCommand.contentType).toBe('application/json');
      expect(calledCommand.accept).toBe('application/json');

      const payload = JSON.parse(calledCommand.body);
      expect(payload.anthropic_version).toBe('bedrock-2023-05-31');
      expect(payload.max_tokens).toBe(1000);
      expect(payload.temperature).toBe(0.1);
      expect(payload.top_p).toBe(0.9);
    });

    it('should handle markdown-wrapped JSON responses', async () => {
      const markdownResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{
            text: '```json\n{"sector": "Technology"}\n```'
          }]
        }))
      };
      
      mockSend.mockResolvedValue(markdownResponse);

      const result = await service.populateEnterpriseData(mockCompanyName);

      expect(result.success).toBe(true);
      expect(result.data?.sector).toBe('Technology');
    });
  });

  // ============================================================================
  // TESTS - Cas limites et edge cases
  // ============================================================================

  describe('Edge Cases', () => {
    it('should handle very long company names', async () => {
      const longName = 'A'.repeat(300); // Plus long que la limite de 200
      mockSend.mockResolvedValue(mockValidBedrockResponse);

      const result = await service.populateEnterpriseData(longName);

      // Vérifier que le nom a été tronqué
      const calledPayload = JSON.parse(mockSend.mock.calls[0][0].body);
      const prompt = calledPayload.messages[0].content;
      expect(prompt).toContain('A'.repeat(200));
      expect(prompt).not.toContain('A'.repeat(201));
    });

    it('should handle special characters in company names', async () => {
      const specialName = 'Café & Réseau™ (Société)';
      mockSend.mockResolvedValue(mockValidBedrockResponse);

      const result = await service.populateEnterpriseData(specialName);

      expect(result.success).toBe(true);
      
      // Vérifier que les caractères spéciaux autorisés sont préservés
      const calledPayload = JSON.parse(mockSend.mock.calls[0][0].body);
      const prompt = calledPayload.messages[0].content;
      expect(prompt).toContain('Café & Réseau™ (Société)');
    });

    it('should handle numeric values as strings in AI response', async () => {
      const numericStringResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{
            text: JSON.stringify({
              estimatedRevenue: '1000000', // String au lieu de number
              estimatedEmployees: '50'     // String au lieu de number
            })
          }]
        }))
      };
      
      mockSend.mockResolvedValue(numericStringResponse);

      const result = await service.populateEnterpriseData(mockCompanyName);

      // Les valeurs string ne devraient pas être acceptées
      expect(result.data?.estimatedRevenue).toBeUndefined();
      expect(result.data?.estimatedEmployees).toBeUndefined();
    });
  });
});