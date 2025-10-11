import { handler } from '../../../src/domains/narratives/handler';
import { narrativeStorageService } from '../../../src/domains/narratives/services/narrative-storage.service';
import { narrativeGenerationService } from '../../../src/domains/narratives/services/narrative-generation.service';
import { NarrativeTitleService } from '../../../src/domains/narratives/services/narrative-title.service';
import { sourceDataService } from '../../../src/domains/narratives/services/source-data.service';
import { validationService } from '../../../src/domains/narratives/services/validation.service';
import { bedrockService } from '../../../src/domains/narratives/services/bedrock.service';
import { SourceType } from '../../../src/domains/narratives/types/narrative.types';
import type { APIGatewayProxyEvent } from 'aws-lambda';

// Mock all services
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('../../../src/domains/narratives/services/narrative-storage.service');
vi.mock('../../../src/domains/narratives/services/narrative-generation.service');
vi.mock('../../../src/domains/narratives/services/narrative-title.service');
vi.mock('../../../src/domains/narratives/services/source-data.service');
vi.mock('../../../src/domains/narratives/services/validation.service', () => ({
  ValidationService: vi.fn().mockImplementation(() => ({
    validateSourceData: vi.fn()
  })),
  validationService: {
    validateSourceData: vi.fn()
  }
}));
vi.mock('../../../src/domains/narratives/services/bedrock.service');

const mockNarrativeStorageService = narrativeStorageService as jest.Mocked<typeof narrativeStorageService>;
const mockNarrativeGenerationService = narrativeGenerationService as jest.Mocked<typeof narrativeGenerationService>;
const mockNarrativeTitleService = NarrativeTitleService as jest.Mocked<typeof NarrativeTitleService>;
const mockSourceDataService = sourceDataService as jest.Mocked<typeof sourceDataService>;
const mockValidationService = validationService as jest.Mocked<typeof validationService>;
const mockBedrockService = bedrockService as jest.Mocked<typeof bedrockService>;

