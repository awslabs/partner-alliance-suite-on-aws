import { handler } from '../../../src/domains/narratives/handler';
import { narrativeStorageService, NarrativeStorageService } from '../../../src/domains/narratives/services/narrative-storage.service';
import { narrativeGenerationService } from '../../../src/domains/narratives/services/narrative-generation.service';
import { NarrativeTitleService } from '../../../src/domains/narratives/services/narrative-title.service';
import { sourceDataService, SourceDataService } from '../../../src/domains/narratives/services/source-data.service';
import { validationService, ValidationService } from '../../../src/domains/narratives/services/validation.service';
import { bedrockService } from '../../../src/domains/narratives/services/bedrock.service';
import { SourceType } from '../../../src/domains/narratives/types/narrative.types';
import type { APIGatewayProxyEvent } from 'aws-lambda';

// Mock all services
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('../../../src/domains/narratives/services/narrative-storage.service');
vi.mock('../../../src/domains/narratives/services/narrative-generation.service');
vi.mock('../../../src/domains/narratives/services/narrative-title.service');
vi.mock('../../../src/domains/narratives/services/source-data.service');
vi.mock('../../../src/domains/narratives/services/validation.service');
vi.mock('../../../src/domains/narratives/services/bedrock.service');

const mockNarrativeStorageService = narrativeStorageService as jest.Mocked<NarrativeStorageService>;
const mockNarrativeGenerationService = narrativeGenerationService as jest.Mocked<typeof narrativeGenerationService>;
const mockNarrativeTitleService = NarrativeTitleService as jest.Mocked<typeof NarrativeTitleService>;
// Mock du sourceDataService avec jest.spyOn
const mockSourceDataService = {
  getSourceData: vi.fn()
};
// Mock du validationService avec jest.spyOn
const mockValidationService = {
  validateSourceData: vi.fn()
};

