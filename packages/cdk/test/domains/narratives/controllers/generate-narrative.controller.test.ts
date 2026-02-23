import { describe, it, expect, vi, beforeEach } from 'vitest';
import { APIGatewayProxyEvent } from 'aws-lambda';
import { GenerateNarrativeController } from '../../../../src/domains/narratives/controllers/generate-narrative.controller';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock des services
vi.mock('../../../../src/domains/narratives/services/narrative-storage.service', () => ({
  narrativeStorageService: {
    getNarrativesByCvp: vi.fn(),
    getNarrativesByBusinessPlan: vi.fn(),
    getNarrativesBySolutionMatrix: vi.fn(),
    storeNarrative: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/narrative-generation.service', () => ({
  narrativeGenerationService: {
    generateNarrative: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/validation.service', () => ({
  validationService: {
    validateSourceData: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/narrative-title.service', () => ({
  NarrativeTitleService: {
    generateDisplayTitle: vi.fn(),
    generateDisplayTitleFromNarrative: vi.fn()
  }
}));

describe('GenerateNarrativeController', () => {
  const mockEvent = (body: any): APIGatewayProxyEvent => ({
    body: JSON.stringify(body),
    headers: {},
    multiValueHeaders: {},
    httpMethod: 'POST',
    isBase64Encoded: false,
    path: '/narratives/generate',
    pathParameters: null,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    stageVariables: null,
    requestContext: {} as any,
    resource: ''
  });

  const mockNarrative = {
    id: 'narrative-123',
    version: 1,
    content: 'Generated narrative content',
    prompt: 'Test prompt',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'test-user',
    isGenerated: true,
    cvpId: 'cvp-123',
    sourceType: SourceType.CVP
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('generate', () => {
    describe('CVP narratives', () => {
      it('should generate narrative for CVP successfully', async () => {
        const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
        const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
        const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
        const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
        const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

        const requestBody = {
          cvpId: 'cvp-123',
          userId: 'test-user',
          language: 'fr'
        };

        vi.mocked(validationService.validateSourceData).mockResolvedValue({
          isValid: true,
          errorMessage: ''
        });

        vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
          id: 'cvp-123',
          name: 'Test CVP',
          data: {}
        });

        vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue(mockNarrative);
        vi.mocked(narrativeStorageService.getNarrativesByCvp).mockResolvedValue([]);
        vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue(mockNarrative);
        vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

        const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

        expect(result.statusCode).toBe(201);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data.narrative).toBeDefined();
        expect(body.data.sourceType).toBe('cvp');
        expect(body.data.sourceName).toBe('Plan de mise sur marché - Test CVP');
      });

      it('should use existing narrative as context if available', async () => {
        const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
        const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
        const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
        const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
        const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

        const existingNarrative = {
          ...mockNarrative,
          version: 1,
          content: 'Existing content'
        };

        const requestBody = {
          cvpId: 'cvp-123',
          userId: 'test-user'
        };

        vi.mocked(validationService.validateSourceData).mockResolvedValue({
          isValid: true,
          errorMessage: ''
        });

        vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
          id: 'cvp-123',
          name: 'Test CVP',
          data: {}
        });

        vi.mocked(narrativeStorageService.getNarrativesByCvp)
          .mockResolvedValueOnce([existingNarrative])
          .mockResolvedValueOnce([existingNarrative]);

        vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue({
          ...mockNarrative,
          version: 2
        });

        vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue({
          ...mockNarrative,
          version: 2
        });

        vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

        const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

        expect(result.statusCode).toBe(201);
        const body = JSON.parse(result.body);
        expect(body.data.narrative.version).toBe(2);
      });
    });

    describe('Solution Matrix narratives', () => {
      it('should generate narrative for Solution Matrix successfully', async () => {
        const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
        const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
        const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
        const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
        const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

        const requestBody = {
          solutionMatrixId: 'sm-123',
          userId: 'test-user',
          language: 'fr'
        };

        vi.mocked(validationService.validateSourceData).mockResolvedValue({
          isValid: true,
          errorMessage: ''
        });

        vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
          id: 'sm-123',
          name: 'Test Matrix',
          data: {
            verticalHeaders: ['Header 1'],
            horizontalHeaders: ['Header 2'],
            voting: { 'Header 1-Header 2': 5 }
          }
        });

        const smNarrative = {
          ...mockNarrative,
          solutionMatrixId: 'sm-123',
          sourceType: SourceType.SOLUTION_MATRIX
        };

        vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue(smNarrative);
        vi.mocked(narrativeStorageService.getNarrativesBySolutionMatrix).mockResolvedValue([]);
        vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue(smNarrative);
        vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Matrice de solutions - Test Matrix');

        const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

        expect(result.statusCode).toBe(201);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data.sourceType).toBe('solution-matrix');
      });

      it('should return 400 when matrix has no voting data', async () => {
        const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
        const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');

        const requestBody = {
          solutionMatrixId: 'sm-123',
          userId: 'test-user'
        };

        vi.mocked(validationService.validateSourceData).mockResolvedValue({
          isValid: true,
          errorMessage: ''
        });

        vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
          id: 'sm-123',
          name: 'Test Matrix',
          data: {
            verticalHeaders: ['Header 1'],
            horizontalHeaders: ['Header 2']
            // No voting data
          }
        });

        const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

        expect(result.statusCode).toBe(400);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Matrice insuffisante');
        expect(body.message).toContain('priorisation');
      });
    });

    describe('validation errors', () => {
      it('should return 500 when validation fails', async () => {
        const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');

        const requestBody = {
          cvpId: 'cvp-123',
          userId: 'test-user'
        };

        vi.mocked(validationService.validateSourceData).mockResolvedValue({
          isValid: false,
          errorMessage: 'CVP not found'
        });

        const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

        expect(result.statusCode).toBe(500);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.message).toContain('Validation échouée');
      });
    });

    describe('storage errors', () => {
      it('should continue when storage fails but narrative is generated', async () => {
        const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
        const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
        const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
        const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
        const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

        const requestBody = {
          cvpId: 'cvp-123',
          userId: 'test-user'
        };

        vi.mocked(validationService.validateSourceData).mockResolvedValue({
          isValid: true,
          errorMessage: ''
        });

        vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
          id: 'cvp-123',
          name: 'Test CVP',
          data: {}
        });

        vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue(mockNarrative);
        vi.mocked(narrativeStorageService.getNarrativesByCvp).mockResolvedValue([]);
        vi.mocked(narrativeStorageService.storeNarrative).mockRejectedValue(new Error('Storage error'));
        vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

        const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

        expect(result.statusCode).toBe(201);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data.narrative).toBeDefined();
      });
    });

    describe('title generation', () => {
      it('should handle title generation errors gracefully', async () => {
        const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
        const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
        const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
        const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
        const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

        const requestBody = {
          cvpId: 'cvp-123',
          userId: 'test-user'
        };

        vi.mocked(validationService.validateSourceData).mockResolvedValue({
          isValid: true,
          errorMessage: ''
        });

        vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
          id: 'cvp-123',
          name: 'Test CVP',
          data: {}
        });

        vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue(mockNarrative);
        vi.mocked(narrativeStorageService.getNarrativesByCvp).mockResolvedValue([]);
        vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue(mockNarrative);
        vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockRejectedValue(new Error('Title error'));
        vi.mocked(NarrativeTitleService.generateDisplayTitle).mockRejectedValue(new Error('Title error'));

        const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

        expect(result.statusCode).toBe(201);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data.sourceName).toBeNull();
      });
    });

    describe('language support', () => {
      it('should use specified language for generation', async () => {
        const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
        const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
        const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
        const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
        const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

        const requestBody = {
          cvpId: 'cvp-123',
          userId: 'test-user',
          language: 'en'
        };

        vi.mocked(validationService.validateSourceData).mockResolvedValue({
          isValid: true,
          errorMessage: ''
        });

        vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
          id: 'cvp-123',
          name: 'Test CVP',
          data: {}
        });

        vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue(mockNarrative);
        vi.mocked(narrativeStorageService.getNarrativesByCvp).mockResolvedValue([]);
        vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue(mockNarrative);
        vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Go-to-Market Plan - Test CVP');

        await GenerateNarrativeController.generate(mockEvent(requestBody));

        expect(narrativeGenerationService.generateNarrative).toHaveBeenCalledWith(
          'cvp',
          'cvp-123',
          'test-user',
          'en'
        );
      });

      it('should default to French when language not specified', async () => {
        const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
        const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
        const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
        const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
        const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

        const requestBody = {
          cvpId: 'cvp-123',
          userId: 'test-user'
        };

        vi.mocked(validationService.validateSourceData).mockResolvedValue({
          isValid: true,
          errorMessage: ''
        });

        vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
          id: 'cvp-123',
          name: 'Test CVP',
          data: {}
        });

        vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue(mockNarrative);
        vi.mocked(narrativeStorageService.getNarrativesByCvp).mockResolvedValue([]);
        vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue(mockNarrative);
        vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

        await GenerateNarrativeController.generate(mockEvent(requestBody));

        expect(narrativeGenerationService.generateNarrative).toHaveBeenCalledWith(
          'cvp',
          'cvp-123',
          'test-user',
          'fr'
        );
      });
    });

    describe('error handling', () => {
      it('should return 500 when generation service fails', async () => {
        const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
        const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
        const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');

        const requestBody = {
          cvpId: 'cvp-123',
          userId: 'test-user'
        };

        vi.mocked(validationService.validateSourceData).mockResolvedValue({
          isValid: true,
          errorMessage: ''
        });

        vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
          id: 'cvp-123',
          name: 'Test CVP',
          data: {}
        });

        vi.mocked(narrativeGenerationService.generateNarrative).mockRejectedValue(new Error('Bedrock error'));

        const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

        expect(result.statusCode).toBe(500);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Erreur lors de la génération du narrative');
      });
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});