describe('Narratives Handler - Additional Coverage Tests', () => {
  
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const createMockEvent = (
    httpMethod: string,
    path: string,
    pathParameters?: Record<string, string>,
    body?: string,
    queryStringParameters?: Record<string, string>
  ): APIGatewayProxyEvent => ({
    httpMethod,
    path,
    pathParameters: pathParameters || null,
    body: body || null,
    queryStringParameters: queryStringParameters || null,
    headers: {},
    multiValueHeaders: {},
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
    cvpId: 'cvp-1',
    businessPlanId: undefined,
    solutionMatrixId: undefined,
    prompt: 'Test prompt'
  };

  describe('GET /narratives/{id}/{version} - Version specific retrieval', () => {
    it('should retrieve specific version of narrative', async () => {
      const event = createMockEvent('GET', '/narratives/narrative-1/2', { id: 'narrative-1', version: '2' });
      
      mockNarrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);
      mockNarrativeStorageService.getNarrativeVersions.mockResolvedValue([mockNarrative]);
      mockNarrativeTitleService.generateDisplayTitleFromNarrative.mockResolvedValue('Test Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(mockNarrativeStorageService.getNarrative).toHaveBeenCalledWith('narrative-1', 2);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narrative.id).toBe('narrative-1');
    });

    it('should handle invalid version parameter', async () => {
      const event = createMockEvent('GET', '/narratives/narrative-1/invalid', { id: 'narrative-1', version: 'invalid' });
      
      mockNarrativeStorageService.getNarrative.mockResolvedValue(null);
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(404);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Narrative non trouvé');
    });

    it('should handle storage service error for version retrieval', async () => {
      const event = createMockEvent('GET', '/narratives/narrative-1/2', { id: 'narrative-1', version: '2' });
      
      mockNarrativeStorageService.getNarrative.mockRejectedValue(new Error('Storage error'));
      
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '❌ ERREUR - Échec de la récupération du narrative:', 
        expect.any(Error)
      );
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('POST /narratives/generate - Advanced scenarios', () => {
    it('should handle business plan generation with existing context', async () => {
      const requestBody = {
        businessPlanId: 'bp-1',
        userId: 'test-user',
        language: 'en'
      };
      const event = createMockEvent('POST', '/narratives/generate', {}, JSON.stringify(requestBody));
      
      // Mock existing narratives for context
      const existingNarrative = { ...mockNarrative, businessPlanId: 'bp-1', content: 'Existing content' };
      mockNarrativeStorageService.getNarrativesByBusinessPlan.mockResolvedValue([existingNarrative]);
      
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({ 
        id: 'bp-1',
        name: 'Test Business Plan',
        description: 'Test description'
      });
      mockNarrativeGenerationService.generateNarrative.mockResolvedValue({
        id: 'new-narrative-id',
        content: 'Generated content',
        version: 2,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
      });
      mockNarrativeStorageService.storeNarrative.mockResolvedValue({
        id: 'bp-narrative-1',
        version: 2,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        content: 'Generated content',
        createdBy: 'test-user',
        isGenerated: true
      });
      mockNarrativeTitleService.generateDisplayTitleFromNarrative.mockResolvedValue('Test Business Plan Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(201);
      expect(mockNarrativeGenerationService.generateNarrative).toHaveBeenCalledWith('business-plan', 'bp-1', 'test-user', 'en');
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.sourceType).toBe('business-plan');
    });

    it('should handle solution matrix generation', async () => {
      const requestBody = {
        solutionMatrixId: 'sm-1',
        userId: 'test-user',
        modelId: 'claude-3-haiku'
      };
      const event = createMockEvent('POST', '/narratives/generate', {}, JSON.stringify(requestBody));
      
      mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([]);
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({ 
        id: 'sm-1',
        name: 'Test Solution Matrix',
        description: 'Test matrix',
        data: {
          verticalHeaders: ['V1', 'V2'],
          horizontalHeaders: ['H1', 'H2'],
          voting: { verticalVotes: [1, 2], horizontalVotes: [3, 4] }
        }
      });
      mockNarrativeGenerationService.generateNarrative.mockResolvedValue({
        id: 'new-narrative-id',
        content: 'Generated matrix narrative',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
      });
      mockNarrativeStorageService.storeNarrative.mockResolvedValue({
        id: 'sm-narrative-1',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        content: 'Generated matrix narrative',
        createdBy: 'test-user',
        isGenerated: true
      });
      mockNarrativeTitleService.generateDisplayTitleFromNarrative.mockResolvedValue('Test Solution Matrix Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(201);
      expect(mockNarrativeGenerationService.generateNarrative).toHaveBeenCalledWith('solution-matrix', 'sm-1', 'test-user', 'fr');
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.sourceType).toBe('solution-matrix');
    });

    it('should handle storage error during narrative generation', async () => {
      const requestBody = {
        cvpId: 'cvp-1',
        userId: 'test-user'
      };
      const event = createMockEvent('POST', '/narratives/generate', {}, JSON.stringify(requestBody));
      
      mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([]);
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({ 
        id: 'cvp-1',
        name: 'Test CVP',
        description: 'Test CVP'
      });
      mockNarrativeGenerationService.generateNarrative.mockResolvedValue({
        id: 'new-narrative-id',
        content: 'Generated content',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
      });
      mockNarrativeStorageService.storeNarrative.mockRejectedValue(new Error('Storage failed'));
      mockNarrativeTitleService.generateDisplayTitleFromNarrative.mockResolvedValue('Test CVP Title');
      
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(201);
      expect(consoleWarnSpy).toHaveBeenCalledWith('⚠️ Erreur lors du stockage, narrative généré mais non persisté:', expect.any(Error));
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      
      consoleWarnSpy.mockRestore();
    });

    it('should handle title service error during generation', async () => {
      const requestBody = {
        cvpId: 'cvp-1',
        userId: 'test-user'
      };
      const event = createMockEvent('POST', '/narratives/generate', {}, JSON.stringify(requestBody));
      
      mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([]);
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({ 
        id: 'cvp-1',
        name: 'Test CVP',
        description: 'Test CVP'
      });
      mockNarrativeGenerationService.generateNarrative.mockResolvedValue({
        id: 'new-narrative-id',
        content: 'Generated content',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
      });
      mockNarrativeStorageService.storeNarrative.mockResolvedValue({
        id: 'cvp-narrative-1',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        content: 'Generated content',
        createdBy: 'test-user',
        isGenerated: true
      });
      mockNarrativeTitleService.generateDisplayTitleFromNarrative.mockRejectedValue(new Error('Title service error'));
      mockNarrativeTitleService.generateDisplayTitle.mockRejectedValue(new Error('Direct title service error'));
      
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(201);
      expect(consoleWarnSpy).toHaveBeenCalledWith('⚠️ Impossible de récupérer le titre avec le service direct:', expect.any(Error));
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.sourceName).toBeNull();
      
      consoleWarnSpy.mockRestore();
    });
  });

  describe('PUT /narratives/{id} - Update scenarios', () => {
    it('should handle update with title service fallback', async () => {
      const requestBody = {
        content: 'Updated content',
        userId: 'test-user'
      };
      const event = createMockEvent('PUT', '/narratives/narrative-1', { id: 'narrative-1' }, JSON.stringify(requestBody));
      
      const updatedNarrative = {
        ...mockNarrative,
        content: 'Updated content',
        businessPlanId: 'bp-1'
      };
      
      mockNarrativeStorageService.updateNarrative.mockResolvedValue(updatedNarrative);
      mockNarrativeStorageService.getNarrativeVersions.mockResolvedValue([updatedNarrative]);
      mockNarrativeTitleService.generateDisplayTitleFromNarrative.mockRejectedValue(new Error('Title service error'));
      mockNarrativeTitleService.generateDisplayTitle.mockResolvedValue('Fallback Business Plan Title');
      
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(mockNarrativeTitleService.generateDisplayTitle).toHaveBeenCalledWith(SourceType.BUSINESS_PLAN, 'bp-1');
      expect(consoleWarnSpy).toHaveBeenCalledWith('⚠️ Impossible de récupérer le titre après mise à jour:', expect.any(Error));
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.sourceName).toBe('Fallback Business Plan Title');
      
      consoleWarnSpy.mockRestore();
    });

    it('should handle update with solution matrix narrative', async () => {
      const requestBody = {
        content: 'Updated matrix content',
        userId: 'test-user'
      };
      const event = createMockEvent('PUT', '/narratives/narrative-1', { id: 'narrative-1' }, JSON.stringify(requestBody));
      
      const updatedNarrative = {
        ...mockNarrative,
        content: 'Updated matrix content',
        cvpId: undefined,
        solutionMatrixId: 'sm-1'
      };
      
      mockNarrativeStorageService.updateNarrative.mockResolvedValue(updatedNarrative);
      mockNarrativeStorageService.getNarrativeVersions.mockResolvedValue([updatedNarrative]);
      mockNarrativeTitleService.generateDisplayTitleFromNarrative.mockRejectedValue(new Error('Title service error'));
      mockNarrativeTitleService.generateDisplayTitle.mockResolvedValue('Solution Matrix Title');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(mockNarrativeTitleService.generateDisplayTitle).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, 'sm-1');
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.sourceType).toBe('solution-matrix');
    });

    it('should handle update with complete title service failure', async () => {
      const requestBody = {
        content: 'Updated content',
        userId: 'test-user'
      };
      const event = createMockEvent('PUT', '/narratives/narrative-1', { id: 'narrative-1' }, JSON.stringify(requestBody));
      
      const updatedNarrative = {
        ...mockNarrative,
        content: 'Updated content'
      };
      
      mockNarrativeStorageService.updateNarrative.mockResolvedValue(updatedNarrative);
      mockNarrativeStorageService.getNarrativeVersions.mockResolvedValue([updatedNarrative]);
      mockNarrativeTitleService.generateDisplayTitleFromNarrative.mockRejectedValue(new Error('Title service error'));
      mockNarrativeTitleService.generateDisplayTitle.mockRejectedValue(new Error('Direct title service error'));
      
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(consoleWarnSpy).toHaveBeenCalledTimes(2);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.sourceName).toBeNull();
      
      consoleWarnSpy.mockRestore();
    });
  });

  describe('DELETE /narratives/{id} - Error handling', () => {
    it('should handle delete service error', async () => {
      const event = createMockEvent('DELETE', '/narratives/narrative-1', { id: 'narrative-1' });
      
      mockNarrativeStorageService.deleteNarrative.mockRejectedValue(new Error('Delete failed'));
      
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '❌ ERREUR - Échec de la suppression du narrative:', 
        expect.any(Error)
      );
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur lors de la suppression du narrative');
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('GET /narratives/prompt - Error scenarios', () => {
    it('should handle prompt retrieval service error', async () => {
      const event = createMockEvent('GET', '/narratives/prompt');
      event.queryStringParameters = { narrativeId: 'narrative-1' };
      
      mockNarrativeStorageService.getNarrative.mockRejectedValue(new Error('Service error'));
      
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '❌ ERREUR - Échec de la récupération du prompt:', 
        expect.any(Error)
      );
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur lors de la récupération du prompt');
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('Unhandled errors', () => {
    it('should handle unexpected errors in main try-catch', async () => {
      const event = createMockEvent('GET', '/narratives/cvp/test-id', { cvpId: 'test-id' });
      
      // Mock a service to throw an unexpected error
      mockNarrativeStorageService.getNarrativesByCvp.mockImplementation(() => {
        throw new Error('Unexpected error');
      });
      
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Erreur non gérée dans le handler hybride:', 
        expect.any(Error)
      );
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur interne du serveur');
      
      consoleErrorSpy.mockRestore();
    });

    it('should handle non-Error objects in main catch', async () => {
      const event = createMockEvent('GET', '/narratives/cvp/test-id', { cvpId: 'test-id' });
      
      // Mock a service to throw a non-Error object
      mockNarrativeStorageService.getNarrativesByCvp.mockImplementation(() => {
        throw 'String error';
      });
      
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Erreur non gérée dans le handler hybride:', 
        'String error'
      );
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur interne du serveur');
      expect(body.message).toBe('String error');
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('Solution Matrix error handling', () => {
    it('should handle solution matrix storage error', async () => {
      const event = createMockEvent('GET', '/narratives/solution-matrix/test-sm-id', { solutionMatrixId: 'test-sm-id' });
      
      mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockRejectedValue(new Error('Storage error'));
      
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(500);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Erreur lors de la récupération des narratives pour la Solution Matrix:', 
        expect.any(Error)
      );
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur serveur lors de la récupération des narratives');
      
      consoleErrorSpy.mockRestore();
    });

    it('should handle solution matrix title service error', async () => {
      const event = createMockEvent('GET', '/narratives/solution-matrix/test-sm-id', { solutionMatrixId: 'test-sm-id' });
      
      mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([mockNarrative]);
      mockNarrativeTitleService.generateDisplayTitle.mockRejectedValue(new Error('Title service error'));
      
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(consoleWarnSpy).toHaveBeenCalledWith('⚠️ Impossible de récupérer le titre de la Solution Matrix:', expect.any(Error));
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.sourceName).toBeNull();
      
      consoleWarnSpy.mockRestore();
    });
  });

  describe('Context retrieval for generation', () => {
    it('should handle context retrieval error gracefully', async () => {
      const requestBody = {
        cvpId: 'cvp-1',
        userId: 'test-user'
      };
      const event = createMockEvent('POST', '/narratives/generate', {}, JSON.stringify(requestBody));
      
      // Mock context retrieval to fail
      mockNarrativeStorageService.getNarrativesByCvp.mockRejectedValueOnce(new Error('Context retrieval failed'));
      
      // But allow the second call for version determination to succeed
      mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValueOnce([]);
      
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({ 
        id: 'cvp-1',
        name: 'Test CVP',
        description: 'Test CVP'
      });
      mockNarrativeGenerationService.generateNarrative.mockResolvedValue({
        id: 'new-narrative-id',
        content: 'Generated content',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
      });
      mockNarrativeStorageService.storeNarrative.mockResolvedValue({
        id: 'cvp-narrative-1',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        content: 'Generated content',
        createdBy: 'test-user',
        isGenerated: true
      });
      mockNarrativeTitleService.generateDisplayTitleFromNarrative.mockResolvedValue('Test CVP Title');
      
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation();
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(201);
      expect(consoleWarnSpy).toHaveBeenCalledWith('⚠️ Impossible de récupérer le contexte existant:', expect.any(Error));
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      
      consoleWarnSpy.mockRestore();
    });
  });
});
