import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { handler } from '../../../src/domains/narratives/handler';

// Mock des services
jest.mock('../../../src/domains/narratives/services/narrative-storage.service', () => ({
    narrativeStorageService: {
        getNarrativesBySolutionMatrix: jest.fn(),
        getNarrativesByCvp: jest.fn(),
        getNarrative: jest.fn(),
        getNarrativeVersions: jest.fn(),
        updateNarrative: jest.fn(),
        deleteNarrative: jest.fn(),
        storeNarrative: jest.fn()
    }
}));

jest.mock('../../../src/domains/narratives/services/narrative-generation.service', () => ({
    narrativeGenerationService: { 
        generateNarrative: jest.fn(),
        getLastPrompt: jest.fn()
    }
}));

jest.mock('../../../src/domains/narratives/services/source-data.service', () => ({
    sourceDataService: { getSourceData: jest.fn() }
}));

jest.mock('../../../src/domains/narratives/services/validation.service', () => ({
    validationService: { validateSourceData: jest.fn() }
}));

jest.mock('../../../src/domains/narratives/services/bedrock.service', () => ({
    bedrockService: { 
        generateText: jest.fn(),
        getLastPrompt: jest.fn(),
        getAvailableModels: jest.fn()
    }
}));

jest.mock('crypto', () => ({
    randomUUID: jest.fn(() => 'mock-uuid-123')
}));

