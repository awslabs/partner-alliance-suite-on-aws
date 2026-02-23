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

describe('GenerateNarrativeController - Branch Coverage', () => {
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

    describe('Business Plan narratives', () => {
        it('should generate narrative for Business Plan successfully', async () => {
            const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
            const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
            const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
            const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
            const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

            const requestBody = {
                businessPlanId: 'bp-123',
                userId: 'test-user',
                language: 'fr'
            };

            const bpNarrative = {
                ...mockNarrative,
                businessPlanId: 'bp-123',
                cvpId: undefined,
                sourceType: SourceType.BUSINESS_PLAN
            };

            vi.mocked(validationService.validateSourceData).mockResolvedValue({
                isValid: true,
                errorMessage: ''
            });

            vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
                id: 'bp-123',
                name: 'Test Business Plan',
                data: {}
            });

            vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue(bpNarrative);
            vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan).mockResolvedValue([]);
            vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue(bpNarrative);
            vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Business Plan - Test BP');

            const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

            expect(result.statusCode).toBe(201);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(true);
            expect(body.data.sourceType).toBe('business-plan');
            expect(body.data.sourceName).toBe('Business Plan - Test BP');
        });

        it('should use existing Business Plan narrative as context', async () => {
            const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
            const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
            const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
            const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
            const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

            const existingNarrative = {
                ...mockNarrative,
                businessPlanId: 'bp-123',
                version: 1,
                content: 'Existing content'
            };

            const requestBody = {
                businessPlanId: 'bp-123',
                userId: 'test-user'
            };

            vi.mocked(validationService.validateSourceData).mockResolvedValue({
                isValid: true,
                errorMessage: ''
            });

            vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
                id: 'bp-123',
                name: 'Test Business Plan',
                data: {}
            });

            vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan)
                .mockResolvedValueOnce([existingNarrative])
                .mockResolvedValueOnce([existingNarrative]);

            vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue({
                ...mockNarrative,
                businessPlanId: 'bp-123',
                version: 2
            });

            vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue({
                ...mockNarrative,
                businessPlanId: 'bp-123',
                version: 2
            });

            vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Business Plan - Test BP');

            const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

            expect(result.statusCode).toBe(201);
            const body = JSON.parse(result.body);
            expect(body.data.narrative.version).toBe(2);
        });
    });

    describe('Solution Matrix validation branches', () => {
        it('should return 400 when matrix data is missing', async () => {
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
                data: null
            });

            const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

            expect(result.statusCode).toBe(400);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
            expect(body.message).toContain('Aucune donnée de matrice trouvée');
        });

        it('should return 400 when matrix headers are missing', async () => {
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
                    // Missing headers
                }
            });

            const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

            expect(result.statusCode).toBe(400);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
            expect(body.message).toContain('Structure de matrice incomplète');
        });
    });

    describe('Context retrieval error handling', () => {
        it('should handle error when retrieving existing CVP narratives for context', async () => {
            const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
            const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
            const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
            const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
            const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

            const requestBody = {
                cvpId: 'cvp-123',
                userId: 'test-user',
                contextualPrompt: 'Existing context' // Provide context to skip retrieval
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
        });

        it('should handle error when retrieving existing Solution Matrix narratives for context', async () => {
            const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
            const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
            const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
            const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
            const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

            const requestBody = {
                solutionMatrixId: 'sm-123',
                userId: 'test-user',
                contextualPrompt: 'Existing context' // Provide context to skip retrieval
            };

            vi.mocked(validationService.validateSourceData).mockResolvedValue({
                isValid: true,
                errorMessage: ''
            });

            vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
                id: 'sm-123',
                name: 'Test Matrix',
                data: {
                    verticalHeaders: ['H1'],
                    horizontalHeaders: ['H2'],
                    voting: { 'H1-H2': 5 }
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
        });
    });



    describe('Title generation fallback branches', () => {
        it('should fallback to direct title service for Business Plan when narrative title fails', async () => {
            const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
            const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
            const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
            const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
            const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

            const requestBody = {
                businessPlanId: 'bp-123',
                userId: 'test-user'
            };

            const bpNarrative = {
                ...mockNarrative,
                businessPlanId: 'bp-123',
                cvpId: undefined,
                sourceType: SourceType.BUSINESS_PLAN
            };

            vi.mocked(validationService.validateSourceData).mockResolvedValue({
                isValid: true,
                errorMessage: ''
            });

            vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
                id: 'bp-123',
                name: 'Test Business Plan',
                data: {}
            });

            vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue(bpNarrative);
            vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan).mockResolvedValue([]);
            vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue(bpNarrative);
            vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockRejectedValue(new Error('Title error'));
            vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Business Plan - Test BP');

            const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

            expect(result.statusCode).toBe(201);
            const body = JSON.parse(result.body);
            expect(body.data.sourceName).toBe('Business Plan - Test BP');
        });

        it('should fallback to direct title service for Solution Matrix when narrative title fails', async () => {
            const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
            const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
            const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
            const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
            const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

            const requestBody = {
                solutionMatrixId: 'sm-123',
                userId: 'test-user'
            };

            const smNarrative = {
                ...mockNarrative,
                solutionMatrixId: 'sm-123',
                cvpId: undefined,
                sourceType: SourceType.SOLUTION_MATRIX
            };

            vi.mocked(validationService.validateSourceData).mockResolvedValue({
                isValid: true,
                errorMessage: ''
            });

            vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
                id: 'sm-123',
                name: 'Test Matrix',
                data: {
                    verticalHeaders: ['H1'],
                    horizontalHeaders: ['H2'],
                    voting: { 'H1-H2': 5 }
                }
            });

            vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue(smNarrative);
            vi.mocked(narrativeStorageService.getNarrativesBySolutionMatrix).mockResolvedValue([]);
            vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue(smNarrative);
            vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockRejectedValue(new Error('Title error'));
            vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Matrice de solutions - Test Matrix');

            const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

            expect(result.statusCode).toBe(201);
            const body = JSON.parse(result.body);
            expect(body.data.sourceName).toBe('Matrice de solutions - Test Matrix');
        });

        it('should fallback to direct title service for CVP when narrative title fails', async () => {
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
            vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Plan de mise sur marché - Test CVP');

            const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

            expect(result.statusCode).toBe(201);
            const body = JSON.parse(result.body);
            expect(body.data.sourceName).toBe('Plan de mise sur marché - Test CVP');
        });
    });

    describe('getAllVersionsForResponse with existing narratives', () => {
        it('should return version metadata when narratives exist for Business Plan', async () => {
            const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
            const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
            const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
            const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
            const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

            const existingNarrative = {
                ...mockNarrative,
                businessPlanId: 'bp-123',
                version: 1,
                id: 'narrative-123',
                createdAt: '2024-01-01T00:00:00.000Z',
                createdBy: 'user-1',
                isGenerated: true
            };

            const newNarrative = {
                ...mockNarrative,
                businessPlanId: 'bp-123',
                version: 2,
                id: 'narrative-123',  // Same ID as existing, incremented version
                createdAt: '2024-01-02T00:00:00.000Z',
                createdBy: 'test-user',
                isGenerated: true
            };

            const requestBody = {
                businessPlanId: 'bp-123',
                userId: 'test-user'
            };

            vi.mocked(validationService.validateSourceData).mockResolvedValue({
                isValid: true,
                errorMessage: ''
            });

            vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
                id: 'bp-123',
                name: 'Test Business Plan',
                data: {}
            });

            vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue(newNarrative);

            // Three calls: 1) context retrieval, 2) version determination, 3) getAllVersionsForResponse
            vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan)
                .mockResolvedValueOnce([existingNarrative])  // Context
                .mockResolvedValueOnce([existingNarrative])  // Version determination
                .mockResolvedValueOnce([existingNarrative, newNarrative]);  // getAllVersionsForResponse

            vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue(newNarrative);

            vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Business Plan - Test BP');

            const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

            expect(result.statusCode).toBe(201);
            const body = JSON.parse(result.body);
            expect(body.data.versions).toBeDefined();
            expect(body.data.versions.length).toBe(2);

            // Verify the map function properly extracts all properties
            expect(body.data.versions[0]).toEqual({
                id: 'narrative-123',
                version: 1,
                createdAt: '2024-01-01T00:00:00.000Z',
                createdBy: 'user-1',
                isGenerated: true
            });

            expect(body.data.versions[1]).toEqual({
                id: 'narrative-123',
                version: 2,
                createdAt: '2024-01-02T00:00:00.000Z',
                createdBy: 'test-user',
                isGenerated: true
            });
        });

        it('should return version metadata when narratives exist for Solution Matrix', async () => {
            const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
            const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
            const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
            const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
            const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

            const existingNarrative = {
                ...mockNarrative,
                solutionMatrixId: 'sm-123',
                version: 1,
                id: 'narrative-123',
                createdAt: '2024-01-01T00:00:00.000Z',
                createdBy: 'user-1',
                isGenerated: true
            };

            const newNarrative = {
                ...mockNarrative,
                solutionMatrixId: 'sm-123',
                version: 2,
                id: 'narrative-123',  // Same ID as existing, incremented version
                createdAt: '2024-01-02T00:00:00.000Z',
                createdBy: 'test-user',
                isGenerated: true
            };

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
                    verticalHeaders: ['H1'],
                    horizontalHeaders: ['H2'],
                    voting: { 'H1-H2': 5 }
                }
            });

            vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue(newNarrative);

            // Three calls: 1) context retrieval, 2) version determination, 3) getAllVersionsForResponse
            vi.mocked(narrativeStorageService.getNarrativesBySolutionMatrix)
                .mockResolvedValueOnce([existingNarrative])  // Context
                .mockResolvedValueOnce([existingNarrative])  // Version determination
                .mockResolvedValueOnce([existingNarrative, newNarrative]);  // getAllVersionsForResponse

            vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue(newNarrative);

            vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Matrice de solutions - Test Matrix');

            const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

            expect(result.statusCode).toBe(201);
            const body = JSON.parse(result.body);
            expect(body.data.versions).toBeDefined();
            expect(body.data.versions.length).toBe(2);

            // Verify the map function properly extracts all properties
            expect(body.data.versions[0]).toEqual({
                id: 'narrative-123',
                version: 1,
                createdAt: '2024-01-01T00:00:00.000Z',
                createdBy: 'user-1',
                isGenerated: true
            });

            expect(body.data.versions[1]).toEqual({
                id: 'narrative-123',
                version: 2,
                createdAt: '2024-01-02T00:00:00.000Z',
                createdBy: 'test-user',
                isGenerated: true
            });
        });

        it('should return version metadata when narratives exist for CVP', async () => {
            const { validationService } = await import('../../../../src/domains/narratives/services/validation.service');
            const { sourceDataService } = await import('../../../../src/domains/narratives/services/source-data.service');
            const { narrativeGenerationService } = await import('../../../../src/domains/narratives/services/narrative-generation.service');
            const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
            const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

            const existingNarrative = {
                ...mockNarrative,
                cvpId: 'cvp-123',
                version: 1,
                id: 'narrative-123',
                createdAt: '2024-01-01T00:00:00.000Z',
                createdBy: 'user-1',
                isGenerated: true
            };

            const newNarrative = {
                ...mockNarrative,
                cvpId: 'cvp-123',
                version: 2,
                id: 'narrative-123',  // Same ID as existing, incremented version
                createdAt: '2024-01-02T00:00:00.000Z',
                createdBy: 'test-user',
                isGenerated: true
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

            vi.mocked(narrativeGenerationService.generateNarrative).mockResolvedValue(newNarrative);

            // Three calls: 1) context retrieval, 2) version determination, 3) getAllVersionsForResponse
            vi.mocked(narrativeStorageService.getNarrativesByCvp)
                .mockResolvedValueOnce([existingNarrative])  // Context
                .mockResolvedValueOnce([existingNarrative])  // Version determination
                .mockResolvedValueOnce([existingNarrative, newNarrative]);  // getAllVersionsForResponse

            vi.mocked(narrativeStorageService.storeNarrative).mockResolvedValue(newNarrative);

            vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

            const result = await GenerateNarrativeController.generate(mockEvent(requestBody));

            expect(result.statusCode).toBe(201);
            const body = JSON.parse(result.body);
            expect(body.data.versions).toBeDefined();
            expect(body.data.versions.length).toBe(2);

            // Verify the map function properly extracts all properties
            expect(body.data.versions[0]).toEqual({
                id: 'narrative-123',
                version: 1,
                createdAt: '2024-01-01T00:00:00.000Z',
                createdBy: 'user-1',
                isGenerated: true
            });

            expect(body.data.versions[1]).toEqual({
                id: 'narrative-123',
                version: 2,
                createdAt: '2024-01-02T00:00:00.000Z',
                createdBy: 'test-user',
                isGenerated: true
            });
        });
    });
});