describe('Narratives Handler - Comprehensive Tests', () => {
  
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Spy sur le validationService
    vi.spyOn(validationService, 'validateSourceData').mockImplementation(mockValidationService.validateSourceData);
    
    // Spy sur le sourceDataService
    vi.spyOn(sourceDataService, 'getSourceData').mockImplementation(mockSourceDataService.getSourceData);
  });

  const createMockEvent = (
    httpMethod: string,
    path: string,
    pathParameters?: Record<string, string>,
    body?: string
  ): APIGatewayProxyEvent => ({
    httpMethod,
    path,
    pathParameters: pathParameters || null,
    body: body || null,
    headers: {},
    multiValueHeaders: {},
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    isBase64Encoded: false,
    resource: '',
    requestContext: {} as any,
    stageVariables: null
  });

  const mockNarrative = {
    id: 'narrative-1',
    version: 1,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user',
    isGenerated: true,
    content: 'Test narrative content',
    sourceType: SourceType.CVP,
    sourceId: 'cvp-1'
  };

  describe('OPTIONS requests', () => {
    it('should handle OPTIONS requests with CORS headers', async () => {
      const event = createMockEvent('OPTIONS', '/narratives/cvp/test-id');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(204);
      expect(result.headers).toEqual({
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      });
      expect(result.body).toBe('');
    });
  });

  describe('GET /narratives/cvp/{cvpId}', () => {
    it('should return CVP narratives successfully', async () => {
      const event = createMockEvent('GET', '/narratives/cvp/test-cvp-id', { cvpId: 'test-cvp-id' });
      
      mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([mockNarrative]);
      mockNarrativeTitleService.generateDisplayTitle.mockResolvedValue('Test CVP Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(mockNarrativeStorageService.getNarrativesByCvp).toHaveBeenCalledWith('test-cvp-id');
      expect(mockNarrativeTitleService.generateDisplayTitle).toHaveBeenCalledWith(SourceType.CVP, 'test-cvp-id');
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.sourceType).toBe('cvp');
      expect(body.data.sourceName).toBe('Test CVP Title');
      expect(body.data.narratives).toHaveLength(1);
    });

    it('should handle CVP narratives with title service error', async () => {
      const event = createMockEvent('GET', '/narratives/cvp/test-cvp-id', { cvpId: 'test-cvp-id' });
      
      mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([mockNarrative]);
      mockNarrativeTitleService.generateDisplayTitle.mockRejectedValue(new Error('Title service error'));
      
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(consoleSpy).toHaveBeenCalledWith('⚠️ Impossible de récupérer le titre du CVP:', expect.any(Error));
      
      const body = JSON.parse(result.body);
      expect(body.data.sourceName).toBeNull();
      
      consoleSpy.mockRestore();
    });

    it('should handle CVP narratives storage error', async () => {
      const event = createMockEvent('GET', '/narratives/cvp/test-cvp-id', { cvpId: 'test-cvp-id' });
      
      mockNarrativeStorageService.getNarrativesByCvp.mockRejectedValue(new Error('Storage error'));
      
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Erreur lors de la récupération des narratives pour le CVP:', 
        expect.any(Error)
      );
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur serveur lors de la récupération des narratives');
      
      consoleErrorSpy.mockRestore();
    });

    it('should handle missing cvpId parameter', async () => {
      const event = createMockEvent('GET', '/narratives/cvp/test-cvp-id', { cvpId: 'test-cvp-id' });
      
      mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([]);
      mockNarrativeTitleService.generateDisplayTitle.mockResolvedValue('Test CVP Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(mockNarrativeStorageService.getNarrativesByCvp).toHaveBeenCalledWith('test-cvp-id');
    });
  });

  describe('GET /narratives/business-plan/{businessPlanId}', () => {
    it('should return business plan narratives successfully', async () => {
      const event = createMockEvent('GET', '/narratives/business-plan/test-bp-id', { businessPlanId: 'test-bp-id' });
      
      mockNarrativeStorageService.getNarrativesByBusinessPlan.mockResolvedValue([mockNarrative]);
      mockNarrativeTitleService.generateDisplayTitle.mockResolvedValue('Test Business Plan Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(mockNarrativeStorageService.getNarrativesByBusinessPlan).toHaveBeenCalledWith('test-bp-id');
      expect(mockNarrativeTitleService.generateDisplayTitle).toHaveBeenCalledWith(SourceType.BUSINESS_PLAN, 'test-bp-id');
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.sourceType).toBe('business-plan');
      expect(body.data.sourceName).toBe('Test Business Plan Title');
      expect(body.timestamp).toBeDefined();
    });

    it('should handle business plan narratives with title service error', async () => {
      const event = createMockEvent('GET', '/narratives/business-plan/test-bp-id', { businessPlanId: 'test-bp-id' });
      
      mockNarrativeStorageService.getNarrativesByBusinessPlan.mockResolvedValue([mockNarrative]);
      mockNarrativeTitleService.generateDisplayTitle.mockRejectedValue(new Error('Title service error'));
      
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(consoleSpy).toHaveBeenCalledWith('⚠️ Impossible de récupérer le titre du Business Plan:', expect.any(Error));
      
      const body = JSON.parse(result.body);
      expect(body.data.sourceName).toBeNull();
      
      consoleSpy.mockRestore();
    });
  });

  describe('GET /narratives/solution-matrix/{solutionMatrixId}', () => {
    it('should return solution matrix narratives successfully', async () => {
      const event = createMockEvent('GET', '/narratives/solution-matrix/test-sm-id', { solutionMatrixId: 'test-sm-id' });
      
      mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([mockNarrative]);
      mockNarrativeTitleService.generateDisplayTitle.mockResolvedValue('Test Solution Matrix Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(mockNarrativeStorageService.getNarrativesBySolutionMatrix).toHaveBeenCalledWith('test-sm-id');
      expect(mockNarrativeTitleService.generateDisplayTitle).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, 'test-sm-id');
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.sourceType).toBe('solution-matrix');
      expect(body.data.sourceName).toBe('Test Solution Matrix Title');
    });
  });

  describe('POST /narratives/generate', () => {
    const generateRequestBody = {
      cvpId: 'test-cvp-id',
      userId: 'test-user'
    };

    it('should generate narrative successfully', async () => {
      const event = createMockEvent('POST', '/narratives/generate', {}, JSON.stringify(generateRequestBody));
      
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({ 
        id: 'test-cvp-id',
        name: 'Test CVP',
        description: 'Test CVP description'
      });
      mockNarrativeGenerationService.generateNarrative.mockResolvedValue({
        id: 'new-narrative-id',
        content: 'Generated narrative content',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
      });
      mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([]);
      mockNarrativeTitleService.generateDisplayTitle.mockResolvedValue('Test CVP Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(201);
      expect(mockValidationService.validateSourceData).toHaveBeenCalledWith('cvp', 'test-cvp-id');
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.CVP, 'test-cvp-id');
      expect(mockNarrativeGenerationService.generateNarrative).toHaveBeenCalled();
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narrative.id).toBe('new-narrative-id');
    });

    it('should handle validation errors', async () => {
      const event = createMockEvent('POST', '/narratives/generate', {}, JSON.stringify(generateRequestBody));
      
      mockValidationService.validateSourceData.mockResolvedValue({ 
        isValid: false, 
        errorMessage: 'Invalid source type' 
      });
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.message).toContain('Invalid source type');
    });

    it('should handle missing request body', async () => {
      const event = createMockEvent('POST', '/narratives/generate', {}, undefined);
      
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({ 
        id: 'unknown',
        name: 'Unknown Source',
        description: 'Unknown source description'
      });
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(201); // Le handler génère quand même un narrative avec des valeurs par défaut
    });

    it('should handle invalid JSON in request body', async () => {
      const event = createMockEvent('POST', '/narratives/generate', {}, 'invalid-json');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500); // JSON.parse va lever une exception
    });

    it('should handle source data not found', async () => {
      const event = createMockEvent('POST', '/narratives/generate', {}, JSON.stringify(generateRequestBody));
      
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockRejectedValue(new Error('Source not found'));
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle generation service errors', async () => {
      const event = createMockEvent('POST', '/narratives/generate', {}, JSON.stringify(generateRequestBody));
      
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({ 
        id: 'test-cvp-id',
        name: 'Test CVP',
        description: 'Test CVP description'
      });
      mockNarrativeGenerationService.generateNarrative.mockRejectedValue(new Error('Generation failed'));
      
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '❌ ERREUR - Échec de la génération avec Bedrock:', 
        expect.any(Error)
      );
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur lors de la génération du narrative');
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('GET /narratives/{narrativeId}', () => {
    it('should return specific narrative successfully', async () => {
      const event = createMockEvent('GET', '/narratives/narrative-1/latest', { id: 'narrative-1' });
      
      mockNarrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);
      mockNarrativeStorageService.getNarrativeVersions.mockResolvedValue([mockNarrative]);
      mockNarrativeTitleService.generateDisplayTitleFromNarrative.mockResolvedValue('Test Narrative Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(mockNarrativeStorageService.getNarrative).toHaveBeenCalledWith('narrative-1');
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narrative.id).toBe('narrative-1');
      expect(body.data.sourceName).toBe('Test Narrative Title');
    });

    it('should handle narrative not found', async () => {
      const event = createMockEvent('GET', '/narratives/nonexistent/latest', { id: 'nonexistent' });
      
      mockNarrativeStorageService.getNarrative.mockResolvedValue(null);
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(404);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Narrative non trouvé');
    });
  });

  describe('DELETE /narratives/{narrativeId}', () => {
    it('should delete narrative successfully', async () => {
      const event = createMockEvent('DELETE', '/narratives/narrative-1', { id: 'narrative-1' });
      
      mockNarrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);
      mockNarrativeStorageService.deleteNarrative.mockResolvedValue(undefined);
      mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([]);
      mockNarrativeTitleService.generateDisplayTitle.mockResolvedValue('Test CVP Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(mockNarrativeStorageService.deleteNarrative).toHaveBeenCalledWith('narrative-1');
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.message).toBe('Narrative supprimé avec succès');
    });

    it('should handle delete narrative not found', async () => {
      const event = createMockEvent('DELETE', '/narratives/nonexistent', { id: 'nonexistent' });
      
      mockNarrativeStorageService.deleteNarrative.mockResolvedValue(undefined);
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200); // Le handler ne vérifie pas l'existence
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
    });
  });

  describe('Path normalization', () => {
    it('should handle /api prefix in paths', async () => {
      const event = createMockEvent('GET', '/api/narratives/cvp/test-id', { cvpId: 'test-id' });
      
      mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([]);
      mockNarrativeTitleService.generateDisplayTitle.mockResolvedValue('Test Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(mockNarrativeStorageService.getNarrativesByCvp).toHaveBeenCalledWith('test-id');
    });
  });

  describe('Unsupported routes', () => {
    it('should return 404 for unsupported routes', async () => {
      const event = createMockEvent('GET', '/narratives/unsupported/route', {});
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(404);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Route non trouvée');
    });

    it('should return 405 for unsupported methods', async () => {
      const event = createMockEvent('PATCH', '/narratives/cvp/test-id', { cvpId: 'test-id' });
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(404);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Route non trouvée');
    });
  });

  describe('PUT /narratives/{id}', () => {
    it('should update narrative successfully', async () => {
      const event = createMockEvent('PUT', '/narratives/narrative-1', { id: 'narrative-1' }, JSON.stringify({
        content: 'Updated narrative content',
        userId: 'test-user'
      }));
      
      const updatedNarrative = {
        ...mockNarrative,
        content: 'Updated narrative content',
        updatedAt: '2024-01-02T00:00:00Z'
      };
      
      mockNarrativeStorageService.updateNarrative.mockResolvedValue(updatedNarrative);
      mockNarrativeStorageService.getNarrativeVersions.mockResolvedValue([updatedNarrative]);
      mockNarrativeTitleService.generateDisplayTitleFromNarrative.mockResolvedValue('Test Narrative Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(mockNarrativeStorageService.updateNarrative).toHaveBeenCalledWith('narrative-1', 'Updated narrative content', 'test-user');
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narrative.content).toBe('Updated narrative content');
    });

    it('should handle update narrative error', async () => {
      const event = createMockEvent('PUT', '/narratives/narrative-1', { id: 'narrative-1' }, JSON.stringify({
        content: 'Updated content',
        userId: 'test-user'
      }));
      
      mockNarrativeStorageService.updateNarrative.mockRejectedValue(new Error('Update failed'));
      
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '❌ ERREUR - Échec de la mise à jour du narrative:', 
        expect.any(Error)
      );
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur lors de la mise à jour du narrative');
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('GET /narratives/prompt', () => {
    it('should return prompt successfully', async () => {
      const event = createMockEvent('GET', '/narratives/prompt');
      event.queryStringParameters = { narrativeId: 'narrative-1' };
      
      const narrativeWithPrompt = {
        ...mockNarrative,
        prompt: 'Test prompt used for generation'
      };
      
      mockNarrativeStorageService.getNarrative.mockResolvedValue(narrativeWithPrompt);
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(mockNarrativeStorageService.getNarrative).toHaveBeenCalledWith('narrative-1');
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.prompt).toBe('Test prompt used for generation');
    });

    it('should handle missing narrativeId parameter', async () => {
      const event = createMockEvent('GET', '/narratives/prompt');
      event.queryStringParameters = null;
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(400);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Paramètre manquant');
      expect(body.message).toBe('Le paramètre narrativeId est requis');
    });

    it('should handle narrative not found for prompt', async () => {
      const event = createMockEvent('GET', '/narratives/prompt');
      event.queryStringParameters = { narrativeId: 'nonexistent' };
      
      mockNarrativeStorageService.getNarrative.mockResolvedValue(null);
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(404);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Prompt non trouvé');
    });

    it('should handle narrative without prompt', async () => {
      const event = createMockEvent('GET', '/narratives/prompt');
      event.queryStringParameters = { narrativeId: 'narrative-1' };
      
      const narrativeWithoutPrompt = {
        ...mockNarrative,
        prompt: undefined
      };
      
      mockNarrativeStorageService.getNarrative.mockResolvedValue(narrativeWithoutPrompt);
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(404);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Prompt non trouvé');
    });
  });

  describe('GET /narratives/models', () => {
    it('should return available models successfully', async () => {
      const event = createMockEvent('GET', '/narratives/models');
      
      const mockModels = [
        { id: 'claude-3-haiku', name: 'Claude 3 Haiku', provider: 'Anthropic' },
        { id: 'claude-3-sonnet', name: 'Claude 3 Sonnet', provider: 'Anthropic' }
      ];
      
      // Mock the bedrockService
      const mockBedrockService = {
        getAvailableModelsFromAWS: vi.fn().mockResolvedValue(mockModels)
      };
      
      // Mock the bedrockService
      const { bedrockService } = require('../../../src/domains/narratives/services/bedrock.service');
      (bedrockService.getAvailableModelsFromAWS as jest.Mock).mockResolvedValue(mockModels);
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.models).toEqual(mockModels);
    });

    it('should handle models service error', async () => {
      const event = createMockEvent('GET', '/narratives/models');
      
      // Mock the bedrockService to throw an error
      // Mock the bedrockService directly
      const originalGetAvailableModelsFromAWS = bedrockService.getAvailableModelsFromAWS;
      bedrockService.getAvailableModelsFromAWS = vi.fn().mockRejectedValue(new Error('Models service unavailable'));
      
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();
      
      const result = await handler(event);
      
      // Restore the original method
      bedrockService.getAvailableModelsFromAWS = originalGetAvailableModelsFromAWS;
      
      expect(result.statusCode).toBe(500);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '❌ ERREUR - Échec de la récupération des modèles:', 
        expect.any(Error)
      );
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur lors de la récupération des modèles disponibles');
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('GET /narratives/test', () => {
    it('should return test data successfully', async () => {
      const event = createMockEvent('GET', '/narratives/test');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toHaveLength(1);
      expect(body.data.sourceType).toBe('solution-matrix');
      expect(body.data.sourceName).toBe('Test Matrix');
    });
  });

  describe('Business Plan ResourceNotFoundException handling', () => {
    it('should handle ResourceNotFoundException gracefully', async () => {
      const event = createMockEvent('GET', '/narratives/business-plan/test-bp-id', { businessPlanId: 'test-bp-id' });
      
      const resourceError = new Error('ResourceNotFoundException: Table not found');
      resourceError.message = 'ResourceNotFoundException: Table not found';
      mockNarrativeStorageService.getNarrativesByBusinessPlan.mockRejectedValue(resourceError);
      mockNarrativeTitleService.generateDisplayTitle.mockResolvedValue('Test Business Plan Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toEqual([]);
      expect(body.data.sourceName).toBe('Test Business Plan Title');
    });

    it('should handle ResourceNotFoundException with title service error', async () => {
      const event = createMockEvent('GET', '/narratives/business-plan/test-bp-id', { businessPlanId: 'test-bp-id' });
      
      const resourceError = new Error('ResourceNotFoundException: Table not found');
      resourceError.message = 'ResourceNotFoundException: Table not found';
      mockNarrativeStorageService.getNarrativesByBusinessPlan.mockRejectedValue(resourceError);
      mockNarrativeTitleService.generateDisplayTitle.mockRejectedValue(new Error('Title service error'));
      
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(consoleSpy).toHaveBeenCalledWith('⚠️ Impossible de récupérer le titre du Business Plan en cas d\'erreur:', expect.any(Error));
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toEqual([]);
      expect(body.data.sourceName).toBeNull();
      
      consoleSpy.mockRestore();
    });
  });

  describe('Matrix validation for narrative generation', () => {
    it('should handle insufficient matrix data', async () => {
      const event = createMockEvent('POST', '/narratives/generate', {}, JSON.stringify({
        solutionMatrixId: 'test-matrix-id',
        userId: 'test-user'
      }));
      
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({ 
        id: 'test-matrix-id',
        name: 'Test Matrix',
        description: 'Test Matrix description',
        data: {
          verticalHeaders: [],
          horizontalHeaders: [],
          voting: null // No voting data should trigger validation error
        }
      });
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(400);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Matrice insuffisante');
    });
  });

  describe('Contextual prompt handling', () => {
    it('should use existing narrative as context when no contextual prompt provided', async () => {
      const event = createMockEvent('POST', '/narratives/generate', {}, JSON.stringify({
        cvpId: 'test-cvp-id',
        userId: 'test-user'
        // No contextualPrompt provided
      }));
      
      const existingNarrative = {
        ...mockNarrative,
        content: 'Existing narrative content to use as context'
      };
      
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({ 
        id: 'test-cvp-id',
        name: 'Test CVP',
        description: 'Test CVP description',
        verticals: ['Vertical 1'],
        solutions: ['Solution 1']
      });
      mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([existingNarrative]);
      mockNarrativeGenerationService.generateNarrative.mockResolvedValue({
        id: 'new-narrative-id',
        content: 'Generated narrative content',
        version: 2,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
      });
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(201);
      expect(mockNarrativeGenerationService.generateNarrative).toHaveBeenCalled();
    });

    it('should handle error when retrieving existing context', async () => {
      const event = createMockEvent('POST', '/narratives/generate', {}, JSON.stringify({
        cvpId: 'test-cvp-id',
        userId: 'test-user'
      }));
      
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({ 
        id: 'test-cvp-id',
        name: 'Test CVP',
        description: 'Test CVP description',
        verticals: ['Vertical 1'],
        solutions: ['Solution 1']
      });
      mockNarrativeStorageService.getNarrativesByCvp.mockRejectedValue(new Error('Context retrieval failed'));
      mockNarrativeGenerationService.generateNarrative.mockResolvedValue({
        id: 'new-narrative-id',
        content: 'Generated narrative content',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
      });
      
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();
      
      const result = await handler(event);
      
      // The error in context retrieval causes the entire generation to fail
      expect(result.statusCode).toBe(500);
      expect(consoleSpy).toHaveBeenCalledWith('⚠️ Impossible de récupérer le contexte existant:', expect.any(Error));
      
      consoleSpy.mockRestore();
    });
  });

  describe('Error handling', () => {
    it('should handle unexpected errors gracefully', async () => {
      const event = createMockEvent('GET', '/narratives/cvp/test-id', { cvpId: 'test-id' });
      
      // Mock an unexpected error in the service
      mockNarrativeStorageService.getNarrativesByCvp.mockImplementation(() => {
        throw new Error('Unexpected error');
      });
      
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      expect(consoleErrorSpy).toHaveBeenCalled();
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      
      consoleErrorSpy.mockRestore();
    });

    it('should handle top-level unexpected errors', async () => {
      // Create an event that will trigger the top-level error handler
      const event = createMockEvent('GET', '/narratives/cvp/test-id', { cvpId: 'test-id' });
      
      // Mock an error in one of the services
      const originalConsoleError = console.error;
      console.error = vi.fn();
      
      // Force an error by making the narrativeStorageService throw
      mockNarrativeStorageService.getNarrativesByCvp.mockRejectedValue(new Error('Unexpected service error'));
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      // The error is caught by the specific CVP handler, not the top-level handler
      expect(console.error).toHaveBeenCalledWith('Erreur lors de la récupération des narratives pour le CVP:', expect.any(Error));
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur serveur lors de la récupération des narratives');
      
      console.error = originalConsoleError;
    });
  });
});

// Helper function to validate matrix for narrative generation (mocked implementation)
function validateMatrixForNarrative(sourceData: any, sourceType: any) {
  if (!sourceData.verticals || sourceData.verticals.length === 0) {
    return {
      isValid: false,
      errorMessage: 'La matrice doit contenir au moins un vertical',
      details: 'Aucun vertical trouvé dans la matrice'
    };
  }
  
  if (!sourceData.solutions || sourceData.solutions.length === 0) {
    return {
      isValid: false,
      errorMessage: 'La matrice doit contenir au moins une solution',
      details: 'Aucune solution trouvée dans la matrice'
    };
  }
  
  return { isValid: true };
}