describe('Narratives Handler - Extended Tests', () => {
    // Get the mocked services
    const mockNarrativeStorageService = require('../../../src/domains/narratives/services/narrative-storage.service').narrativeStorageService;
    const mockNarrativeGenerationService = require('../../../src/domains/narratives/services/narrative-generation.service').narrativeGenerationService;
    const mockSourceDataService = require('../../../src/domains/narratives/services/source-data.service').sourceDataService;
    const mockValidationService = require('../../../src/domains/narratives/services/validation.service').validationService;
    const mockBedrockService = require('../../../src/domains/narratives/services/bedrock.service').bedrockService;

    const createEvent = (
        httpMethod: string,
        path: string,
        pathParameters: Record<string, string> = {},
        body: string | null = null,
        queryStringParameters: Record<string, string> | null = null
    ): APIGatewayProxyEvent => ({
        httpMethod,
        path,
        pathParameters,
        body,
        queryStringParameters,
        headers: {},
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        isBase64Encoded: false,
        stageVariables: null,
        resource: path,
        requestContext: {
            requestId: 'test-request-id',
            httpMethod,
            path,
            resourcePath: path,
            stage: 'test',
            accountId: '123456789012',
            apiId: 'test-api-id',
            protocol: 'HTTP/1.1',
            requestTime: '01/Jan/2024:00:00:00 +0000',
            requestTimeEpoch: 1704067200,
            resourceId: 'test-resource-id',
            identity: {
                sourceIp: '127.0.0.1',
                userAgent: 'test-agent',
            } as any,
            authorizer: null,
        },
    } as APIGatewayProxyEvent);

    beforeEach(() => {
        jest.clearAllMocks();
        process.env.NODE_ENV = 'test';
    });

    afterEach(() => {
        // Clean up any timers that might be left running
        jest.clearAllTimers();
        jest.useRealTimers();
        
        // Reset all mocks to their original state
        jest.resetAllMocks();
    });

    afterAll(() => {
        // Final cleanup
        jest.restoreAllMocks();
        jest.clearAllTimers();
        jest.useRealTimers();
    });

    describe('POST /narratives/generate', () => {
        const mockSourceData = {
            id: 'matrix-123',
            name: 'Test Solution Matrix',
            description: 'Test matrix for comprehensive testing',
            data: {
                verticalHeaders: ['Healthcare', 'Finance'],
                horizontalHeaders: ['Migration', 'Analytics'],
                cells: {
                    '0-0': 'Healthcare migration solutions',
                    '0-1': 'Healthcare analytics solutions'
                }
            },
            roadmap: {
                workstreams: [
                    {
                        name: 'Migration Workstream',
                        description: 'Cloud migration activities',
                        activities: [
                            { name: 'Assessment', startDate: '2024-01-01', endDate: '2024-02-01' }
                        ]
                    }
                ],
                milestones: [
                    { name: 'Go-Live', targetDate: '2024-06-01', description: 'Production deployment' }
                ]
            }
        };

        it('should generate narrative successfully with solution matrix', async () => {
            mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
            mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
            mockBedrockService.generateText.mockResolvedValue('Generated narrative content');
            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([]);
            mockNarrativeStorageService.storeNarrative.mockResolvedValue({
                id: 'mock-uuid-123',
                version: 1,
                createdAt: '2024-01-01T00:00:00.000Z',
                updatedAt: '2024-01-01T00:00:00.000Z'
            });

            const requestBody = {
                solutionMatrixId: 'matrix-123',
                userId: 'test-user',
                modelId: 'claude-3-sonnet'
            };

            const event = createEvent('POST', '/narratives/generate', {}, JSON.stringify(requestBody));
            const response = await handler(event);

            expect(response.statusCode).toBe(201);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.data.narrative.content).toBe('Generated narrative content');
            expect(body.data.sourceType).toBe('solution-matrix');
            expect(mockBedrockService.generateText).toHaveBeenCalled();
            expect(mockNarrativeStorageService.storeNarrative).toHaveBeenCalled();
        });

        it('should generate narrative successfully with CVP', async () => {
            const cvpSourceData = {
                id: 'cvp-123',
                name: 'Test CVP',
                data: {
                    problem: 'Customer problem',
                    solution: 'AWS solution',
                    benefits: 'Key benefits'
                }
            };

            mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
            mockSourceDataService.getSourceData.mockResolvedValue(cvpSourceData);
            mockBedrockService.generateText.mockResolvedValue('Generated CVP narrative');
            mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([]);
            mockNarrativeStorageService.storeNarrative.mockResolvedValue({
                id: 'mock-uuid-123',
                version: 1,
                createdAt: '2024-01-01T00:00:00.000Z',
                updatedAt: '2024-01-01T00:00:00.000Z'
            });

            const requestBody = {
                cvpId: 'cvp-123',
                userId: 'test-user',
                modelId: 'claude-3-haiku'
            };

            const event = createEvent('POST', '/narratives/generate', {}, JSON.stringify(requestBody));
            const response = await handler(event);

            expect(response.statusCode).toBe(201);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.data.narrative.content).toBe('Generated CVP narrative');
            expect(body.data.sourceType).toBe('cvp');
        });

        it('should handle validation failure', async () => {
            mockValidationService.validateSourceData.mockResolvedValue({ 
                isValid: false, 
                errorMessage: 'Invalid source data' 
            });

            const requestBody = {
                solutionMatrixId: 'invalid-matrix',
                userId: 'test-user'
            };

            const event = createEvent('POST', '/narratives/generate', {}, JSON.stringify(requestBody));
            const response = await handler(event);

            expect(response.statusCode).toBe(500);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Erreur lors de la génération du narrative');
            expect(body.message).toContain('Validation échouée');
        });

        it('should handle Bedrock generation errors', async () => {
            mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
            mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
            mockBedrockService.generateText.mockRejectedValue(new Error('Bedrock service unavailable'));

            const requestBody = {
                solutionMatrixId: 'matrix-123',
                userId: 'test-user'
            };

            const event = createEvent('POST', '/narratives/generate', {}, JSON.stringify(requestBody));
            const response = await handler(event);

            expect(response.statusCode).toBe(500);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Erreur lors de la génération du narrative');
            expect(body.message).toContain('Bedrock service unavailable');
        });

        it('should handle existing narratives and increment version', async () => {
            const existingNarratives = [
                { id: 'existing-id', version: 2 },
                { id: 'existing-id', version: 1 }
            ];

            mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
            mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
            mockBedrockService.generateText.mockResolvedValue('New version content');
            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue(existingNarratives);
            mockNarrativeStorageService.storeNarrative.mockResolvedValue({
                id: 'existing-id',
                version: 3,
                createdAt: '2024-01-01T00:00:00.000Z',
                updatedAt: '2024-01-01T00:00:00.000Z'
            });

            const requestBody = {
                solutionMatrixId: 'matrix-123',
                userId: 'test-user'
            };

            const event = createEvent('POST', '/narratives/generate', {}, JSON.stringify(requestBody));
            const response = await handler(event);

            expect(response.statusCode).toBe(201);
            const body = JSON.parse(response.body);
            expect(body.data.narrative.version).toBe(3);
            expect(body.data.narrative.id).toBe('existing-id');
        });

        it('should use contextual prompt when provided', async () => {
            mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
            mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
            mockBedrockService.generateText.mockResolvedValue('Contextual narrative');
            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([]);
            mockNarrativeStorageService.storeNarrative.mockResolvedValue({
                id: 'mock-uuid-123',
                version: 1,
                createdAt: '2024-01-01T00:00:00.000Z',
                updatedAt: '2024-01-01T00:00:00.000Z'
            });

            const requestBody = {
                solutionMatrixId: 'matrix-123',
                userId: 'test-user',
                contextualPrompt: 'Previous narrative content for context'
            };

            const event = createEvent('POST', '/narratives/generate', {}, JSON.stringify(requestBody));
            const response = await handler(event);

            expect(response.statusCode).toBe(201);
            expect(mockBedrockService.generateText).toHaveBeenCalled();
        });

        it('should handle storage errors gracefully', async () => {
            mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
            mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
            mockBedrockService.generateText.mockResolvedValue('Generated content');
            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([]);
            mockNarrativeStorageService.storeNarrative.mockRejectedValue(new Error('Storage error'));

            const requestBody = {
                solutionMatrixId: 'matrix-123',
                userId: 'test-user'
            };

            const event = createEvent('POST', '/narratives/generate', {}, JSON.stringify(requestBody));
            const response = await handler(event);

            expect(response.statusCode).toBe(201);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.data.narrative.content).toBe('Generated content');
        });
    });

    describe('PUT /narratives/{id}', () => {
        it('should update narrative successfully', async () => {
            const updatedNarrative = {
                id: 'narrative-123',
                version: 2,
                content: 'Updated content',
                createdAt: '2024-01-01T00:00:00.000Z',
                updatedAt: '2024-01-02T00:00:00.000Z',
                createdBy: 'test-user',
                isGenerated: false,
                solutionMatrixId: 'matrix-123'
            };

            const allVersions = [
                { id: 'narrative-123', version: 2, createdAt: '2024-01-02T00:00:00.000Z', createdBy: 'test-user', isGenerated: false },
                { id: 'narrative-123', version: 1, createdAt: '2024-01-01T00:00:00.000Z', createdBy: 'system', isGenerated: true }
            ];

            mockNarrativeStorageService.updateNarrative.mockResolvedValue(updatedNarrative);
            mockNarrativeStorageService.getNarrativeVersions.mockResolvedValue(allVersions);

            const requestBody = {
                content: 'Updated content',
                userId: 'test-user'
            };

            const event = createEvent('PUT', '/narratives/narrative-123', { id: 'narrative-123' }, JSON.stringify(requestBody));
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.data.narrative.content).toBe('Updated content');
            expect(body.data.narrative.version).toBe(2);
            expect(body.data.versions).toHaveLength(2);
            expect(body.data.sourceType).toBe('solution-matrix');
        });

        it('should handle update errors in production mode', async () => {
            process.env.NODE_ENV = 'production';
            mockNarrativeStorageService.updateNarrative.mockRejectedValue(new Error('Update failed'));

            const requestBody = {
                content: 'Updated content',
                userId: 'test-user'
            };

            const event = createEvent('PUT', '/narratives/narrative-123', { id: 'narrative-123' }, JSON.stringify(requestBody));
            const response = await handler(event);

            expect(response.statusCode).toBe(500);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Erreur lors de la mise à jour du narrative');
        });

        it('should use fallback in test mode for update errors', async () => {
            process.env.NODE_ENV = 'test';
            mockNarrativeStorageService.updateNarrative.mockRejectedValue(new Error('Update failed'));

            const requestBody = {
                content: 'Updated content',
                userId: 'test-user'
            };

            const event = createEvent('PUT', '/narratives/narrative-123', { id: 'narrative-123' }, JSON.stringify(requestBody));
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.data.narrative.content).toBe('Updated content');
            expect(body.data.narrative.version).toBe(2);
            expect(body.data.versions).toHaveLength(2);
        });

        it('should determine sourceType correctly for CVP in fallback', async () => {
            process.env.NODE_ENV = 'test';
            mockNarrativeStorageService.updateNarrative.mockRejectedValue(new Error('Update failed'));

            const requestBody = {
                content: 'Updated CVP content',
                userId: 'test-user'
            };

            const event = createEvent('PUT', '/narratives/cvp-123', { id: 'cvp-123' }, JSON.stringify(requestBody));
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.data.sourceType).toBe('cvp');
        });
    });

    describe('DELETE /narratives/{id}', () => {
        it('should delete narrative successfully', async () => {
            mockNarrativeStorageService.deleteNarrative.mockResolvedValue(undefined);

            const event = createEvent('DELETE', '/narratives/narrative-123', { id: 'narrative-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.message).toBe('Narrative supprimé avec succès');
            expect(mockNarrativeStorageService.deleteNarrative).toHaveBeenCalledWith('narrative-123');
        });

        it('should handle delete errors in production mode', async () => {
            process.env.NODE_ENV = 'production';
            mockNarrativeStorageService.deleteNarrative.mockRejectedValue(new Error('Delete failed'));

            const event = createEvent('DELETE', '/narratives/narrative-123', { id: 'narrative-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(500);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Erreur lors de la suppression du narrative');
        });

        it('should use fallback in test mode for delete errors', async () => {
            process.env.NODE_ENV = 'test';
            mockNarrativeStorageService.deleteNarrative.mockRejectedValue(new Error('Delete failed'));

            const event = createEvent('DELETE', '/narratives/narrative-123', { id: 'narrative-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.message).toBe('Narrative supprimé avec succès (simulation)');
        });
    });

    describe('GET /narratives/prompt', () => {
        it('should return prompt for specific narrative', async () => {
            const mockNarrative = {
                id: 'narrative-123',
                prompt: 'This is the prompt used to generate the narrative'
            };

            mockNarrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);

            const event = createEvent('GET', '/narratives/prompt', {}, null, { narrativeId: 'narrative-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.data.prompt).toBe('This is the prompt used to generate the narrative');
        });

        it('should return 404 when narrative not found for prompt', async () => {
            mockNarrativeStorageService.getNarrative.mockResolvedValue(null);

            const event = createEvent('GET', '/narratives/prompt', {}, null, { narrativeId: 'nonexistent' });
            const response = await handler(event);

            expect(response.statusCode).toBe(404);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Prompt non trouvé');
        });

        it('should return 404 when narrative has no prompt', async () => {
            const mockNarrative = {
                id: 'narrative-123',
                content: 'Some content'
                // No prompt field
            };

            mockNarrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);

            const event = createEvent('GET', '/narratives/prompt', {}, null, { narrativeId: 'narrative-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(404);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Prompt non trouvé');
        });

        it('should fallback to service prompt when no narrativeId provided', async () => {
            mockNarrativeGenerationService.getLastPrompt.mockReturnValue('Last generation prompt');
            mockBedrockService.getLastPrompt.mockReturnValue('Last bedrock prompt');

            const event = createEvent('GET', '/narratives/prompt');
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.data.prompt).toBe('Last generation prompt');
        });

        it('should fallback to bedrock service when generation service has no prompt', async () => {
            mockNarrativeGenerationService.getLastPrompt.mockReturnValue(null);
            mockBedrockService.getLastPrompt.mockReturnValue('Last bedrock prompt');

            const event = createEvent('GET', '/narratives/prompt');
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.data.prompt).toBe('Last bedrock prompt');
        });

        it('should return default message when no prompts available', async () => {
            mockNarrativeGenerationService.getLastPrompt.mockReturnValue(null);
            mockBedrockService.getLastPrompt.mockReturnValue(null);

            const event = createEvent('GET', '/narratives/prompt');
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.data.prompt).toBe('Aucun prompt disponible');
        });

        it('should handle errors when retrieving prompt', async () => {
            mockNarrativeStorageService.getNarrative.mockRejectedValue(new Error('Database error'));

            const event = createEvent('GET', '/narratives/prompt', {}, null, { narrativeId: 'narrative-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(500);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Erreur lors de la récupération du prompt');
        });
    });

    describe('GET /narratives/models', () => {
        it('should return available models successfully', async () => {
            const mockModels = [
                { id: 'claude-3-sonnet', name: 'Claude 3 Sonnet', description: 'Balanced model' },
                { id: 'claude-3-haiku', name: 'Claude 3 Haiku', description: 'Fast model' }
            ];

            mockBedrockService.getAvailableModels.mockReturnValue(mockModels);

            const event = createEvent('GET', '/narratives/models');
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.data.models).toEqual(mockModels);
        });

        it('should handle errors when retrieving models', async () => {
            mockBedrockService.getAvailableModels.mockImplementation(() => {
                throw new Error('Models service error');
            });

            const event = createEvent('GET', '/narratives/models');
            const response = await handler(event);

            expect(response.statusCode).toBe(500);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Erreur lors de la récupération des modèles disponibles');
        });
    });

    describe('GET /narratives/test', () => {
        it('should return test data', async () => {
            const event = createEvent('GET', '/narratives/test');
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(body.data.narratives).toHaveLength(1);
            expect(body.data.narratives[0].id).toBe('test-narrative-id');
            expect(body.data.sourceType).toBe('solution-matrix');
            expect(body.data.sourceName).toBe('Test Matrix');
        });
    });

    describe('Route not found', () => {
        it('should return 404 for unknown routes', async () => {
            const event = createEvent('GET', '/narratives/unknown-route');
            const response = await handler(event);

            expect(response.statusCode).toBe(404);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Route non trouvée');
            expect(body.path).toBe('/narratives/unknown-route');
            expect(body.method).toBe('GET');
        });

        it('should return 404 for unsupported HTTP methods', async () => {
            const event = createEvent('PATCH', '/narratives/generate');
            const response = await handler(event);

            expect(response.statusCode).toBe(404);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Route non trouvée');
        });
    });

    describe('Global error handling', () => {
        it('should handle unexpected errors gracefully', async () => {
            // Mock a service to throw an unexpected error
            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockImplementation(() => {
                throw new Error('Unexpected error');
            });

            const event = createEvent('GET', '/narratives/solution-matrix/test-id', { solutionMatrixId: 'test-id' });
            const response = await handler(event);

            expect(response.statusCode).toBe(500);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Erreur lors de la récupération des narratives');
        });
    });

    describe('Path normalization edge cases', () => {
        it('should handle complex API paths correctly', async () => {
            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([]);

            const event = createEvent('GET', '/api/narratives/solution-matrix/complex-id-123', { solutionMatrixId: 'complex-id-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(mockNarrativeStorageService.getNarrativesBySolutionMatrix).toHaveBeenCalledWith('complex-id-123');
        });

        it('should handle paths without API prefix', async () => {
            mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([]);

            const event = createEvent('GET', '/narratives/cvp/cvp-456', { cvpId: 'cvp-456' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = JSON.parse(response.body);
            expect(body.success).toBe(true);
            expect(mockNarrativeStorageService.getNarrativesByCvp).toHaveBeenCalledWith('cvp-456');
        });
    });
});