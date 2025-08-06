import { handler } from '../../../../src/domains/narratives/hybrid-handler';
import { promptBuilderExtendedService } from '../../../../src/domains/narratives/services/prompt-builder-extended.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { bedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { narrativeStorageService } from '../../../../src/domains/narratives/services/narrative-storage.service';
import { APIGatewayProxyEvent } from 'aws-lambda';

// Mock des services
jest.mock('../../../../src/domains/narratives/services/prompt-builder-extended.service', () => ({
  promptBuilderExtendedService: {
    buildNarrativePrompt: jest.fn().mockReturnValue('Test prompt from centralized service')
  }
}));

jest.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: jest.fn().mockResolvedValue({
      id: 'test-123',
      name: 'Test Matrix',
      description: 'Test description',
      data: { status: 'active' },
      roadmap: { workstreams: [], milestones: [] }
    })
  }
}));

jest.mock('../../../../src/domains/narratives/services/bedrock.service', () => ({
  bedrockService: {
    generateText: jest.fn().mockResolvedValue('Generated narrative content'),
    isConfigured: jest.fn().mockReturnValue(true)
  }
}));

jest.mock('../../../../src/domains/narratives/services/narrative-storage.service', () => ({
  narrativeStorageService: {
    getNarrativesBySolutionMatrix: jest.fn().mockResolvedValue([]),
    saveNarrative: jest.fn().mockResolvedValue({
      id: 'narrative-123',
      version: 1,
      content: 'Generated narrative content',
      createdAt: new Date().toISOString(),
      createdBy: 'test-user',
      isGenerated: true
    })
  }
}));

describe('Hybrid Handler - Centralized Prompt Service Integration', () => {
  const mockPromptBuilderService = promptBuilderExtendedService as jest.Mocked<typeof promptBuilderExtendedService>;
  const mockSourceDataService = sourceDataService as jest.Mocked<typeof sourceDataService>;
  const mockBedrockService = bedrockService as jest.Mocked<typeof bedrockService>;
  const mockNarrativeStorageService = narrativeStorageService as jest.Mocked<typeof narrativeStorageService>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should use centralized prompt builder service for narrative generation', async () => {
    // Créer un événement API Gateway simulé pour la génération de narrative
    const event = {
      path: '/narratives/generate',
      httpMethod: 'POST',
      body: JSON.stringify({
        sourceType: 'solution-matrix',
        sourceId: 'matrix-123',
        userId: 'test-user',
        modelId: 'anthropic.claude-3-haiku-20240307-v1:0'
      }),
      headers: {
        'Content-Type': 'application/json'
      }
    } as unknown as APIGatewayProxyEvent;

    // Appeler le handler
    const result = await handler(event);

    // Vérifier que le service centralisé a été utilisé
    expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(
      'matrix-123',
      'solution-matrix'
    );
    
    expect(mockPromptBuilderService.buildNarrativePrompt).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'test-123',
        name: 'Test Matrix'
      }),
      'solution-matrix',
      'test-user'
    );

    // Vérifier que Bedrock a été appelé avec le prompt centralisé
    expect(mockBedrockService.generateText).toHaveBeenCalledWith(
      'Test prompt from centralized service',
      'anthropic.claude-3-haiku-20240307-v1:0'
    );

    // Vérifier le résultat
    expect(result.statusCode).toBe(201);
    
    const body = JSON.parse(result.body);
    expect(body.success).toBe(true);
    expect(body.data.narrative.content).toBe('Generated narrative content');
  });

  it('should handle CORS preflight requests', async () => {
    const event = {
      path: '/narratives/generate',
      httpMethod: 'OPTIONS'
    } as unknown as APIGatewayProxyEvent;

    const result = await handler(event);

    expect(result.statusCode).toBe(204);
    expect(result.headers).toEqual({
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
  });

  it('should return error when source data cannot be retrieved', async () => {
    // Configurer le mock pour lancer une erreur
    mockSourceDataService.getSourceData.mockRejectedValue(new Error('Source data not found'));

    const event = {
      path: '/narratives/generate',
      httpMethod: 'POST',
      body: JSON.stringify({
        sourceType: 'solution-matrix',
        sourceId: 'invalid-id',
        userId: 'test-user',
        modelId: 'anthropic.claude-3-haiku-20240307-v1:0'
      })
    } as unknown as APIGatewayProxyEvent;

    const result = await handler(event);

    expect(result.statusCode).toBe(500);
    
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toContain('Source data not found');
  });
});